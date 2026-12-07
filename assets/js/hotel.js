/* ==========================================================================
   AURELIA — house detail
   ========================================================================== */
(function () {
  "use strict";
  const A = window.AURELIA, AU = window.AU;
  const id = AU.params.get("id") || "maree";
  const H = A.byId(id) || A.hotels[0];
  document.title = `${H.name} — AURELIA`;

  /* ------------------------------------------------------------ helpers */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const seed = H.id.split("").reduce((a, c) => a + c.charCodeAt(0) * 31, 7);
  const rnd = rng(seed);

  const AMENITY_ICON = {
    "Free Wi-Fi": "wifi", Pool: "pool", Spa: "spa", Restaurant: "food", Bar: "bar",
    "Pet friendly": "heart", "Air conditioning": "snow", Gym: "gym", Parking: "car",
    "Beach access": "view", "Free cancellation": "check", "Airport transfer": "car",
    "Rooftop terrace": "view", Fireplace: "fire", Sauna: "spa",
  };

  /* -------------------------------------------------------------- hero */
  const heroImg = document.querySelector("#hero-img");
  heroImg.src = AU.img(H.img);
  heroImg.alt = `${H.name} — ${H.city}, ${H.country}`;
  document.querySelector("#h-tag").textContent = H.tags[0];
  document.querySelector("#h-stars").innerHTML = AU.stars(H.stars);
  document.querySelector("#h-name").textContent = H.name;
  document.querySelector("#h-place").innerHTML =
    `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>
     <span>${AU.esc(H.city)}, ${AU.esc(H.country)} · ${AU.esc(H.region)}</span>`;
  document.querySelector("#h-rating").innerHTML =
    `<span class="score-badge" style="width:34px;height:34px;font-size:.8rem">${H.rating.toFixed(1)}</span>
     <span>Excellent · ${H.reviews} reviews</span>`;

  const fav = document.querySelector("#fav-btn");
  fav.innerHTML = AU.icons.heart;
  const syncFav = () => {
    const on = AU.isFav(H.id);
    fav.classList.toggle("is-active", on);
    fav.setAttribute("aria-pressed", String(on));
  };
  fav.addEventListener("click", () => { AU.toggleFav(H.id); syncFav(); });
  syncFav();
  document.addEventListener("au:favs", syncFav);

  document.querySelector("#h-title").innerHTML = `${AU.esc(H.name)}, <em class="italic-accent">${AU.esc(H.city)}</em>`;
  document.querySelector("#h-blurb").textContent = H.blurb;
  document.querySelector("#h-story").textContent = H.story;

  /* ----------------------------------------------------------- gallery */
  const gallery = document.querySelector("#gallery");
  gallery.innerHTML = H.gallery.map((g, i) => `
    <button data-g="${i}" aria-label="View image ${i + 1}">
      <img src="${AU.img(g)}" alt="${AU.esc(H.name)} — view ${i + 1}" loading="${i === 0 ? "eager" : "lazy"}" />
    </button>`).join("");

  const lb = document.querySelector("#lightbox");
  const lbImg = document.querySelector("#lb-img");
  const lbCount = document.querySelector("#lb-count");
  let li = 0;
  document.querySelector("#lb-close").innerHTML = AU.icons.close;
  document.querySelector("#lb-prev").innerHTML = AU.icons.arrow.replace("M5 12h14M13 6l6 6-6 6", "M15 5l-7 7 7 7");
  document.querySelector("#lb-next").innerHTML = AU.icons.arrow;
  function showLB(i) {
    li = (i + H.gallery.length) % H.gallery.length;
    lbImg.src = AU.img(H.gallery[li]);
    lbImg.alt = `${H.name} — view ${li + 1}`;
    lbCount.textContent = `${li + 1} / ${H.gallery.length}`;
    lb.classList.add("is-open");
  }
  gallery.addEventListener("click", (e) => {
    const b = e.target.closest("[data-g]");
    if (b) showLB(Number(b.dataset.g));
  });
  document.querySelector("#lb-close").addEventListener("click", () => lb.classList.remove("is-open"));
  document.querySelector("#lb-prev").addEventListener("click", () => showLB(li - 1));
  document.querySelector("#lb-next").addEventListener("click", () => showLB(li + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.classList.remove("is-open"); });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") lb.classList.remove("is-open");
    if (e.key === "ArrowLeft") showLB(li - 1);
    if (e.key === "ArrowRight") showLB(li + 1);
  });

  /* -------------------------------------------------------------- specs */
  document.querySelector("#specs").innerHTML = `
    <div class="spec">${AU.icons.bed}<b>${H.rooms.length} room types</b><span>rooms</span></div>
    <div class="spec">${AU.icons.users}<b>Up to ${Math.max(...H.rooms.map((r) => r.sleeps))} guests</b><span>capacity</span></div>
    <div class="spec">${AU.icons.view}<b>${AU.esc(H.region)}</b><span>setting</span></div>
    <div class="spec">${AU.icons.award}<b>${H.stars} star</b><span>classification</span></div>
    <div class="spec">${AU.icons.sparkle}<b>${H.rating.toFixed(1)} / 5</b><span>guest score</span></div>`;

  /* ---------------------------------------------------------- amenities */
  document.querySelector("#amenities").innerHTML = H.amenities.map((a) => `
    <li>${AU.icons[AMENITY_ICON[a] || "check"]}<span>${AU.esc(a)}</span></li>`).join("");

  /* -------------------------------------------------------------- rooms */
  const roomsHost = document.querySelector("#rooms");
  const roomSelect = document.querySelector("#room-select");
  let selected = H.rooms[0];

  function paintRooms() {
    document.querySelector("#room-count").textContent = `${H.rooms.length} types`;
    roomsHost.innerHTML = H.rooms.map((r) => `
      <div class="room-row glass ${r.key === selected.key ? "is-on" : ""}" data-room="${r.id}"
           style="${r.key === selected.key ? "border-color:rgba(235,201,143,.45)" : ""}">
        <div class="cluster" style="--gap:16px">
          <div class="room-img"><img src="${AU.img(r.img)}" alt="${AU.esc(r.name)}" loading="lazy" /></div>
          <div>
            <h4 class="h4" style="font-family:var(--font-display)">${AU.esc(r.name)}</h4>
            <p class="muted" style="font-size:.84rem;margin-top:4px">${AU.esc(r.size)} · ${AU.esc(r.bed)} · ${AU.esc(r.view)}</p>
            <div class="amenities" style="margin-top:10px">
              ${r.perks.map((p) => `<span class="tag">${AU.esc(p)}</span>`).join("")}
              <span class="tag ${r.available > 2 ? "" : "tag-gold"}">${r.available} left</span>
            </div>
          </div>
        </div>
        <div class="buy" style="text-align:right">
          <div class="price" style="font-family:var(--font-display);font-size:1.25rem">${AU.money(r.price)}<small style="display:block;font-family:var(--font-body);font-size:.7rem;color:var(--ink-3)">per night</small></div>
          <button class="btn btn-sm ${r.key === selected.key ? "btn-primary" : "btn-ghost"}" data-pick="${r.key}" style="margin-top:10px">
            ${r.key === selected.key ? "Selected" : "Select"}
          </button>
        </div>
      </div>`).join("");
    roomSelect.innerHTML = H.rooms.map((r) =>
      `<option value="${r.key}" ${r.key === selected.key ? "selected" : ""}>${AU.esc(r.name)} — ${AU.money(r.price)} / night</option>`).join("");
  }

  roomsHost.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    selected = H.rooms.find((r) => r.key === b.dataset.pick);
    paintRooms(); priceLines();
    AU.toast(`${selected.name} selected`);
  });
  roomSelect.addEventListener("change", () => {
    selected = H.rooms.find((r) => r.key === roomSelect.value);
    paintRooms(); priceLines();
  });

  /* ------------------------------------------------------ rate calendar */
  const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function nightPrice(h, date) {
    const m = date.getMonth();
    const season = [0.86, 0.9, 1.05, 1.1, 1, 1.18, 1.3, 1.28, 1.08, 1, 0.92, 1.24][m];
    const dow = date.getDay();
    const weekend = dow === 5 || dow === 6 ? 1.12 : 1;
    const jitter = 0.94 + (function () {
      let x = Math.sin(date.getFullYear() * 100 + m * 31 + date.getDate() * 7 + h.price) * 10000;
      return x - Math.floor(x);
    })() * 0.1;
    return Math.round(h.price * season * weekend * jitter / 5) * 5;
  }

  function paintCalendars() {
    const host = document.querySelector("#calendars");
    const base = new Date();
    const cards = [];
    for (let k = 0; k < 3; k++) {
      const d = new Date(base.getFullYear(), base.getMonth() + k, 1);
      const y = d.getFullYear(), m = d.getMonth();
      const first = (new Date(y, m, 1).getDay() + 6) % 7;
      const days = new Date(y, m + 1, 0).getDate();
      let cells = "";
      for (let i = 0; i < first; i++) cells += "<div></div>";
      for (let day = 1; day <= days; day++) {
        const date = new Date(y, m, day);
        const price = nightPrice(H, date);
        const off = rnd() < 0.12;
        cells += `<div class="day has" title="${AU.money(price)} / night" data-price="${price}">
          <span>${day}</span><span style="display:block;font-size:.6rem;color:var(--gold)">${off ? "—" : Math.round(price / 100)}</span>
        </div>`;
      }
      cards.push(`
        <div class="glass" style="padding:18px;border-radius:var(--r-l)">
          <div class="cluster" style="--gap:8px;justify-content:space-between;margin-bottom:14px">
            <b style="font-family:var(--font-display)">${MONTH_NAMES[m]} ${y}</b>
            <span class="hint">avg ${AU.money(Math.round(H.rooms.reduce((a, r) => a + r.price, 0) / H.rooms.length))}</span>
          </div>
          <div class="cal">${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((x) => `<div class="dow">${x}</div>`).join("")}${cells}</div>
        </div>`);
    }
    host.innerHTML = cards.join("");
  }

  /* ------------------------------------------------------- experience list */
  document.querySelector("#exp-list").innerHTML = H.experiences.map((eid) => {
    const e = A.experiences.find((x) => x.id === eid);
    if (!e) return "";
    return `
    <div class="exp-card glass">
      <div class="thumb"><img src="${AU.img(e.img)}" alt="${AU.esc(e.name)}" loading="lazy" /></div>
      <div style="flex:1;min-width:0">
        <div class="cluster" style="--gap:10px;justify-content:space-between;width:100%">
          <h4 class="h4" style="font-family:var(--font-display)">${AU.esc(e.name)}</h4>
          <span class="tag tag-gold">${AU.esc(e.tag)}</span>
        </div>
        <p class="muted" style="font-size:.86rem;margin-top:6px">${AU.esc(e.blurb)}</p>
        <div class="meta"><span>${AU.esc(e.duration)}</span><span>·</span><span>${AU.money(e.price)} per guest</span></div>
      </div>
      <button class="icon-btn" data-exp="${e.id}" aria-label="Add ${AU.esc(e.name)}">${AU.icons.arrow}</button>
    </div>`;
  }).join("") || `<p class="muted">No add-ons at this house — the kitchen and the view do the work.</p>`;

  document.querySelector("#exp-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-exp]");
    if (!b) return;
    const exp = A.experiences.find((x) => x.id === b.dataset.exp);
    AU.toast(`${exp.name} added to your stay at ${H.name}`);
    b.innerHTML = AU.icons.check;
  });

  /* ------------------------------------------------------------- reviews */
  const NAMES = ["Mira", "Jonas", "Aisha", "Théo", "Elin", "Ravi", "Noor", "Kai", "Sofia", "Idris", "Hana", "Luca"];
  const CITIES = ["Lisbon", "Copenhagen", "Seoul", "Montréal", "Nairobi", "Milan", "Auckland", "Osaka"];
  const HEADS = ["Worth the detour", "Quiet, in the right way", "The staff remembered everything",
    "Better than the photos", "We stayed longer than planned", "Food that deserved a review of its own"];
  const BODIES = [
    "Check-in took four minutes and nobody asked how the drive was. The room faced the water and the light did the rest.",
    "Dinner was the highlight — three courses, all local, poured by someone who clearly cares. The bed was exceptional.",
    "Silence at night is the rarest amenity. I slept nine hours and woke to fog on the water.",
    "The room is small but the terrace is generous. Breakfast is worth arriving early for.",
    "Spa facilities are simple and perfect. Two hours in the hot pool, then a cold plunge by the window.",
    "Our guide knew every path. Book the walk, skip the museum.",
  ];
  const usedNames = new Set();
  const reviews = Array.from({ length: 6 }, (_, i) => {
    const r = rng(seed + i * 97);
    const score = Math.min(5, Math.max(3.6, H.rating - 0.4 + r() * 0.8));
    let ni = Math.floor(r() * NAMES.length);
    while (usedNames.has(ni)) ni = (ni + 1) % NAMES.length;
    usedNames.add(ni);
    return {
      name: NAMES[ni],
      from: CITIES[Math.floor(r() * CITIES.length)],
      head: HEADS[i % HEADS.length],
      body: BODIES[(i * 2 + 1) % BODIES.length],
      score: Math.round(score * 10) / 10,
      stay: `${1 + Math.floor(r() * 3)} night${r() > 0.5 ? "s" : ""}`,
      date: AU.fmtDate(AU.dateKey(AU.addDays(new Date(), -Math.floor(r() * 200) - 10)), { month: "short", year: "numeric" }),
    };
  });
  const dist = [0.62, 0.24, 0.09, 0.04, 0.01];
  document.querySelector("#rv-count").textContent = H.reviews.toLocaleString("en-US");
  document.querySelector("#rv-score").textContent = H.rating.toFixed(1);
  document.querySelector("#rv-bars").innerHTML = dist.map((d, i) => `
    <div class="bar"><span>${5 - i} ★</span><span class="track"><span class="fill" style="width:${(d * 100).toFixed(0)}%"></span></span><span>${(d * 100).toFixed(0)}%</span></div>`).join("");
  document.querySelector("#rv-list").innerHTML = reviews.slice(0, 3).map((r) => `
    <article class="review glass">
      <div class="who">
        <span class="avatar">${AU.esc(r.name[0])}</span>
        <div>
          <b style="font-family:var(--font-display)">${AU.esc(r.name)}</b>
          <div class="hint">${AU.esc(r.from)} · ${AU.esc(r.stay)} · ${AU.esc(r.date)}</div>
        </div>
        <span class="score-badge" style="margin-left:auto;width:38px;height:38px;font-size:.82rem">${r.score.toFixed(1)}</span>
      </div>
      <b style="display:block;margin-top:14px;font-family:var(--font-display)">${AU.esc(r.head)}</b>
      <p class="muted" style="font-size:.88rem;margin-top:6px">${AU.esc(r.body)}</p>
    </article>`).join("");

  /* ------------------------------------------------------------- nearby */
  document.querySelector("#nearby").innerHTML = A.hotels
    .filter((h) => h.id !== H.id)
    .slice(0, 3)
    .map((h, i) => AU.stayCard(h, i)).join("");

  /* -------------------------------------------------------- booking card */
  const nightsChip = document.querySelector("#nights-chip");
  function paintChips() {
    const s = AU.searchSummary();
    document.querySelectorAll("[data-from]").forEach((n) => {
      n.textContent = AU.fmtDate(s.from, { day: "numeric", month: "short" });
    });
    document.querySelectorAll("[data-to]").forEach((n) => {
      n.textContent = AU.fmtDate(s.to, { day: "numeric", month: "short" });
    });
    nightsChip.textContent = `${s.nights} night${s.nights === 1 ? "" : "s"}`;
    const g = document.querySelector("[data-guests]");
    if (g && !g.querySelector(".stepper")) g.innerHTML = AU.stepperHTML("adults");
    if (g) g.querySelector(".val").textContent = s.adults;
  }
  document.addEventListener("au:dates", () => { paintChips(); priceLines(); });
  document.addEventListener("au:guests", () => { paintChips(); priceLines(); });

  const lines = document.querySelector("#price-lines");
  const TAX = 0.12, FEE = 0;
  function priceLines() {
    const s = AU.searchSummary();
    const n = Math.max(1, s.nights);
    const base = selected.price * n;
    const tax = Math.round(base * TAX);
    const extras = 0;
    lines.innerHTML = `
      <div class="price-line"><span>${AU.esc(selected.name)} × ${n} night${n === 1 ? "" : "s"}</span><b>${AU.money(base)}</b></div>
      <div class="price-line"><span>Taxes &amp; service (12%)</span><b>${AU.money(tax)}</b></div>
      <div class="price-line"><span>Booking fee</span><b>${AU.money(FEE)}</b></div>
      <div class="price-line total"><span>Total</span><b>${AU.money(base + tax + extras)}</b></div>`;
    return base + tax + extras;
  }

  document.querySelector("#reserve").addEventListener("click", () => {
    const s = AU.searchSummary();
    const url = new URLSearchParams({
      h: H.id, room: selected.key, from: s.from, to: s.to,
      adults: s.adults, rooms: s.rooms, nights: s.nights,
    });
    window.location.href = "booking.html?" + url.toString();
  });

  document.addEventListener("au:ready", () => {
    paintChips(); paintRooms(); paintCalendars(); priceLines();
    AU.observeReveals();
  });
})();
