// Local logic test for the C4TO Ratings: lesson data, access rules, checkout.
// global.fetch is stubbed throughout: this NEVER calls Supabase, Stripe or Mux.
//
//   node tools/test-ratings.mjs
import { createRequire } from 'node:module';
import { generateKeyPairSync } from 'node:crypto';
const require = createRequire(import.meta.url);

const { RATINGS: SERVER, LESSON_MAP } = require('../api/video-library.js');
const { RATINGS: CLIENT, RATING_PRICE, RATINGS_BUNDLE_PRICE, RATING_ACCESS_DAYS } = require('../course/ratings-library.js');
const { RATING_ACCESS_DAYS: SERVER_ACCESS_DAYS } = require('../api/video-token.js');
const resourceHandler                 = require('../api/resource.js');
const tokenHandler                    = require('../api/video-token.js');
const checkoutHandler                 = require('../api/create-checkout.js');

let pass = 0, fail = 0;
const ok = (name, cond, detail = '') => {
  if (cond) { pass++; } else { fail++; console.error(`FAIL  ${name} ${detail}`); }
};

// ── 1. The two lesson lists agree, and the shape is what was sold ────────────
ok('four ratings on the server', SERVER.length === 4);
ok('four ratings on the client', CLIENT.length === 4);
const ids = new Set();
SERVER.forEach((rating, r) => {
  const c = CLIENT[r];
  ok(`${rating.id} has six lessons`, rating.lessons.length === 6);
  ok(`${rating.id} matches the client id and title`, c && c.id === rating.id && c.title === rating.title);
  ok(`${rating.id} client product code`, c && c.product === `rating-${rating.id}`);
  rating.lessons.forEach((l, i) => {
    const cl = c && c.lessons[i];
    ok(`${l.id} id pattern`, l.id === `${rating.id}-l0${i + 1}`);
    ok(`${l.id} only lesson 1 is free`, l.free === (i === 0));
    ok(`${l.id} has a real playback id`, /^[A-Za-z0-9]{40,}$/.test(l.playbackId));
    ok(`${l.id} playback id is unique`, !ids.has(l.playbackId)); ids.add(l.playbackId);
    ok(`${l.id} client copy matches`, cl && cl.id === l.id && cl.title === l.title && cl.duration === l.duration && cl.free === l.free,
       JSON.stringify(cl));
    ok(`${l.id} no playback id in the browser file`, cl && !('playbackId' in cl));
    ok(`${l.id} is in LESSON_MAP as a rating`, LESSON_MAP[l.id] && LESSON_MAP[l.id].moduleData.rating === true);
  });
});
ok('existing lessons are still there', !!LESSON_MAP['m01-l01'] && !!LESSON_MAP['jr-w01'] && !!LESSON_MAP['sr-w10']);

// ── 2. Who can watch what ────────────────────────────────────────────────────
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
process.env.MUX_SIGNING_KEY_ID        = 'test-key';
process.env.MUX_SIGNING_PRIVATE_KEY   = Buffer.from(privateKey.export({ type: 'pkcs8', format: 'pem' })).toString('base64');
process.env.SUPABASE_URL              = 'https://supabase.invalid';
process.env.SUPABASE_ANON_KEY         = 'anon';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service';

