/* =====================================================================
   Neer Nambikkai: app logic (vanilla JS, no build step)
   Reads window.NEER_DATA (data.js) and window.NEER_I18N (i18n.js).
   Everything is simulated: no payments, no network calls.
   ===================================================================== */
(() => {
  "use strict";
  const D = window.NEER_DATA;
  const I18N = window.NEER_I18N;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                        */
  /* ------------------------------------------------------------------ */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const val = (x) => (x && typeof x === "object" && "tag" in x ? x.v : x);
  const store = {
    get(k, d) { try { const v = localStorage.getItem("neer." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("neer." + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers.clear(); };

  function t(key, vars, lang) {
    const L = lang || state.lang;
    let s = (I18N[L] && I18N[L][key]) ?? I18N.en[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    return s;
  }
  const L = (o, lang) => (o && typeof o === "object" && "en" in o ? o[lang || state.lang] || o.en : o);
  const nf = (n, d = 0) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);
  function money(n) {
    const ta = state.lang === "ta";
    if (n >= 1e7) return "₹" + nf(n / 1e7, 2) + (ta ? " கோடி" : " crore");
    if (n >= 1e5) return "₹" + nf(n / 1e5, 1) + (ta ? " லட்சம்" : " lakh");
    return "₹" + nf(Math.round(n));
  }
  function chip(x, extraNote) {
    if (!x || !x.tag) return "";
    const note = extraNote || x.note || "";
    return `<span class="chip chip--${x.tag}" data-note="${esc(note)}" data-kind="${x.tag}" aria-label="${esc(t("chip." + x.tag) + ". " + note)}">${t("chip." + x.tag)}</span>`;
  }
  const A = (note) => ({ tag: "assumption", note });

  function fmtClock(hhmm, lang) {
    const [h, m] = hhmm.split(":").map(Number);
    const ta = (lang || state.lang) === "ta";
    const h12 = ((h + 11) % 12) + 1;
    const mm = String(m).padStart(2, "0");
    if (ta) {
      const part = h < 12 ? "காலை" : h < 16 ? "மதியம்" : h < 19 ? "மாலை" : "இரவு";
      return `${part} ${h12}:${mm}`;
    }
    return `${h12}:${mm} ${h < 12 ? "am" : "pm"}`;
  }
  const nowHHMM = () => { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };

  /* ------------------------------------------------------------------ */
  /* Icons (inline SVG, 24px grid, stroke)                                */
  /* ------------------------------------------------------------------ */
  const ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    drop: '<path d="M12 2.7s7 7.4 7 12.3a7 7 0 0 1-14 0c0-4.9 7-12.3 7-12.3z"/>',
    can: '<path d="M9 2h6v3l2 2v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7l2-2z"/><path d="M7 11h10M7 16h10"/>',
    truck: '<path d="M2 6h12v10H2z"/><path d="M14 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l6 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M16 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9 9 0 0 1 0 13"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    chevron: '<path d="M9 18l6-6-6-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    salt: '<path d="M12 3s5.5 5.8 5.5 9.5a5.5 5.5 0 0 1-11 0C6.5 8.8 12 3 12 3z"/><path d="M10 13.5l1.5-1.5 1.5 1.5-1.5 1.5zM13.5 10.5h.01"/>',
    nowater: '<path d="M3 8h9a3 3 0 0 1 3 3v2"/><path d="M3 5v6"/><path d="M15 13h3"/><path d="M4 21L20 4"/>',
    dirty: '<path d="M6 3h12l-1.5 17a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z"/><path d="M6.6 9.5h10.8"/><path d="M10 13.5h.01M14 15.5h.01M11 17.5h.01"/>',
    leak: '<path d="M2 8h8v5H2zM14 8h8v5h-8z"/><path d="M12 15s-1.6 2.1-1.6 3.2a1.6 1.6 0 0 0 3.2 0c0-1.1-1.6-3.2-1.6-3.2z"/>',
    smell: '<path d="M7 20c-2-3 2-5 0-8s2-5 0-8"/><path d="M12 20c-2-3 2-5 0-8s2-5 0-8"/><path d="M17 20c-2-3 2-5 0-8s2-5 0-8"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/>',
    sms: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"/>',
    cloud: '<path d="M7 18a5 5 0 0 1-.5-10A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9z"/><path d="M9.5 13.5l2 2 3.5-4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9"/><path d="M5 11v9h14v-9"/><path d="M10 20v-5h4v5"/>',
    rupee: '<path d="M7 4h10M7 8.5h10M7 4c5 0 6.5 2 6.5 4.5S11 13 7 13l7 7"/>',
    lab: '<path d="M9 3h6M10 3v7l-5 9a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2l-5-9V3"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',
    wifi: '<path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0M12 19h.01"/>',
    alert: '<path d="M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    ticket: '<path d="M3 8a2 2 0 0 0 0 4v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4a2 2 0 0 1 0-4V5a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z" transform="translate(0 1.5)"/><path d="M14 5.5v12" stroke-dasharray="2 2"/>'
  };
  const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ""}</svg>`;
  const CAT_ICON = { salty: "salt", nowater: "nowater", dirty: "dirty", leak: "leak", smell: "smell" };

  /* ------------------------------------------------------------------ */
  /* State                                                                */
  /* ------------------------------------------------------------------ */
  let state;
  function freshState() {
    return {
      lang: store.get("lang", "en"),
      view: "app",
      screen: "home",
      prevScreen: null,
      villages: clone(D.villages),
      history: clone(val(D.history.tds)),
      ringFrom: null,
      book: { type: "can", qty: D.products.can.default, slot: "today" },
      pay: null, // { stage, amount, receipt }
      orders: [],
      prefs: { whatsapp: true, sms: true, voice: false },
      comp: { category: null, photo: null, note: "" },
      ticket: null,
      vol: { ...clone(D.volunteerDefaults), point: 0 },
      sync: "idle",
      feed: [],
      offSel: D.persona.villageId,
      offFlash: null,
      sim: {
        users: val(D.scale.users), msgs: val(D.scale.messagesPerUser), books: val(D.scale.bookingsPerUser),
        cpm: val(D.scale.costPerMessage), cpt: val(D.scale.costPerTxn), hb: val(D.scale.hostingBase), hp: val(D.scale.hostingPer1000)
      },
      officerAlertsSent: {},
      pm: { on: false, i: 0, start: 0 }
    };
  }
  state = freshState();

  const village = (id) => state.villages.find((v) => v.id === id);
  const homeV = () => village(D.persona.villageId);

  /* ------------------------------------------------------------------ */
  /* Water safety rules                                                   */
  /* ------------------------------------------------------------------ */
  const RANK = { safe: 0, caution: 1, unsafe: 2 };
  function tdsLevel(x) {
    return x > val(D.limits.tds.permissible) ? "unsafe" : x > val(D.limits.tds.acceptable) ? "caution" : "safe";
  }
  function assess(r) {
    const lim = D.limits;
    const checks = {
      bacteria: r.bacteria ? "unsafe" : "safe",
      tds: tdsLevel(r.tds),
      fluoride: r.fluoride > val(lim.fluoride.permissible) ? "unsafe" : r.fluoride > val(lim.fluoride.acceptable) ? "caution" : "safe",
      chlorine: r.chlorine < val(lim.chlorine.min) || r.chlorine > val(lim.chlorine.max) ? "caution" : "safe",
      ph: r.ph < val(lim.ph.min) || r.ph > val(lim.ph.max) ? "caution" : "safe"
    };
    let level = "safe", cause = null;
    for (const k of ["bacteria", "tds", "fluoride", "chlorine", "ph"]) {
      if (RANK[checks[k]] > RANK[level]) { level = checks[k]; cause = k; }
    }
    let advice = "advice.safe", reason = "reason.safe", rv = {};
    if (level === "unsafe") {
      advice = "advice.unsafe";
      if (cause === "tds") { reason = "reason.tds_unsafe"; rv = { x: nf(r.tds / val(lim.tds.acceptable), 1) }; }
      else if (cause === "bacteria") reason = "reason.bacteria";
      else reason = "reason.fluoride_unsafe";
    } else if (level === "caution") {
      const map = { tds: ["advice.salty", "reason.tds_caution"], chlorine: ["advice.boil", "reason.chlorine"], fluoride: ["advice.fluoride", "reason.fluoride_caution"], ph: ["advice.ph", "reason.ph"] };
      [advice, reason] = map[cause];
    }
    return { level, cause, checks, advice, reason, rv };
  }
  const vLevel = (v) => (v.testedThisMonth ? assess(v.reading).level : "untested");

  function forecastTds() {
    const h = state.history, n = h.length;
    const [w0, w1, w2] = val(D.history.forecast.weights);
    const v = (w0 * h[n - 1] + w1 * h[n - 2] + w2 * h[n - 3]) * val(D.history.forecast.tideFactor);
    return Math.round(v / 10) * 10;
  }

  /* ------------------------------------------------------------------ */
  /* Feed (right-hand "behind the screen" log)                            */
  /* ------------------------------------------------------------------ */
  const FEED_ICON = { data: "cloud", alert: "bell", money: "rupee", ticket: "ticket", officer: "shield" };
  function pushFeed(key, vars = {}, kind = "data") {
    state.feed.unshift({ key, vars, kind, at: nowHHMM(), id: Math.random().toString(36).slice(2) });
    state.feed = state.feed.slice(0, 30);
    renderFeed(true);
  }
  function feedVars(e) {
    const v = { ...e.vars };
    if (v.villageId) v.village = L(village(v.villageId).name);
    if (v.level) v.status = t("status." + v.level);
    v.name = L(D.persona.name);
    v.vendor = L(D.vendor.name);
    return v;
  }

  /* ------------------------------------------------------------------ */
  /* Toasts, tooltips, phone banner                                       */
  /* ------------------------------------------------------------------ */
  function toast(msg, icon = "check") {
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `${ic(icon)}<span>${esc(msg)}</span>`;
    $("#toasts").appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 3200);
  }
  function phoneBanner(title, body, when) {
    const layer = $("#phone-layer");
    $$(".banner", layer).forEach((b) => b.remove());
    const el = document.createElement("button");
    el.className = "notif banner";
    el.type = "button";
    el.innerHTML = notifInner(title, body, when);
    el.addEventListener("click", () => { el.remove(); nav("book"); });
    layer.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 380); }, 4200);
  }
  const brandDrop = (size = 22) => `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true"><path d="M16 3s10 10.4 10 17a10 10 0 0 1-20 0C6 13.4 16 3 16 3z" fill="#46D6CB"/><path d="M9 20c2.3-1.6 4.7-1.6 7 0s4.7 1.6 7 0" stroke="#061624" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
  function notifInner(title, body, when) {
    return `<span class="notif__icon">${brandDrop(24)}</span>
      <span><span class="notif__app"><span>Neer Nambikkai</span><span>${esc(when)}</span></span>
      <span class="notif__title" style="display:block">${esc(title)}</span>
      <span class="notif__body" style="display:block">${esc(body)}</span></span>`;
  }

  // Custom tooltip for source/assumption chips
  const tip = $("#tip");
  function showTip(target) {
    const note = target.getAttribute("data-note");
    if (!note) return;
    tip.innerHTML = `<b>${esc(t("chip." + target.getAttribute("data-kind")))}</b>${esc(note)}`;
    tip.hidden = false;
    const r = target.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = r.left + r.width / 2 - tw / 2;
    x = clamp(x, 8, window.innerWidth - tw - 8);
    let y = r.top - th - 8;
    if (y < 8) y = r.bottom + 8;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  document.addEventListener("mouseover", (e) => { const c = e.target.closest(".chip[data-note]"); if (c) showTip(c); });
  document.addEventListener("mouseout", (e) => { if (e.target.closest(".chip[data-note]")) tip.hidden = true; });
  document.addEventListener("scroll", () => { tip.hidden = true; }, true);

  // Count-up animation for [data-count]
  function countUp(root) {
    $$("[data-count]", root).forEach((el) => {
      const end = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.dec || "0", 10);
      const pre = el.dataset.pre || "";
      const fmt = (v) => pre + nf(v, dec);
      if (reduceMotion || !isFinite(end)) { el.textContent = fmt(end); return; }
      const t0 = performance.now(), dur = 1000;
      const step = (now) => {
        const p = clamp((now - t0) / dur, 0, 1);
        const e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(end * e);
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = fmt(0);
      requestAnimationFrame(step);
    });
  }
  const cnt = (n, dec = 0, pre = "") => `<span data-count="${n}" data-dec="${dec}" data-pre="${pre}">${pre}${nf(n, dec)}</span>`;

  /* ------------------------------------------------------------------ */
  /* Top-level rendering                                                  */
  /* ------------------------------------------------------------------ */
  function renderChrome() {
    document.documentElement.lang = state.lang === "ta" ? "ta" : "en";
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$(".seg__btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang)));
    $$(".tab").forEach((b) => {
      const on = b.dataset.view === state.view;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    $("#view-app").hidden = state.view !== "app";
    $("#view-officer").hidden = state.view !== "officer";
    $("#view-hood").hidden = state.view !== "hood";
  }

  function renderAll() {
    renderChrome();
    renderStory();
    renderFeed(false);
    renderAppHead();
    renderNav();
    renderScreen(false);
    if (state.view === "officer") renderOfficer();
    if (state.view === "hood") renderHood();
    if (state.pm.on) renderPM();
    fitPhone();
  }

  function setView(v) {
    if (state.view === v) return;
    state.view = v;
    renderChrome();
    if (v === "officer") renderOfficer();
    if (v === "hood") renderHood();
    if (v === "app") { renderScreen(false); fitPhone(); }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ------------------------------------------------------------------ */
  /* Story + feed panels                                                  */
  /* ------------------------------------------------------------------ */
  const avatar = `<svg viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" fill="#12345a"/>
    <path d="M10 64c2-13 11-19 22-19s20 6 22 19z" fill="#46D6CB"/>
    <path d="M22 50c4 4 16 4 20 0l-2 14H24z" fill="#2fb3ab"/>
    <circle cx="32" cy="29" r="12" fill="#a8705a"/>
    <path d="M19.5 28c0-9 5.5-13.5 12.5-13.5S44.5 19 44.5 28c-2-5-6.5-7.5-12.5-7.5S21.5 23 19.5 28z" fill="#1b1b24"/>
    <circle cx="42" cy="17" r="5" fill="#1b1b24"/>
    <circle cx="32" cy="26" r="1.3" fill="#e2493f"/>
    <path d="M28 33.5c2.2 1.6 5.8 1.6 8 0" stroke="#5a2f25" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  </svg>`;

  function renderStory() {
    const p = D.persona, v = homeV();
    $("#story").innerHTML = `
      <div class="persona">
        <div class="persona__avatar">${avatar}</div>
        <div>
          <p class="persona__name">${esc(t("story.meet", { name: L(p.name), age: val(p.age) }))} ${chip(p.age)}</p>
          <p class="persona__where">${ic("pin")}${esc(t("story.where", { village: L(v.name) }))}</p>
        </div>
      </div>
      <p class="story__problem">${t("story.problem", {
        d: `<b>${val(p.salineDaysPerWeek)}</b>`, c: `<b>${val(p.cansPerSalineDay)}</b>`, p: val(p.canPrice), m: `<b>${nf(val(p.monthlySpend))}</b>`
      })} ${chip(p.monthlySpend)}</p>
      <p class="story__gap">${esc(t("story.gap"))}</p>
      <div class="now"><p class="now__label">${esc(t("story.now"))}</p><p class="now__text" id="now-text">${esc(t("cap." + state.screen))}</p></div>
      <p class="hint"><kbd>P</kbd>${esc(t("pm.hint"))}</p>`;
  }
  function updateNowCaption() {
    const el = $("#now-text");
    if (el) el.textContent = t("cap." + state.screen);
  }

  function renderFeed(animateFirst) {
    const items = state.feed.map((e, i) => `
      <li class="feed__item ${animateFirst && i === 0 ? "is-new" : ""}">
        <span class="feed__icon feed__icon--${e.kind}">${ic(FEED_ICON[e.kind] || "cloud")}</span>
        <span>${esc(t(e.key, feedVars(e)))}<span class="feed__time">${esc(fmtClock(e.at))}</span></span>
      </li>`).join("");
    $("#feed").innerHTML = `
      <div class="feed__head"><h2>${esc(t("feed.title"))}</h2><p>${esc(t("feed.sub"))}</p></div>
      <ul class="feed__list">${items}</ul>`;
  }

  /* ------------------------------------------------------------------ */
  /* Phone chrome                                                          */
  /* ------------------------------------------------------------------ */
  function renderAppHead() {
    const head = $("#app-head");
    if (state.screen === "volunteer") {
      head.className = "app-head app-head--vol";
      head.innerHTML = `
        <div class="app-head__who"><p class="app-head__hello">${esc(t("vol.mode"))}</p>
        <p class="app-head__place">${ic("user")}${esc(L(D.tester.name))}</p></div>
        <button class="vol-btn" data-go="home">${ic("back")}<span>${esc(t("vol.exit"))}</span></button>`;
    } else {
      head.className = "app-head";
      head.innerHTML = `
        <div class="app-head__who"><p class="app-head__hello">${esc(t("app.hello", { name: L(D.persona.name) }))}</p>
        <p class="app-head__place">${ic("pin")}${esc(L(homeV().name))}</p></div>
        <button class="vol-btn" data-go="volunteer">${ic("flask")}<span>${esc(t("app.volunteer"))}</span></button>`;
    }
  }

  const NAV = [["home", "home"], ["alerts", "bell"], ["book", "can"], ["complain", "megaphone"], ["impact", "chart"]];
  function renderNav() {
    const cur = state.screen === "details" ? "home" : state.screen;
    $("#bottomnav").innerHTML = NAV.map(([id, icon]) =>
      `<button class="bn" data-go="${id}" ${cur === id ? 'aria-current="page"' : ""}>${ic(icon)}<span>${esc(t("nav." + id))}</span></button>`).join("");
  }

  const ORDER = ["home", "details", "alerts", "book", "complain", "impact", "volunteer"];
  function nav(screen) {
    if (state.view !== "app") setView("app");
    if (screen === state.screen) { const s = $("#screens .screen:not(.leave)"); if (s) s.scrollTo({ top: 0, behavior: "smooth" }); return; }
    state.prevScreen = state.screen;
    state.screen = screen;
    closeSheet(true);
    renderAppHead();
    renderNav();
    renderScreen(true);
    updateNowCaption();
  }

  function renderScreen(animate) {
    const host = $("#screens");
    const html = SCREENS[state.screen]();
    const el = document.createElement("div");
    el.className = "screen";
    el.setAttribute("role", "region");
    el.setAttribute("aria-label", t("nav." + state.screen) !== "nav." + state.screen ? t("nav." + state.screen) : state.screen);
    el.innerHTML = html;
    const old = $$(".screen", host);
    if (animate && !reduceMotion) {
      const back = ORDER.indexOf(state.screen) < ORDER.indexOf(state.prevScreen);
      el.classList.add(back ? "enter-back" : "enter");
      old.forEach((o) => { o.classList.add("leave"); setTimeout(() => o.remove(), 240); });
    } else {
      old.forEach((o) => o.remove());
    }
    host.appendChild(el);
    countUp(el);
    AFTER[state.screen] && AFTER[state.screen](el);
  }
  // Re-render current screen in place, keeping scroll position
  function refreshScreen() {
    const cur = $("#screens .screen:not(.leave)");
    const top = cur ? cur.scrollTop : 0;
    const focusId = document.activeElement && document.activeElement.id;
    renderScreen(false);
    const now = $("#screens .screen");
    if (now) now.scrollTop = top;
    if (focusId) { const f = document.getElementById(focusId); if (f) f.focus({ preventScroll: true }); }
  }

  /* ------------------------------------------------------------------ */
  /* Screen: Home                                                          */
  /* ------------------------------------------------------------------ */
  function ringSVG(level, label, sub) {
    const waveD = "M0 0 Q30 -9 60 0 T120 0 T180 0 T240 0 T300 0 T360 0 T420 0 T480 0 V200 H0 Z";
    return `<div class="ring ring--${level}" id="ring" role="img" aria-label="${esc(label + ", " + sub)}">
      <div class="ring__ripples" aria-hidden="true"><span></span><span></span><span></span></div>
      <svg viewBox="0 0 248 248" aria-hidden="true">
        <defs><clipPath id="bowl"><circle cx="124" cy="124" r="98"/></clipPath></defs>
        <circle class="ring__track" cx="124" cy="124" r="114"/>
        <circle class="ring__arc" cx="124" cy="124" r="114" pathLength="100" stroke-dasharray="100" transform="rotate(-90 124 124)"/>
        <g clip-path="url(#bowl)">
          <circle class="ring__bowl" cx="124" cy="124" r="98"/>
          <g class="ring__liquid" transform="translate(0 134)">
            <path class="wave wave--back" d="${waveD}" transform="translate(0 -6)"/>
            <path class="wave wave--front" d="${waveD}"/>
          </g>
        </g>
      </svg>
      <div class="ring__label"><span class="ring__word" id="ring-word">${esc(label)}</span><span class="ring__sub">${esc(sub)}</span></div>
    </div>`;
  }

  function trendChart() {
    const W = 340, H = 176, pl = 6, pr = 48, pt = 22, pb = 30;
    const vals = [...state.history, forecastTds()];
    const yMax = Math.max(3000, Math.ceil(Math.max(...vals) / 500) * 500);
    const pw = W - pl - pr, ph = H - pt - pb;
    const slot = pw / vals.length, bw = Math.min(24, slot * 0.62);
    const y = (v) => pt + ph - (v / yMax) * ph;
    const lc = { safe: "var(--safe)", caution: "var(--caution)", unsafe: "var(--unsafe)" };
    const today = new Date();
    const dayFmt = new Intl.DateTimeFormat(state.lang === "ta" ? "ta-IN" : "en-IN", { weekday: "short" });
    let bars = "";
    vals.forEach((v, i) => {
      const x = pl + i * slot + (slot - bw) / 2;
      const lvl = tdsLevel(v);
      const isF = i === vals.length - 1, isT = i === vals.length - 2;
      const d = new Date(today); d.setDate(today.getDate() - (vals.length - 2 - i));
      const lbl = isT ? t("home.todayShort") : dayFmt.format(d).replace(".", "");
      const h = Math.max(2, pt + ph - y(v));
      bars += isF
        ? `<rect class="bar" x="${x}" y="${y(v)}" width="${bw}" height="${h}" rx="5" fill="url(#hatch-${lvl})" stroke="${lc[lvl]}" stroke-width="1.5" stroke-dasharray="4 3" style="animation-delay:${i * 60}ms"/>`
        : `<rect class="bar" x="${x}" y="${y(v)}" width="${bw}" height="${h}" rx="5" fill="${lc[lvl]}" opacity="${isT ? 1 : 0.72}" style="animation-delay:${i * 60}ms"/>`;
      if (isT || isF) bars += `<text class="val" x="${x + bw / 2}" y="${y(v) - 6}" text-anchor="middle">${nf(v)}</text>`;
      bars += `<text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle" class="${isT ? "today-lbl" : ""}">${esc(lbl)}</text>`;
    });
    const a = val(D.limits.tds.acceptable), p = val(D.limits.tds.permissible);
    const hatch = (lvl) => `<pattern id="hatch-${lvl}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${lc[lvl]}" opacity=".12"/><line x1="0" y1="0" x2="0" y2="6" stroke="${lc[lvl]}" stroke-width="2.4" opacity=".6"/></pattern>`;
    const aria = vals.map((v, i) => (i === vals.length - 1 ? t("home.tomorrow") : "") + " " + v).join(", ");
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("home.trend") + ": " + aria + " mg/L")}">
      <defs>${hatch("safe")}${hatch("caution")}${hatch("unsafe")}</defs>
      <line x1="${pl}" x2="${W - pr + 4}" y1="${pt + ph}" y2="${pt + ph}" stroke="rgba(170,220,235,.25)"/>
      <line class="thr" x1="${pl}" x2="${W - pr + 4}" y1="${y(a)}" y2="${y(a)}" stroke="var(--safe)"/>
      <line class="thr" x1="${pl}" x2="${W - pr + 4}" y1="${y(p)}" y2="${y(p)}" stroke="var(--unsafe)"/>
      <text x="${W - pr + 8}" y="${y(a) + 4}" style="fill:var(--safe)">${nf(a)}</text>
      <text x="${W - pr + 8}" y="${y(p) + 4}" style="fill:var(--unsafe)">${nf(p)}</text>
      ${bars}
    </svg>`;
  }

  function scrHome() {
    const v = homeV();
    const a = assess(v.reading);
    const shown = state.ringFrom || a.level;
    const sa = state.ringFrom ? null : a;
    const tested = v.testedDaysAgo === 0 ? t("home.testedToday", { time: fmtClock(v.testedTime) }) : t("home.testedAgo", { n: v.testedDaysAgo });
    const fc = forecastTds(), fl = tdsLevel(fc);
    const fKey = { unsafe: "forecast.unsafe", caution: "forecast.caution", safe: "forecast.safe" }[fl];
    const fAdv = { unsafe: "forecast.adviceUnsafe", caution: "forecast.adviceCaution", safe: "forecast.adviceSafe" }[fl];
    return `
      <div class="hero">${ringSVG(shown, t("status." + shown), L(v.name) + ", " + t("home.today"))}</div>
      <div class="advice advice--${(sa || a).level}" id="advice" aria-live="polite">
        <p class="advice__main">${esc(t((sa || a).advice))}</p>
        <p class="advice__why">${esc(t((sa || a).reason, (sa || a).rv))}</p>
      </div>
      <div class="meta">
        <p class="meta__row">${ic("clock")}<span>${esc(tested)}</span>${chip(A("Illustrative field-kit reading for the demo"))}</p>
        <p class="meta__row">${ic("user")}<span>${esc(t("home.by", { name: L(D.tester.name), role: L(D.tester.role) }))}</span></p>
        <button class="link-btn" data-go="details">${esc(t("home.seeDetails"))}${ic("chevron")}</button>
      </div>
      <article class="card trend" id="trend">
        <header class="card__head"><span><h3>${esc(t("home.trend"))}</h3><span class="card__sub">${esc(t("home.trendSub"))}</span></span>${chip(D.history.tds)}</header>
        ${trendChart()}
        <div class="legend"><span><i style="color:var(--safe)"></i>${esc(t("home.limitSafe"))} ${chip(D.limits.tds.acceptable)}</span><span><i style="color:var(--unsafe)"></i>${esc(t("home.limitMax"))} ${chip(D.limits.tds.permissible)}</span><span><b class="hatch-key"></b>${esc(t("home.tomorrow"))}, ${esc(t("home.forecastWord"))}</span></div>
      </article>
      <article class="card forecast forecast--${fl}" id="forecast">
        <span class="forecast__dot">${ic(fl === "safe" ? "check" : "alert")}</span>
        <h3>${esc(t(fKey))} ${chip(D.history.forecast.tideFactor)}</h3>
        <p>${esc(t(fAdv))}</p>
        <p class="fine">${esc(t("forecast.how"))} ~${nf(fc)} mg/L</p>
        ${fl !== "safe" ? `<button class="btn btn--accent btn--lg" data-action="book-tomorrow">${ic("can")}${esc(t("forecast.book"))}</button>` : ""}
      </article>`;
  }

  function afterHome(el) {
    if (!state.ringFrom) return;
    const v = homeV(); const a = assess(v.reading);
    state.ringFrom = null;
    later(() => {
      const ring = $("#ring", el); if (!ring) return;
      ring.classList.add("is-swapping");
      later(() => {
        ring.className = `ring ring--${a.level}`;
        $("#ring-word", el).textContent = t("status." + a.level);
        ring.setAttribute("aria-label", t("status." + a.level) + ", " + L(v.name));
        const adv = $("#advice", el);
        adv.className = `advice advice--${a.level}`;
        adv.innerHTML = `<p class="advice__main">${esc(t(a.advice))}</p><p class="advice__why">${esc(t(a.reason, a.rv))}</p>`;
      }, 320);
    }, 700);
  }

  /* ------------------------------------------------------------------ */
  /* Screen: Details                                                       */
  /* ------------------------------------------------------------------ */
  function zones(id) {
    const l = D.limits;
    if (id === "tds") return { min: 0, max: l.tds.scaleMax, z: [[0, val(l.tds.acceptable), "safe"], [val(l.tds.acceptable), val(l.tds.permissible), "caution"], [val(l.tds.permissible), l.tds.scaleMax, "unsafe"]] };
    if (id === "chlorine") return { min: 0, max: l.chlorine.scaleMax, z: [[0, val(l.chlorine.min), "caution"], [val(l.chlorine.min), val(l.chlorine.max), "safe"], [val(l.chlorine.max), l.chlorine.scaleMax, "caution"]] };
    if (id === "ph") return { min: l.ph.scaleMin, max: l.ph.scaleMax, z: [[l.ph.scaleMin, val(l.ph.min), "caution"], [val(l.ph.min), val(l.ph.max), "safe"], [val(l.ph.max), l.ph.scaleMax, "caution"]] };
    if (id === "fluoride") return { min: 0, max: l.fluoride.scaleMax, z: [[0, val(l.fluoride.acceptable), "safe"], [val(l.fluoride.acceptable), val(l.fluoride.permissible), "caution"], [val(l.fluoride.permissible), l.fluoride.scaleMax, "unsafe"]] };
  }
  const DEC = { tds: 0, chlorine: 1, ph: 1, fluoride: 1 };
  const UNIT = { tds: "mg/L", chlorine: "mg/L", ph: "", fluoride: "mg/L" };
  const LVL_LABEL = { safe: "details.within", caution: "details.near", unsafe: "details.over" };

  function limitLine(id) {
    const l = D.limits;
    if (id === "tds") return `<span>${esc(t("details.limitLine", { a: nf(val(l.tds.acceptable)), b: nf(val(l.tds.permissible)) + " mg/L" }))}</span>${chip(l.tds.acceptable)}`;
    if (id === "chlorine") return `<span>${esc(t("details.minLine", { a: val(l.chlorine.min) + " mg/L" }))}</span>${chip(l.chlorine.min)}`;
    if (id === "ph") return `<span>${esc(t("details.rangeLine", { a: val(l.ph.min), b: val(l.ph.max) }))}</span>${chip(l.ph.min)}`;
    if (id === "fluoride") return `<span>${esc(t("details.limitLine", { a: val(l.fluoride.acceptable), b: val(l.fluoride.permissible) + " mg/L" }))}</span>${chip(l.fluoride.permissible)}`;
    return `<span>${esc(t("details.absent"))}</span>${chip(l.bacteria.rule)}`;
  }

  function scrDetails() {
    const v = homeV(), r = v.reading, a = assess(r);
    const when = v.testedDaysAgo === 0 ? t("home.testedToday", { time: fmtClock(v.testedTime) }) : t("home.testedAgo", { n: v.testedDaysAgo });
    const cards = ["tds", "chlorine", "ph", "fluoride", "bacteria"].map((id) => {
      const lvl = a.checks[id];
      const pill = `<span class="pill pill--${lvl}">${esc(t(LVL_LABEL[lvl]))}</span>`;
      if (id === "bacteria") {
        return `<article class="card pcard" id="p-${id}">
          <div class="pcard__top"><div><p class="pcard__name">${esc(t("param.bacteria"))}</p><p class="pcard__what">${esc(t("param.bacteria.what"))}</p></div>
          <div class="pcard__val"><p class="pcard__num" style="font-size:26px">${esc(t(r.bacteria ? "details.found" : "details.notFound"))}</p>${pill}</div></div>
          <div class="bact"><span class="strip ${r.bacteria ? "strip--bad" : ""}"></span><span class="pcard__limit" style="flex:1">${limitLine(id)}</span></div>
        </article>`;
      }
      const z = zones(id);
      const span = z.max - z.min;
      const pos = clamp(((r[id] - z.min) / span) * 100, 1, 99);
      const segs = z.z.map(([f, to, l]) => `<span class="meter__z meter__z--${l}" style="width:${((to - f) / span) * 100}%"></span>`).join("");
      return `<article class="card pcard" id="p-${id}">
        <div class="pcard__top"><div><p class="pcard__name">${esc(t("param." + id))}</p><p class="pcard__what">${esc(t("param." + id + ".what"))}</p></div>
        <div class="pcard__val"><p class="pcard__num">${cnt(r[id], DEC[id])}<span class="pcard__unit">${UNIT[id]}</span></p>${pill}</div></div>
        <div class="meter-wrap"><div class="meter" aria-hidden="true">${segs}</div><span class="meter__pin" style="left:${pos}%"></span></div>
        <p class="pcard__limit">${limitLine(id)}</p>
      </article>`;
    }).join("");
    return `
      <button class="back" data-go="home">${ic("back")}${esc(t("app.back"))}</button>
      <div class="scr-head"><h2>${esc(t("details.title"))}</h2>${chip(A("Demo readings; edit them in data.js"))}</div>
      <p style="color:var(--mist);margin-top:4px">${esc(L(v.name))}, ${esc(when)}</p>
      ${cards}
      <p class="std-note">${ic("info")}${esc(t("details.std"))}</p>`;
  }

  /* ------------------------------------------------------------------ */
  /* Screen: Alerts                                                        */
  /* ------------------------------------------------------------------ */
  function scrAlerts() {
    const vn = L(homeV().name);
    const vEn = L(homeV().name, "en"), vTa = L(homeV().name, "ta");
    const sw = (k, icon) => `<div class="toggle-row">${ic(icon)}<span id="lbl-${k}">${esc(t("pref." + k))}</span>
      <button class="switch" role="switch" aria-checked="${state.prefs[k]}" aria-labelledby="lbl-${k}" data-pref="${k}"></button></div>`;
    return `
      <div class="scr-head"><h2>${esc(t("alerts.title"))}</h2></div>
      <section>
        <p class="sec-label">${ic("bell")}${esc(t("alerts.push"))}</p>
        <button class="notif" data-go="book">${notifInner(t("alerts.pushTitle", { village: vn }), t("alerts.pushBody"), t("alerts.yesterday"))}</button>
      </section>
      <section>
        <p class="sec-label">${ic("chat")}${esc(t("alerts.whatsapp"))}</p>
        <div class="wa">
          <div class="wa__bar"><span class="wa__avatar">${brandDrop(20)}</span>
            <span><span class="wa__name" style="display:block">Neer Nambikkai</span><span class="wa__verified">${ic("shield")}${esc(t("alerts.verified"))}</span></span></div>
          <div class="wa__body">
            <div class="bubble">
              <p lang="ta"><span class="bubble__dot"></span><b>${esc(vTa)}:</b> நாளை குழாய் நீர் பாதுகாப்பற்றது. உப்பு அதிகரிக்கிறது. இன்றிரவே குடிநீர் சேமியுங்கள்.</p>
              <p lang="en"><b>${esc(vEn)}:</b> tap water unsafe tomorrow. Salt is rising. Store drinking water tonight.</p>
              <span class="bubble__time">${esc(t("alerts.yesterday"))} ✓✓</span>
            </div>
            <div class="wa__btns"><button class="wa__btn" data-go="book">${esc(t("alerts.waBtnBook"))}</button><button class="wa__btn" data-go="complain">${esc(t("alerts.waBtnReport"))}</button></div>
          </div>
        </div>
      </section>
      <section>
        <p class="sec-label">${ic("sms")}${esc(t("alerts.sms"))}</p>
        <div class="sms"><p class="sms__from"><span>TN-NEERAL</span><span>${esc(t("alerts.yesterday"))}</span></p>${esc(t("alerts.smsText", { village: vn }))}</div>
      </section>
      <section class="card">
        <p class="label">${esc(t("alerts.prefs"))}</p>
        ${sw("whatsapp", "chat")}${sw("sms", "sms")}${sw("voice", "phone")}
      </section>
      <button class="btn btn--lg" data-action="test-alert">${ic("bell")}${esc(t("alerts.test"))}</button>`;
  }

  /* ------------------------------------------------------------------ */
  /* Screen: Book + payment                                                */
  /* ------------------------------------------------------------------ */
  const prod = () => D.products[state.book.type];
  const amount = () => val(prod().price) * state.book.qty;

  function scrBook() {
    const b = state.book, p = prod();
    const choice = (type, icon) => {
      const pr = D.products[type];
      return `<button class="choice" role="radio" aria-checked="${b.type === type}" data-btype="${type}">${ic(icon)}
        <span class="choice__name">${esc(t("book." + type))}</span>
        <span class="choice__sub">${esc(t("book." + type + "Sub", { p: val(pr.price) }))}</span>
        <span>${chip(pr.price)}</span></button>`;
    };
    const slot = (s) => `<button class="slot" role="radio" aria-checked="${b.slot === s}" data-slot="${s}">${esc(t("slot." + s))}</button>`;
    const orders = state.orders.map((o) => `<div class="order">${ic("check")}<span><b>${o.qty} × ${esc(t("book." + o.type))}, ₹${nf(o.amount)}</b><small>${esc(t("book.orderStatus", { slot: t("slot." + o.slot) }))}</small></span></div>`).join("");
    const unit = b.type === "can" ? `${b.qty * p.size} L` : `${nf(b.qty * p.size)} L`;
    return `
      <div class="scr-head"><h2>${esc(t("book.title"))}</h2></div>
      <div class="choices" role="radiogroup" aria-label="${esc(t("book.title"))}">${choice("can", "can")}${choice("tanker", "truck")}</div>
      <section class="card">
        <p class="label" id="qty-lbl">${esc(t("book.qty"))}</p>
        <div class="stepper">
          <button class="stepper__btn" data-action="qty-" aria-label="${esc(t("book.minus"))}" ${b.qty <= 1 ? "disabled" : ""}>${ic("minus")}</button>
          <p class="stepper__val" aria-live="polite" aria-labelledby="qty-lbl">${b.qty}<span class="stepper__unit">${unit}</span></p>
          <button class="stepper__btn" data-action="qty+" aria-label="${esc(t("book.plus"))}" ${b.qty >= p.max ? "disabled" : ""}>${ic("plus")}</button>
        </div>
      </section>
      <section>
        <p class="label">${esc(t("book.when"))}</p>
        <div class="slots" role="radiogroup" aria-label="${esc(t("book.when"))}">${slot("today")}${slot("tomorrow")}</div>
      </section>
      <section class="card vendor">
        <span class="vendor__logo">${ic("store")}</span>
        <span><span class="vendor__name" style="display:block">${esc(L(D.vendor.name))}</span>
        <span class="vendor__meta">${esc(L(D.vendor.place))}, ${esc(t("book.vendorTested", { v: val(D.vendor.tds) }))} ${chip(D.vendor.tds)}</span></span>
      </section>
      <div class="total"><span>${esc(t("book.total"))}</span><strong>₹${nf(amount())}</strong></div>
      <button class="btn btn--accent btn--lg pay-btn" id="pay-btn" data-action="pay">${ic("rupee")}${esc(t("book.pay", { amt: nf(amount()) }))}</button>
      ${orders ? `<section><p class="label">${esc(t("book.orders"))}</p><div style="display:grid;gap:8px">${orders}</div></section>` : ""}`;
  }

  function openPay() {
    state.pay = { stage: "confirm", amount: amount() };
    pushFeed("feed.payInit", { amt: nf(state.pay.amount) }, "money");
    renderSheet();
  }
  function confirmPay() {
    if (!state.pay || state.pay.stage !== "confirm") return;
    state.pay.stage = "processing";
    renderSheet();
    later(() => {
      if (!state.pay) return;
      const ref = String(Math.floor(1e11 + Math.random() * 9e11));
      const d = new Date();
      state.pay.stage = "done";
      state.pay.receipt = {
        no: "NN-" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(Math.floor(1000 + Math.random() * 9000)),
        ref, time: nowHHMM(), type: state.book.type, qty: state.book.qty, slot: state.book.slot, amount: state.pay.amount
      };
      state.orders.unshift({ type: state.book.type, qty: state.book.qty, slot: state.book.slot, amount: state.pay.amount });
      pushFeed("feed.paid", { amt: nf(state.pay.amount) }, "money");
      renderSheet();
    }, reduceMotion ? 300 : 1700);
  }
  function closeSheet(silent) {
    const wasDone = state.pay && state.pay.stage === "done";
    state.pay = null;
    $$("#phone-layer .scrim, #phone-layer .sheet").forEach((n) => n.remove());
    if (!silent && wasDone && state.screen === "book") refreshScreen();
    if (!silent) { const pb = $("#pay-btn"); if (pb) pb.focus(); }
  }
  function renderSheet() {
    const layer = $("#phone-layer");
    const had = !!$(".sheet", layer);
    $$(".scrim, .sheet", layer).forEach((n) => n.remove());
    if (!state.pay) return;
    const p = state.pay;
    let inner = "";
    if (p.stage === "confirm") {
      inner = `<h3 id="sheet-title">${esc(t("pay.sheetTitle"))}</h3>
        <p class="pay-amt">₹${nf(p.amount)}</p>
        <div class="pay-to"><span class="vendor__logo">${ic("store")}</span><span><small>${esc(t("pay.to"))}</small><b>${esc(L(D.vendor.name))}</b><small>${esc(D.vendor.upi)}</small></span></div>
        <p class="sim-note">${ic("info")}${esc(t("pay.simNote"))}</p>
        <div class="pay-row"><button class="btn btn--lg" data-action="pay-cancel">${esc(t("pay.cancel"))}</button>
        <button class="btn btn--accent btn--lg" data-action="pay-confirm" id="pay-confirm">${esc(t("pay.confirm", { amt: nf(p.amount) }))}</button></div>`;
    } else if (p.stage === "processing") {
      inner = `<div class="spinner" aria-hidden="true"><span></span><span></span><span></span>${brandDrop(48).replace('width="48" height="48"', "")}</div>
        <p class="proc-text" role="status">${esc(t("pay.processing"))}…</p>`;
    } else {
      const r = p.receipt;
      inner = `<div class="success" role="status">
          <svg class="success__mark" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44"/><path d="M28 49l13 13 27-28"/></svg>
          <h3 id="sheet-title">${esc(t("pay.done"))}</h3>
        </div>
        <div class="receipt">
          <p class="receipt__title"><span>${esc(t("pay.receipt"))}</span><span>${esc(r.no)}</span></p>
          <dl>
            <dt>${esc(t("pay.item"))}</dt><dd>${esc(t("book." + r.type))}</dd>
            <dt>${esc(t("pay.qty"))}</dt><dd>${r.qty}</dd>
            <dt>${esc(t("pay.delivery"))}</dt><dd>${esc(t("slot." + r.slot))}</dd>
            <dt>${esc(t("pay.to"))}</dt><dd>${esc(L(D.vendor.name))}</dd>
            <dt>${esc(t("pay.ref"))}</dt><dd>${esc(r.ref)}</dd>
            <dt>${esc(t("pay.paidAt"))}</dt><dd>${esc(fmtClock(r.time))}</dd>
            <dt>${esc(t("pay.amount"))}</dt><dd class="amt">₹${nf(r.amount)}</dd>
          </dl>
        </div>
        <p class="sim-note">${ic("info")}${esc(t("pay.simNote"))}</p>
        <div class="pay-row"><button class="btn btn--lg" data-action="share">${ic("share")}${esc(t("pay.share"))}</button>
        <button class="btn btn--accent btn--lg" data-action="pay-close" id="pay-close">${esc(t("pay.doneBtn"))}</button></div>`;
    }
    const st = had ? " is-static" : "";
    layer.insertAdjacentHTML("beforeend", `<div class="scrim${st}" data-action="${p.stage === "processing" ? "" : "pay-cancel"}"></div>
      <div class="sheet${st}" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="sheet__grip"></div>${inner}</div>`);
    const f = $("#pay-confirm, #pay-close", layer);
    if (f) f.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------ */
  /* Screen: Complain                                                      */
  /* ------------------------------------------------------------------ */
  const samplePhoto = `<svg viewBox="0 0 72 72" role="img" aria-label="sample"><rect width="72" height="72" fill="#1d3b52"/>
    <rect x="0" y="48" width="72" height="24" fill="#2b4a5f"/><path d="M14 18h22v6H24v4h-6v-4h-4z" fill="#9fb4c2"/>
    <path d="M22 30c0 3-3 5-3 8a3 3 0 0 0 6 0c0-3-3-5-3-8z" fill="#c7a86a"/>
    <path d="M38 40h18l-2 22a2 2 0 0 1-2 2H42a2 2 0 0 1-2-2z" fill="rgba(234,246,245,.25)" stroke="#eaf6f5" stroke-width="1.5"/>
    <path d="M39 48h16l-1 14a2 2 0 0 1-2 2H42a2 2 0 0 1-2-2z" fill="#b39258" opacity=".85"/></svg>`;

  function ticketSteps() {
    const tk = state.ticket;
    const vn = L(homeV().name);
    const steps = [
      { k: "filed", sub: tk.id, time: fmtClock(tk.at) },
      { k: "panchayat", sub: t("step.sub.panchayat", { village: vn }), time: t("step.min", { n: 1 }) },
      { k: "twad", sub: t("step.sub.twad"), time: t("step.min", { n: 2 }) },
      { k: "visit", sub: tk.step >= 4 ? t("step.sub.visitDone") : t("step.sub.visit"), time: tk.step >= 4 ? t("step.day", { n: 3 }) : t("step.waiting") },
      { k: "fixed", sub: tk.step >= 5 ? t("step.sub.fixed", { n: 3 }) : "", time: tk.step >= 5 ? t("step.day", { n: 3 }) : "" }
    ];
    return steps.map((s, i) => {
      const n = i + 1;
      const cls = n <= tk.step ? "done" : n === tk.step + 1 ? "current" : "";
      const just = tk.just === n ? " just" : "";
      return `<li class="tl ${cls}${just}"><span class="tl__dot">${ic("check")}</span>
        <span><span class="tl__title" style="display:block">${esc(t("step." + s.k))}</span>
        ${s.sub ? `<span class="tl__sub" style="display:block">${esc(s.sub)}</span>` : ""}
        ${s.time ? `<span class="tl__time">${esc(s.time)}</span>` : ""}</span></li>`;
    }).join("");
  }

  function scrComplain() {
    const c = state.comp;
    const past = D.pastTickets.map((p) => `<div class="past">${ic("check")}<span><b>${esc(t("cat." + p.category))}</b><small>${esc(p.id)}, ${esc(t("comp.daysAgo", { n: p.filedDaysAgo }))}</small></span>
      <span class="pill pill--safe">${esc(t("comp.resolvedIn", { n: val(p.resolvedInDays) }))}</span></div>`).join("");
    if (state.ticket) {
      const tk = state.ticket;
      const statusPill = tk.step >= 5 ? `<span class="pill pill--safe">${ic("check")}${esc(t("step.fixed"))}</span>`
        : tk.reopened ? `<span class="pill pill--unsafe">${esc(t("comp.reopened"))}</span>`
        : `<span class="pill pill--info">${esc(t("step." + ["filed", "panchayat", "twad", "visit", "fixed"][tk.step - 1]))}</span>`;
      let foot = "";
      if (tk.step === 3 && !tk.reopened) foot = `<button class="btn btn--lg" data-action="ff">${ic("clock")}${esc(t("comp.ff"))}</button>`;
      if (tk.step === 4 && !tk.reopened) foot = `<div class="ask"><p>${esc(t("comp.askFixed"))}</p><button class="btn btn--accent btn--lg" data-action="fixed-yes">${esc(t("comp.yes"))}</button><button class="btn btn--lg" data-action="fixed-no">${esc(t("comp.no"))}</button></div>`;
      if (tk.step >= 5 || tk.reopened) foot = `<button class="btn btn--lg" data-action="comp-new">${ic("plus")}${esc(t("comp.new"))}</button>`;
      return `
        <div class="ticket-head" id="ticket">
          <h3>${esc(t("comp.ticket", { id: tk.id }))}</h3>
          <p>${esc(t("cat." + tk.category))}, ${esc(L(D.persona.ward))}</p>
          ${statusPill}
        </div>
        <p style="color:var(--mist);font-size:14.5px">${esc(t("comp.tracking"))}</p>
        <ol class="timeline" aria-live="polite">${ticketSteps()}</ol>
        ${foot}
        <section><p class="label">${esc(t("comp.earlier"))}</p>${past}</section>`;
    }
    const cats = D.complaintCategories.map((k) => `<button class="cat" role="radio" aria-checked="${c.category === k}" data-cat="${k}">${ic(CAT_ICON[k])}<span>${esc(t("cat." + k))}</span></button>`).join("");
    const photo = c.photo
      ? `<div class="photo-prev">${c.photo === "sample" ? samplePhoto : `<img src="${esc(c.photo)}" alt="${esc(t("comp.photoAlt"))}">`}
          <span style="flex:1"><b style="display:block">${esc(t("comp.photo"))}</b><button class="link-btn" data-action="photo-remove">${ic("x")}${esc(t("comp.remove"))}</button></span></div>`
      : `<button class="photo-drop" data-action="photo-pick">${ic("camera")}<span><b>${esc(t("comp.photo"))}</b><small>${esc(t("comp.photoHint"))}</small></span></button>
         <button class="link-btn" data-action="photo-sample">${esc(t("comp.sample"))}</button>`;
    return `
      <div class="scr-head"><h2>${esc(t("comp.title"))}</h2></div>
      <section><p class="label">${esc(t("comp.what"))}</p><div class="cats" role="radiogroup" aria-label="${esc(t("comp.what"))}">${cats}</div></section>
      <section>${photo}<input type="file" id="photo-input" accept="image/*" capture="environment" hidden></section>
      <section class="card where">${ic("pin")}<span><b>${esc(L(D.persona.ward))}</b><small>${esc(t("comp.auto"))}</small></span></section>
      <section><label class="label" for="comp-note">${esc(t("comp.note"))}</label>
        <textarea class="input" id="comp-note" placeholder="${esc(t("comp.notePh"))}">${esc(c.note)}</textarea></section>
      <div><button class="btn btn--accent btn--lg" data-action="comp-send" id="comp-send" ${c.category ? "" : "disabled aria-describedby=\"comp-help\""}>${ic("megaphone")}${esc(t("comp.send"))}</button>
      ${c.category ? "" : `<p class="helper" id="comp-help">${esc(t("comp.pick"))}</p>`}</div>
      <section><p class="label">${esc(t("comp.earlier"))}</p>${past}</section>`;
  }

  function sendComplaint() {
    if (!state.comp.category || state.ticket) return;
    const id = "TKT-RMD-0187";
    state.ticket = { id, category: state.comp.category, at: nowHHMM(), step: 1, just: 1, reopened: false };
    pushFeed("feed.ticket", { id, villageId: D.persona.villageId }, "ticket");
    refreshScreen();
    $("#screens .screen").scrollTop = 0;
    later(() => { if (!state.ticket) return; state.ticket.step = 2; state.ticket.just = 2; if (state.screen === "complain") refreshScreen(); }, 1300);
    later(() => {
      if (!state.ticket) return;
      state.ticket.step = 3; state.ticket.just = 3;
      pushFeed("feed.twad", { id }, "ticket");
      if (state.screen === "complain") refreshScreen();
      if (state.view === "officer") renderOfficer();
    }, 2600);
  }

  /* ------------------------------------------------------------------ */
  /* Screen: Volunteer                                                     */
  /* ------------------------------------------------------------------ */
  const FIELDS = [
    { id: "tds", step: 10, dec: 0, min: 0, max: 9999 },
    { id: "chlorine", step: 0.1, dec: 1, min: 0, max: 5 },
    { id: "ph", step: 0.1, dec: 1, min: 0, max: 14 },
    { id: "fluoride", step: 0.1, dec: 1, min: 0, max: 10 }
  ];
  function volBadge(id) {
    const lvl = assess(state.vol).checks[id];
    const k = lvl === "safe" ? "vol.pass" : lvl === "unsafe" ? "vol.fail" : "vol.check";
    return `<span class="pill pill--${lvl}" id="badge-${id}">${lvl === "safe" ? ic("check") : ""}${esc(t(k))}</span>`;
  }
  function volResult() {
    const a = assess(state.vol);
    return `<div class="result result--${a.level}" id="vol-result" aria-live="polite"><span class="result__dot"></span>
      <span><small>${esc(t("vol.result"))}</small><b>${esc(t("status." + a.level))}</b><p>${esc(t(a.advice))}</p></span></div>`;
  }
  function scrVolunteer() {
    const fields = FIELDS.map((f) => `
      <div class="field">
        <div class="field__top"><label for="f-${f.id}">${esc(t("param." + f.id))}</label>${volBadge(f.id)}</div>
        <div class="field__row">
          <button class="field__btn" data-step="${f.id}" data-dir="-1" aria-label="${esc(t("book.minus"))}: ${esc(t("param." + f.id))}" ${state.sync !== "idle" ? "disabled" : ""}>${ic("minus")}</button>
          <input class="field__input" id="f-${f.id}" data-field="${f.id}" type="text" inputmode="decimal" autocomplete="off" value="${nf(state.vol[f.id], f.dec).replace(/,/g, "")}" ${state.sync !== "idle" ? "disabled" : ""}>
          <button class="field__btn" data-step="${f.id}" data-dir="1" aria-label="${esc(t("book.plus"))}: ${esc(t("param." + f.id))}" ${state.sync !== "idle" ? "disabled" : ""}>${ic("plus")}</button>
        </div>
        <p class="field__hint"><span>${UNIT[f.id] || "pH"}</span><span>${limitLine(f.id).replace(/<span class="chip[\s\S]*$/, "").replace(/<\/?span>/g, "")}</span></p>
      </div>`).join("");
    const points = D.samplePoints.map((p, i) => `<button class="point" role="radio" aria-checked="${state.vol.point === i}" data-point="${i}" ${state.sync !== "idle" ? "disabled" : ""}>${esc(L(p))}</button>`).join("");
    const bact = state.vol.bacteria;
    let syncBlock = "";
    if (state.sync === "idle") {
      syncBlock = `<button class="btn btn--accent btn--lg" data-action="vol-sync" id="vol-sync">${ic("cloud")}${esc(t("vol.save"))}</button>
        <p class="offline">${ic("wifi")}<span>${esc(t("vol.offline"))}</span></p>`;
    } else {
      const s = state.sync;
      const st = (k, on, act) => `<li class="${on ? "done" : act ? "active" : ""}"><span class="tick">${ic("check")}</span>${esc(t(k, { n: val(homeV().households) }))}</li>`;
      syncBlock = `<div class="sync ${s === "done" ? "is-done" : ""}" id="sync" role="status">
          <div class="sync__cloud">${ic("cloud")}</div>
          <ul class="sync__steps">
            ${st("vol.saving", true, false)}
            ${st("vol.sending", s === "done", s === "sending")}
            ${st("vol.synced", s === "done", false)}
          </ul></div>
        ${s === "done" ? `<button class="btn btn--accent btn--lg" data-go="home" id="vol-home">${ic("home")}${esc(t("vol.seeHome"))}</button>
        <button class="btn btn--lg" data-action="vol-again">${ic("plus")}${esc(t("vol.another"))}</button>` : ""}`;
    }
    return `
      <div class="vol-card"><span class="vol-card__badge">${ic("flask")}</span><span><b>${esc(L(D.tester.name))}</b><small>${esc(L(D.tester.trained))}</small></span></div>
      <div class="scr-head"><h2>${esc(t("vol.title"))}</h2>${chip(A("Pre-filled demo values. Type your own to see the result change."))}</div>
      <section><p class="label">${esc(t("vol.point"))}</p><div class="points" role="radiogroup" aria-label="${esc(t("vol.point"))}">${points}</div></section>
      ${fields}
      <div class="field">
        <div class="field__top"><span style="font-weight:700">${esc(t("vol.bactQ"))}</span>${volBadge("bacteria")}</div>
        <div class="bact-toggle" role="radiogroup" aria-label="${esc(t("vol.bactQ"))}">
          <button class="bact-opt" role="radio" aria-checked="${!bact}" data-bact="0" ${state.sync !== "idle" ? "disabled" : ""}><span class="strip"></span>${esc(t("vol.bactNo"))}</button>
          <button class="bact-opt" role="radio" aria-checked="${bact}" data-bact="1" ${state.sync !== "idle" ? "disabled" : ""}><span class="strip strip--bad"></span>${esc(t("vol.bactYes"))}</button>
        </div>
      </div>
      ${volResult()}
      ${syncBlock}`;
  }
  function updateVolLive(skipId) {
    FIELDS.concat([{ id: "bacteria" }]).forEach((f) => {
      const b = $("#badge-" + f.id);
      if (b) b.outerHTML = volBadge(f.id);
    });
    const r = $("#vol-result");
    if (r) r.outerHTML = volResult();
  }
  function startSync() {
    if (state.sync !== "idle") return;
    for (const f of FIELDS) if (!isFinite(state.vol[f.id])) return;
    state.sync = "sending";
    refreshScreen();
    scrollPhone("#sync");
    later(() => {
      const v = homeV();
      const before = assess(v.reading).level;
      v.reading = { tds: state.vol.tds, chlorine: state.vol.chlorine, ph: state.vol.ph, fluoride: state.vol.fluoride, bacteria: state.vol.bacteria };
      v.testedDaysAgo = 0; v.testedTime = nowHHMM(); v.testedBy = "volunteer"; v.testedThisMonth = true;
      state.history[state.history.length - 1] = state.vol.tds;
      const after = assess(v.reading).level;
      state.ringFrom = before !== after ? before : null;
      state.sync = "done";
      state.offFlash = v.id;
      pushFeed("feed.synced", { villageId: v.id, level: after, n: val(v.households) }, "data");
      if (state.screen === "volunteer") refreshScreen();
      const btn = $("#vol-home"); if (btn) btn.focus({ preventScroll: true });
      scrollPhone("#sync");
    }, reduceMotion ? 400 : 1800);
  }

  /* ------------------------------------------------------------------ */
  /* Screen: Impact                                                        */
  /* ------------------------------------------------------------------ */
  function scrImpact() {
    const b = D.impact.before, a = D.impact.after;
    const row = (lbl, v, max, cls, unit, pre = "") => `<div class="cmp__row"><span>${esc(lbl)}</span>
      <div class="cmp__bar"><div class="cmp__fill cmp__fill--${cls}" style="width:${v == null ? 100 : Math.max(3, (v / max) * 100)}%"></div></div>
      <b class="cmp__num">${v == null ? `<small>${esc(t("imp.unknown"))}</small>` : cnt(v, 0, pre)}${unit && v != null ? `<small> ${esc(unit)}</small>` : ""}</b></div>`;
    const block = (key, bv, av, unit, pre = "", note) => {
      const max = Math.max(val(bv) || 0, val(av) || 0) || 1;
      return `<article class="card cmp"><h3><span>${esc(t(key))}</span>${chip(av)}</h3>
        ${row(t("imp.before"), val(bv), max, val(bv) == null ? "unknown" : "before", unit, pre)}
        ${row(t("imp.after"), val(av), max, "after", unit, pre)}</article>`;
    };
    const save = val(b.spend) - val(a.spend);
    const v = homeV();
    const villageYear = save * 12 * val(v.households);
    const facts = factCards();
    const assumptions = [
      [t("imp.spend") + ", " + t("imp.before").toLowerCase(), b.spend], [t("imp.spend") + ", " + t("imp.after").toLowerCase(), a.spend],
      [t("imp.unknowing"), a.unknowingDays], [t("imp.warned"), a.warnedDays], [t("imp.complaint"), a.complaintDays],
      ["", D.impact.salineDaysAfter], ["", D.impact.pooledCanPrice], [t("off.homes"), v.households]
    ].map(([lbl, x]) => `<li>${lbl ? `<b>${esc(lbl)}:</b> ` : ""}${esc(x.note)} ${chip(x)}</li>`).join("");
    return `
      <div class="scr-head"><h2>${esc(t("imp.title", { name: L(D.persona.name) }))}</h2></div>
      <div class="saving"><b>${esc(t("imp.saves", { m: nf(save), y: nf(save * 12) }))}</b>
        <p>${esc(t("imp.village", { h: nf(val(v.households)), village: L(v.name), v: money(villageYear).replace("₹", "") }))} ${chip(A("Saving per home x 12 months x homes on the scheme"))}</p></div>
      ${block("imp.spend", b.spend, a.spend, "", "₹")}
      ${block("imp.unknowing", b.unknowingDays, a.unknowingDays, t("imp.days"))}
      ${block("imp.warned", b.warnedDays, a.warnedDays, t("imp.days"))}
      ${block("imp.complaint", b.complaintDays, a.complaintDays, t("imp.days"))}
      <details class="assume"><summary>${esc(t("imp.assumptions"))}${ic("chevron")}</summary><ul>${assumptions}</ul></details>
      <section><p class="label">${esc(t("imp.context"))}</p><div class="facts">${facts}</div></section>`;
  }
  function factCards() {
    const f = Object.fromEntries(D.facts.map((x) => [x.id, x]));
    return `
      <div class="fact"><p class="fact__num">${nf(val(f.taps.value), 2)} ${state.lang === "ta" ? "கோடி" : "crore"} ${chip(f.taps.value)}</p>
        <p>${esc(t("fact.taps", { v: nf(val(f.taps.value), 2), p: val(f.taps.pct) }))}</p><small>${esc(t("fact.taps.sub"))}</small></div>
      <div class="fact"><p class="fact__num">0 ${chip(f.ftk.value)}</p><p>${esc(t("fact.ftk"))}</p><small>${esc(t("fact.ftk.sub"))}</small></div>
      <div class="fact"><p class="fact__num">${val(f.lpcd.value)} L ${chip(f.lpcd.value)}</p><p>${esc(t("fact.lpcd", { v: val(f.lpcd.value) }))}</p><small>${esc(t("fact.lpcd.sub"))}</small></div>
      <div class="fact"><p class="fact__num">~${val(f.overexploited.value)}% ${chip(f.overexploited.value)}</p><p>${esc(t("fact.over", { v: val(f.overexploited.value) }))}</p><small>${esc(t("fact.over.sub"))}</small></div>`;
  }

  const SCREENS = { home: scrHome, details: scrDetails, alerts: scrAlerts, book: scrBook, complain: scrComplain, volunteer: scrVolunteer, impact: scrImpact };
  const AFTER = { home: afterHome };

  /* ------------------------------------------------------------------ */
  /* Officer view                                                          */
  /* ------------------------------------------------------------------ */
  const LC = { safe: "var(--safe)", caution: "var(--caution)", unsafe: "var(--unsafe)", untested: "var(--untested)" };

  function mapSVG() {
    const land = "M0 0 L382 0 L370 40 L345 110 L318 170 L332 214 L372 232 L432 240 L492 244 L536 252 L542 268 L532 283 L470 283 L420 292 L380 306 L330 322 L260 343 L190 360 L120 376 L60 388 L0 394 Z";
    const marks = state.villages.map((v) => {
      const lvl = vLevel(v);
      const sel = state.offSel === v.id;
      const lx = v.lp === "l" ? v.x - 15 : v.x, ly = v.lp === "a" ? v.y - 15 : v.lp === "b" ? v.y + 25 : v.y + 4;
      const anchor = v.lp === "l" ? "end" : "middle";
      return `<g class="mk ${sel ? "is-sel" : ""}" tabindex="0" role="button" data-vsel="${v.id}" aria-pressed="${sel}" aria-label="${esc(L(v.name) + ": " + t("status." + lvl))}">
        ${lvl === "unsafe" ? `<circle class="halo" cx="${v.x}" cy="${v.y}" r="9" fill="none" stroke="${LC.unsafe}" stroke-width="2"/>` : ""}
        <circle class="sel-ring" cx="${v.x}" cy="${v.y}" r="16"/>
        <circle class="dot" cx="${v.x}" cy="${v.y}" r="9" fill="${lvl === "untested" ? "#0d2740" : LC[lvl]}" ${lvl === "untested" ? `stroke="${LC.untested}" stroke-dasharray="3 2.4" style="stroke-width:2.5"` : ""}/>
        <text class="vlabel" x="${lx}" y="${ly}" text-anchor="${anchor}">${esc(L(v.name))}</text>
      </g>`;
    }).join("");
    return `<svg class="map" viewBox="0 0 600 420" role="group" aria-label="${esc(t("off.map"))}">
      <defs>
        <radialGradient id="sea" cx="80%" cy="70%" r="80%"><stop offset="0" stop-color="#0a2c48"/><stop offset="1" stop-color="#061a2e"/></radialGradient>
        <pattern id="swell" width="40" height="14" patternUnits="userSpaceOnUse"><path d="M0 7 q10 -6 20 0 t20 0" fill="none" stroke="rgba(70,214,203,.08)" stroke-width="1.2"/></pattern>
      </defs>
      <rect width="600" height="420" fill="url(#sea)"/>
      <rect width="600" height="420" fill="url(#swell)"/>
      <path class="land" d="${land}"/>
      <path class="land" d="M553 258 Q575 240 600 236 L600 272 Q578 284 553 272 Z"/>
      <path d="M542 262 L553 265" stroke="rgba(170,220,235,.6)" stroke-width="2" stroke-dasharray="3 2"/>
      <text class="sea-label" x="470" y="120">${esc(t("off.sea1"))}</text>
      <text class="sea-label" x="420" y="390">${esc(t("off.sea2"))}</text>
      <text class="vlabel" x="596" y="228" text-anchor="end" style="fill:var(--mist);font-weight:500">${esc(t("off.island"))}</text>
      ${marks}
    </svg>`;
  }

  function officerSelPanel() {
    const v = village(state.offSel);
    if (!v) return `<p>${esc(t("off.pickVillage"))}</p>`;
    const lvl = vLevel(v), a = assess(v.reading);
    const cell = (id) => {
      const c = a.checks[id];
      const shown = id === "bacteria" ? t(v.reading.bacteria ? "details.found" : "details.notFound") : nf(v.reading[id], DEC[id]);
      return `<div class="vsel__cell" style="--c:${LC[c]}"><small>${esc(t("param." + id))}</small><b>${esc(shown)}</b></div>`;
    };
    const when = v.testedDaysAgo === 0 ? t("off.testedToday") : t("off.days", { n: v.testedDaysAgo });
    return `<div class="vsel">
      <h3>${esc(L(v.name))} <span class="pill pill--${lvl}">${esc(t("status." + lvl))}</span></h3>
      <p class="vsel__advice">${esc(lvl === "untested" ? t("advice.untested") : t(a.advice))}</p>
      <div class="vsel__grid">${["tds", "chlorine", "ph", "fluoride", "bacteria"].map(cell).join("")}</div>
      <p class="vsel__meta"><span>${esc(t("off.lastTest"))}: <b>${esc(when)}</b></span><span>${esc(t("off.homes"))}: <b>${nf(val(v.households))}</b> ${chip(v.households)}</span></p>
      <div class="vsel__actions">
        <button class="btn btn--accent" data-action="off-alert">${ic("bell")}${esc(t("off.sendAlert"))}</button>
        <button class="btn" data-action="off-lab">${ic("lab")}${esc(t("off.requestLab"))}</button>
      </div></div>`;
  }

  function renderOfficer() {
    const vs = state.villages;
    const counts = { unsafe: 0, caution: 0, safe: 0, untested: 0 };
    vs.forEach((v) => counts[vLevel(v)]++);
    const tested = vs.filter((v) => v.testedThisMonth).length;
    const kpi = (k) => `<div class="kpi"><p class="kpi__num"><i style="background:${LC[k]}"></i>${cnt(counts[k])}</p><p class="kpi__lbl">${esc(t("off.count." + k))}</p></div>`;
    const sla = val(D.labSla);
    const labs = [...D.labSamples].sort((a, b) => b.waitingDays - a.waitingDays).map((s) => {
      const over = s.waitingDays > sla;
      const w = clamp((s.waitingDays / 16) * 100, 4, 100);
      return `<tr><td class="id">${esc(s.id)}</td><td>${esc(L(village(s.villageId).name))}</td><td class="hide-xs">${esc(t("test." + s.test))}</td>
        <td class="num"><span class="wait"><span class="wait__bar"><div style="width:${w}%;background:${over ? "var(--unsafe)" : "var(--lagoon)"}"></div></span>
        <b>${esc(t("off.days", { n: s.waitingDays }))}</b>${over ? `<span class="pill pill--unsafe">${esc(t("off.overdue"))}</span>` : ""}</span></td></tr>`;
    }).join("");
    const resp = D.responseTimes.map((r) => {
      const med = val(r.median), tgt = val(r.target), max = 9;
      const over = med > tgt;
      return `<div class="resp__row"><span>${esc(t("stage." + r.stage))}</span>
        <div class="resp__track"><div class="resp__fill" style="width:${(med / max) * 100}%;background:${over ? "var(--caution)" : "var(--lagoon)"}"></div>
        <span class="resp__target" style="left:${(tgt / max) * 100}%"><span>${esc(t("off.target", { n: tgt }))}</span></span></div>
        <span class="resp__val">${nf(med, 1)}</span></div>`;
    }).join("");
    const mine = state.ticket ? [{ id: state.ticket.id, villageId: D.persona.villageId, category: state.ticket.category, ageDays: 0, stage: clamp(state.ticket.step - 1, 1, 4), isNew: true }] : [];
    const open = mine.concat(D.officerComplaints).map((c) => `<li class="${c.isNew ? "is-new" : ""}">
      <span><b>${esc(t("cat." + c.category))}</b>${c.isNew ? ` <span class="pill pill--info">${esc(t("off.new"))}</span>` : ""}<small>${esc(c.id)}, ${esc(L(village(c.villageId).name))}</small></span>
      <span class="pill pill--${c.stage >= 4 ? "safe" : c.stage >= 3 ? "info" : "untested"}">${esc(t("ostage." + c.stage))}</span>
      <span class="age">${esc(t("off.ageDays", { n: c.ageDays }))}</span></li>`).join("");
    const tlist = [...vs].sort((a, b) => Number(a.testedThisMonth) - Number(b.testedThisMonth)).map((v) => v.testedThisMonth
      ? `<button class="tchip ${state.offFlash === v.id ? "flash" : ""}" data-vsel="${v.id}">${ic("check")}<span>${esc(L(v.name))}<small>${esc(v.testedDaysAgo === 0 ? t("off.testedToday") : t("off.testedAgo", { n: v.testedDaysAgo }))}</small></span></button>`
      : `<button class="tchip tchip--no" data-vsel="${v.id}">${ic("x")}<span>${esc(L(v.name))}<small>${esc(t("off.notTested", { n: v.testedDaysAgo }))}</small></span></button>`).join("");
    state.offFlash = null;

    $("#view-officer").innerHTML = `
      <div class="page-head">
        <div><h1>${esc(t("off.title"))}</h1><p>${esc(t("off.sub", { n: vs.length }))} ${chip(A("Illustrative readings for 13 real coastal villages"))}</p></div>
        <div class="kpis">${kpi("unsafe")}${kpi("caution")}${kpi("safe")}${kpi("untested")}</div>
      </div>
      <div class="off-grid">
        <section class="panel panel--map" id="off-map">
          <div class="panel__head"><h2>${esc(t("off.map"))}</h2><p>${esc(t("off.mapNote"))}</p></div>
          ${mapSVG()}
          <div class="map-legend">
            <span><i style="background:var(--safe)"></i>${esc(t("status.safe"))}</span>
            <span><i style="background:var(--caution)"></i>${esc(t("status.caution"))}</span>
            <span><i style="background:var(--unsafe)"></i>${esc(t("status.unsafe"))}</span>
            <span><i style="border:2px dashed var(--untested)"></i>${esc(t("off.count.untested"))}</span>
          </div>
        </section>
        <section class="panel" id="off-sel" aria-live="polite">${officerSelPanel()}</section>
        <section class="panel" id="off-tested">
          <div class="panel__head"><h2>${esc(t("off.tested"))}</h2><p>${esc(t("off.testedSub", { a: tested, b: vs.length }))}</p></div>
          <div class="tested__bar"><div style="width:${(tested / vs.length) * 100}%"></div></div>
          <div class="tested__list">${tlist}</div>
        </section>
        <section class="panel" id="off-lab">
          <div class="panel__head"><h2>${esc(t("off.lab"))}</h2><p>${esc(t("off.labSub", { lab: L(D.labName), n: sla }))} ${chip(D.labSla)}</p></div>
          <div class="table-wrap"><table class="table">
            <thead><tr><th>${esc(t("off.col.sample"))}</th><th>${esc(t("off.col.village"))}</th><th class="hide-xs">${esc(t("off.col.test"))}</th><th class="num">${esc(t("off.col.waiting"))}</th></tr></thead>
            <tbody>${labs}</tbody></table></div>
        </section>
        <section class="panel" id="off-resp">
          <div class="panel__head"><h2>${esc(t("off.resp"))}</h2><p>${esc(t("off.respSub"))} ${chip(D.responseTimes[2].median)}</p></div>
          <div class="resp">${resp}</div>
          <p class="sub-h">${esc(t("off.open"))}</p>
          <ul class="open-list">${open}</ul>
        </section>
      </div>`;
    countUp($("#view-officer"));
  }
  function renderOfficerSel() {
    const p = $("#off-sel"); if (p) p.innerHTML = officerSelPanel();
    $$(".mk").forEach((m) => { const on = m.dataset.vsel === state.offSel; m.classList.toggle("is-sel", on); m.setAttribute("aria-pressed", String(on)); });
  }

  /* ------------------------------------------------------------------ */
  /* Under the hood                                                        */
  /* ------------------------------------------------------------------ */
  function archSVG() {
    const N = {
      family: [30, 186, 170], app: [250, 186, 190], msg: [250, 40, 190], upi: [250, 332, 190],
      core: [510, 186, 200], jjm: [780, 40, 190], twad: [780, 186, 190], vol: [780, 332, 190], officer: [510, 332, 200]
    };
    const H = 66;
    const cx = (k) => N[k][0] + N[k][2] / 2, cy = (k) => N[k][1] + H / 2;
    const L_ = (k) => N[k][0], R_ = (k) => N[k][0] + N[k][2], T_ = (k) => N[k][1], B_ = (k) => N[k][1] + H;
    const edges = [
      ["e1", `M${R_("family")} ${cy("family")} H${L_("app")}`, "", false],
      ["e2", `M${R_("app")} ${cy("app")} H${L_("core")}`, "", false],
      ["e3", `M${L_("core")} ${cy("core") - 18} C 470 ${cy("core") - 18}, 470 ${cy("msg")}, ${R_("msg")} ${cy("msg")}`, "alerts", false],
      ["e4", `M${L_("msg")} ${cy("msg")} C 140 ${cy("msg")}, ${cx("family")} 120, ${cx("family")} ${T_("family")}`, "WhatsApp / SMS", false],
      ["e5", `M${cx("app")} ${B_("app")} V${T_("upi")}`, "UPI", true],
      ["e6", `M${R_("upi")} ${cy("upi")} C 470 ${cy("upi")}, 470 ${cy("core") + 18}, ${L_("core")} ${cy("core") + 18}`, "", true],
      ["e7", `M${L_("jjm")} ${cy("jjm")} C 740 ${cy("jjm")}, 740 ${cy("core") - 18}, ${R_("core")} ${cy("core") - 18}`, "", false],
      ["e8", `M${L_("twad")} ${cy("twad")} H${R_("core")}`, "", false],
      ["e9", `M${L_("vol")} ${cy("vol")} C 740 ${cy("vol")}, 740 ${cy("core") + 18}, ${R_("core")} ${cy("core") + 18}`, "", false],
      ["e10", `M${cx("core")} ${B_("core")} V${T_("officer")}`, "", false],
      ["e11", `M${cx("twad")} ${T_("twad")} V${B_("jjm")}`, "", false]
    ];
    const labels = [
      [cx("app") - 8, 296, "UPI", "end"], [470, 98, t("nav.alerts"), "middle"], [cx("family") + 6, 112, "WhatsApp / SMS", "start"]
    ];
    const nodes = Object.keys(N).map((k) => {
      const [x, y, w] = N[k];
      const cls = k === "core" ? "node node--core" : ["jjm", "twad", "upi", "msg"].includes(k) ? "node node--ext" : "node";
      return `<g class="${cls}"><rect x="${x}" y="${y}" width="${w}" height="${H}" rx="16"/>
        <text class="t" x="${x + w / 2}" y="${y + 29}" text-anchor="middle">${esc(t("node." + k))}</text>
        <text class="s" x="${x + w / 2}" y="${y + 48}" text-anchor="middle">${esc(t("node." + k + ".sub"))}</text></g>`;
    }).join("");
    const paths = edges.map(([id, d, , m]) => `<path id="${id}" class="edge ${m ? "edge--money" : ""}" d="${d}"/>`).join("");
    const pkts = reduceMotion ? "" : edges.map(([id, , , m], i) => `<circle r="4" class="pkt ${m ? "pkt--money" : ""}"><animateMotion dur="${2.6 + (i % 4) * 0.5}s" begin="${(i * 0.37).toFixed(2)}s" repeatCount="indefinite"><mpath href="#${id}"/></animateMotion></circle>`).join("");
    const lbls = labels.map(([x, y, s, a]) => `<text class="elabel" x="${x}" y="${y}" text-anchor="${a}">${esc(s)}</text>`).join("");
    return `<svg class="arch" viewBox="0 0 1000 430" role="img" aria-label="${esc(t("hood.arch"))}">${paths}${pkts}${nodes}${lbls}</svg>`;
  }

  function renderHood() {
    const rows = D.dataSources.map((s) => `<tr><td><b>${esc(t("src." + s.id))}</b></td><td>${esc(t("src." + s.id + ".gives"))}</td>
      <td><span class="access access--${s.access}">${esc(t("access." + s.access))}</span></td></tr>`).join("");
    const S = state.sim;
    const sl = (id, lbl, min, max, v, chipObj) => `<div class="ctrl"><div class="ctrl__top"><label for="${id}">${esc(t(lbl))} ${chip(chipObj)}</label><span class="ctrl__val" id="${id}-v"></span></div>
      <input type="range" id="${id}" min="${min}" max="${max}" step="1" value="${v}"><div class="ctrl__scale"><span>${id === "sim-users" ? "100" : min}</span><span>${id === "sim-users" ? "10,00,000" : max}</span></div></div>`;
    const cost = (id, lbl, v, step, chipObj) => `<div class="cost"><label for="${id}">${esc(t(lbl))} ${chip(chipObj)}</label><input id="${id}" type="number" min="0" step="${step}" value="${v}" inputmode="decimal"></div>`;
    $("#view-hood").innerHTML = `
      <div class="page-head"><div><h1>${esc(t("hood.title"))}</h1><p>${esc(t("hood.sub"))}</p></div></div>
      <div class="hood-grid">
        <section class="panel" id="hood-arch">
          <div class="panel__head"><h2>${esc(t("hood.arch"))}</h2></div>
          ${archSVG()}
          <p class="arch-note"><span><i></i>${esc(t("hood.archNote").split(". ")[0])}.</span><span><i class="m"></i>${esc(t("hood.archNote").split(". ")[1] || "")}</span></p>
        </section>
        <section class="panel" id="hood-sources">
          <div class="panel__head"><h2>${esc(t("hood.sources"))}</h2></div>
          <div class="table-wrap"><table class="table"><thead><tr><th>${esc(t("col.source"))}</th><th>${esc(t("col.gives"))}</th><th>${esc(t("col.access"))}</th></tr></thead><tbody>${rows}</tbody></table></div>
        </section>
        <section class="panel" id="hood-sim">
          <div class="panel__head"><h2>${esc(t("sim.title"))}</h2><p>${esc(t("sim.sub"))}</p></div>
          <div class="sim">
            <div>
              ${sl("sim-users", "sim.users", 0, 1000, usersToSlider(S.users), D.scale.users)}
              ${sl("sim-msgs", "sim.msgs", 0, 60, S.msgs, D.scale.messagesPerUser)}
              ${sl("sim-books", "sim.books", 0, 20, S.books, D.scale.bookingsPerUser)}
              <p class="sub-h">${esc(t("sim.costs"))}</p>
              <div class="costs">
                ${cost("sim-cpm", "sim.costMsg", S.cpm, 0.01, D.scale.costPerMessage)}
                ${cost("sim-cpt", "sim.costTxn", S.cpt, 0.05, D.scale.costPerTxn)}
                ${cost("sim-hb", "sim.hostBase", S.hb, 500, D.scale.hostingBase)}
                ${cost("sim-hp", "sim.hostPer", S.hp, 5, D.scale.hostingPer1000)}
              </div>
            </div>
            <div id="sim-out" aria-live="polite"></div>
          </div>
        </section>
        <section class="panel" id="hood-facts">
          <div class="panel__head"><h2>${esc(t("hood.facts"))}</h2></div>
          <div class="facts" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">${factCards()}</div>
        </section>
      </div>`;
    updateSim();
  }

  const usersToSlider = (u) => Math.round((Math.log10(u / 100) / 4) * 1000);
  function sliderToUsers(s) {
    const raw = 100 * Math.pow(10, (4 * s) / 1000);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)) - 1);
    return clamp(Math.round(raw / mag) * mag, 100, 1000000);
  }

  function computeSim() {
    const S = state.sim, C = D.scale, U = S.users;
    const msgCost = U * S.msgs * S.cpm, txnCost = U * S.books * S.cpt, host = S.hb + (S.hp * U) / 1000;
    const total = msgCost + txnCost + host;
    const reqs = U * (val(C.appOpensPerUser) * val(C.requestsPerOpen) + S.books * val(C.requestsPerBooking) + S.msgs);
    const avg = reqs / (30 * 86400), peak = avg * val(C.peakFactor);
    const broadcast = U / val(C.whatsappThroughput);
    const villages = Math.ceil(U / val(C.householdsPerVillage));
    const tests = villages * val(C.testsPerVillage);
    const caps = [
      { k: "server", need: peak, cap: val(C.serverCapacity), dec: 1, perU: peak / U },
      { k: "field", need: tests, cap: val(C.volunteers) * val(C.testsPerVolunteer), perU: tests / U },
      { k: "lab", need: villages * val(C.labSamplesPerVillage), cap: val(C.labCapacity), perU: (villages * val(C.labSamplesPerVillage)) / U },
      { k: "entry", need: tests, cap: Math.round(val(C.volunteers) * val(C.dataEntryShare) * val(C.testsPerVolunteer)), perU: tests / U },
      { k: "complaints", need: U * val(C.complaintRate), cap: val(C.fieldStaff) * val(C.resolutionsPerStaff), perU: val(C.complaintRate) }
    ].map((c) => ({ ...c, u: c.need / c.cap, breakAt: c.cap / (c.perU || 1e-9) }));
    return { msgCost, txnCost, host, total, avg, peak, broadcast, caps };
  }
  function dur(sec) {
    if (sec < 90) return t("sim.sec", { n: nf(Math.max(1, Math.round(sec))) });
    if (sec < 5400) return t("sim.min", { n: nf(sec / 60, sec < 600 ? 1 : 0) });
    return t("sim.hr", { n: nf(sec / 3600, 1) });
  }
  function updateSim() {
    const out = $("#sim-out"); if (!out) return;
    const S = state.sim, r = computeSim();
    const setV = (id, txt) => { const e = $("#" + id + "-v"); if (e) e.textContent = txt; };
    setV("sim-users", nf(S.users)); setV("sim-msgs", S.msgs); setV("sim-books", S.books);
    $$("#view-hood input[type=range]").forEach((rg) => rg.style.setProperty("--p", ((rg.value - rg.min) / (rg.max - rg.min)) * 100 + "%"));
    const pct = (x) => (r.total ? (x / r.total) * 100 : 0);
    const sorted = [...r.caps].sort((a, b) => b.u - a.u);
    const first = sorted[0];
    const brk = sorted.map((c) => {
      const p = c.u * 100;
      const col = p >= 100 ? "var(--unsafe)" : p >= 70 ? "var(--caution)" : "var(--lagoon)";
      const isFirst = c === first && p >= 100;
      return `<div class="brk ${isFirst ? "first" : ""}"><span><b>${esc(t("cap." + c.k))}</b>
        <small>${esc(t("cap." + c.k + ".d", { need: nf(c.need, c.dec || 0), cap: nf(c.cap) }))}</small>
        ${isFirst ? `<span class="first-flag">${ic("alert")}${esc(t("sim.firstBreak", { n: nf(Math.round(c.breakAt / 1000) * 1000 || Math.round(c.breakAt)) }))}</span>` : ""}</span>
        <div class="brk__track"><div class="brk__fill" style="width:${clamp(p, 1, 100)}%;background:${col}"></div><span class="brk__cap"></span></div>
        <span class="brk__pct" style="color:${col}">${p < 1 ? "<1" : nf(p)}%</span></div>`;
    }).join("");
    out.innerHTML = `
      <div class="outs">
        <div class="out out--big"><span><small>${esc(t("sim.monthly"))}</small><b>${money(r.total)}</b><small>${esc(t("sim.perUser", { v: nf(r.total / S.users, 2) }))}</small></span>
          <span style="flex:1;min-width:180px"><span class="split"><div style="width:${pct(r.msgCost)}%;background:var(--lagoon)"></div><div style="width:${pct(r.txnCost)}%;background:var(--safe)"></div><div style="width:${pct(r.host)}%;background:#8ca0ff"></div></span>
          <span class="split-legend"><span><i style="background:var(--lagoon)"></i>${esc(t("sim.part.msg"))} ${money(r.msgCost)}</span><span><i style="background:var(--safe)"></i>${esc(t("sim.part.txn"))} ${money(r.txnCost)}</span><span><i style="background:#8ca0ff"></i>${esc(t("sim.part.host"))} ${money(r.host)}</span></span></span></div>
        <div class="out"><small>${esc(t("sim.avgTps"))}</small><b>${nf(r.avg, r.avg < 10 ? 2 : 0)}</b></div>
        <div class="out"><small>${esc(t("sim.peakTps"))} ${chip(D.scale.peakFactor)}</small><b>${nf(r.peak, r.peak < 10 ? 1 : 0)}</b></div>
        <div class="out"><small>${esc(t("sim.broadcast"))} ${chip(D.scale.whatsappThroughput)}</small><b>${esc(dur(r.broadcast))}</b></div>
      </div>
      <p class="sub-h">${ic("alert")}${esc(t("sim.breaks"))} ${chip(A("Capacities: " + [D.scale.volunteers, D.scale.labCapacity, D.scale.fieldStaff, D.scale.serverCapacity].map((x) => x.note + " = " + nf(x.v)).join("; ")))}</p>
      <p style="color:var(--mist);font-size:14px;margin-bottom:10px">${esc(t("sim.breaksSub"))}</p>
      <div class="breaks">${brk}</div>
      <p class="verdict">${esc(first.u < 1 ? t("sim.ok") + ". " : "")}${esc(t("sim.verdict"))}</p>`;
  }
  function animateUsersTo(target) {
    const rg = $("#sim-users"); if (!rg) return;
    const from = +rg.value, to = usersToSlider(target);
    if (reduceMotion) { rg.value = to; state.sim.users = target; updateSim(); return; }
    const t0 = performance.now(), d = 1800;
    const step = (now) => {
      const p = clamp((now - t0) / d, 0, 1), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      rg.value = Math.round(from + (to - from) * e);
      state.sim.users = p >= 1 ? target : sliderToUsers(+rg.value);
      updateSim();
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------ */
  /* Presenter mode                                                        */
  /* ------------------------------------------------------------------ */
  const STEPS = [
    { go() { setView("app"); nav("home"); spot("#ring"); } },
    { go() { setView("app"); nav("home"); later(() => { scrollPhone("#trend"); spot("#trend"); }, 450); } },
    { go() { setView("app"); nav("details"); later(() => spot("#p-tds"), 450); } },
    { go() { setView("app"); nav("alerts"); later(() => phoneBanner(t("alerts.pushTitle", { village: L(homeV().name) }), t("alerts.pushBody"), t("alerts.now")), 700); } },
    { go() { setView("app"); state.book = { type: "can", qty: 2, slot: "today" }; nav("book"); refreshScreen(); later(() => { scrollPhone("#pay-btn"); spot("#pay-btn"); }, 450); } },
    { go() { setView("app"); if (state.screen !== "book") nav("book"); later(() => { if (!state.pay) openPay(); later(confirmPay, 900); }, 400); } },
    { go() {
        setView("app"); nav("complain");
        if (!state.ticket) {
          state.comp.category = "salty"; state.comp.photo = "sample";
          refreshScreen();
          later(() => { spot("#comp-send"); later(sendComplaint, 1100); }, 500);
        }
      } },
    { go() { setView("app"); nav("volunteer"); } },
    { go() {
        setView("app");
        if (state.sync === "idle") {
          nav("volunteer");
          later(() => { startSync(); later(() => nav("home"), reduceMotion ? 900 : 2900); }, 500);
        } else nav("home");
      } },
    { go() { setView("app"); nav("impact"); } },
    { go() { state.offSel = D.persona.villageId; setView("officer"); renderOfficer(); } },
    { go() { setView("hood"); later(() => $("#hood-arch").scrollIntoView({ behavior: "auto", block: "start" }), 100); } },
    { go() { setView("hood"); later(() => { $("#hood-sim").scrollIntoView({ behavior: "auto", block: "start" }); later(() => animateUsersTo(1000000), 600); }, 100); } },
    { go() { setView("app"); nav("home"); spot("#ring"); } }
  ];
  function spot(sel) {
    $$(".pm-spot").forEach((e) => e.classList.remove("pm-spot"));
    const el = $(sel); if (!el) return;
    void el.offsetWidth;
    el.classList.add("pm-spot");
  }
  function scrollPhone(sel) {
    const el = $(sel), sc = $("#screens .screen:not(.leave)");
    if (!el || !sc) return;
    const top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
    const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--k")) || 1;
    sc.scrollTo({ top: top / k - 20, behavior: reduceMotion ? "auto" : "smooth" });
  }
  let pmTick = null;
  function pmStart() {
    state.pm = { on: true, i: 0, start: Date.now() };
    document.body.classList.add("presenting");
    $("#pm").hidden = false;
    fitPhone();
    pmGo(0);
    clearInterval(pmTick);
    pmTick = setInterval(updateTimer, 1000);
  }
  function pmStop() {
    state.pm.on = false;
    document.body.classList.remove("presenting");
    $("#pm").hidden = true;
    clearInterval(pmTick);
    $$(".pm-spot").forEach((e) => e.classList.remove("pm-spot"));
    fitPhone();
  }
  function pmGo(i) {
    state.pm.i = clamp(i, 0, STEPS.length - 1);
    renderPM();
    STEPS[state.pm.i].go();
  }
  function renderPM() {
    const i = state.pm.i, n = STEPS.length;
    $("#pm").innerHTML = `
      <div class="pm__bar" aria-hidden="true">${STEPS.map((_, k) => `<span class="${k <= i ? "on" : ""}"></span>`).join("")}</div>
      <div class="pm__body">
        <p class="pm__count">${i + 1}<small>/ ${n}</small></p>
        <div><p class="pm__title">${esc(t("pm.s" + (i + 1) + ".t"))}</p><p class="pm__cap" aria-live="polite">${esc(t("pm.s" + (i + 1) + ".c"))}</p></div>
        <div class="pm__ctrl">
          <button class="btn" data-pm="prev" ${i === 0 ? "disabled" : ""} aria-label="${esc(t("pm.prev"))}">${ic("back")}</button>
          ${i === n - 1 ? `<button class="btn btn--accent" data-pm="exit">${esc(t("pm.exit"))}</button>` : `<button class="btn btn--accent" data-pm="next">${esc(t("pm.next"))}${ic("chevron")}</button>`}
          <button class="btn btn--ghost" data-pm="exit" aria-label="${esc(t("pm.exit"))}">${ic("x")}</button>
        </div>
      </div>
      <div class="pm__foot"><span>${esc(t("pm.label"))}. ${esc(t("pm.keys"))}</span><span class="pm__timer" id="pm-timer"></span></div>`;
    updateTimer();
  }
  function updateTimer() {
    const el = $("#pm-timer"); if (!el) return;
    const s = Math.floor((Date.now() - state.pm.start) / 1000);
    el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} / 3:00`;
    el.classList.toggle("over", s > 180);
  }

  /* ------------------------------------------------------------------ */
  /* Phone scaling (desktop shows a device frame scaled to fit)            */
  /* ------------------------------------------------------------------ */
  function fitPhone() {
    const wrap = $("#device-wrap"), dev = $("#device");
    if (!wrap || !dev) return;
    const topbar = $(".topbar").offsetHeight;
    document.documentElement.style.setProperty("--topbar", topbar + "px");
    if (window.innerWidth <= 560) { document.documentElement.style.setProperty("--k", 1); wrap.style.width = ""; wrap.style.height = ""; dev.style.transform = ""; return; }
    const reserve = state.pm.on ? 196 : 24;
    const availH = window.innerHeight - topbar - 20 - reserve;
    const availW = Math.min(window.innerWidth - 32, 520);
    const k = clamp(Math.min(availH / 868, availW / 414), 0.55, 1.12);
    dev.style.transform = `scale(${k})`;
    wrap.style.width = 414 * k + "px";
    wrap.style.height = 868 * k + "px";
    document.documentElement.style.setProperty("--k", k);
  }
  window.addEventListener("resize", fitPhone);

  /* ------------------------------------------------------------------ */
  /* Events                                                                */
  /* ------------------------------------------------------------------ */
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) { nav(go.dataset.go); return; }

    const tab = e.target.closest(".tab");
    if (tab) { setView(tab.dataset.view); return; }

    const lang = e.target.closest("[data-lang]");
    if (lang) { state.lang = lang.dataset.lang; store.set("lang", state.lang); renderAll(); return; }

    const pm = e.target.closest("[data-pm]");
    if (pm) { const a = pm.dataset.pm; if (a === "next") pmGo(state.pm.i + 1); else if (a === "prev") pmGo(state.pm.i - 1); else pmStop(); return; }

    const vsel = e.target.closest("[data-vsel]");
    if (vsel) { state.offSel = vsel.dataset.vsel; renderOfficerSel(); if (window.innerWidth < 1100) $("#off-sel").scrollIntoView({ behavior: "smooth", block: "nearest" }); return; }

    const bt = e.target.closest("[data-btype]");
    if (bt) { state.book.type = bt.dataset.btype; state.book.qty = D.products[bt.dataset.btype].default; refreshScreen(); return; }
    const sl = e.target.closest("[data-slot]");
    if (sl) { state.book.slot = sl.dataset.slot; refreshScreen(); return; }
    const pref = e.target.closest("[data-pref]");
    if (pref) { const k = pref.dataset.pref; state.prefs[k] = !state.prefs[k]; pref.setAttribute("aria-checked", String(state.prefs[k])); return; }
    const cat = e.target.closest("[data-cat]");
    if (cat) { state.comp.category = cat.dataset.cat; refreshScreen(); return; }
    const pt = e.target.closest("[data-point]");
    if (pt) { state.vol.point = +pt.dataset.point; refreshScreen(); return; }
    const bc = e.target.closest("[data-bact]");
    if (bc) { state.vol.bacteria = bc.dataset.bact === "1"; $$("[data-bact]").forEach((b) => b.setAttribute("aria-checked", String((b.dataset.bact === "1") === state.vol.bacteria))); updateVolLive(); return; }
    const stp = e.target.closest("[data-step]");
    if (stp) {
      const f = FIELDS.find((x) => x.id === stp.dataset.step);
      const cur = isFinite(state.vol[f.id]) ? state.vol[f.id] : 0;
      const nv = clamp(Math.round((cur + f.step * +stp.dataset.dir) * 10) / 10, f.min, f.max);
      state.vol[f.id] = nv;
      const inp = $("#f-" + f.id); inp.value = nf(nv, f.dec).replace(/,/g, ""); inp.removeAttribute("aria-invalid");
      updateVolLive();
      return;
    }

    const act = e.target.closest("[data-action]");
    if (!act || !act.dataset.action) return;
    switch (act.dataset.action) {
      case "book-tomorrow": state.book = { type: "can", qty: D.products.can.default, slot: "tomorrow" }; nav("book"); break;
      case "qty-": state.book.qty = Math.max(1, state.book.qty - 1); refreshScreen(); break;
      case "qty+": state.book.qty = Math.min(prod().max, state.book.qty + 1); refreshScreen(); break;
      case "pay": openPay(); break;
      case "pay-confirm": confirmPay(); break;
      case "pay-cancel": closeSheet(false); break;
      case "pay-close": closeSheet(false); break;
      case "share": toast(t("pay.shared"), "share"); break;
      case "test-alert":
        phoneBanner(t("alerts.testTitle"), t("alerts.testBody"), t("alerts.now"));
        pushFeed("feed.testAlert", {}, "alert");
        break;
      case "photo-pick": $("#photo-input").click(); break;
      case "photo-sample": state.comp.photo = "sample"; refreshScreen(); break;
      case "photo-remove":
        if (state.comp.photo && state.comp.photo !== "sample") URL.revokeObjectURL(state.comp.photo);
        state.comp.photo = null; refreshScreen(); break;
      case "comp-send": sendComplaint(); break;
      case "ff": state.ticket.step = 4; state.ticket.just = 4; refreshScreen(); break;
      case "fixed-yes": state.ticket.step = 5; state.ticket.just = 5; pushFeed("feed.resolved", { id: state.ticket.id }, "ticket"); refreshScreen(); break;
      case "fixed-no": state.ticket.reopened = true; pushFeed("feed.reopened", { id: state.ticket.id }, "ticket"); refreshScreen(); break;
      case "comp-new": state.ticket = null; state.comp = { category: null, photo: null, note: "" }; refreshScreen(); break;
      case "vol-sync": startSync(); break;
      case "vol-again": state.sync = "idle"; refreshScreen(); break;
      case "off-alert": {
        const v = village(state.offSel);
        toast(t("off.alertSentToast", { n: nf(val(v.households)), village: L(v.name) }), "bell");
        pushFeed("feed.officerAlert", { villageId: v.id, n: nf(val(v.households)) }, "officer");
        break;
      }
      case "off-lab": {
        const v = village(state.offSel);
        toast(t("off.labToast", { village: L(v.name) }), "lab");
        pushFeed("feed.labReq", { villageId: v.id }, "officer");
        break;
      }
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target.id === "photo-input" && e.target.files && e.target.files[0]) {
      if (state.comp.photo && state.comp.photo !== "sample") URL.revokeObjectURL(state.comp.photo);
      state.comp.photo = URL.createObjectURL(e.target.files[0]);
      refreshScreen();
    }
  });

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el.id === "comp-note") { state.comp.note = el.value; return; }
    if (el.dataset && el.dataset.field) {
      const raw = el.value.replace(",", ".").trim();
      const n = raw === "" ? NaN : Number(raw);
      const f = FIELDS.find((x) => x.id === el.dataset.field);
      if (isFinite(n) && n >= f.min && n <= f.max) { state.vol[f.id] = n; el.removeAttribute("aria-invalid"); }
      else { state.vol[f.id] = NaN; el.setAttribute("aria-invalid", "true"); }
      if (isFinite(state.vol[f.id])) updateVolLive();
      const sb = $("#vol-sync"); if (sb) sb.disabled = FIELDS.some((x) => !isFinite(state.vol[x.id]));
      return;
    }
    if (el.id === "sim-users") { state.sim.users = sliderToUsers(+el.value); updateSim(); return; }
    if (el.id === "sim-msgs") { state.sim.msgs = +el.value; updateSim(); return; }
    if (el.id === "sim-books") { state.sim.books = +el.value; updateSim(); return; }
    const costMap = { "sim-cpm": "cpm", "sim-cpt": "cpt", "sim-hb": "hb", "sim-hp": "hp" };
    if (costMap[el.id]) { const n = parseFloat(el.value); state.sim[costMap[el.id]] = isFinite(n) && n >= 0 ? n : 0; updateSim(); }
  });

  document.addEventListener("keydown", (e) => {
    const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
    // Map markers act as buttons
    if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("mk")) {
      e.preventDefault(); state.offSel = e.target.dataset.vsel; renderOfficerSel(); return;
    }
    // Tabs: arrow keys move between them
    if (e.target.classList && e.target.classList.contains("tab") && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      const tabs = $$(".tab"); const i = tabs.indexOf(e.target);
      const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); setView(n.dataset.view); e.preventDefault(); return;
    }
    if (e.key === "Escape") {
      if (state.pay && state.pay.stage !== "processing") { closeSheet(false); return; }
      if (state.pm.on) { pmStop(); return; }
    }
    if (typing) return;
    if ((e.key === "p" || e.key === "P") && !e.metaKey && !e.ctrlKey && !e.altKey) { state.pm.on ? pmStop() : pmStart(); e.preventDefault(); return; }
    if (state.pm.on) {
      if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !e.target.closest("button"))) { e.preventDefault(); pmGo(state.pm.i + 1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); pmGo(state.pm.i - 1); }
    }
  });

  $("#btn-present").addEventListener("click", () => (state.pm.on ? pmStop() : pmStart()));
  $("#btn-reset").addEventListener("click", () => {
    clearTimers();
    const lang = state.lang, pmOn = state.pm.on;
    if (pmOn) pmStop();
    state = freshState();
    state.lang = lang;
    $("#phone-layer").innerHTML = "";
    boot();
    toast(t("btn.reset"), "reset");
  });

  // Status-bar clock
  function tickClock() { const d = new Date(); $("#clock").textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; }
  tickClock(); setInterval(tickClock, 30000);

  /* ------------------------------------------------------------------ */
  /* Boot                                                                  */
  /* ------------------------------------------------------------------ */
  function boot() {
    const v = homeV();
    state.feed = [];
    state.feed.push({ key: "feed.alertSent", vars: { villageId: v.id, n: nf(val(v.households)) }, kind: "alert", at: "18:05", id: "a" });
    state.feed.unshift({ key: "feed.boot", vars: { villageId: v.id, tds: nf(v.reading.tds) }, kind: "data", at: v.testedTime || "6:40", id: "b" });
    renderAll();
  }
  boot();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPhone);
})();
