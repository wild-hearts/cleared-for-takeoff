// Cleared For Takeoff — Stripe Checkout Session Creator
//
// GET /api/create-checkout                      → self-paced adult course (default)
// GET /api/create-checkout?product=kids-junior  → Junior AI Navigators
// GET /api/create-checkout?product=kids-senior  → Senior AI Pilots
// GET /api/create-checkout?product=kids-both     → both kids tracks
// GET /api/create-checkout?product=rating-r1     → one C4TO Rating (r1..r4)
// GET /api/create-checkout?product=ratings-all   → all four C4TO Ratings
//
// Creates a Stripe Checkout session for the chosen product and redirects the
// buyer to Stripe's hosted payment page. On success, Stripe redirects back and
// fires a webhook to /api/stripe-webhook, which reads the entitlement_product
// from the session metadata and grants the matching access.
//
// Required Vercel environment variables:
//   STRIPE_SECRET_KEY            →  From Stripe dashboard → Developers → API Keys
//   STRIPE_PRICE_ID_SELF_PACED   →  Price ID for the self-paced course ($19) (price_...)
//   STRIPE_PRICE_ID_KIDS_JUNIOR  →  Price ID for Junior AI Navigators (only if selling kids)
//   STRIPE_PRICE_ID_KIDS_SENIOR  →  Price ID for Senior AI Pilots
//   STRIPE_PRICE_ID_KIDS_BOTH    →  Price ID for both kids tracks (optional bundle)
//   STRIPE_PRICE_ID_RATING_1..4  →  Price IDs for the four C4TO Ratings, one each
//                                   (1 Flight Planning, 2 Autopilot, 3 Staying Current,
//                                   4 Pilot in Command). Until one is set, that
//                                   Rating's button answers "Payment not configured".
//   STRIPE_PRICE_ID_RATINGS_ALL  →  Price ID for all four Ratings (optional bundle)
//
// The Ratings prices were created in Stripe (live) on 29 Dec 2026:
//   STRIPE_PRICE_ID_RATING_1     price_1UruE6JDoNARRYalrsF2UROH  (A$19, Flight Planning)
//   STRIPE_PRICE_ID_RATING_2     price_1UruEMJDoNARRYalPuxy6Ua5  (A$19, Autopilot)
//   STRIPE_PRICE_ID_RATING_3     price_1UruENJDoNARRYalFuqhYCJT  (A$19, Staying Current)
//   STRIPE_PRICE_ID_RATING_4     price_1UruEOJDoNARRYal1hkPk2na  (A$19, Pilot in Command)
//   STRIPE_PRICE_ID_RATINGS_ALL  price_1UruEPJDoNARRYaliuZ6yJ8X  (A$49, all four)

// Each saleable product maps to its price env var, the entitlement the webhook
// should grant, and where Stripe sends the buyer afterwards.
const PRODUCTS = {
    'self-paced':  { priceEnv: 'STRIPE_PRICE_ID_SELF_PACED',  entitlement: 'self_paced',  success: '/course/?welcome=1' },
    'kids-junior': { priceEnv: 'STRIPE_PRICE_ID_KIDS_JUNIOR', entitlement: 'kids-junior', success: '/course/?welcome=1&next=kids&track=junior' },
    'kids-senior': { priceEnv: 'STRIPE_PRICE_ID_KIDS_SENIOR', entitlement: 'kids-senior', success: '/course/?welcome=1&next=kids&track=senior' },
    'kids-both':   { priceEnv: 'STRIPE_PRICE_ID_KIDS_BOTH',   entitlement: 'kids-all',    success: '/course/?welcome=1&next=kids&track=junior' },
    // The C4TO Ratings, sold separately from the main course. A cancelled
    // checkout goes back to the Ratings page rather than the homepage pricing.
    'rating-r1':   { priceEnv: 'STRIPE_PRICE_ID_RATING_1',    entitlement: 'rating-r1',   success: '/course/?welcome=1&next=ratings', cancel: '/course/ratings.html' },
    'rating-r2':   { priceEnv: 'STRIPE_PRICE_ID_RATING_2',    entitlement: 'rating-r2',   success: '/course/?welcome=1&next=ratings', cancel: '/course/ratings.html' },
    'rating-r3':   { priceEnv: 'STRIPE_PRICE_ID_RATING_3',    entitlement: 'rating-r3',   success: '/course/?welcome=1&next=ratings', cancel: '/course/ratings.html' },
    'rating-r4':   { priceEnv: 'STRIPE_PRICE_ID_RATING_4',    entitlement: 'rating-r4',   success: '/course/?welcome=1&next=ratings', cancel: '/course/ratings.html' },
    'ratings-all': { priceEnv: 'STRIPE_PRICE_ID_RATINGS_ALL', entitlement: 'ratings-all', success: '/course/?welcome=1&next=ratings', cancel: '/course/ratings.html' },
};

