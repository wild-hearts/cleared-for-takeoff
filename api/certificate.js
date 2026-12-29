// Cleared For Takeoff — Certificate of Completion
//
// GET  /api/certificate?course=<course>     → JSON: how far along, and the
//                                              certificate if one has been issued
// POST /api/certificate  { course, name }   → issues (or re-issues) the
//                                              certificate and returns the PDF
//
// course is one of: ai-for-grown-ups, junior-ai-navigators, senior-ai-pilots
//
// Both calls need the learner's Supabase access token in the Authorization
// header. Nothing here trusts the browser: the server checks the entitlement
// and counts the completed lessons itself before it issues anything, and only
// the service role can write to completion_certificates.
//
// The name travels in the POST body, never in the URL, so it does not end up in
// logs or browser history.
//
// Required Vercel environment variables (already set for the video and PDF
// endpoints): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

const crypto = require('crypto');
const { MODULES, KIDS_TRACKS } = require('./video-library');
const { buildCertificatePdf, cleanName, COURSES } = require('./_lib/certificate-pdf');

// What "finished" means for each course, and which purchase unlocks it.
function courseRules(course) {
    if (course === 'ai-for-grown-ups') {
        const required = [];
        const tracks = [];
        for (const mod of MODULES) {
            for (const l of mod.lessons) (l.track ? tracks : required).push(l.id);
        }
        return {
            required,
            // Module 4 asks the learner to pick one project track out of four.
            anyOf: tracks.length ? [{ ids: tracks, need: 1 }] : [],
            entitlement: 'product=not.in.(kids-junior,kids-senior,kids-all)',
        };
    }
    const trackId = course === 'junior-ai-navigators' ? 'junior'
                  : course === 'senior-ai-pilots'     ? 'senior' : null;
    const track = trackId && KIDS_TRACKS.find(t => t.id === trackId);
    if (!track) return null;
    return {
        required: track.lessons.map(l => l.id),
        anyOf: [],
        entitlement: `product=in.(kids-${trackId},kids-all)`,
    };
}

// Readable, hard to guess, and free of the letters people mix up (I, L, O, U).
function newCertificateNo(course) {
    const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    const bytes = crypto.randomBytes(8);
    let s = '';
    for (const b of bytes) s += alphabet[b % 32];
    return `C4TO-${COURSES[course].code}-${s.slice(0, 4)}-${s.slice(4)}`;
}

// The calendar day in eastern Australia, so a lesson finished on a Tuesday
// evening in Sydney is not dated Monday.
function sydneyDate(iso) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney' }).format(new Date(iso));
}

