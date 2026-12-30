/**
 * POST /api/support-chat: one question in, one answer out.
 *
 * Answers come from this site's own published text (api/_lib/support-chat/topics.mjs)
 * and cost nothing to run. AI answers are off unless BOTH of these are set in
 * Vercel, on purpose, because they cost money for every question:
 *   SUPPORT_CHAT_AI=on
 *   ANTHROPIC_API_KEY
 * Nothing a visitor types is stored or logged.
 */
import site from "./_lib/support-chat/topics.mjs";
import { answer, cleanTurns, tooMany } from "./_lib/support-chat/engine.mjs";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); res.status(405).json({ error: "method not allowed" }); return; }

  const origin = req.headers.origin;
  if (origin) {
    let host = "";
    try { host = new URL(origin).host; } catch { /* not an address, so not this site */ }
    if (host !== req.headers.host) { res.status(403).json({ error: "forbidden" }); return; }
  }

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (tooMany(ip)) { res.status(429).json({ reply: `That is a lot of questions in a row. Give it a few minutes, or email ${site.email}.` }); return; }

  let body = null;
  try { body = req.body; } catch { /* Vercel throws here on broken JSON */ }
  const turns = cleanTurns(body && body.messages);
  if (!turns) { res.status(400).json({ reply: "Type a question and I will do my best." }); return; }

  const { reply, about, link, suggest } = await answer(site, turns, {
    env: process.env,
    client: async () => new (await import("@anthropic-ai/sdk")).default({ timeout: 20_000, maxRetries: 1 }),
    log: (why) => console.warn("support-chat: AI reply not used:", why),
  });
  res.status(200).json({ reply, about, link, suggest });
}
