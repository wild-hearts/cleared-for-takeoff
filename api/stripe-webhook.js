// Cleared For Takeoff — Stripe Webhook Handler
//
// POST /api/stripe-webhook
//
// Receives events from Stripe. On successful payment:
//   1. Creates the buyer's Supabase account + an active entitlement (course access)
//   2. Adds the student to a MailerLite group: "C4TO Course Students" (onboarding
//      email) for the course and kids tracks, "C4TO Ratings Students" for a Rating
//
// Required Vercel environment variables:
//   STRIPE_WEBHOOK_SECRET       →  From Stripe → Developers → Webhooks → endpoint secret (whsec_...)
//   MAILERLITE_API_KEY          →  Already set
//   MAILERLITE_GROUP_ID_RATINGS →  Optional. ID of the Ratings buyers' group. If
//                                  unset, the group is found by name and created
//                                  on the first Ratings sale.
//   SUPABASE_URL                →  Supabase project URL
//   SUPABASE_SERVICE_ROLE_KEY   →  Supabase service-role/secret key (server only)
//
// In Stripe, set the webhook to listen for: checkout.session.completed

const crypto = require('crypto');

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).end();
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
        console.error('STRIPE_WEBHOOK_SECRET not set');
        return res.status(500).end();
    }

    // Collect raw body from stream (needed for signature verification)
    let rawBody;
    try {
        rawBody = await getRawBody(req);
    } catch (err) {
        console.error('Could not read request body:', err.message);
        return res.status(400).json({ error: 'Could not read body' });
    }

    // Verify Stripe webhook signature
    const signature = req.headers['stripe-signature'];
    try {
        verifyStripeSignature(rawBody, signature, webhookSecret);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).json({ error: 'Invalid signature' });
    }

    // Process event
    let event;
    try {
        event = JSON.parse(rawBody);
    } catch {
        return res.status(400).json({ error: 'Invalid JSON' });
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        const email   = session.customer_details?.email;
        const name    = session.customer_details?.name || '';
        // Which product was bought (set by create-checkout). Default keeps the
        // original self-paced behaviour for any session without metadata.
        // OWNERSHIP CHECK, added 3 Sep 2026. Every brand under Wild Hearts
        // Publishing shares one Stripe account, so this endpoint receives
        // checkout.session.completed for every brand, not only this one.
        //
        // Defaulting a session with no metadata to 'self_paced' meant any other
        // brand's sale would be treated here as a course purchase: it would
        // create a Supabase account, grant course access, and add that buyer to
        // the "C4TO Course Students" MailerLite group. The last of those is a
        // consent problem, not merely a data one, because the buyer never asked
        // to hear from this brand.
        //
        // Requiring the metadata is safe: api/create-checkout.js sets
        // metadata[entitlement_product] on every session it creates, so a
        // session arriving without it did not originate from this site. The
        // trade is deliberate and worth stating: any hand-made Stripe Payment
        // Link for this brand MUST set entitlement_product or it will be
        // ignored here, which is the correct failure direction. Ignoring a real
        // sale is visible and fixable. Granting a stranger access and mailing
        // them is neither.
        //
        // NOTE, unresolved at the time of writing: nobody has yet confirmed
        // whether this endpoint is actually registered on the shared account.
        // This guard is correct either way.
        const product = session.metadata?.entitlement_product;
        if (!product) {
            console.log(`Ignored session ${session.id}: no entitlement_product metadata, so it did not come from this site.`);
            return res.status(200).json({ received: true, ignored: 'not_this_brand' });
        }

        // Only course products auto-grant a Supabase login + entitlement. Other
        // purchases (e.g. group-training Payment Links, which should set their
        // metadata entitlement_product to 'group') are handled manually, so a
        // group buyer is NOT given a free course login.
        const COURSE_PRODUCTS = ['self_paced', 'kids-junior', 'kids-senior', 'kids-all',
            'rating-r1', 'rating-r2', 'rating-r3', 'rating-r4', 'ratings-all'];
        const isCourse = COURSE_PRODUCTS.includes(product);

        console.log(`New purchase: ${email} (${product}${isCourse ? '' : ', no auto-grant'})`);

        if (email && isCourse) {
            // Grant access: create the Supabase account + the matching entitlement.
            try {
                await grantSupabaseAccess(email, session.id, product);
            } catch (err) {
                console.error('Supabase grant error (non-fatal):', err.message);
            }
            // Add to the mailing list for onboarding/marketing.
            try {
                await addStudentToMailerLite(email, name, product);
            } catch (err) {
                console.error('MailerLite error (non-fatal):', err.message);
            }
        }

        // Report the sale to GA4 server-side. Doing it here rather than on the
        // thank-you page means the amount comes from Stripe rather than a guess,
        // and the Stripe session id de-duplicates refreshes and back-buttons.
        try {
            await sendPurchaseToGA4(session, product);
        } catch (err) {
            console.error('GA4 purchase event error (non-fatal):', err.message);
        }
    }

    // Always return 200 so Stripe stops retrying
    return res.status(200).json({ received: true });
};

