/* ==========================================================================
   AURELIA — UI layer
   Theme, nav, reveals, date-range picker, guest stepper, favourites,
   booking state (localStorage), toasts, card templates.
   ========================================================================== */
(function () {
  "use strict";

  const AU = {};
  window.AU = AU;

  /* ?shot=1 — deterministic captures: kill entrance animations so a
     screenshot lands on the finished state (also handy for demos). */
  if (location.search.includes("shot")) document.documentElement.classList.add("no-anim");

  /* ---------------------------------------------------------------- helpers */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  AU.$ = $; AU.$$ = $$;

  AU.esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  AU.money = (n) => "$" + Math.round(n).toLocaleString("en-US");

  AU.img = (p) => "assets/img/" + p;

  const MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  const DOW = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

  AU.dateKey = (d) => d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
  AU.parseKey = (k) => {
    const p = String(k).split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  };
  AU.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  AU.fmtDate = (k, opts) => {
    if (!k) return "—";
    const d = AU.parseKey(k);
    return d.toLocaleDateString("en-GB", opts || { day: "numeric", month: "short", year: "numeric" });
  };
  AU.nights = (from, to) => {
    if (!from || !to) return 0;
    const a = AU.parseKey(from), b = AU.parseKey(to);
    const n = Math.round((b - a) / 86400000);
    return n > 0 ? n : 0;
  };
  AU.today = () => AU.dateKey(new Date());

  /* ------------------------------------------------------- persistent state */
  const KEY = "aurelia.v1";
  const readStore = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } };
  const store = readStore();

  const defaults = {
    from: null, to: null, adults: 2, rooms: 1, favs: [], theme: null,
    filters: { max: 2000, minRating: 0, amenities: [], sort: "recommended" },
  };
  AU.state = Object.assign({}, defaults, store);
  AU.save = function () {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        from: AU.state.from, to: AU.state.to, adults: AU.state.adults, rooms: AU.state.rooms,
        favs: AU.state.favs, theme: AU.state.theme, filters: AU.state.filters,
      }));
    } catch (e) { /* private mode */ }
  };
  if (!AU.state.from) {
    AU.state.from = AU.dateKey(AU.addDays(new Date(), 14));
    AU.state.to = AU.dateKey(AU.addDays(new Date(), 17));
  }

  /* URL hand-off: hotels.html?h=maree keeps the selected stay */
  const params = new URLSearchParams(location.search);
  AU.params = params;
  if (params.get("from")) AU.state.from = params.get("from");
  if (params.get("to")) AU.state.to = params.get("to");
  if (params.get("adults")) AU.state.adults = Number(params.get("adults"));
  if (params.get("rooms")) AU.state.rooms = Number(params.get("rooms"));
  if (params.get("q")) AU.state.q = params.get("q").toLowerCase();

  /* ------------------------------------------------------------------- icons */
  const svg = (p, extra) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
      stroke-linecap="round" stroke-linejoin="round" ${extra || ""}>${p}</svg>`;
  AU.icons = {
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>'),
    calendar: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    users: svg('<path d="M16 20v-1.5A4 4 0 0 0 12 15H7a4 4 0 0 0-4 4v1.5"/><circle cx="9.5" cy="8" r="3.2"/><path d="M17 15.5l4 4M21 15.5l-4 4"/>'),
    star: svg('<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4.1 1 5.8-5.1-2.9-5.1 2.9 1-5.8L3.9 9.6l5.7-.8z" fill="currentColor" stroke="none"/>'),
    heart: svg('<path d="M12 20.2 4.6 13a4.7 4.7 0 0 1 0-6.6 4.7 4.7 0 0 1 6.6 0l.8.8.8-.8a4.7 4.7 0 0 1 6.6 0 4.7 4.7 0 0 1 0 6.6z"/>'),
    arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    minus: svg('<path d="M5 12h14"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    check: svg('<path d="M4 12.5l5 5L20 6.5"/>'),
    moon: svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h11"/>'),
    pin: svg('<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    wifi: svg('<path d="M2.5 8.5a15 15 0 0 1 19 0M5.5 12.5a10 10 0 0 1 13 0M9 16.4a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1.2" fill="currentColor" stroke="none"/>'),
    wifiOff: svg('<path d="M4 4l16 16"/>'),
    pool: svg('<path d="M3 18c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2M3 13c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2M8 9V4M16 9V4"/>'),
    spa: svg('<path d="M12 21c-5 0-8-3-8-8 5-2 8-6 8-10 0 4 3 8 8 10 0 5-3 8-8 8z"/>'),
    food: svg('<path d="M5 3v8a3 3 0 0 0 3 3h.5v7M8.5 3v8M15 3v18M15 8h3a3 3 0 0 1 0 6h-3"/>'),
    bar: svg('<path d="M4 5h16l-8 9v6M8 20h8"/><path d="M9.5 9.5l5-5"/>'),
    fire: svg('<path d="M12 21c4 0 6.5-2.6 6.5-6 0-4-4-6-4-9 0 0-2.5 2-2.5 5 0-1.5-1-3-3-3 0 3-3.5 4-3.5 7.5C5.5 18.4 8 21 12 21z"/>'),
    gym: svg('<path d="M4 9v6M20 9v6M8 6v12M16 6v12M8 12h8"/>'),
    car: svg('<path d="M4 15l2-5.5A2 2 0 0 1 8 8h8a2 2 0 0 1 2 1.5L20 15v4h-3l-1-2H8l-1 2H4z"/><path d="M6 15h12"/>'),
    snow: svg('<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>'),
    bed: svg('<path d="M3 18v-5h18v5M3 13V8M21 18v-3"/><path d="M7 13v-3h5v3"/>'),
    view: svg('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="3"/>'),
    size: svg('<path d="M4 4h6M4 4v6M20 20h-6M20 20v-6"/><path d="M4 20l6-6M20 4l-6 6"/>'),
    trash: svg('<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>'),
    filter: svg('<path d="M3 6h18M7 12h10M11 18h4"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    sparkle: svg('<path d="M12 3l1.6 4.6L18 9.2l-4.4 1.6L12 15.4l-1.6-4.6L6 9.2l4.4-1.6z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>'),
    award: svg('<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5"/>'),
  };

  /* ------------------------------------------------------------------ toasts */
  let toastHost;
  AU.toast = function (msg, kind) {
    if (!toastHost) {
      toastHost = document.createElement("div");
      toastHost.className = "toasts";
      document.body.appendChild(toastHost);
    }
    const t = document.createElement("div");
    t.className = "toast glass glass-strong";
    t.innerHTML = (AU.icons[kind === "error" ? "info" : "check"] || AU.icons.check) +
      `<span>${AU.esc(msg)}</span>`;
    toastHost.appendChild(t);
    setTimeout(() => {
      t.style.transition = "opacity .4s, transform .4s";
      t.style.opacity = "0"; t.style.transform = "translateX(20px)";
      setTimeout(() => t.remove(), 400);
    }, 3200);
  };

  /* ----------------------------------------------------------------- theme */
  AU.initTheme = function () {
    const forced = new URLSearchParams(location.search).get("theme");
    const saved = forced === "night" || forced === "day" ? forced
      : AU.state.theme || (matchMedia("(prefers-color-scheme: light)").matches ? "day" : "night");
    document.documentElement.dataset.theme = saved;
    const btn = $("[data-theme-toggle]");
    const paint = () => {
      const dark = document.documentElement.dataset.theme === "night";
      $$("[data-theme-toggle]").forEach((b) => {
        b.innerHTML = dark ? AU.icons.sun : AU.icons.moon;
        b.setAttribute("aria-label", dark ? "Switch to day theme" : "Switch to night theme");
      });
    };
    paint();
    document.addEventListener("click", (e) => {
      if (!e.target.closest("[data-theme-toggle]")) return;
      const next = document.documentElement.dataset.theme === "night" ? "day" : "night";
      document.documentElement.dataset.theme = next;
      AU.state.theme = next; AU.save(); paint();
      AU.toast(next === "night" ? "Night mode" : "Day mode");
    });
  };

  /* ------------------------------------------------------------------- nav */
  AU.initNav = function () {
    const nav = $(".nav");
    const onScroll = () => nav && nav.classList.toggle("is-stuck", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const burger = $("[data-burger]");
    const mobile = $(".nav-mobile");
    if (burger && mobile) {
      burger.addEventListener("click", () => {
        const open = mobile.classList.toggle("is-open");
        burger.setAttribute("aria-expanded", String(open));
      });
      mobile.addEventListener("click", (e) => {
        if (e.target.closest("a")) mobile.classList.remove("is-open");
      });
    }
    document.addEventListener("click", (e) => {
      const link = e.target.closest(".nav-links a");
      if (!link) return;
      $$(".nav-links a").forEach((a) => a.classList.remove("is-active"));
      link.classList.add("is-active");
    });
  };

  /* -------------------------------------------------------------- reveals */
  AU.initReveal = function () {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    $$(".reveal").forEach((el) => io.observe(el));
    AU.observeReveals = () => $$(".reveal:not(.is-in)").forEach((el) => io.observe(el));
  };

  /* --------------------------------------------------------- date picker */
  let dp = null;
  function closeDP() { if (dp) { dp.remove(); dp = null; } }

  function buildDP(anchor, which) {
    closeDP();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let view = AU.state.from ? new Date(AU.parseKey(AU.state.from)) : new Date(today);
    view.setDate(1);

    dp = document.createElement("div");
    dp.className = "dp glass glass-strong";
    dp.setAttribute("role", "dialog");
    dp.setAttribute("aria-label", which === "from" ? "Choose arrival" : "Choose departure");

    function paint() {
      const y = view.getFullYear(), m = view.getMonth();
      const first = new Date(y, m, 1);
      const start = (first.getDay() + 6) % 7;
      const days = new Date(y, m + 1, 0).getDate();
      let cells = "";
      for (let i = 0; i < start; i++) cells += '<div class="dp-day muted"></div>';
      for (let d = 1; d <= days; d++) {
        const key = AU.dateKey(new Date(y, m, d));
        const cls = ["dp-day"];
        if (key === AU.state.from) cls.push("from");
        if (key === AU.state.to) cls.push("to");
        if (AU.state.from && AU.state.to && key > AU.state.from && key < AU.state.to) cls.push("in-range");
        if (new Date(y, m, d) < today) cls.push("disabled");
        if (key === AU.dateKey(today)) cls.push("today");
        cells += `<button class="${cls.join(" ")}" data-key="${key}">${d}</button>`;
      }
      dp.innerHTML = `
        <div class="dp-head">
          <button class="icon-btn" data-nav="-1" aria-label="Previous month">${AU.icons.arrow.replace("M5 12h14M13 6l6 6-6 6", "M15 5l-7 7 7 7")}</button>
          <div class="dp-title">${MONTHS[m]} <span class="dim">${y}</span></div>
          <button class="icon-btn" data-nav="1" aria-label="Next month">${AU.icons.arrow}</button>
        </div>
        <div class="dp-grid">${DOW.map((d) => `<div class="dp-dow">${d}</div>`).join("")}${cells}</div>
        <div class="dp-legend"><span>${AU.state.from ? AU.fmtDate(AU.state.from, { day: "numeric", month: "short" }) : "Arrival"} — ${AU.state.to ? AU.fmtDate(AU.state.to, { day: "numeric", month: "short" }) : "Departure"}</span>
        <span class="dim">${AU.nights(AU.state.from, AU.state.to)} nights</span></div>`;
    }

    dp.addEventListener("click", (e) => {
      const nav = e.target.closest("[data-nav]");
      if (nav) {
        view.setMonth(view.getMonth() + Number(nav.dataset.nav));
        paint(); return;
      }
      const day = e.target.closest("[data-key]");
      if (!day) return;
      const key = day.dataset.key;
      if (which === "from") {
        AU.state.from = key;
        if (!AU.state.to || AU.state.to <= key) AU.state.to = AU.dateKey(AU.addDays(AU.parseKey(key), 1));
        closeDP();
      } else {
        if (key <= AU.state.from) { AU.toast("Departure must be after arrival", "error"); return; }
        AU.state.to = key;
        closeDP();
      }
      AU.save();
      document.dispatchEvent(new CustomEvent("au:dates", { detail: AU.state }));
    });

    paint();
    const r = anchor.getBoundingClientRect();
    const w = Math.min(340, window.innerWidth - 24);
    dp.style.width = w + "px";
    dp.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + "px";
    const h = dp.offsetHeight || 380;
    dp.style.top = (r.bottom + 10 + h > window.innerHeight
      ? Math.max(12, r.top - h - 10)
      : r.bottom + 10) + "px";
    document.body.appendChild(dp);
    window.addEventListener("scroll", () => { if (dp) { closeDP(); } }, { once: true, passive: true });
    const off = (ev) => {
      if (!dp.contains(ev.target) && ev.target !== anchor && !anchor.contains(ev.target)) {
        closeDP(); document.removeEventListener("mousedown", off);
      }
    };
    setTimeout(() => document.addEventListener("mousedown", off), 0);
  };

  AU.initPicker = function () {
    document.addEventListener("click", (e) => {
      const cell = e.target.closest("[data-dp]");
      if (!cell) { if (dp && !e.target.closest(".dp")) closeDP(); return; }
      buildDP(cell, cell.dataset.dp);
      document.dispatchEvent(new CustomEvent("au:dates", { detail: AU.state }));
    });
  };

  /* ------------------------------------------------------- guest stepper */
  AU.stepperHTML = function (which) {
    const v = which === "adults" ? AU.state.adults : AU.state.rooms;
    return `<div class="stepper" data-step="${which}">
      <button data-dec aria-label="Decrease ${which}">${AU.icons.minus}</button>
      <span class="val">${v}</span>
      <button data-inc aria-label="Increase ${which}">${AU.icons.plus}</button>
    </div>`;
  };

  AU.initStepper = function () {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-inc],[data-dec]");
      if (!btn) return;
      const host = btn.closest("[data-step]");
      if (!host) return;
      const which = host.dataset.step;
      const inc = btn.hasAttribute("data-inc");
      if (which === "adults") {
        AU.state.adults = Math.min(12, Math.max(1, AU.state.adults + (inc ? 1 : -1)));
      } else {
        AU.state.rooms = Math.min(5, Math.max(1, AU.state.rooms + (inc ? 1 : -1)));
      }
      AU.save();
      const val = $(".val", host);
      val.textContent = which === "adults" ? AU.state.adults : AU.state.rooms;
      $$("button", host).forEach((b) => {
        b.disabled = (b.hasAttribute("data-inc") &&
          (which === "adults" ? AU.state.adults >= 12 : AU.state.rooms >= 5)) ||
          (!b.hasAttribute("data-inc") &&
          (which === "adults" ? AU.state.adults <= 1 : AU.state.rooms <= 1));
      });
      document.dispatchEvent(new CustomEvent("au:guests", { detail: AU.state }));
    });
  };

  /* ---------------------------------------------------------- favourites */
  AU.isFav = (id) => AU.state.favs.indexOf(id) > -1;
  AU.toggleFav = function (id) {
    const i = AU.state.favs.indexOf(id);
    if (i > -1) { AU.state.favs.splice(i, 1); AU.toast("Removed from favourites"); }
    else { AU.state.favs.push(id); AU.toast("Saved to favourites"); }
    AU.save();
    document.dispatchEvent(new CustomEvent("au:favs", { detail: AU.state.favs }));
  };

  /* ------------------------------------------------------------ summaries */
  AU.searchSummary = function () {
    const n = AU.nights(AU.state.from, AU.state.to);
    return {
      from: AU.state.from, to: AU.state.to, nights: n,
      adults: AU.state.adults, rooms: AU.state.rooms,
      text: `${AU.fmtDate(AU.state.from, { day: "numeric", month: "short" })} — ${AU.fmtDate(AU.state.to, { day: "numeric", month: "short" })} · ${n} night${n === 1 ? "" : "s"} · ${AU.state.adults} guest${AU.state.adults === 1 ? "" : "s"}`,
    };
  };

  /* ------------------------------------------------------------- cards */
  AU.stars = function (n) {
    let out = '<span class="stars" aria-label="' + n + ' star property">';
    for (let i = 1; i <= 5; i++) {
      out += `<svg viewBox="0 0 24 24" class="${i <= n ? "" : "off"}"><path d="M12 3.6l2.5 5.2 5.7.8-4.1 4.1 1 5.8-5.1-2.9-5.1 2.9 1-5.8L3.9 9.6l5.7-.8z"/></svg>`;
    }
    return out + "</span>";
  };

  AU.stayCard = function (h, i) {
    const fav = AU.isFav(h.id) ? "is-active" : "";
    const s = AU.searchSummary();
    return `
    <article class="stay-card glass card-lift reveal" data-delay="${i % 6}" data-hotel="${h.id}">
      <a class="media" href="hotel.html?id=${h.id}" aria-label="${AU.esc(h.name)}">
        <img src="${AU.img(h.img)}" alt="${AU.esc(h.name)}, ${AU.esc(h.city)}" loading="lazy" />
      </a>
      <button class="fav icon-btn ${fav}" data-fav="${h.id}" aria-pressed="${AU.isFav(h.id)}" aria-label="Save ${AU.esc(h.name)}">
        ${AU.icons.heart}
      </button>
      <span class="badge tag tag-gold">${AU.esc(h.tags[0])}</span>
      <div class="overlay">
        <div class="cluster" style="--gap:10px">
          <div style="flex:1;min-width:0">
            <div class="name">${AU.esc(h.name)}</div>
            <div class="place">${AU.esc(h.city)}, ${AU.esc(h.country)}</div>
          </div>
          <div class="price" style="text-align:right">${AU.money(h.price)}<br><small>per night</small></div>
        </div>
        <div class="cluster" style="--gap:8px;margin-top:12px">
          ${AU.stars(h.stars)}
          <span class="rating"><b>${h.rating.toFixed(1)}</b><span>(${h.reviews})</span></span>
          <span class="dim" style="font-size:.72rem">${AU.esc(s.text.split("·")[2].trim())}</span>
        </div>
      </div>
    </article>`;
  };

  AU.favButtonHTML = (h) => `<button class="fav icon-btn ${AU.isFav(h.id) ? "is-active" : ""}"
    data-fav="${h.id}" aria-pressed="${AU.isFav(h.id)}" aria-label="Save ${AU.esc(h.name)}">${AU.icons.heart}</button>`;

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-fav]");
    if (!btn) return;
    e.preventDefault();
    AU.toggleFav(btn.dataset.fav);
    const on = AU.isFav(btn.dataset.fav);
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-pressed", String(on));
    const path = AU.icons.heart;
    btn.innerHTML = path;
  });

  /* --------------------------------------------------------------- boot */
  document.addEventListener("DOMContentLoaded", () => {
    AU.initTheme();
    AU.initNav();
    AU.initReveal();
    AU.initPicker();
    AU.initStepper();
    document.dispatchEvent(new CustomEvent("au:ready"));
  });
})();