module.exports = async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    const domain    = 'https://www.clearedfortakeoff.com.au';  // canonical host; apex 308s

    // Default to the adult self-paced course so the existing flow is unchanged.
    const product = PRODUCTS[req.query.product] || PRODUCTS['self-paced'];
    const priceId = process.env[product.priceEnv];

    if (!secretKey || !priceId) {
        console.error(`STRIPE_SECRET_KEY or ${product.priceEnv} not configured`);
        return res.status(500).json({ error: 'Payment not configured' });
    }

    // A Stripe secret key starts sk_live_ / sk_test_, or rk_ for a restricted key.
    // On 3 Sep 2026 this variable was found holding a value beginning "mk_", which
    // is the ID Stripe lists beside an API key rather than the key itself. Every
    // click on Enrol Now had been returning 502 and not one checkout session had
    // ever been created for this brand. The shape is checkable in one line, and a
    // wrong shape is an operator mistake, so name it in words an operator can act
    // on instead of letting it read as a generic Stripe outage.
    if (!/^(sk|rk)_(live|test)_/.test(secretKey)) {
        console.error(
            `STRIPE_SECRET_KEY is not a Stripe secret key: it begins "${secretKey.slice(0, 3)}" ` +
            `and is ${secretKey.length} characters. Expected sk_live_, sk_test_ or a restricted rk_. ` +
            'The value shown next to a key on the Stripe API keys page is that key\'s ID, not the ' +
            'key: reveal the key and copy the secret value itself.'
        );
        return res.status(500).json({ error: 'Payment not configured' });
    }

    try {
        const params = new URLSearchParams({
            'mode':                          'payment',
            'line_items[0][price]':          priceId,
            'line_items[0][quantity]':       '1',
            'metadata[entitlement_product]': product.entitlement,
            'success_url':                   `${domain}${product.success}`,
            'cancel_url':                    `${domain}${product.cancel || '/#pricing'}`,
            'customer_creation':             'always',
            'billing_address_collection':    'auto',
            'payment_method_types[0]':       'card',
            // Lets a buyer enter a promotion code at checkout. This is what makes the
            // READER code in the back of the book work. Create the coupon and the
            // promotion code in Stripe (Products -> Coupons) or nothing will apply.
            'allow_promotion_codes':         'true',
        });

        const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
            method: 'POST',
            headers: {
                'Authorization':  `Bearer ${secretKey}`,
                'Content-Type':   'application/x-www-form-urlencoded',
            },
            body: params.toString(),
        });

        if (!response.ok) {
            const err = await response.json();
            console.error('Stripe API error:', err.error?.message);
            return res.status(502).json({ error: 'Could not create checkout session' });
        }

        const session = await response.json();
        return res.redirect(303, session.url);

    } catch (err) {
        console.error('Checkout handler error:', err.message);
        return res.status(500).json({ error: 'Server error' });
    }
};

module.exports.PRODUCTS = PRODUCTS; // exported for tools/test-ratings.mjs
