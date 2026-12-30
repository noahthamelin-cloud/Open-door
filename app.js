/* Saarah Hanney-Kampos · The Open Door (XPLR Realtor Home Match engine, bilingual)
   Screens: intro, questions, contact, result. State sits in sessionStorage so a refresh keeps the place.
   Posts to /.netlify/functions/submit and /mark (fails silently offline). window.__shk.set(state) is for the preview tab bar only. */
(function () {
  "use strict";
  const D = window.SHK, A = D.agent, root = document.getElementById("root");
  const T = window.XPLRTrack ? XPLRTrack.init({ site: D.site, repeat: [] }) : { step() {}, whenSeen() {} };
  const KEY = "shk-state-v1", LKEY = "shk-lang-v1", NB = "\u202f", NS = "\u00a0";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = { get(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const Q = new URLSearchParams(location.search);
  let lang = ["en", "fr"].includes(Q.get("lang")) ? Q.get("lang") : (store.get(LKEY) || ((navigator.language || "").toLowerCase().startsWith("fr") ? "fr" : "en"));
  const fresh = () => ({ screen: "intro", path: null, step: 1, a: {}, lead: { name: "", contact: "", reach: "", when: "", mort: "", agent: "", consent: false }, err: "", val: false, leadId: null, want: [], calc: {} });
  let S = Object.assign(fresh(), store.get(KEY)), busy = false;
  const save = () => { store.set(KEY, S); store.set(LKEY, lang); };

  const frfix = s => String(s).replace(/ ([?!;])/g, NB + "$1").replace(/ :/g, NS + ":").replace(/« /g, "«" + NS).replace(/ »/g, NS + "»").replace(/(\d) (?=\d{3})/g, "$1" + NS).replace(/(\d) (\$|M\$|%|mois|ans)/g, "$1" + NS + "$2");
  const t = o => { if (o == null) return ""; const v = typeof o === "string" ? o : (o[lang] || o.en); return lang === "fr" ? frfix(v) : v; };
  const U = (k, o) => { const s = t(D.ui[k]); return o ? s.replace(/\{(\w+)\}/g, (m, x) => (o[x] != null ? o[x] : "")) : s; };
  const L3 = r => t({ en: r[1], fr: r[2] });
  const md = s => s.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const money = v => { const n = Math.round(v); return lang === "fr" ? n.toLocaleString("fr-CA").replace(/\s/g, NS) + NS + "$" : (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-CA"); };
  const img = k => (window.SHK_IMG && window.SHK_IMG[k]) || "/assets/img/" + D.img[k];
  const pdf = f => (window.SHK_PDF && window.SHK_PDF[f]) || "/guides/" + f;
  const one = id => (S.a[id] || [])[0] || null;
  const BK = () => `<div class="bk"><b>${A.name}</b><i></i><b>${A.broker}</b></div>`;
  const langs = () => `<div class="lang" role="group" aria-label="Language / Langue">${["en", "fr"].map(l => `<button data-lang="${l}" aria-pressed="${l === lang}">${l.toUpperCase()}</button>`).join("")}</div>`;
  const qids = () => ["start"].concat(S.path ? D.paths[S.path] : []);
  const total = () => (S.path ? qids().length : 7);
  const curId = () => qids()[S.step - 1] || "start";
  const getQ = id => (id === "start" ? D.start : D.questions[id]);

  /* ---------- frame ---------- */
  function door(open, photo) {
    return `<div class="door" aria-hidden="true"><div class="arch"><img src="${img(photo)}" alt=""><div class="leaf"><span></span><span></span><em></em></div></div></div>`;
  }
  let lastDeg = 0;
  function render(anim) {
    document.documentElement.lang = lang === "fr" ? "fr-CA" : "en-CA";
    if (S.screen !== "intro" && S.screen !== "q" && !S.path) S.screen = "intro";
    root.className = "s-" + S.screen + (anim ? " anim" : "");
    root.innerHTML = `<header class="top"><div class="in">${BK()}${langs()}</div></header><main>${S.screen === "intro" ? intro() : S.screen === "q" ? question() : S.screen === "gate" ? gate() : result()}</main>`;
    const leaf = root.querySelector(".leaf");
    if (leaf) {
      const deg = S.screen === "gate" ? 88 : Math.round((S.step - 1) / total() * 78) + 6;
      leaf.style.transform = `rotateY(-${lastDeg}deg)`; void leaf.offsetWidth; leaf.style.transform = `rotateY(-${deg}deg)`; lastDeg = deg;
    } else lastDeg = 0;
    if (anim) { window.scrollTo(0, 0); const h = root.querySelector("h1,h2"); if (h && S.screen !== "intro") { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    if (S.screen === "gate" && anim) T.step("gate_view", null, true);
    if (S.screen === "result") after(anim);
    save(); if (window.__pvSync) window.__pvSync(S, lang);
  }

  function intro() {
    return `<section class="intro"><div class="tx"><h1>${U("h1a")} <em>${U("h1b")}</em></h1><p class="lede">${U("lede")}</p><button class="btn" data-begin="1">${U("begin")} <span aria-hidden="true">→</span></button><p class="meta">${U("meta")}</p><img class="logo" src="${img("logo")}" alt="Open Door Real Estate"></div>
      <div class="hero"><div class="arch"><img src="${img("saarah")}" alt="${A.name}"></div></div></section>`;
  }
  function question() {
    const id = curId(), q = getQ(id), sel = S.a[id] || [];
    return `<section class="split">${door(0, "living")}<div class="qbox"><p class="count">${U("qof", { n: S.step, t: total() })}</p><h2>${t(q.q)}</h2>${q.multi ? `<p class="hint">${U("pick2")}</p>` : ""}
      <div class="opts">${q.opts.map(o => `<button class="opt" data-opt="${o[0]}" aria-pressed="${sel.includes(o[0])}">${L3(o)}</button>`).join("")}</div>
      <p class="note">${t(q.note)}</p>
      <div class="nav"><button class="link" data-back="1">← ${U("back")}</button>${q.multi || sel.length ? `<button class="btn sm" data-next="1" ${sel.length ? "" : "disabled"}>${U("next")}</button>` : ""}</div></div></section>`;
  }
  function pick(v) {
    const id = curId(), q = getQ(id);
    if (q.multi) { const s = (S.a[id] || []).slice(), i = s.indexOf(v); if (i >= 0) s.splice(i, 1); else { if (s.length >= q.multi) s.shift(); s.push(v); } S.a[id] = s; render(false); return; }
    S.a[id] = [v];
    if (id === "start") { S.path = v; T.step("path", { k: v, path: v }, true); }
    root.querySelectorAll(".opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.opt === v)));
    busy = true; save(); setTimeout(() => { busy = false; next(); }, 260);
  }
  function next() { T.step("q", { n: S.step }); if (S.step < total()) S.step++; else S.screen = "gate"; render(true); }

  /* ---------- contact ---------- */
  const chips = (key, list) => `<div class="chips" role="group">${list.map(r => `<button class="chip" data-chip="${key}" data-v="${r[0]}" aria-pressed="${S.lead[key] === r[0]}">${L3(r)}</button>`).join("")}</div>`;
  function gate() {
    const L = S.lead, bad = k => (S.err === k ? " bad" : "");
    return `<section class="split g">${door(0, "saarah")}<div class="qbox"><p class="count">${U("g_eye")}</p><h2>${U("g_h")}</h2><p class="sub">${U("g_sub")}</p>
      <div class="two"><label class="fld${bad("e_name")}">${U("f_name")}<input data-f="name" autocomplete="given-name" value="${esc(L.name)}"></label>
      <label class="fld${["e_reach", "e_email", "e_phone"].includes(S.err) ? " bad" : ""}">${U("f_reach")}<input data-f="contact" autocomplete="email" value="${esc(L.contact)}" placeholder="${U("f_reach_ph")}"></label></div>
      <p class="cq">${U("reach_q")}</p>${chips("reach", D.ui.reach)}
      <p class="cq${bad("e_when")}">${U("when_q")}</p>${chips("when", D.ui.when)}
      ${S.path === "sell" ? "" : `<p class="cq${bad("e_mort")}">${U("mort_q")}</p>${chips("mort", D.ui.mort)}`}
      <p class="cq${bad("e_agent")}">${U("agent_q")}</p>${chips("agent", D.ui.agents)}
      <button class="consent${bad("e_consent")}" role="checkbox" aria-checked="${L.consent}" data-consent="1"><span class="bx"></span><span>${U("consent")}</span></button>
      <a class="pl" href="/privacy/${lang === "fr" ? "#fr" : ""}" target="_blank" rel="noopener">${U("privacy")}</a><p class="err" role="alert">${S.err ? U(S.err) : ""}</p>
      <div class="nav"><button class="link" data-back="1">← ${U("back")}</button><button class="btn sm" data-submit="1">${U("show")}</button></div></div></section>`;
  }
  function validate() {
    const L = S.lead, c = (L.contact || "").trim();
    if (!(L.name || "").trim()) return "e_name";
    if (!c) return "e_reach";
    if (c.includes("@")) { if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return "e_email"; } else if (c.replace(/\D/g, "").length < 10) return "e_phone";
    if (!L.when) return "e_when"; if (S.path !== "sell" && !L.mort) return "e_mort"; if (!L.agent) return "e_agent"; if (!L.consent) return "e_consent";
    return "";
  }

  /* ---------- matching: lifestyle 30, weekday zone 25, home type 20, age of home 10, must-haves 15 (nothing about who lives there) ---------- */
  function match() {
    const kind = one("b_kind") || "open", life = one("b_life"), work = one("b_work"), musts = S.a.b_must || [], cap = D.bands[one("b_price")] || Infinity;
    const want = { D: ["D"], S: ["S", "R"], C: ["C"], N: ["D", "S", "R"], open: ["D", "S", "R", "C"] }[kind];
    const fits = (x, ty) => x.types.includes(ty) && D.bench[x.d][ty] <= cap * 1.08;      // drop areas outside the price band
    const best = (x, list) => ["D", "S", "R", "C"].filter(k => list.includes(k)).find(k => fits(x, k)) || null;
    const run = (list, newOnly) => D.areas.map((x, i) => {
      const ty = best(x, list); if (!ty || (newOnly && !["new", "newer"].includes(x.era))) return null;
      if (life === "lake" && x.id === "bonavista" && ty !== "D") return null;             // condos there don't get lake memberships
      let s = 30 * (x.life[0] === life ? 1 : x.life.includes(life) ? .75 : 0);
      if (life === "lake" && x.life.includes("lake")) s += 15;                            // a private lake is a must, not a nice-to-have
      s += 25 * (work ? D.zone[work][x.d] : .5);
      s += 20 * (kind === "open" ? .6 : ty === want[0] ? 1 : .8);
      s += 10 * (kind === "N" || life === "new" ? ({ new: 1, newer: .6, mix: .3, older: 0 })[x.era] : .6);
      s += 15 * (musts.length ? musts.filter(m => x.must.includes(m)).length / musts.length : .5);
      return { id: x.id, ty, s, i };
    }).filter(Boolean).sort((a, b) => b.s - a.s || a.i - b.i);
    let r = run(want, kind === "N"), adj = false;
    if (r.length < 3) { r = run(["D", "S", "R", "C"], false); adj = true; }
    return { picks: r.slice(0, 3).map(x => ({ id: x.id, ty: x.ty })), adj };
  }
  function score() {
    const P = D.score, v = { cond: P.cond.v[one("s_cond")] || 24, papers: P.papers.v[one("s_papers")] || 6, time: P.time.v[S.lead.when] || 12, value: one("s_value") === "vx" ? P.value.v.vx : P.value.v._ };
    return { total: v.cond + v.papers + v.time + v.value, parts: v };
  }
  function moves() {
    const m = [], c = one("s_cond"), p = one("s_papers");
    if (c === "tenant") m.push("tenant"); if (p !== "have") m.push(one("s_kind") === "C" ? "docs" : "rpr"); if (c === "work" || c === "few") m.push("walk");
    m.push("value", "launch", "walk"); return m.filter((x, i) => m.indexOf(x) === i).slice(0, 3);
  }
  function guides() {
    if (S.path !== "buy") return ["equity"];
    const g = [], isNew = one("b_kind") === "N" || one("b_life") === "new", away = one("b_from") !== "calgary";
    if (away) g.push("moving"); if (isNew) g.push("build"); if (!g.length) g.push("roadmap"); return g;
  }
  function checks(m) {
    const areas = m.picks.map(p => p.id), has = a => areas.some(x => a.includes(x)), l = [], L = S.lead;
    if (L.mort === "no" || L.mort === "soon") l.push("lender");
    if (one("b_from") === "canada" || one("b_from") === "abroad") l.push("away");
    if (one("b_kind") === "N" || one("b_life") === "new") l.push("build");
    if (m.picks[0] && m.picks[0].ty === "C") l.push("condo");
    if (has(["bowness", "inglewood", "kensington", "cranston"])) l.push("flood");
    if (has(["auburn", "chaparral", "bonavista", "cranston", "legacy", "tuscany", "silverado", "mckenzie", "panorama", "seton", "hotchkiss", "rangeview", "alpine"])) l.push("fee");
    if (has(["bowness", "brentwood", "bonavista", "shawnessy"])) l.push("old");
    if (["p1", "p2"].includes(one("b_price"))) l.push("fthb");
    return l.slice(0, 4);
  }
  function tags() {
    // Hot = soon and able to act. Someone signed with another realtor is never tagged hot.
    const L = S.lead, w = L.when, ok = ["yes", "cash"].includes(L.mort), f = one("b_from");
    const heat = S.path === "sell" ? (w === "w3" ? "Hot" : w === "w6" ? "Warm" : "Nurture") : ((w === "w3" && L.mort !== "no") || (w === "w6" && ok)) ? "Hot" : ["w3", "w6"].includes(w) ? "Warm" : "Nurture";
    const o = [L.agent === "signed" ? "Has an agent" : heat];
    o.push(S.path === "sell" ? "Seller" : S.path === "buy" ? "Buyer" : "Double");
    if (S.path !== "sell" && L.mort === "no") o.push("Needs lender");
    if (one("b_kind") === "N" || one("b_life") === "new") o.push("New build");
    if (f && f !== "calgary") o.push("Relocator"); if (lang === "fr") o.push("FR"); return o;
  }
  function build() {
    const r = { path: S.path, tags: tags(), guides: guides() };
    if (S.path !== "sell") { const m = match(); r.areas = m.picks.map(p => p.id); r.types = m.picks.map(p => p.ty); r.adj = m.adj; }
    if (S.path === "sell") { r.score = score().total; r.moves = moves(); }
    if (S.path === "both") r.plan = one("x_worry"); return r;
  }

  /* ---------- saving ---------- */
  function payload() {
    const L = S.lead, c = String(L.contact || "").trim(), mail = c.includes("@");
    return { coach: D.site, path: S.path, lang, picks: S.a, result: S.result, tags: S.result.tags,
      lead: { name: L.name.trim(), phone: mail ? "" : c, email: mail ? c : "", reach: L.reach || (mail ? "email" : ""), when: L.when, mort: L.mort, from: one("b_from"), agent: L.agent, lang, consent: !!L.consent },
      answers: qids().map(id => { const q = getQ(id), v = S.a[id] || []; return { id, q: q.q.en, a: v.map(x => (q.opts.find(o => o[0] === x) || [x, x])[1]).join(", ") }; }).filter(x => x.a),
      meta: { src: Q.get("utm_source") || Q.get("src") || "", cmp: Q.get("utm_campaign") || "", ua: navigator.userAgent.slice(0, 140) } };
  }
  const post = (fn, b, keep) => fetch("/.netlify/functions/" + fn, { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: !!keep, body: JSON.stringify(b) });
  /* Email alert through Netlify Forms. Does nothing until form detection is on in Netlify (see README). */
  function alertMail(x) {
    if (!/^https?:$/.test(location.protocol)) return;
    const p = payload(), v = Object.assign({ "form-name": "new-lead", subject: `${p.tags[0]} lead: ${p.lead.name} (${{ buy: "buying", sell: "selling", both: "selling and buying" }[p.path]})`, name: p.lead.name, contact: p.lead.phone || p.lead.email, tags: p.tags.join(", "), wants_to_move: ((D.ui.when.find(x => x[0] === p.lead.when) || [])[1]) || "", note: p.lead.agent === "signed" ? "Signed with another realtor. Do not reach out." : "", admin: location.origin + "/admin" }, x || {});
    fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(v).toString() }).catch(() => {});
  }
  function send() { try { post("submit", payload()).then(r => r.json()).then(j => { if (j && j.id) { S.leadId = j.id; save(); alertMail(); if (S.val) mark("eval_click"); if (S.want.length) sendWant(); } }).catch(() => {}); } catch (e) {} }
  /* Marks go one at a time, and each carries every home they asked about, so a slow save can never drop one. */
  let line = Promise.resolve();
  function push(b) { if (!S.leadId) return; const m = Object.assign({ coach: D.site, id: S.leadId, want: S.want }, b); line = line.then(() => post("mark", m, true)).catch(() => {}); }
  function mark(ev, k) { T.step(ev, k ? { k } : null, true); push({ ev, k: k || "" }); }
  const wants = k => S.want.some(w => w.k === k), sendWant = () => push({ ev: "interest" });
  /* "I'm interested" on a home (h:1), or "send me homes" for an area or a price range. Saved on the lead, with an email alert. */
  function want(k, label, price) {
    if (wants(k) || S.lead.agent === "signed") return;
    const home = k.startsWith("h-"), same = S.want.filter(w => !!w.h === home).length;
    S.want.push(home ? { k, t: label, p: price, h: 1 } : { k, t: label }); save(); T.step("interest", { k }, true); if (!S.leadId) return;
    sendWant(); const n = S.lead.name.trim();
    if (same < (home ? 3 : 1)) alertMail(home ? { subject: `${n} is interested in ${label}`, note: `Wants to see ${label}, ${money(price)}` } : { subject: `${n} asked you to send homes`, note: `Wants homes: ${label}` });
  }

  /* ---------- result ---------- */
  const ask = (k, en, label, cls) => `<button class="${cls || "ask"}" data-want="${k}" data-l="${esc(en)}" aria-pressed="${wants(k)}">${wants(k) ? U("w_ok") : label}</button>`;
  const sec = (title, inner, cls) => `<section class="sec ${cls || ""}"><h2>${title}</h2><div class="bd">${inner}</div></section>`;
  const a = (href, label, ev, k, cls) => `<a class="${cls || "lk"}" href="${esc(href)}" target="_blank" rel="noopener" data-mk="${ev}"${k ? ` data-k="${k}"` : ""}>${label}</a>`;
  const area = id => D.areas.find(x => x.id === id);
  const bandLabel = () => L3(D.questions.b_price.opts.find(o => o[0] === one("b_price")) || ["", "", ""]).replace(/^(Up|Jusqu|Over|Plus)/, m => m.toLowerCase());
  function acard(p, i) {
    const x = area(p.id), why = [], life = one("b_life"), work = one("b_work"), y = D.why;
    if (x.life.includes(life)) why.push(t(y.life[life])); (S.a.b_must || []).forEach(m => { if (x.must.includes(m)) why.push(t(y.must[m])); });
    if (work && work !== "home" && D.zone[work][x.d] >= .9) why.push(t(y.zone[work]));
    const nm = esc(lang === "fr" ? x.name.replace(" and ", " et ") : x.name), short = esc(x.q === "Hillhurst" ? "Hillhurst" : x.q);
    return `<article class="acard"><p class="no" aria-hidden="true">${i + 1}</p><h3>${nm}</h3><p>${t(x.char)}</p>${why.length ? `<ul class="why" aria-label="${U("a_fit")}">${why.map(w => `<li>${w}</li>`).join("")}</ul>` : ""}
      <p class="catch"><b>${U("a_catch")}${lang === "fr" ? NS : ""}:</b> ${t(x.catch)}</p>${x.bench ? `<p class="fine">${U("a_bench", { type: t(D.types[p.ty]), dist: t(D.dist[x.d]), price: money(D.bench[x.d][p.ty]), name: nm })}</p>` : ""}
      <div class="ab">${S.lead.agent === "signed" ? "" : ask(x.id, x.name, U("a_homes", { name: short }), "btn line")}${a(A.site + "/" + x.slug, U("a_read", { name: nm }), "search_click", x.id)}</div></article>`;
  }
  function areasSec(m) {
    let adj = "";
    if (m.adj) { const k = one("b_kind"), got = [...new Set(m.picks.map(p => p.ty))].map(z => t(D.types[z]).replace(/^(a|un|une) /, w => w)).join(lang === "fr" ? " ou " : " or "); adj = `<p class="adj">${U("a_adj", { band: bandLabel(), want: t(D.types[k === "S" ? "R" : k === "open" ? "D" : k]), got })}</p>`; }
    return sec(U("a_t"), adj + `<div class="acards">${m.picks.map(acard).join("")}</div>`, "wide");
  }
  function homes(m) {
    const cap = D.bands[one("b_price")] || Infinity, ids = m.picks.map(p => p.id), dists = m.picks.map(p => area(p.id).d), tys = m.picks.map(p => p.ty);
    const src = window.SHK_SAMPLE ? window.SHK_SAMPLE(m, cap, D) : D.listings;                 // samples exist in the preview only
    // under the top price, right kind of home; her own first, then the exact areas, then the same part of the city
    const l = src.filter(h => h.price <= cap && tys.includes(h.type) && (ids.includes(h.area) || dists.includes((area(h.area) || {}).d || h.d)))
      .map(h => ({ h, s: (h.by === A.name ? 4 : 0) + (ids.includes(h.area) ? 2 : 0) + h.price / 1e8 })).sort((p, q) => q.s - p.s).slice(0, 3).map(x => x.h);
    shown = l;
    const no = S.lead.agent === "signed", isNew = one("b_kind") === "N" || one("b_life") === "new";
    const cards = l.map(h => `<button class="lcard" data-home="${esc(h.id)}"><span class="ph"><img src="${esc(pics(h)[0])}" alt="" loading="lazy">${wants("h-" + h.id) ? `<i class="y">✓ ${U("l_mark")}</i>` : h.by === A.name ? `<i>${U("l_mine")}</i>` : h.sample ? `<i>${U("l_sample")}</i>` : ""}</span><span class="tx"><b>${money(h.price)}</b><strong>${esc(h.addr)}</strong><span>${facts(h)}</span><small>${U("l_by", { by: esc(h.by), office: esc(h.office) })}</small><em>${U("l_see")}</em></span></button>`).join("");
    const band = bandLabel(), bandEn = (D.questions.b_price.opts.find(o => o[0] === one("b_price")) || ["", ""])[1];
    const asks = no ? `<p>${U("h_signed")}</p>` : `${l.length ? `<p>${U("h_more")}</p>` : ""}<div class="asks">${ask("all", "Anywhere in Calgary, " + bandEn, U("h_all", { band }))}${ask("week", "New homes as they come up", U("h_new"))}${isNew ? ask("new", "Brand new builds", U("h_build")) : ""}</div>`;
    const intro = l.length ? (window.SHK_SAMPLE ? U("h_sample") : U("h_some", { date: t(D.listingsAsOf) })) : no ? "" : U(src.length ? "h_none" : "h_live");
    return sec(U("h_t"), `${intro ? `<p>${intro}</p>` : ""}${l.length ? `<div class="lcards">${cards}</div>` : ""}${asks}`, l.length ? "wide" : "");
  }
  /* one home, opened inside the quiz: photos, price, facts, who listed it, and I'm interested */
  let shown = [];
  const pics = h => (h.imgs && h.imgs.length ? h.imgs : [h.img]).slice(0, 8);
  const facts = h => U("l_fact", { beds: h.beds, baths: String(h.baths).replace(".", lang === "fr" ? "," : "."), sqft: Number(h.sqft).toLocaleString(lang + "-CA") });
  const dlg = document.createElement("dialog"); dlg.className = "home"; document.body.appendChild(dlg);
  function homeView(h) {
    const P = pics(h), k = "h-" + h.id, ar = area(h.area), act = S.lead.agent === "signed" ? `<p class="hs">${U("l_signed")}</p>` : wants(k) ? `<p class="hs" role="status"><b>✓ ${U("l_done")}</b></p><a class="btn line" href="sms:+${A.phoneRaw}?&body=${encodeURIComponent(U("l_sms", { name: S.lead.name.trim(), addr: h.addr }))}" data-mk="text_click">${U("l_text")}</a>` : `<button class="btn dark" data-in="${esc(h.id)}">${U("l_want")}</button>`;
    return `<div class="hb"><span>${BK()}</span><button class="hx" data-x="1" aria-label="${U("l_close")}">×</button></div><div class="hsc"><div class="hp" tabindex="0">${P.map((p, i) => `<figure><img src="${esc(p)}" alt="${U("l_photo", { n: i + 1, of: P.length })}"${i ? ' loading="lazy"' : ""}>${P.length > 1 ? `<figcaption>${i + 1} / ${P.length}</figcaption>` : ""}</figure>`).join("")}</div>
      <div class="ht"><h2 tabindex="-1">${money(h.price)}</h2><p class="hd">${esc(h.addr)}</p><p>${h.type && D.types[h.type] ? t(D.types[h.type]).replace(/^(an?|une?) /, "").replace(/^./, c => c.toUpperCase()) + " · " : ""}${facts(h)}</p>${h.note ? `<p>${t(h.note)}</p>` : ""}${ar ? `<p class="catch"><b>${esc(ar.name)}. ${U("a_catch")}${lang === "fr" ? NS : ""}:</b> ${t(ar.catch)}</p>` : ""}<p class="fine">${U("l_by", { by: esc(h.by), office: esc(h.office) })}${h.mls ? `. MLS® ${esc(h.mls)}` : ""}. ${U("l_note")}</p></div></div><div class="hf">${act}</div>`;
  }
  function openHome(id) { const h = shown.find(x => String(x.id) === id); if (!h) return; mark("listing_click", h.id); dlg.innerHTML = homeView(h); dlg.lang = lang; dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", ""); document.body.style.overflow = "hidden"; const f = dlg.querySelector("h2"); if (f) f.focus({ preventScroll: true }); }
  dlg.addEventListener("close", () => { document.body.style.overflow = ""; });
  dlg.addEventListener("click", e => {
    const l = e.target.closest("a[data-mk]"); if (l) return mark(l.dataset.mk);
    if (e.target === dlg || e.target.closest("[data-x]")) return dlg.close ? dlg.close() : dlg.removeAttribute("open");
    const b = e.target.closest("[data-in]"); if (!b) return; const h = shown.find(x => String(x.id) === b.dataset.in); if (!h) return;
    want("h-" + h.id, h.addr, h.price); dlg.querySelector(".hf").innerHTML = homeView(h).split('<div class="hf">')[1].replace(/<\/div>$/, "");
    const c = root.querySelector(`[data-home="${CSS.escape(String(h.id))}"] .ph`); if (c) { const i = c.querySelector("i") || c.appendChild(document.createElement("i")); i.className = "y"; i.textContent = "✓ " + U("l_mark"); }
  });

  /* calculators */
  const minDown = p => (p >= 1500000 ? p * .2 : p <= 500000 ? p * .05 : 25000 + (p - 500000) * .1);
  const titles = (p, m) => 100 + 5 * Math.ceil(p / 5000) + 5 * Math.ceil(m / 5000);
  const br = (p, b) => { let x = 0, lo = 0; for (const [hi, r] of b) { if (p > lo) x += (Math.min(p, hi) - lo) * r; lo = hi; } return x; };
  const ltt = { on: p => br(p, [[55000, .005], [250000, .01], [400000, .015], [2e6, .02], [Infinity, .025]]), bc: p => br(p, [[200000, .01], [2e6, .02], [3e6, .03], [Infinity, .03]]) }; ltt.to = p => 2 * ltt.on(p);
  const provs = { on: { en: "Ontario", fr: "Ontario" }, to: { en: "Toronto", fr: "Ville de Toronto" }, bc: { en: "British Columbia", fr: "Colombie-Britannique" } };
  function calc(kind) {
    const c = S.calc;
    if (kind === "buy") {
      if (!c.p) Object.assign(c, { p: Math.min(D.mid[one("b_price")] || 560000, 2500000), d: 10, r: 4.5, f: "on" });
      const row = (k, lab, min, max, step) => `<label class="sl"><span>${lab}<output data-o="${k}"></output></span><input type="range" data-c="${k}" min="${min}" max="${max}" step="${step}" value="${c[k]}"></label>`;
      return sec(U("k_buy"), `<p>${U("k_buy_p")}</p><div class="calc"><div class="ci">${row("p", U("k_price"), 150000, 2500000, 5000)}${row("d", U("k_down"), 5, 60, 1)}${row("r", U("k_rate"), 2, 9, .05)}<p class="kmin" data-o="min"></p>
        <label class="sel">${U("k_from")}<select data-c="f">${Object.keys(provs).map(k => `<option value="${k}" ${c.f === k ? "selected" : ""}>${t(provs[k])}</option>`).join("")}</select></label></div>
        <dl class="co"><div class="big"><dt>${U("k_month")}</dt><dd data-o="month"></dd></div><div><dt>${U("k_key")}</dt><dd data-o="key"></dd></div><div><dt>${U("k_titles")}</dt><dd data-o="tit"></dd></div><div data-row="ins"><dt>${U("k_ins")}</dt><dd data-o="ins"></dd></div><div class="sv"><dt data-o="savel"></dt><dd data-o="save"></dd></div></dl></div><p class="fine">${U("k_buy_f")}</p>`, "kc");
    }
    if (!c.s) Object.assign(c, { s: D.mid[one("s_value")] || 560000, o: Math.round((D.mid[one("s_value")] || 560000) * .5 / 5000) * 5000, c1: 7, c2: 3, x: 5000 });
    const num = (k, lab, suf, step) => `<label class="nm">${lab}<span><input type="number" inputmode="decimal" min="0" step="${step}" data-c="${k}" value="${c[k]}"><i>${suf}</i></span></label>`;
    return sec(U("k_sell"), `<p>${U("k_sell_p")}</p><div class="calc"><div class="ci">${num("s", U("k_sale"), "$", 1000)}${num("o", U("k_owe"), "$", 1000)}<div class="two">${num("c1", U("k_c1"), "%", .1)}${num("c2", U("k_c2"), "%", .1)}</div>${num("x", U("k_other"), "$", 100)}</div>
      <dl class="co"><div class="big"><dt>${U("k_net")}</dt><dd data-o="net"></dd></div><div><dt>${U("k_comm")}</dt><dd data-o="com"></dd></div></dl></div><p class="fine">${U("k_sell_f")}</p>`, "kc");
  }
  function recalc() {
    const c = S.calc, o = (k, v) => root.querySelectorAll(`[data-o="${k}"]`).forEach(e => { e.textContent = v; });
    if (root.querySelector('[data-c="p"]')) {
      const min = minDown(c.p), dn = Math.max(c.p * c.d / 100, 0), short = dn < min - 1, down = Math.max(dn, min), pct = down / c.p * 100, base = c.p - down;
      const ins = pct >= 20 ? 0 : base * (pct >= 15 ? .028 : pct >= 10 ? .031 : .04), m = base + ins, i = Math.pow(1 + c.r / 200, 1 / 6) - 1, n = 300, pay = m * i / (1 - Math.pow(1 + i, -n)), tt = titles(c.p, m);
      o("p", money(c.p)); o("d", `${money(down)} (${(Math.round(pct * 10) / 10).toLocaleString(lang + "-CA")}${lang === "fr" ? NS : ""}%)`); o("r", (+c.r).toLocaleString(lang + "-CA", { minimumFractionDigits: 2 }) + (lang === "fr" ? NS : "") + "%");
      o("min", short ? U("k_min", { min: money(min) }) : ""); o("month", money(pay)); o("key", money(down + tt)); o("tit", money(tt)); o("ins", money(ins)); root.querySelector('[data-row="ins"]').hidden = !ins;
      o("savel", U("k_save", { prov: t(provs[c.f]) })); o("save", money(ltt[c.f](c.p)));
    }
    if (root.querySelector('[data-c="s"]')) { const com = (Math.min(c.s, 100000) * c.c1 + Math.max(c.s - 100000, 0) * c.c2) / 100 * 1.05; o("com", money(com)); o("net", money(c.s - c.o - com - c.x)); }
    save();
  }

  const guideSec = r => sec(U("gd_t"), `<div class="gds">${r.guides.map(k => { const g = D.guides[k]; return `<div class="gd"><h3>${g.t}</h3><p>${t(g.p)}</p>${a(pdf(g.f), U("gd_open"), "guide_click", k, "btn sm dark")}</div>`; }).join("")}</div>`);
  const revSec = () => sec(U("rv_t"), `<div class="rvs">${D.reviews[S.path].map(x => `<figure lang="en"><blockquote>“${esc(x)}”</blockquote><figcaption>★★★★★ ${U("rv_l")}</figcaption></figure>`).join("")}</div>${a(A.reviews, U("rv_all"), "reviews_click", "", "lk")}`);
  const checkSec = m => { const c = checks(m); return c.length ? sec(U("c_t"), `<ul class="ck">${c.map(k => `<li>${md(t(D.checks[k]))}</li>`).join("")}</ul>`) : ""; };
  const priceNote = () => { const w = one("s_where"), k = one("s_kind"); return `<p>${D.bench[w] && D.bench[w][k] ? U("p_note", { type: t(D.types[k]), dist: t(D.dist[w]), price: money(D.bench[w][k]) }) : U("p_note0")}</p>`; };
  const smsH = () => `sms:+${A.phoneRaw}?&body=${encodeURIComponent(U("sms", { name: S.lead.name.trim() }))}`;
  function hand() {
    if (S.lead.agent === "signed") return `<section class="hand"><div class="in"><h2>${U("signed_h")}</h2><p>${U("signed_p")}</p></div></section>`;
    const val = S.path !== "buy" ? (S.val ? `<p class="ok">${U("val_ok")}</p>` : `<button class="btn" data-val="1">${U("b_val")}</button>`) : "";
    const b = (h, k, ev, cls) => `<a class="btn ${cls}" href="${h}" data-mk="${ev}" ${/^http/.test(h) ? 'target="_blank" rel="noopener"' : ""}>${U(k)}</a>`;
    return `<section class="hand"><div class="in"><h2>${U("hand_h")}</h2><p>${U("hand_p")}</p><div class="acts">${val}${b(smsH(), "b_text", "text_click", val ? "line lt" : "")}${b("tel:+" + A.phoneRaw, "b_call", "call_click", "line lt")}${b(A.book, "b_book", "book_click", "line lt")}${b(A.dm, "b_dm", "dm_click", "line lt")}</div><p class="ph">${A.phone}</p></div></section>`;
  }
  const foot = () => `<footer class="ft"><div class="in"><div class="lg"><img src="${img("logo")}" alt="Open Door Real Estate"><img src="${img("c21")}" alt="CENTURY 21 Bravo Realty"></div>${BK()}<p>${U("foot")}</p><p>${U("foot2")}</p><button class="link" data-again="1">${U("again")}</button></div></footer>`;

  function result() {
    const r = S.result = build(), P = S.path; let body;
    if (P === "buy") { const m = match(); body = areasSec(m) + homes(m) + calc("buy") + checkSec(m) + guideSec(r) + revSec(); }
    else if (P === "sell") {
      const s = score(), k = Object.keys(D.score);
      body = sec(U("s_t"), `<div class="score"><div class="ring" style="--v:${s.total}" role="img" aria-label="${s.total} ${U("s_of")}"><b>${s.total}</b><span>${U("s_of")}</span></div><div class="bars">${k.map(x => `<div><span>${t(D.score[x].l)}<em>${s.parts[x]}/${D.score[x].max}</em></span><i><u style="width:${s.parts[x] / D.score[x].max * 100}%"></u></i></div>`).join("")}</div></div><p class="fine">${U("s_max")}</p>`)
        + sec(U("m_t"), `<ol class="mv">${r.moves.map(x => `<li><h3>${t(D.moves[x].t)}</h3><p>${t(D.moves[x].p)}</p></li>`).join("")}</ol>`)
        + sec(U("w_t"), `<p class="bigp">${t(D.worry[one("s_worry")] || D.worry.dark)}</p>`) + sec(U("p_t"), priceNote()) + calc("sell") + guideSec(r) + revSec();
    } else { const m = match(), pl = D.plan[one("x_worry")] || D.plan.both; body = sec(U("o_t"), `<h3 class="ph3">${t(pl.t)}</h3><p class="bigp">${t(pl.p)}</p>`) + sec(U("o_cur"), priceNote()) + calc("sell") + areasSec(m) + homes(m) + checkSec(m) + guideSec(r) + revSec(); }
    const signed = S.lead.agent === "signed";
    return `<section class="rhero"><div class="in"><div><h1 class="hi">${U("r_hi")} <em>${esc(S.lead.name.trim())}.</em></h1><p>${U("r_" + P)}</p></div><div class="arch"><img src="${img("dining")}" alt=""></div></div></section><div class="body">${body}</div>${hand()}${foot()}
      ${signed ? "" : `<nav class="stick" aria-label="Contact"><a class="btn sm" href="${smsH()}" data-mk="text_click">${U("b_text")}</a><a class="btn sm line lt" href="${A.book}" target="_blank" rel="noopener" data-mk="book_click">${U("b_book")}</a></nav>`}`;
  }
  let io = null;
  function after(anim) {
    recalc(); if (anim) T.step("results_view", { path: S.path }, true);
    if (io) io.disconnect(); if (!("IntersectionObserver" in window)) return;
    const els = [...root.querySelectorAll(".sec,.hand")], st = root.querySelector(".stick"), seen = {};
    io = new IntersectionObserver(es => es.forEach(e => {
      if (e.target.classList.contains("hand") && st) st.classList.toggle("off", e.isIntersecting);
      if (!e.isIntersecting) return; const i = els.indexOf(e.target) + 1; if (seen[i]) return; seen[i] = 1;
      if (e.target.classList.contains("hand")) T.step("r_handoff", null, true);
      push({ ev: "seen2", i });
    }), { threshold: .12 }); els.forEach(e => io.observe(e));
  }

  /* ---------- events ---------- */
  root.addEventListener("input", e => {
    const d = e.target.dataset;
    if (d.f) { S.lead[d.f] = e.target.value; if (S.err) { S.err = ""; root.querySelector(".err").textContent = ""; root.querySelectorAll(".bad").forEach(x => x.classList.remove("bad")); } save(); }
    if (d.c) { S.calc[d.c] = d.c === "f" ? e.target.value : Math.max(0, parseFloat(e.target.value) || 0); recalc(); }
  });
  root.addEventListener("click", e => {
    const l = e.target.closest("a[data-mk]"); if (l) { mark(l.dataset.mk, l.dataset.k); return; }
    const b = e.target.closest("button"); if (!b || b.disabled || busy) return; const d = b.dataset;
    const keep = () => { const y = window.scrollY; render(false); window.scrollTo(0, y); };
    if (d.lang) { lang = d.lang; keep(); }
    else if (d.begin) { S.screen = "q"; S.step = 1; T.step("start"); const g = Q.get("start"); if (D.paths[g] && !S.path) { S.path = g; S.a.start = [g]; T.step("path", { k: g, path: g }, true); T.step("q", { n: 1 }); S.step = 2; } render(true); }
    else if (d.opt) pick(d.opt);
    else if (d.next) next();
    else if (d.back) { S.err = ""; if (S.screen === "gate") { S.screen = "q"; S.step = total(); } else if (S.step > 1) S.step--; else S.screen = "intro"; render(true); }
    else if (d.chip) { S.lead[d.chip] = d.v; S.err = ""; keep(); }
    else if (d.consent) { S.lead.consent = !S.lead.consent; S.err = ""; keep(); }
    else if (d.submit) { S.err = validate(); if (S.err) { keep(); const f = root.querySelector(".fld.bad input") || root.querySelector(".bad"); if (f) { f.scrollIntoView({ block: "center" }); if (f.focus) f.focus({ preventScroll: true }); } return; } S.calc = {}; S.result = build(); S.screen = "result"; T.step("gate_submit", { path: S.path }, true); send(); render(true); }
    else if (d.home) openHome(d.home);
    else if (d.want) { want(d.want, d.l); b.textContent = U("w_ok").replace(/&amp;/g, "&"); b.setAttribute("aria-pressed", "true"); }
    else if (d.val) { S.val = true; mark("eval_click"); keep(); }
    else if (d.again) { S = fresh(); render(true); }
  });
  window.__shk = { set(st) { const s = JSON.parse(JSON.stringify(st)); if (s.lang) lang = s.lang; S = Object.assign(fresh(), s); S.lead = Object.assign(fresh().lead, s.lead || {}); render(true); }, get: () => ({ S, lang, total: total() }), match: s => { const o = S; S = Object.assign(fresh(), s); const r = match(); S = o; return r; } };
  T.step("land"); render(true);
})();