// A pretend Supabase: answers the entitlement query by applying the same
// PostgREST filter the handler sent to the products this buyer holds.
let held = [];
let lastFilter = null;
let lastSince = null;
global.fetch = async (url) => {
  url = String(url);
  if (url.includes('/auth/v1/user')) return { ok: true, json: async () => ({ id: 'user-1' }) };
  if (url.includes('/rest/v1/entitlements')) {
    const inc = url.match(/product=in\.\(([^)]*)\)/);
    const exc = url.match(/product=not\.in\.\(([^)]*)\)/);
    lastFilter = inc ? `in:${inc[1]}` : exc ? `not:${exc[1]}` : 'none';
    const list = (inc || exc)[1].split(',');
    // 'rating-r1@31' means bought 31 days ago; no suffix means bought just now.
    const since = url.match(/granted_at=gte\.([^&]+)/);
    lastSince = since ? since[1] : null;
    const rows = held.map(h => { const [p, d] = h.split('@'); return { p, at: Date.now() - Number(d || 0) * 86400000 }; })
      .filter(h => (inc ? list.includes(h.p) : !list.includes(h.p)))
      .filter(h => !since || h.at >= Date.parse(since[1]))
      .map(h => ({ id: h.p }));
    return { ok: true, json: async () => rows };
  }
  throw new Error('UNEXPECTED URL ' + url);
};
function mkRes() {
  const r = { code: null, body: null, location: null };
  r.setHeader = () => {};
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.end = () => r;
  r.redirect = (c, loc) => { r.code = c; r.location = loc; return r; };
  return r;
}
async function watch(lesson, products, signedIn = true) {
  held = products;
  const res = mkRes();
  await tokenHandler({ method: 'GET', query: { lesson }, headers: signedIn ? { authorization: 'Bearer t' } : {} }, res);
  return res;
}
const can = async (name, lesson, products, signedIn, expected) => {
  const res = await watch(lesson, products, signedIn);
  ok(name, res.code === expected, `got ${res.code}`);
  if (expected === 200) ok(`${name}: returns the right video`, res.body.playbackId === LESSON_MAP[lesson].playbackId && res.body.token.split('.').length === 3);
};
await can('free lesson, no account',                     'r1-l01', [], false, 200);
await can('free lesson of every rating, no account',     'r4-l01', [], false, 200);
await can('paid lesson, no account',                     'r1-l02', [], false, 403);
await can('paid lesson, signed in, bought nothing',      'r1-l02', [], true, 403);
await can('paid lesson, owns that rating',               'r1-l02', ['rating-r1'], true, 200);
await can('paid lesson, owns a different rating',        'r2-l02', ['rating-r1'], true, 403);
await can('paid lesson, owns the bundle',                'r3-l06', ['ratings-all'], true, 200);
await can('SOLD SEPARATELY: main course does not unlock a rating', 'r1-l02', ['self_paced'], true, 403);
await can('SOLD SEPARATELY: a rating does not unlock the main course', 'm02-l01', ['rating-r1'], true, 403);
await can('SOLD SEPARATELY: the bundle does not unlock the main course', 'm02-l01', ['ratings-all'], true, 403);
await can('a rating does not unlock a kids track',       'jr-w02', ['ratings-all'], true, 403);
await can('a kids track does not unlock a rating',       'r1-l02', ['kids-all'], true, 403);
await can('main course buyer still watches the main course', 'm02-l01', ['self_paced'], true, 200);
await can('kids buyer still watches their track',        'jr-w02', ['kids-junior'], true, 200);
await can('unknown lesson',                              'r5-l01', ['ratings-all'], true, 404);

// 30 days of access from purchase, for the Ratings only.
await can('30 DAYS: rating bought 29 days ago still plays',  'r1-l02', ['rating-r1@29'], true, 200);
await can('30 DAYS: rating bought 31 days ago is locked',    'r1-l02', ['rating-r1@31'], true, 403);
await can('30 DAYS: bundle bought 31 days ago is locked',    'r3-l06', ['ratings-all@31'], true, 403);
await can('30 DAYS: buying again after expiry unlocks it',   'r1-l02', ['rating-r1@200', 'rating-r1'], true, 200);
await can('30 DAYS: free lesson still plays after expiry',   'r1-l01', ['rating-r1@31'], true, 200);
await can('30 DAYS: main course is not on the 30-day clock', 'm02-l01', ['self_paced@200'], true, 200);
ok('30 DAYS: main course query carries no date filter', lastSince === null);
await watch('r2-l02', ['rating-r2']);
ok('30 DAYS: cutoff sent to the database is 30 days back',
   Math.abs((Date.now() - Date.parse(lastSince)) / 86400000 - 30) < 0.01, String(lastSince));
ok('30 DAYS: student page and server agree', RATING_ACCESS_DAYS === 30 && SERVER_ACCESS_DAYS === 30);

// ── 2b. Cheat sheets ─────────────────────────────────────────────────────────
function mkFileRes() {
  const r = mkRes();
  r.headers = {};
  r.setHeader = (k, v) => { r.headers[k] = v; };
  r.send = (b) => { r.body = b; return r; };
  return r;
}
async function sheet(file, products, signedIn = true) {
  held = products;
  const res = mkFileRes();
  await resourceHandler({ method: 'GET', query: { file }, headers: signedIn ? { authorization: 'Bearer t' } : {} }, res);
  return res;
}
const canGet = async (name, file, products, signedIn, expected) => {
  const res = await sheet(file, products, signedIn);
  ok(name, res.code === expected, `got ${res.code}`);
  if (expected === 200) ok(`${name}: is a PDF`, Buffer.isBuffer(res.body) && res.body.subarray(0, 5).toString() === '%PDF-'
     && res.headers['Content-Type'] === 'application/pdf');
};
for (const r of ['r1', 'r2', 'r3', 'r4'])
  await canGet(`${r} cheat sheet, owns that rating`, `${r}-cheatsheet`, [`rating-${r}`], true, 200);
