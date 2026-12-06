// Shared entitlement lookup for the gated endpoints (video-token, resource).
//
// Files in api/ that start with an underscore are not deployed as routes, so
// this is a plain module, not an endpoint.
//
// Two courses are sold from this site and they do not unlock each other:
//
//   The Flight Deck   needs an active entitlement with product 'flight-deck'.
//   Everything else   (the main course, its PDFs and the kids tracks) needs an
//                     active entitlement with any product OTHER than
//                     'flight-deck'.
//
// The second rule is exactly the rule that existed before The Flight Deck was
// added ("any active entitlement"), with one product carved out, so every
// existing buyer keeps exactly the access they had. Do not tighten it here
// without deciding that on purpose.

const FLIGHT_DECK_PRODUCT = 'flight-deck';

// Returns the list of active entitlement products for the signed-in user, or
// [] when there is no valid session or anything fails. Never throws.
async function activeProducts(req) {
    const auth  = (req.headers && req.headers['authorization']) || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) return [];

    const SB_URL  = process.env.SUPABASE_URL;
    const ANON    = process.env.SUPABASE_ANON_KEY;
    const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SB_URL || !SERVICE) {
        console.error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured');
        return [];
    }

    try {
        // 1. Resolve the user from their token
        const userRes = await fetch(`${SB_URL}/auth/v1/user`, {
            headers: { apikey: ANON || SERVICE, Authorization: `Bearer ${token}` },
        });
        if (!userRes.ok) return [];
        const user = await userRes.json();
        if (!user || !user.id) return [];

        // 2. Read every active entitlement (service role bypasses RLS). The
        //    product filter is applied here in JS rather than with a PostgREST
        //    neq, because neq silently drops rows whose product is NULL and that
        //    would change who has access today.
        const entRes = await fetch(
            `${SB_URL}/rest/v1/entitlements?user_id=eq.${encodeURIComponent(user.id)}&status=eq.active&select=product`,
            { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } });
        if (!entRes.ok) return [];
        const rows = await entRes.json();
        return Array.isArray(rows) ? rows.map(r => r.product) : [];
    } catch (err) {
        console.error('Entitlement check error:', err.message);
        return [];
    }
}

// Pure rule, kept separate so it can be tested without a network.
function productsGrant(products, course) {
    if (course === FLIGHT_DECK_PRODUCT) return products.includes(FLIGHT_DECK_PRODUCT);
    return products.some(p => p !== FLIGHT_DECK_PRODUCT);
}

async function hasAccessTo(req, course) {
    return productsGrant(await activeProducts(req), course);
}

module.exports = { FLIGHT_DECK_PRODUCT, activeProducts, productsGrant, hasAccessTo };
