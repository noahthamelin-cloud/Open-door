// Records what a lead did on the result page (tapped call, text, evaluation, a listing; furthest section seen).
// Env: SITE_SLUG. Only known events, only for a lead that already exists.
const { getStore, connectLambda } = require("@netlify/blobs");
const EVENTS = new Set(["book_click", "eval_click", "call_click", "text_click", "email_click", "listing_click", "search_click", "sale_click", "price_click", "guide_click", "dm_click", "reviews_click", "seen2", "interest"]);
const res = (c, b) => ({ statusCode: c, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(b) });
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return res(405, { error: "POST only" });
  connectLambda(event);
  let p; try { p = JSON.parse(event.body || "{}"); } catch (e) { return res(400, { error: "Bad JSON" }); }
  const SLUG = process.env.SITE_SLUG || "saarah-hanney-kampos";
  if (p.coach && p.coach !== SLUG) return res(403, { error: "Wrong site" });
  const id = String(p.id || ""), ev = String(p.ev || "");
  if (!/^[\w-]{10,60}$/.test(id) || !EVENTS.has(ev)) return res(400, { error: "Bad request" });
  try {
    const store = getStore("leads");
    const row = await store.get(id, { type: "json" });
    if (!row) return res(404, { error: "No such lead" });
    // Homes and searches they asked about. Sent with every mark and merged here, so nothing is lost if two saves overlap.
    let added = false;
    if (row.agent !== "signed") for (const w of Array.isArray(p.want) ? p.want.slice(0, 20) : []) {
      const k = String((w && w.k) || ""); if (!/^[A-Za-z0-9_-]{2,60}$/.test(k)) continue;
      row.interest = row.interest || []; if (row.interest.length >= 20 || row.interest.some(x => x.k === k)) continue;
      const n = Math.round(Number(w.p) || 0), it = { k, t: String(w.t || "").replace(/[<>]/g, "").slice(0, 120), at: new Date().toISOString() };
      if (k.startsWith("h-")) { it.home = true; if (n > 0 && n < 1e8) it.price = n; } row.interest.push(it); added = true;
    }
    if (ev === "interest") { if (added) await store.setJSON(id, row); return res(200, { ok: true }); }
    if (ev === "seen2") {
      const i = Math.max(0, Math.min(30, parseInt(p.i, 10) || 0));
      if (i && (!row.furthest || i > row.furthest.i)) { row.furthest = { i, at: new Date().toISOString() }; added = true; }
      if (added) await store.setJSON(id, row);
      return res(200, { ok: true });
    }
    row.events = row.events || {};
    let dirty = added;
    if (!row.events[ev]) { row.events[ev] = new Date().toISOString(); dirty = true; }
    const k = String(p.k || ""), keep = { listing_click: "homes", sale_click: "sales", search_click: "guides", price_click: "prices" }[ev];
    if (keep && /^[a-z0-9-]{2,40}$/.test(k)) { row[keep] = row[keep] || []; if (!row[keep].includes(k) && row[keep].length < 12) { row[keep].push(k); dirty = true; } }
    if (dirty) await store.setJSON(id, row);
    return res(200, { ok: true });
  } catch (e) { return res(502, { error: "Could not update" }); }
};