await canGet('cheat sheet, owns the bundle',                   'r4-cheatsheet', ['ratings-all'], true, 200);
await canGet('cheat sheet, no account',                        'r1-cheatsheet', [], false, 403);
await canGet('cheat sheet, owns a different rating',           'r2-cheatsheet', ['rating-r1'], true, 403);
await canGet('30 DAYS: cheat sheet locked after 31 days',      'r1-cheatsheet', ['rating-r1@31'], true, 403);
await canGet('30 DAYS: cheat sheet open at 29 days',           'r1-cheatsheet', ['rating-r1@29'], true, 200);
await canGet('30 DAYS: main course downloads have no clock',   'm2-cheatsheet', ['self_paced@200'], true, 200);
await canGet('cheat sheet, main course does not unlock it',    'r1-cheatsheet', ['self_paced'], true, 403);
await canGet('a rating does not unlock main course downloads', 'm2-cheatsheet', ['ratings-all'], true, 403);
await canGet('main course buyer still gets their downloads',   'm2-cheatsheet', ['self_paced'], true, 200);
await canGet('free module 1 sheet is still open',              'm1-cheatsheet', [], false, 200);

let listRes = mkFileRes();
await resourceHandler({ method: 'GET', query: { list: '1' }, headers: {} }, listRes);
ok('dashboard download list is unchanged: no rating sheets', listRes.body.resources.length === 14
   && !listRes.body.resources.some(r => /^r\d-/.test(r.key)));
listRes = mkFileRes();
await resourceHandler({ method: 'GET', query: { list: 'ratings' }, headers: {} }, listRes);
ok('ratings list has the four cheat sheets and four workbooks', listRes.body.resources.map(r => r.key).join() === 'r1-cheatsheet,r2-cheatsheet,r3-cheatsheet,r4-cheatsheet,r1-workbook,r2-workbook,r3-workbook,r4-workbook');

// Workbooks: same gate as the cheat sheets, each Rating unlocks only its own.
for (const r of ['r1', 'r2', 'r3', 'r4'])
  await canGet(`${r} workbook, owns that rating`, `${r}-workbook`, [`rating-${r}`], true, 200);
await canGet('workbook, owns the bundle',                   'r3-workbook', ['ratings-all'], true, 200);
await canGet('workbook, no account',                        'r1-workbook', [], false, 403);
await canGet('workbook, owns a different rating',           'r2-workbook', ['rating-r1'], true, 403);
await canGet('workbook, main course does not unlock it',    'r1-workbook', ['self_paced'], true, 403);
await canGet('30 DAYS: workbook locked after 31 days',      'r4-workbook', ['rating-r4@31'], true, 403);

// ── 2c. Prices on the student page match the one prices file ─────────────────
const fsMod  = await import('node:fs');
const prices = JSON.parse(fsMod.readFileSync(new URL('../partials/prices.json', import.meta.url), 'utf8')).ratings;
ok('single rating price matches partials/prices.json', Number(prices.single) === RATING_PRICE, `${prices.single} vs ${RATING_PRICE}`);
ok('bundle price matches partials/prices.json', Number(prices.all_four) === RATINGS_BUNDLE_PRICE, `${prices.all_four} vs ${RATINGS_BUNDLE_PRICE}`);

// ── 3. Checkout ──────────────────────────────────────────────────────────────
let stripeBody = null;
global.fetch = async (url, opts) => {
  if (String(url) !== 'https://api.stripe.com/v1/checkout/sessions') throw new Error('UNEXPECTED URL ' + url);
  stripeBody = new URLSearchParams(opts.body);
  return { ok: true, json: async () => ({ url: 'https://checkout.stripe.invalid/session' }) };
};
process.env.STRIPE_SECRET_KEY = 'sk_test_' + 'x'.repeat(24);
for (const k of Object.keys(process.env)) if (k.startsWith('STRIPE_PRICE_ID_')) delete process.env[k];
process.env.STRIPE_PRICE_ID_SELF_PACED = 'price_main';
process.env.STRIPE_PRICE_ID_RATING_2   = 'price_r2';

let res = mkRes(); stripeBody = null;
await checkoutHandler({ method: 'GET', query: { product: 'rating-r2' } }, res);
ok('rating checkout redirects to Stripe', res.code === 303 && res.location.includes('checkout.stripe.invalid'));
ok('rating checkout charges the rating price', stripeBody && stripeBody.get('line_items[0][price]') === 'price_r2');
ok('rating checkout grants that rating', stripeBody && stripeBody.get('metadata[entitlement_product]') === 'rating-r2');
ok('rating checkout returns to the Ratings', stripeBody && stripeBody.get('success_url').endsWith('/course/?welcome=1&next=ratings')
   && stripeBody.get('cancel_url').endsWith('/course/ratings.html'));