// ─── GA4 purchase reporting (Measurement Protocol) ───────────────────────────
//
// Optional. Stays a silent no-op until GA4_API_SECRET is set, so deploying this
// changes nothing until you switch it on.
//
// To enable:
//   GA4 → Admin → Data streams → (your web stream) → Measurement Protocol API secrets
//   → Create → copy the secret → add it to Vercel as GA4_API_SECRET.
//
// GA4_MEASUREMENT_ID defaults to the site's existing tag.
async function sendPurchaseToGA4(session, product) {
    const apiSecret     = process.env.GA4_API_SECRET;
    const measurementId = process.env.GA4_MEASUREMENT_ID || 'G-EFEVT0WDZG';
    if (!apiSecret) return;               // not configured, nothing to do

    // amount_total is in the smallest currency unit (cents for AUD).
    const value    = typeof session.amount_total === 'number' ? session.amount_total / 100 : undefined;
    const currency = (session.currency || 'aud').toUpperCase();

    // No GA client id server-side, so derive a stable pseudo-id from the Stripe
    // session. This will not stitch to the user's web session, but it does give
    // accurate, de-duplicated revenue totals.
    const clientId = 'stripe.' + String(session.id || Date.now()).slice(-16);

    const payload = {
        client_id: clientId,
        non_personalized_ads: true,
        events: [{
            name: 'purchase',
            params: {
                transaction_id: session.id,
                value: value,
                currency: currency,
                items: [{
                    item_id: product,
                    item_name: product,
                    price: value,
                    quantity: 1,
                }],
            },
        }],
    };

    const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(measurementId)}&api_secret=${encodeURIComponent(apiSecret)}`;
    const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    if (!resp.ok) {
        throw new Error(`GA4 Measurement Protocol returned ${resp.status}`);
    }
    console.log(`GA4 purchase sent: ${product} ${currency} ${value}`);
}

// ─── Raw body collection ─────────────────────────────────────────────────────
function getRawBody(req) {
    return new Promise((resolve, reject) => {
        // If Vercel has already parsed the body, reconstruct it
        if (req.body !== undefined) {
            const body = typeof req.body === 'string'
                ? req.body
                : JSON.stringify(req.body);
            resolve(body);
            return;
        }

        // Otherwise collect from stream
        const chunks = [];
        req.on('data', chunk => chunks.push(Buffer.from(chunk)));
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

// ─── Stripe signature verification (HMAC-SHA256) ────────────────────────────
function verifyStripeSignature(payload, signature, secret) {
    if (!signature) throw new Error('Missing Stripe-Signature header');

    // Parse signature header: t=timestamp,v1=hash1,v1=hash2...
    const t  = (signature.match(/t=(\d+)/) || [])[1];
    const v1 = [...signature.matchAll(/v1=([a-f0-9]+)/g)].map(m => m[1]);

    if (!t || v1.length === 0) throw new Error('Malformed Stripe-Signature header');

    // Reject events older than 5 minutes (replay attack prevention)
    const age = Math.abs(Math.floor(Date.now() / 1000) - parseInt(t));
    if (age > 300) throw new Error(`Webhook timestamp too old (${age}s)`);

    // Compute expected HMAC
    const expected = crypto
        .createHmac('sha256', secret)
        .update(`${t}.${payload}`, 'utf8')
        .digest('hex');

    // Accept if any v1 signature matches (Stripe sends multiple when rotating secrets)
    const valid = v1.some(sig => {
        try {
            return crypto.timingSafeEqual(
                Buffer.from(expected, 'hex'),
                Buffer.from(sig.padEnd(expected.length, '0'), 'hex')
            );
        } catch {
            return false;
        }
    });

    if (!valid) throw new Error('Signature mismatch');
}

// ─── Grant Supabase access (create user + entitlement) ───────────────────────
// On payment we create the buyer's Supabase account and write an entitlement,
// so when they request a magic link they sign straight into an unlocked course.
// Idempotent: re-running for the same Stripe session will not double-grant.
async function grantSupabaseAccess(email, sessionId, product = 'self_paced') {
    const SB_URL  = process.env.SUPABASE_URL;
    const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SB_URL || !SERVICE) throw new Error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set');

    const headers = {
        apikey: SERVICE,
        Authorization: `Bearer ${SERVICE}`,
        'Content-Type': 'application/json',
    };

    // 1. Create the auth user (email pre-confirmed so magic link works straight away).
    let userId;
    const createRes = await fetch(`${SB_URL}/auth/v1/admin/users`, {
        method: 'POST', headers,
        body: JSON.stringify({ email, email_confirm: true }),
    });
    if (createRes.ok) {
        userId = (await createRes.json()).id;
    } else if (createRes.status === 422 || createRes.status === 409) {
        // Already exists — look them up. NOTE: verify the ?email= filter against the
        // deployed GoTrue version; we also scan the returned page defensively.
        const listRes = await fetch(
            `${SB_URL}/auth/v1/admin/users?email=${encodeURIComponent(email)}`, { headers });
        const list = await listRes.json();
        const match = (list.users || []).find(u => (u.email || '').toLowerCase() === email.toLowerCase());
        userId = match && match.id;
    } else {
        throw new Error(`admin createUser ${createRes.status}: ${await createRes.text()}`);
    }
    if (!userId) throw new Error('could not resolve Supabase user id');

    // 2. Write the entitlement. stripe_session_id is unique, so duplicates are ignored.
    const entRes = await fetch(`${SB_URL}/rest/v1/entitlements`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify({
            user_id: userId,
            product: product,
            status: 'active',
            stripe_session_id: sessionId,
        }),
    });
    if (!entRes.ok && entRes.status !== 409) {
        throw new Error(`entitlement insert ${entRes.status}: ${await entRes.text()}`);
    }
    console.log(`Supabase access granted: ${email}`);
}

// ─── Add student to MailerLite ───────────────────────────────────────────────
// The course and the kids tracks share one group, which carries the main-course
// onboarding email. A Rating buyer has usually done that course already, so
// they go to a group of their own and are kept out of that sequence.
const COURSE_GROUP_ID    = '188684482695399042'; // C4TO Course Students group
const RATINGS_GROUP_NAME = 'C4TO Ratings Students';
const isRatingProduct    = (product) => /^(rating-r[1-4]|ratings-all)$/.test(product || '');

const mlHeaders = (apiKey) => ({
    'Content-Type':  'application/json',
    'Authorization': `Bearer ${apiKey}`,
    'Accept':        'application/json',
});

// The Ratings group's ID: from the env var if set, otherwise looked up by exact
// name and created if it does not exist yet. Remembered while the function
// instance stays warm so most sales cost no extra lookup.
let ratingsGroupId = null;
async function getRatingsGroupId(apiKey) {
    if (process.env.MAILERLITE_GROUP_ID_RATINGS) return process.env.MAILERLITE_GROUP_ID_RATINGS;
    if (ratingsGroupId) return ratingsGroupId;

    const findRes = await fetch(
        `https://connect.mailerlite.com/api/groups?filter[name]=${encodeURIComponent(RATINGS_GROUP_NAME)}&limit=25`,
        { headers: mlHeaders(apiKey) });
    if (!findRes.ok) throw new Error(`MailerLite group lookup ${findRes.status}: ${await findRes.text()}`);
    const found = ((await findRes.json()).data || []).find(g => g.name === RATINGS_GROUP_NAME);
    if (found) return (ratingsGroupId = String(found.id));

    const makeRes = await fetch('https://connect.mailerlite.com/api/groups', {
        method: 'POST', headers: mlHeaders(apiKey),
        body: JSON.stringify({ name: RATINGS_GROUP_NAME }),
    });
    if (!makeRes.ok) throw new Error(`MailerLite group create ${makeRes.status}: ${await makeRes.text()}`);
    return (ratingsGroupId = String((await makeRes.json()).data.id));
}

async function addStudentToMailerLite(email, fullName, product) {
    const apiKey = process.env.MAILERLITE_API_KEY;

    if (!apiKey) throw new Error('MAILERLITE_API_KEY not set');

    const groupId = isRatingProduct(product) ? await getRatingsGroupId(apiKey) : COURSE_GROUP_ID;

    const nameParts = fullName.trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName  = nameParts.slice(1).join(' ') || '';

    const response = await fetch('https://connect.mailerlite.com/api/subscribers', {
        method: 'POST',
        headers: mlHeaders(apiKey),
        body: JSON.stringify({
            email,
            fields:  { name: firstName, last_name: lastName },
            groups:  [groupId],
            status:  'active',
        }),
    });

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`MailerLite API ${response.status}: ${text}`);
    }

    return response.json();
}

// Exported for tools/test-ratings.mjs.
module.exports.addStudentToMailerLite = addStudentToMailerLite;
module.exports._resetRatingsGroupCache = () => { ratingsGroupId = null; };
