// Saves a finished Open Door quiz to this site's Netlify Blobs store (XPLR Realtor Home Match engine).
// Env: SITE_SLUG (must match SHK.site in data.js, "saarah-hanney-kampos"). First name required, plus a mobile number or an email, plus consent.
const { getStore, connectLambda } = require("@netlify/blobs");
const crypto = require("crypto");
const json = (status, body) => ({ statusCode: status, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const cut = (v, n) => (v == null ? null : String(v).trim().slice(0, n));
const REACH = ["text", "call", "email"], WHEN = ["w3", "w6", "w12", "wx"], FROM = ["calgary", "alberta", "canada", "abroad"], MORT = ["yes", "soon", "no", "cash"], AGENT = ["no", "talked", "signed"];

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });
  connectLambda(event);
  const SLUG = process.env.SITE_SLUG || "saarah-hanney-kampos";
  let p; try { p = JSON.parse(event.body || "{}"); } catch (e) { return json(400, { error: "Bad JSON" }); }
  if (p.coach !== SLUG) return json(403, { error: "Wrong site" });
  const L = p.lead || {};
  if (!L.name || !String(L.name).trim()) return json(400, { error: "Name is required" });
  if (!L.phone && !L.email) return json(400, { error: "A mobile number or email is required" });
  if (L.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(L.email).trim())) return json(400, { error: "That email doesn't look right" });
  if (L.phone && String(L.phone).replace(/\D/g, "").length < 10) return json(400, { error: "That number looks short" });
  if (!L.consent) return json(400, { error: "Consent is required" });

  const created_at = new Date().toISOString();
  const id = `${created_at.replace(/[-:.TZ]/g, "")}-${crypto.randomUUID().slice(0, 8)}`;
  const row = {
    id, created_at, site: SLUG,
    path: ["buy", "sell", "both"].includes(p.path) ? p.path : "buy",
    lang: p.lang === "fr" ? "fr" : "en",
    name: cut(L.name, 120), phone: cut(L.phone, 40) || null, email: L.email ? cut(L.email, 160).toLowerCase() : null,
    reach: REACH.includes(L.reach) ? L.reach : null,
    when: WHEN.includes(L.when) ? L.when : null,
    from: FROM.includes(L.from) ? L.from : null,
    mort: MORT.includes(L.mort) ? L.mort : null,
    agent: AGENT.includes(L.agent) ? L.agent : null,
    consent: true,
    answers: Array.isArray(p.answers) ? p.answers.slice(0, 30).map(a => ({ id: cut(a.id, 30), q: cut(a.q, 160), a: cut(a.a, 300) })) : [],
    picks: p.picks && typeof p.picks === "object" ? p.picks : {},
    result: p.result && typeof p.result === "object" ? p.result : {},
    tags: Array.isArray(p.tags) ? p.tags.slice(0, 8).map(t => cut(t, 20)) : [],
    source: p.meta && p.meta.src ? cut(p.meta.src, 60) : null,
    meta: p.meta || {},
    events: {}
  };
  try { await getStore("leads").setJSON(id, row); }
  catch (e) { return json(502, { error: "Could not save the lead", detail: String(e.message || e) }); }
  return json(200, { ok: true, id });
};
