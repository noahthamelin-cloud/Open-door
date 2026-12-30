// Admin API. Checks the PIN, then lists leads or updates one.
// Env: ADMIN_PIN, SITE_SLUG. Actions: followed (on, via), sent (n, on, via), booked / client / closed / lost (on), deal (price), note (text), delete.
const { getStore, connectLambda } = require("@netlify/blobs");
const json = (status, body) => ({ statusCode: status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(body) });
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });
  connectLambda(event);
  const { ADMIN_PIN } = process.env;
  if (!ADMIN_PIN) return json(500, { error: "Admin is not configured. Set ADMIN_PIN." });
  let p; try { p = JSON.parse(event.body || "{}"); } catch (e) { return json(400, { error: "Bad JSON" }); }
  if (String(p.pin || "").trim() !== String(ADMIN_PIN)) { await new Promise(r => setTimeout(r, 600)); return json(401, { error: "That PIN isn't right." }); }
  const store = getStore("leads");
  if (p.action) {
    const id = String(p.id || ""); if (!/^[\w-]{10,60}$/.test(id)) return json(400, { error: "Bad lead id" });
    try {
      const row = await store.get(id, { type: "json" }); if (!row) return json(404, { error: "That lead is gone." });
      const now = new Date().toISOString();
      if (p.action === "delete") { await store.delete(id); return json(200, { deleted: id }); }
      const flag = (k) => { if (p.on) row[k] = row[k] || now; else delete row[k]; };
      if (p.action === "followed") {
        const VIA = ["text", "email", "call", "dm"];
        flag("followed_at");
        if (p.on && Array.isArray(p.via)) row.followed_via = p.via.filter(v => VIA.includes(v)); else if (!p.on) delete row.followed_via;
      } else if (p.action === "sent") {                                     // ticked the first message as sent
        const n = String(p.n); if (n !== "1") return json(400, { error: "Bad message number" });
        row.sent = row.sent || {}; if (p.on) row.sent[n] = row.sent[n] || now; else delete row.sent[n];
        if (p.on) { row.followed_at = row.followed_at || now; if (["text", "email"].includes(p.via)) row.followed_via = [...new Set((row.followed_via || []).concat(p.via))]; }
      } else if (["booked", "client", "closed", "lost"].includes(p.action)) flag(p.action + "_at");
      else if (p.action === "deal") { const n = Math.round(Number(p.price) || 0); if (n > 0 && n < 1e8) row.deal_price = n; else delete row.deal_price; }
      else if (p.action === "note") { row.note = String(p.text || "").slice(0, 2000); }
      else return json(400, { error: "Unknown action" });
      await store.setJSON(id, row); return json(200, { lead: row });
    } catch (e) { return json(502, { error: "Could not update the lead", detail: String(e.message || e) }); }
  }
  try {
    const { blobs } = await store.list();
    const keys = blobs.map(b => b.key).sort().reverse().slice(0, 2000);
    const leads = (await Promise.all(keys.map(k => store.get(k, { type: "json" }).catch(() => null)))).filter(Boolean);
    return json(200, { leads });
  } catch (e) { return json(502, { error: "Could not read the leads store", detail: String(e.message || e) }); }
};