module.exports = async function handler(req, res) {
    const allowedOrigin = process.env.ALLOWED_ORIGIN || 'https://clearedfortakeoff.com.au';
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Cache-Control', 'private, no-store');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'GET' && req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const body = req.method === 'POST' && req.body && typeof req.body === 'object' ? req.body : {};
    const course = String((req.method === 'POST' ? body.course : req.query.course) || '');
    const rules = COURSES[course] && courseRules(course);
    if (!rules) return res.status(400).json({ error: 'Unknown course' });

    const SB_URL  = process.env.SUPABASE_URL;
    const ANON    = process.env.SUPABASE_ANON_KEY;
    const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SB_URL || !SERVICE) {
        console.error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured');
        return res.status(500).json({ error: 'Certificates are not configured' });
    }
    const svc = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` };

    try {
        // 1. Who is asking?
        const auth = req.headers.authorization || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
        if (!token) return res.status(401).json({ error: 'Sign in to your course account first' });

        const userRes = await fetch(`${SB_URL}/auth/v1/user`, {
            headers: { apikey: ANON || SERVICE, Authorization: `Bearer ${token}` },
        });
        if (!userRes.ok) return res.status(401).json({ error: 'Sign in to your course account first' });
        const user = await userRes.json();
        if (!user || !user.id) return res.status(401).json({ error: 'Sign in to your course account first' });
        const uid = user.id;

        // 2. Did they buy this course?
        const entRes = await fetch(
            `${SB_URL}/rest/v1/entitlements?user_id=eq.${uid}&status=eq.active&${rules.entitlement}&select=id&limit=1`,
            { headers: svc });
        const ents = entRes.ok ? await entRes.json() : [];
        const enrolled = Array.isArray(ents) && ents.length > 0;

        // 3. Have they finished it?
        const progRes = await fetch(
            `${SB_URL}/rest/v1/progress?user_id=eq.${uid}&status=eq.completed&select=lesson_id,updated_at`,
            { headers: svc });
        if (!progRes.ok) throw new Error('progress lookup failed: ' + progRes.status);
        const rows = await progRes.json();
        const doneAt = new Map(rows.map(r => [r.lesson_id, r.updated_at]));

        const total = rules.required.length + rules.anyOf.reduce((n, g) => n + g.need, 0);
        let completed = rules.required.filter(id => doneAt.has(id)).length;
        for (const g of rules.anyOf) {
            completed += Math.min(g.ids.filter(id => doneAt.has(id)).length, g.need);
        }
        const finished = completed >= total;

        // 4. Is there a certificate already?
        const certRes = await fetch(
            `${SB_URL}/rest/v1/completion_certificates?user_id=eq.${uid}&course=eq.${course}&select=certificate_no,holder_name,completed_on&limit=1`,
            { headers: svc });
        if (!certRes.ok) throw new Error('certificate lookup failed: ' + certRes.status);
        let cert = (await certRes.json())[0] || null;

        if (req.method === 'GET') {
            return res.status(200).json({
                course, enrolled, completed, total,
                eligible: enrolled && finished,
                certificate: cert,
            });
        }

        // ── POST: issue and download ────────────────────────────────────────
        if (!enrolled) return res.status(403).json({ error: 'This certificate is for enrolled learners' });
        if (!finished) {
            return res.status(403).json({
                error: `Finish every lesson first. You have completed ${completed} of ${total}.`,
            });
        }

        const name = cleanName(body.name);
        if (name.length < 2) return res.status(400).json({ error: 'Type the name to print on the certificate' });

        if (!cert) {
            // Dated from the last lesson they finished, not from today.
            const relevant = [...rules.required, ...rules.anyOf.flatMap(g => g.ids)]
                .map(id => doneAt.get(id)).filter(Boolean).sort();
            const completedOn = sydneyDate(relevant[relevant.length - 1] || new Date().toISOString());

            for (let attempt = 0; attempt < 4 && !cert; attempt++) {
                const ins = await fetch(`${SB_URL}/rest/v1/completion_certificates`, {
                    method: 'POST',
                    headers: { ...svc, 'Content-Type': 'application/json', Prefer: 'return=representation' },
                    body: JSON.stringify({
                        user_id: uid, course, certificate_no: newCertificateNo(course),
                        holder_name: name, completed_on: completedOn, source: 'www',
                    }),
                });
                if (ins.ok) { cert = (await ins.json())[0]; break; }
                if (ins.status !== 409) throw new Error('certificate insert failed: ' + ins.status);
                // 409 is either a number collision (try again) or the learner
                // clicking twice (the first click already made the row).
                const again = await fetch(
                    `${SB_URL}/rest/v1/completion_certificates?user_id=eq.${uid}&course=eq.${course}&select=certificate_no,holder_name,completed_on&limit=1`,
                    { headers: svc });
                cert = again.ok ? ((await again.json())[0] || null) : null;
            }
            if (!cert) throw new Error('could not issue a certificate number');
        }

        if (cert.holder_name !== name) {
            // A corrected spelling keeps the same number and date.
            const upd = await fetch(
                `${SB_URL}/rest/v1/completion_certificates?user_id=eq.${uid}&course=eq.${course}`, {
                    method: 'PATCH',
                    headers: { ...svc, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ holder_name: name, updated_at: new Date().toISOString() }),
                });
            if (!upd.ok) throw new Error('certificate rename failed: ' + upd.status);
            cert.holder_name = name;
        }

        let pdf;
        try {
            pdf = await buildCertificatePdf({
                course, holderName: cert.holder_name,
                completedOn: cert.completed_on, certificateNo: cert.certificate_no,
            });
        } catch (err) {
            if (err.message === 'NAME_UNSUPPORTED') {
                return res.status(422).json({
                    error: 'We could not print some of the letters in that name. Email info@wildheartspublishing.com.au and we will make your certificate by hand.',
                });
            }
            throw err;
        }

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Length', pdf.length);
        res.setHeader('Content-Disposition',
            `attachment; filename="Certificate of Completion, ${COURSES[course].title}.pdf"`);
        res.setHeader('X-Certificate-No', cert.certificate_no);
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, X-Certificate-No');
        return res.status(200).send(pdf);

    } catch (err) {
        console.error('Certificate handler error:', err.message);
        return res.status(500).json({ error: 'Could not make the certificate. Please try again.' });
    }
};
