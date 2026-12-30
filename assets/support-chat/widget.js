/**
 * The question box on every public page: a button, and a panel that opens from it.
 * Talks to the site's own /api/support-chat and nowhere else. Nothing is stored:
 * the conversation lives in the open page and is gone when it closes.
 *
 * It draws itself inside a shadow root, so the page's styles cannot break it and
 * it cannot touch the page's. The same file runs on AUUSI, Cleared For Takeoff
 * and Tadavite; colours and words come from the site.
 */
export function mountSupportChat(site) {
  if (typeof document === "undefined" || document.querySelector("support-chat")) return null;
  const c = site.colours;
  const host = document.createElement("support-chat");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
:host{all:initial}
*{box-sizing:border-box;font-family:${site.font}}
.open{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));z-index:55;display:inline-flex;align-items:center;gap:9px;min-height:48px;padding:0 19px 0 15px;border:${c.buttonBorder || "0"};border-radius:999px;background:${c.button};color:${c.onButton};font-size:15.5px;font-weight:700;cursor:pointer;box-shadow:0 10px 28px -8px rgba(0,0,0,.5)}
.open svg{width:20px;height:20px;flex:none}
[hidden]{display:none!important}
.panel{position:fixed;right:16px;bottom:16px;z-index:2147483000;width:min(400px,calc(100vw - 32px));height:min(620px,calc(100vh - 32px));height:min(620px,calc(100dvh - 32px));display:flex;flex-direction:column;overflow:hidden;background:${c.panel};color:${c.text};border:1px solid ${c.line};border-radius:18px;box-shadow:0 30px 80px -20px rgba(0,0,0,.6);font-size:16px;line-height:1.5}
header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 12px 14px 18px;background:${c.bar};color:${c.onBar};border-bottom:1px solid ${c.line}}
header b{display:block;font-size:17px}
header small{display:block;font-size:13.5px;opacity:.86}
.x{width:44px;height:44px;border:0;border-radius:12px;background:transparent;color:inherit;font-size:26px;line-height:1;cursor:pointer}
.log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
.m{max-width:90%;padding:10px 14px;border-radius:15px;white-space:pre-wrap;overflow-wrap:anywhere}
.you{align-self:flex-end;background:${c.button};color:${c.onButton};border-bottom-right-radius:5px}
.bot{align-self:flex-start;background:${c.bubble};border:1px solid ${c.line};border-bottom-left-radius:5px}
.bot a{color:${c.link};font-weight:600}
.about{display:block;margin-bottom:4px;font-size:13.5px;font-weight:700;color:${c.soft}}
.page{display:inline-block;margin-top:8px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chips button{padding:9px 14px;min-height:40px;border:1px solid ${c.chip};border-radius:999px;background:transparent;color:${c.text};font-size:15px;line-height:1.3;text-align:left;cursor:pointer}
.chips button:hover{background:${c.bubble}}
form{display:flex;gap:8px;padding:12px 12px 6px;background:${c.panel};border-top:1px solid ${c.line}}
input{flex:1;min-width:0;height:46px;padding:0 14px;border:1px solid ${c.chip};border-radius:12px;background:${c.field};color:${c.text};font-size:16px}
input::placeholder{color:${c.soft};opacity:1}
form button{height:46px;padding:0 17px;border:0;border-radius:12px;background:${c.button};color:${c.onButton};font-size:15.5px;font-weight:700;cursor:pointer}
form button:disabled{opacity:.55;cursor:default}
.foot{padding:2px 16px 12px;font-size:13px;line-height:1.4;color:${c.soft};background:${c.panel}}
.foot a{color:${c.link}}
button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid ${c.focus};outline-offset:2px}
.wait::after{content:"…"}
@media(max-width:520px){.panel{left:0;right:0;bottom:0;width:auto;height:100vh;height:100dvh;border:0;border-radius:0}.foot{padding-bottom:calc(12px + env(safe-area-inset-bottom))}}
@media print{:host{display:none}}
</style>
<button class="open" type="button" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4z"/></svg>Ask a question</button>
<section class="panel" role="dialog" aria-label="Ask a question" hidden>
<header><div><b></b><small>Automatic answers, not a person</small></div><button class="x" type="button" aria-label="Close">&times;</button></header>
<div class="log" role="log" aria-live="polite" tabindex="0" aria-label="Conversation"></div>
<form><input maxlength="600" autocomplete="off" placeholder="Type your question" aria-label="Your question"><button type="submit">Send</button></form>
<div class="foot">Please leave out personal details. We don’t save this chat. Prefer a person? <a></a></div>
</section>`;
  const $ = (s) => root.querySelector(s);
  const [button, panel, log, form, input, send] = [$(".open"), $(".panel"), $(".log"), $("form"), $("input"), $("form button")];
  $("header b").textContent = site.title;
  const mail = $(".foot a");
  mail.textContent = site.email;
  mail.href = `mailto:${site.email}`;

  const turns = [];
  let busy = false;

  // Text only, never HTML from the server. Page paths, this site's addresses and the email become links.
  const LINK = /(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\w/])\/[a-z][\w/#?=-]*)/gi;
  function fill(el, text) {
    let at = 0;
    for (const m of text.matchAll(LINK)) {
      const tail = (m[0].match(/[.,;:!?]+$/) || [""])[0];
      const url = m[0].slice(0, m[0].length - tail.length);
      const mailTo = url.includes("@");
      if (!mailTo && !url.startsWith("/") && new URL(url).host !== location.host) continue;
      el.append(text.slice(at, m.index));
      const a = document.createElement("a");
      a.textContent = url;
      a.href = mailTo ? `mailto:${url}` : url;
      el.append(a, tail);
      at = m.index + m[0].length;
    }
    el.append(text.slice(at));
  }
  function bubble(who, text, link, about) {
    const d = document.createElement("div");
    d.className = `m ${who}`;
    // Which question this answers, so a near miss is easy to spot.
    if (about) { const h = document.createElement("span"); h.className = "about"; h.textContent = about; d.append(h); }
    if (who === "bot") fill(d, text); else d.textContent = text;
    if (link && !text.includes(link.href)) {
      const a = document.createElement("a");
      a.className = "page"; a.href = link.href; a.textContent = link.label;
      d.append(document.createElement("br"), a);
    }
    log.append(d);
    return d;
  }
  function chips(list) {
    root.querySelectorAll(".chips").forEach((n) => n.remove());
    if (!list || !list.length) return;
    const row = document.createElement("div");
    row.className = "chips";
    for (const q of list) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = q;
      b.addEventListener("click", () => ask(q));
      row.append(b);
    }
    log.append(row);
  }
  const down = () => { log.scrollTop = log.scrollHeight; };

  async function ask(text) {
    const q = String(text).trim();
    if (!q || busy) return;
    busy = true; send.disabled = true; input.value = "";
    chips(null);
    bubble("you", q);
    turns.push({ role: "user", content: q });
    const wait = bubble("bot", "Looking that up"); wait.classList.add("wait"); down();
    let r = null;
    try {
      const res = await fetch("/api/support-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: turns.slice(-10) }) });
      r = await res.json();
    } catch { /* offline, or not JSON: the line below covers it */ }
    wait.remove();
    const reply = (r && r.reply) || `I can’t answer just now. Please email ${site.email} and a person will help.`;
    const at = bubble("bot", reply, r && r.link, r && r.about);
    turns.push({ role: "assistant", content: reply });
    chips(r && r.suggest);
    busy = false; send.disabled = false;
    // Show the answer from its first line, not its last.
    log.scrollTop = Math.max(0, at.offsetTop - log.offsetTop - 60);
    if (matchMedia("(min-width:521px)").matches) input.focus();
  }

  function open() {
    panel.hidden = false; button.hidden = true;
    if (!log.childElementCount) { bubble("bot", site.greeting); chips(site.starters); }
    if (matchMedia("(min-width:521px)").matches) input.focus(); else $(".x").focus();
  }
  function close() { panel.hidden = true; button.hidden = false; button.focus(); }
  button.addEventListener("click", open);
  $(".x").addEventListener("click", close);
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { e.stopPropagation(); close(); } });
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });

  document.body.append(host);

  // Anything fixed to the bottom of the screen (a cookie banner, a buy bar) keeps its place; the button sits above it.
  function clear() {
    let top = innerHeight;
    if (site.above) for (const el of document.querySelectorAll(site.above)) {
      const r = el.getBoundingClientRect();
      if (r.height && getComputedStyle(el).position === "fixed" && r.bottom > innerHeight - 40 && r.right > innerWidth - 190) top = Math.min(top, r.top);
    }
    button.style.bottom = top < innerHeight ? `${Math.round(innerHeight - top + 12)}px` : "";
  }
  let watch = null;
  if (site.above) {
    clear();
    addEventListener("resize", clear);
    watch = new MutationObserver(clear);
    watch.observe(document.body, { childList: true, subtree: true });
  }
  return { remove() { if (watch) watch.disconnect(); removeEventListener("resize", clear); host.remove(); } };
}