res = mkRes(); stripeBody = null;
await checkoutHandler({ method: 'GET', query: { product: 'rating-r1' } }, res);
ok('a rating with no price set never falls back to another price', res.code === 500 && stripeBody === null, `got ${res.code}`);

res = mkRes(); stripeBody = null;
await checkoutHandler({ method: 'GET', query: {} }, res);
ok('main course checkout is unchanged', res.code === 303 && stripeBody.get('line_items[0][price]') === 'price_main'
   && stripeBody.get('metadata[entitlement_product]') === 'self_paced' && stripeBody.get('cancel_url').endsWith('/#pricing'));

const webhook = (await import('node:fs')).readFileSync(new URL('../api/stripe-webhook.js', import.meta.url), 'utf8');
for (const p of ['rating-r1', 'rating-r2', 'rating-r3', 'rating-r4', 'ratings-all'])
  ok(`webhook grants access for ${p}`, new RegExp(`COURSE_PRODUCTS = \\[[^\\]]*'${p}'`).test(webhook));

// ── 4. Mailing list: Ratings buyers get their own MailerLite group ───────────
const hook = require('../api/stripe-webhook.js');
process.env.MAILERLITE_API_KEY = 'ml_test';
delete process.env.MAILERLITE_GROUP_ID_RATINGS;
let ml = { existing: [], calls: [] };
global.fetch = async (url, opts = {}) => {
  url = String(url);
  const method = opts.method || 'GET';
  ml.calls.push(`${method} ${url.replace('https://connect.mailerlite.com/api', '')}`);
  if (url.includes('/api/groups') && method === 'GET') return { ok: true, json: async () => ({ data: ml.existing }) };
  if (url.endsWith('/api/groups') && method === 'POST') { ml.created = JSON.parse(opts.body).name; return { ok: true, json: async () => ({ data: { id: 777, name: ml.created } }) }; }
  if (url.endsWith('/api/subscribers')) { ml.sub = JSON.parse(opts.body); return { ok: true, json: async () => ({}) }; }
  throw new Error('UNEXPECTED URL ' + url);
};
const COURSE_GROUP = '188684482695399042';
for (const p of ['self_paced', 'kids-junior', 'kids-all']) {
  ml = { existing: [], calls: [] };
  await hook.addStudentToMailerLite('a@example.com', 'Ann Lee', p);
  ok(`mailing list: ${p} buyer goes to the course group, no group lookup`, ml.sub.groups.join() === COURSE_GROUP && ml.calls.length === 1);
}
hook._resetRatingsGroupCache();
ml = { existing: [], calls: [] };
await hook.addStudentToMailerLite('b@example.com', 'Bo Chan', 'rating-r2');
ok('mailing list: first Ratings sale creates the Ratings group', ml.created === 'C4TO Ratings Students');
ok('mailing list: Ratings buyer goes only to the Ratings group', ml.sub.groups.join() === '777' && ml.sub.email === 'b@example.com');
ml = { existing: [], calls: [] };
await hook.addStudentToMailerLite('c@example.com', 'Cy Diaz', 'ratings-all');
ok('mailing list: group ID is remembered, bundle buyer joins it', ml.sub.groups.join() === '777' && ml.calls.length === 1);
hook._resetRatingsGroupCache();
ml = { existing: [{ id: '555', name: 'C4TO Ratings Students (old)' }, { id: '556', name: 'C4TO Ratings Students' }], calls: [] };
await hook.addStudentToMailerLite('d@example.com', 'Di', 'rating-r4');
ok('mailing list: an existing group is reused by exact name, not recreated', ml.sub.groups.join() === '556' && !ml.created);
process.env.MAILERLITE_GROUP_ID_RATINGS = '999';
ml = { existing: [], calls: [] };
await hook.addStudentToMailerLite('e@example.com', 'Ed', 'rating-r1');
ok('mailing list: MAILERLITE_GROUP_ID_RATINGS overrides the lookup', ml.sub.groups.join() === '999' && ml.calls.length === 1);
delete process.env.MAILERLITE_GROUP_ID_RATINGS;
ok('webhook passes the product to the mailing list step', /addStudentToMailerLite\(email, name, product\)/.test(webhook));

console.log(`\ntest-ratings: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
