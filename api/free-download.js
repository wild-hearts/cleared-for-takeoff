// Cleared For Take-Off: free download sign-ups
//
// POST /api/free-download   { email, name?, download, website? }
//
// Each YouTube video offers one free one-page PDF. The page at /free/<slug>/ asks for
// an email, posts here, and shows the download button when this answers. This
// function adds the person to MailerLite, in a group of their own per download, so
// which sheet someone took says what they came for and can start the right emails.
//
// The PDFs themselves are plain static files in /assets/downloads/. They are free,
// so nothing is being protected: the form is how people join the list, not a lock.
// For the same reason a MailerLite failure never costs the visitor their download.
// It is logged, and the answer is still a success with the file's address.
//
// Required Vercel environment variable (already set): MAILERLITE_API_KEY

const DOWNLOADS = {
    'first-10-prompts':    { group: 'C4TO Download: The First 10 Prompts',  url: '/assets/downloads/first-10-prompts.pdf' },
    'ai-tool-chooser':     { group: 'C4TO Download: Which AI Tool Chooser',  url: '/assets/downloads/ai-tool-chooser.pdf' },
    'prompt-formula-card': { group: 'C4TO Download: Prompt Formula Card',    url: '/assets/downloads/prompt-formula-card.pdf' },
    'ai-scam-checklist':   { group: 'C4TO Download: AI Scam Checklist',      url: '/assets/downloads/ai-scam-checklist.pdf' },
};

const mlHeaders = (apiKey) => ({
    'Content-Type':  'application/json',
    'Authorization': `Bearer ${apiKey}`,
    'Accept':        'application/json',
});

// Group IDs looked up by exact name and created on first use, then remembered while
// the function instance stays warm. Same approach as the Ratings group in
// stripe-webhook.js, so no group IDs have to be copied into settings by hand.
const groupIds = {};
async function getGroupId(apiKey, name) {
    if (groupIds[name]) return groupIds[name];

    const findRes = await fetch(
        `https://connect.mailerlite.com/api/groups?filter[name]=${encodeURIComponent(name)}&limit=25`,
        { headers: mlHeaders(apiKey) });
    if (!findRes.ok) throw new Error(`MailerLite group lookup ${findRes.status}: ${await findRes.text()}`);
    const found = ((await findRes.json()).data || []).find(g => g.name === name);
    if (found) return (groupIds[name] = String(found.id));

    const makeRes = await fetch('https://connect.mailerlite.com/api/groups', {
        method: 'POST', headers: mlHeaders(apiKey),
        body: JSON.stringify({ name }),
    });
    if (!makeRes.ok) throw new Error(`MailerLite group create ${makeRes.status}: ${await makeRes.text()}`);
    return (groupIds[name] = String((await makeRes.json()).data.id));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const body = req.body || {};
    const key = String(body.download || '');
    const download = Object.prototype.hasOwnProperty.call(DOWNLOADS, key) ? DOWNLOADS[key] : null;
    if (!download) return res.status(404).json({ error: 'Download not found' });

    const email = String(body.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 254) {
        return res.status(400).json({ error: 'A valid email address is required' });
    }
    const firstName = String(body.name || '').trim().split(/\s+/)[0].slice(0, 60);

    // Honeypot. The field is hidden from people, so only a script fills it. Answer as
    // though it worked and add nobody to the list.
    if (body.website) return res.status(200).json({ success: true, url: download.url });

    const apiKey = process.env.MAILERLITE_API_KEY;
    if (!apiKey) {
        console.error('free-download: MAILERLITE_API_KEY is not set');
        return res.status(200).json({ success: true, url: download.url });
    }

    try {
        const groupId = await getGroupId(apiKey, download.group);
        const fields = firstName ? { name: firstName } : {};
        const mlRes = await fetch('https://connect.mailerlite.com/api/subscribers', {
            method: 'POST',
            headers: mlHeaders(apiKey),
            body: JSON.stringify({ email, fields, groups: [groupId] }),
        });
        if (!mlRes.ok) console.error(`free-download: MailerLite ${mlRes.status}: ${await mlRes.text()}`);
    } catch (err) {
        console.error('free-download: MailerLite error:', err.message);
    }

    return res.status(200).json({ success: true, url: download.url });
};

module.exports.DOWNLOADS = DOWNLOADS;
