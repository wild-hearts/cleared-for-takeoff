#!/usr/bin/env node
/**
 * test-certificate.mjs — exercises /api/certificate against a pretend Supabase.
 *
 * No network and no keys: global fetch is replaced with a small in-memory
 * stand-in for the three tables the endpoint reads. What this proves is the
 * rules, which are the part that must never be wrong:
 *   - nobody gets a certificate without buying the course
 *   - nobody gets one without finishing every required lesson
 *   - a kids purchase never unlocks the adult certificate, and the reverse
 *   - a second download keeps the same number and date
 *   - the output is a real PDF
 *
 *   node tools/test-certificate.mjs
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

process.env.SUPABASE_URL = 'https://db.test';
process.env.SUPABASE_ANON_KEY = 'anon';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service';

const { MODULES, KIDS_TRACKS } = require('../api/video-library.js');
const handler = require('../api/certificate.js');

const adultRequired = MODULES.flatMap(m => m.lessons).filter(l => !l.track).map(l => l.id);
const adultTracks   = MODULES.flatMap(m => m.lessons).filter(l => l.track).map(l => l.id);
const junior        = KIDS_TRACKS.find(t => t.id === 'junior').lessons.map(l => l.id);

const db = { users: {}, entitlements: [], progress: [], certs: [] };
const done = (uid, ids) => ids.forEach(id =>
    db.progress.push({ user_id: uid, lesson_id: id, status: 'completed', updated_at: '2027-01-05T09:30:00Z' }));

globalThis.fetch = async (url, opts = {}) => {
    const u = new URL(url);
    const q = u.searchParams;
    const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
    const uid = (q.get('user_id') || '').replace('eq.', '');

    if (u.pathname === '/auth/v1/user') {
        const user = db.users[(opts.headers.Authorization || '').replace('Bearer ', '')];
        return user ? json(200, user) : json(401, {});
    }
    if (opts.headers.Authorization !== 'Bearer service') return json(401, {});

    if (u.pathname === '/rest/v1/entitlements') {
        const p = q.get('product');
        const list = p.slice(p.indexOf('(') + 1, -1).split(',');
        const negate = p.startsWith('not.in.');
        return json(200, db.entitlements.filter(e => e.user_id === uid && e.status === 'active'
            && (negate ? !list.includes(e.product) : list.includes(e.product))));
    }
    if (u.pathname === '/rest/v1/progress') {
        return json(200, db.progress.filter(r => r.user_id === uid));
    }
    if (u.pathname === '/rest/v1/completion_certificates') {
        const course = (q.get('course') || '').replace('eq.', '');
        const mine = () => db.certs.filter(c => c.user_id === uid && c.course === course);
        if (!opts.method || opts.method === 'GET') return json(200, mine());
        if (opts.method === 'POST') {
            const row = JSON.parse(opts.body);
            if (db.certs.some(c => c.user_id === row.user_id && c.course === row.course)) return json(409, {});
            db.certs.push(row);
            return json(201, [row]);
        }
        if (opts.method === 'PATCH') { mine().forEach(c => Object.assign(c, JSON.parse(opts.body))); return json(204, {}); }
    }
    throw new Error('unexpected fetch: ' + url);
};

async function call(method, token, { query = {}, body } = {}) {
    const res = {
        statusCode: 200, headers: {}, payload: null,
        setHeader(k, v) { this.headers[k] = v; },
        status(c) { this.statusCode = c; return this; },
        json(o) { this.payload = o; return this; },
        send(b) { this.payload = b; return this; },
        end() { return this; },
    };
    await handler({ method, query, body, headers: token ? { authorization: 'Bearer ' + token } : {} }, res);
    return res;
}

let failed = 0;
const ok = (cond, label) => { console.log((cond ? '  ✓ ' : '  ✗ ') + label); if (!cond) failed++; };
const quiet = console.error; console.error = () => {};

db.users.tokA = { id: 'user-a' };      // bought the adult course, finished it
db.users.tokB = { id: 'user-b' };      // bought it, one lesson short
db.users.tokC = { id: 'user-c' };      // finished the lessons, never bought
db.users.tokK = { id: 'user-k' };      // bought the junior kids track, finished it
db.entitlements.push({ user_id: 'user-a', product: 'self_paced', status: 'active' });
db.entitlements.push({ user_id: 'user-b', product: 'self_paced', status: 'active' });
db.entitlements.push({ user_id: 'user-k', product: 'kids-junior', status: 'active' });
done('user-a', [...adultRequired, adultTracks[2]]);
done('user-b', [...adultRequired.slice(1), adultTracks[0]]);
done('user-c', [...adultRequired, adultTracks[0]]);
done('user-k', junior);

const adult = 'ai-for-grown-ups';
let r;

r = await call('GET', null, { query: { course: adult } });
ok(r.statusCode === 401, 'no sign-in: refused');

r = await call('GET', 'tokA', { query: { course: 'made-up' } });
ok(r.statusCode === 400, 'unknown course: refused');

r = await call('GET', 'tokA', { query: { course: adult } });
ok(r.payload.eligible === true && r.payload.completed === r.payload.total && r.payload.total === adultRequired.length + 1,
    `finished adult learner is eligible (${r.payload.completed} of ${r.payload.total})`);
ok(r.payload.certificate === null, 'no certificate exists before the first download');

r = await call('POST', 'tokA', { body: { course: adult, name: '  Margaret   Hartley ' } });
ok(r.statusCode === 200 && Buffer.isBuffer(r.payload) && r.payload.subarray(0, 5).toString() === '%PDF-', 'download returns a real PDF');
const first = db.certs[0];
ok(/^C4TO-AG-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(first.certificate_no), 'number has the right shape: ' + first.certificate_no);
ok(first.holder_name === 'Margaret Hartley', 'name is tidied before it is stored');
ok(first.completed_on === '2027-01-05', 'dated from the last lesson finished, in Sydney time: ' + first.completed_on);

r = await call('POST', 'tokA', { body: { course: adult, name: 'Margaret Hartley-Jones' } });
ok(r.statusCode === 200 && db.certs.length === 1 && db.certs[0].certificate_no === first.certificate_no,
    'second download keeps the same number');
ok(db.certs[0].holder_name === 'Margaret Hartley-Jones', 'a corrected name replaces the old one');

r = await call('POST', 'tokA', { body: { course: adult, name: ' ' } });
ok(r.statusCode === 400, 'blank name: refused');

r = await call('POST', 'tokB', { body: { course: adult, name: 'Bill Short' } });
ok(r.statusCode === 403 && /completed \d+ of \d+/.test(r.payload.error), 'one lesson short: refused, told how many are done');

r = await call('POST', 'tokC', { body: { course: adult, name: 'Cara Free' } });
ok(r.statusCode === 403, 'finished but never bought: refused');

r = await call('POST', 'tokK', { body: { course: adult, name: 'Kid Parent' } });
ok(r.statusCode === 403, 'kids purchase does not unlock the adult certificate');

r = await call('POST', 'tokA', { body: { course: 'junior-ai-navigators', name: 'Margaret Hartley' } });
ok(r.statusCode === 403, 'adult purchase does not unlock a kids certificate');

r = await call('POST', 'tokK', { body: { course: 'junior-ai-navigators', name: 'Zoë' } });
ok(r.statusCode === 200 && db.certs.some(c => /^C4TO-JN-/.test(c.certificate_no)), 'finished junior track: certificate issued');

r = await call('POST', 'tokK', { body: { course: 'senior-ai-pilots', name: 'Zoë' } });
ok(r.statusCode === 403, 'junior purchase does not unlock the senior certificate');

ok(db.certs.length === 2, 'exactly two certificates were ever written');

console.error = quiet;
if (failed) { console.error(`\n✗ ${failed} certificate check(s) failed`); process.exit(1); }
console.log('\n✓ certificate rules hold');
