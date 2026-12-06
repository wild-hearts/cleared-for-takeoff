// Cleared For Takeoff — Stripe Checkout Session Creator
//
// GET /api/create-checkout                      → self-paced adult course (default)
// GET /api/create-checkout?product=kids-junior  → Junior AI Navigators
// GET /api/create-checkout?product=kids-senior  → Senior AI Pilots
// GET /api/create-checkout?product=kids-both     → both kids tracks
// GET /api/create-checkout?product=flight-deck   → The Flight Deck (six-week course)
//
// Creates a Stripe Checkout session for the chosen product and redirects the
// buyer to Stripe's hosted payment page. On success, Stripe redirects back and
// fires a webhook to /api/stripe-webhook, which reads the entitlement_product
// from the session metadata and grants the matching access.
//
// Required Vercel environment variables:
//   STRIPE_SECRET_KEY            →  From Stripe dashboard → Developers → API Keys
//   STRIPE_PRICE_ID_SELF_PACED   →  Price ID for the self-paced course ($49) (price_...)
//   STRIPE_PRICE_ID_KIDS_JUNIOR  →  Price ID for Junior AI Navigators (only if selling kids)
//   STRIPE_PRICE_ID_KIDS_SENIOR  →  Price ID for Senior AI Pilots
//   STRIPE_PRICE_ID_KIDS_BOTH    →  Price ID for both kids tracks (optional bundle)
//   STRIPE_PRICE_ID_FLIGHT_DECK  →  Price ID for The Flight Deck. NOT SET YET: the price is
//                                   undecided. Until it exists this product returns 500, and
//                                   /the-flight-deck/ shows "Enrolment opens soon" instead of
//                                   a buy button (FLIGHT_DECK_OPEN in that page).

// Each saleable product maps to its price env var, the entitlement the webhook
// should grant, and where Stripe sends the buyer afterwards.
const PRODUCTS = {
    'self-paced':  { priceEnv: 'STRIPE_PRICE_ID_SELF_PACED',  entitlement: 'self_paced',  success: '/course/?welcome=1' },
    'kids-junior': { priceEnv: 'STRIPE_PRICE_ID_KIDS_JUNIOR', entitlement: 'kids-junior', success: '/course/?welcome=1&next=kids&track=junior' },
    'kids-senior': { priceEnv: 'STRIPE_PRICE_ID_KIDS_SENIOR', entitlement: 'kids-senior', success: '/course/?welcome=1&next=kids&track=senior' },
    'kids-both':   { priceEnv: 'STRIPE_PRICE_ID_KIDS_BOTH',   entitlement: 'kids-all',    success: '/course/?welcome=1&next=kids&track=junior' },
    'flight-deck': { priceEnv: 'STRIPE_PRICE_ID_FLIGHT_DECK', entitlement: 'flight-deck', success: '/course/flight-deck.html?welcome=1', cancel: '/the-flight-deck/' },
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
