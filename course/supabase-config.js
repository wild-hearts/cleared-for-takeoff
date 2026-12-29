// Shared Supabase client for the course area.
//
// The publishable (anon) key is SAFE in the browser by design: row-level
// security and the server-only service-role key protect the data. Do not put
// the service-role key here.
//
// Requires the supabase-js UMD bundle to be loaded first, e.g.
//   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
//   <script src="supabase-config.js"></script>

const SUPABASE_URL      = 'https://ugwqewrilflqymnpnxxg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_CD4rMgVbKrbyMESw7lBJZw_DaBicubb';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

// ── Shared helpers used across the course pages ──────────────────────────────

// Returns the current session (or null). Resolves the magic-link hash on first load.
async function currentSession() {
    const { data } = await sb.auth.getSession();
    return data.session || null;
}

// Does the signed-in user hold an active entitlement to the ADULT course?
// Excludes kids-only and C4TO Ratings entitlements so buying a kids track or a
// Rating does not unlock the adult course. Any other active entitlement
// (e.g. 'self_paced') grants it.
async function hasFullAccess() {
    const { data, error } = await sb
        .from('entitlements')
        .select('product')
        .eq('status', 'active')
        .not('product', 'in', '(kids-junior,kids-senior,kids-all,rating-r1,rating-r2,rating-r3,rating-r4,ratings-all)')
        .limit(1);
    if (error) { console.error('entitlement check failed', error); return false; }
    return (data || []).length > 0;
}

// Does the signed-in user hold access to a kids track? Track-aware: checks the
// entitlement product. The Stripe webhook sets product to 'kids-junior',
// 'kids-senior', or 'kids-all' on purchase. Until kids sales open, this returns
// false, so paid weeks stay locked while Week 1 (free) stays open.
async function hasKidsTrackAccess(track) {
    const products = track === 'junior' ? ['kids-junior', 'kids-all']
                   : track === 'senior' ? ['kids-senior', 'kids-all']
                   : [];
    if (!products.length) return false;
    const { data, error } = await sb
        .from('entitlements')
        .select('product')
        .eq('status', 'active')
        .in('product', products)
        .limit(1);
    if (error) { console.error('kids entitlement check failed', error); return false; }
    return (data || []).length > 0;
}

// Which C4TO Ratings does the signed-in user hold? Returns e.g. { r1: true }.
// The Stripe webhook sets product to 'rating-r1'..'rating-r4', or 'ratings-all'
// for the four-Rating bundle. The server makes the same check before it signs
// a video (api/video-token.js), so this only decides what the page shows.
// A Rating stays unlocked for this many days after purchase. The figure lives
// in ratings-library.js; 30 is the fallback on pages that do not load it.
function ratingAccessDays() {
    return typeof RATING_ACCESS_DAYS !== 'undefined' ? RATING_ACCESS_DAYS : 30;
}

async function ratingsOwned() {
    const owned = {};
    const { data, error } = await sb
        .from('entitlements')
        .select('product')
        .eq('status', 'active')
        .gte('granted_at', new Date(Date.now() - ratingAccessDays() * 86400000).toISOString())
        .in('product', ['rating-r1', 'rating-r2', 'rating-r3', 'rating-r4', 'ratings-all']);
    if (error) { console.error('ratings entitlement check failed', error); return owned; }
    for (const row of data || []) {
        if (row.product === 'ratings-all') { owned.r1 = owned.r2 = owned.r3 = owned.r4 = true; }
        else owned[row.product.replace('rating-', '')] = true;
    }
    return owned;
}

// Free preview is account-free (Module 1 only).
const isPreview = () => localStorage.getItem('c4t_preview') === 'true';

async function signOut() {
    await sb.auth.signOut();
    localStorage.removeItem('c4t_preview');
    window.location.href = 'index.html';
}
