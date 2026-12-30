#!/usr/bin/env node
/**
 * test-free-download.mjs — exercises /api/free-download against a pretend MailerLite.
 *
 * No network and no keys: global fetch is replaced with an in-memory stand-in.
 * What this proves:
 *   - a sign-up lands in the group for that download, created once and reused
 *   - a bad email or an unknown download is refused and adds nobody
 *   - a filled honeypot adds nobody but still looks like a success
 *   - MailerLite being down never costs the visitor their download
 *   - every download has its PDF, its preview image and its page on disk
 *
 *   node tools/test-free-download.mjs
 */
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

process.env.MAILERLITE_API_KEY = 'test-key';
const handler = require('../api/free-download.js');
const { DOWNLOADS } = handler;

let groups = [], subscribers = [], groupCreates = 0, down = false;
globalThis.fetch = async (url, opts = {}) => {
    const u = new URL(url);
    const json = (status, body) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
    if (down) return json(503, { message: 'down' });
    if (u.pathname === '/api/groups' && (opts.method || 'GET') === 'GET') {
        const name = u.searchParams.get('filter[name]');
        return json(200, { data: groups.filter(g => g.name.includes(name)) });
    }
    if (u.pathname === '/api/groups' && opts.method === 'POST') {
        groupCreates++;
        const g = { id: 1000 + groups.length, name: JSON.parse(opts.body).name };
        groups.push(g);
        return json(201, { data: g });
    }
    if (u.pathname === '/api/subscribers' && opts.method === 'POST') {
        subscribers.push(JSON.parse(opts.body));
        return json(200, { data: {} });
    }
    return json(404, {});
};

async function call(body, method = 'POST') {
    const res = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
    await handler({ method, body }, res);
    return res;
}

let passed = 0, failed = 0;
const ok = (cond, label) => { if (cond) passed++; else { failed++; console.error('  ✗ ' + label); } };
const quiet = console.error; // the handler logs on purpose when MailerLite fails

// A normal sign-up
let r = await call({ download: 'first-10-prompts', email: ' Pat@Example.com ', name: 'Pat Smith' });
ok(r.code === 200 && r.body.success && r.body.url === '/assets/downloads/first-10-prompts.pdf', 'sign-up returns the PDF address');
ok(subscribers.length === 1 && subscribers[0].email === 'pat@example.com', 'email is trimmed and lower-cased');
ok(subscribers[0].fields.name === 'Pat', 'only the first name is stored');
ok(groups.length === 1 && groups[0].name === 'C4TO Download: The First 10 Prompts', 'group is created by name');
ok(String(subscribers[0].groups[0]) === String(groups[0].id), 'subscriber goes into that group');
ok(!('status' in subscribers[0]), 'an unsubscribed person is not forced back to active');

// Second sign-up for the same download reuses the group
r = await call({ download: 'first-10-prompts', email: 'sam@example.com' });
ok(groupCreates === 1, 'the group is created once and reused');
ok(!('name' in subscribers[1].fields), 'no name sent when none given');

// A different download gets its own group
r = await call({ download: 'ai-scam-checklist', email: 'lee@example.com' });
ok(groups.length === 2 && r.body.url === '/assets/downloads/ai-scam-checklist.pdf', 'each download has its own group');

// Refusals
const before = subscribers.length;
r = await call({ download: 'first-10-prompts', email: 'not-an-email' });
ok(r.code === 400, 'bad email is refused');
r = await call({ download: 'first-10-prompts', email: '' });
ok(r.code === 400, 'empty email is refused');
r = await call({ download: 'nope', email: 'a@example.com' });
ok(r.code === 404, 'unknown download is refused');
r = await call({ download: '__proto__', email: 'a@example.com' });
ok(r.code === 404, 'prototype key is not a download');
r = await call({ download: 'first-10-prompts', email: 'a@example.com' }, 'GET');
ok(r.code === 405, 'GET is refused');
r = await call({ download: 'first-10-prompts', email: 'bot@example.com', website: 'http://spam' });
ok(r.code === 200 && r.body.success, 'honeypot still looks like a success');
ok(subscribers.length === before, 'refusals and the honeypot add nobody');

// MailerLite down: the visitor still gets the file
down = true; console.error = () => {};
r = await call({ download: 'prompt-formula-card', email: 'kim@example.com' });
console.error = quiet; down = false;
ok(r.code === 200 && r.body.url === '/assets/downloads/prompt-formula-card.pdf', 'MailerLite down still returns the PDF');

// No API key: same
delete process.env.MAILERLITE_API_KEY; console.error = () => {};
r = await call({ download: 'ai-tool-chooser', email: 'jo@example.com' });
console.error = quiet; process.env.MAILERLITE_API_KEY = 'test-key';
ok(r.code === 200 && r.body.url === '/assets/downloads/ai-tool-chooser.pdf', 'missing key still returns the PDF');

// Files on disk, and the pages agree with the endpoint
for (const [key, d] of Object.entries(DOWNLOADS)) {
    const pdf = join(ROOT, d.url);
    ok(existsSync(pdf) && readFileSync(pdf).subarray(0, 5).toString() === '%PDF-', `${key}: PDF exists`);
    ok(existsSync(join(ROOT, 'assets/downloads', key + '.jpg')), `${key}: preview image exists`);
    const page = join(ROOT, 'free', key, 'index.html');
    ok(existsSync(page), `${key}: page exists`);
    if (existsSync(page)) {
        const html = readFileSync(page, 'utf8');
        ok(html.includes(`var KEY = '${key}'`), `${key}: page posts the right key`);
        ok(html.includes(`href="${d.url}"`), `${key}: page links the right PDF`);
        ok(html.includes('not an accredited qualification'), `${key}: certificate wording carries the disclaimer`);
    }
}

console.log(`${failed ? '✗' : '✓'} free downloads: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
