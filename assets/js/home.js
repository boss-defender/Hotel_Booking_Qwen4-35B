/* ==========================================================================
   AURELIA — home page
   ========================================================================== */
(function () {
  "use strict";
  const A = window.AURELIA, AU = window.AU;

  /* ------------------------------------------------------- search widget */
  function paintSearch() {
    const s = AU.searchSummary();
    const f = document.querySelector("[data-from]");
    const t = document.querySelector("[data-to]");
    const g = document.querySelector("[data-guests]");
    if (f) f.textContent = AU.fmtDate(s.from, { day: "numeric", month: "short", year: "2-digit" });
    if (t) t.textContent = AU.fmtDate(s.to, { day: "numeric", month: "short", year: "2-digit" });
    if (g) {
      g.innerHTML = AU.stepperHTML("adults");
      const val = g.querySelector(".val");
      val.textContent = s.adults;
    }
  }

  function paintPlaces() {
    const dl = document.querySelector("#places");
    if (!dl) return;
    const seen = new Set();
    const opts = [];
    A.destinations.forEach((d) => { if (!seen.has(d.name)) { seen.add(d.name); opts.push(d.name); } });
    A.hotels.forEach((h) => {
      if (!seen.has(h.city)) { seen.add(h.city); opts.push(h.city); }
      if (!seen.has(h.country)) { seen.add(h.country); opts.push(h.country); }
    });
    dl.innerHTML = opts.map((o) => `<option value="${AU.esc(o)}"></option>`).join("");
  }

  document.addEventListener("au:dates", paintSearch);
  document.addEventListener("au:guests", paintSearch);
  document.addEventListener("au:ready", () => {
    paintSearch();
    paintPlaces();
    const q = document.querySelector("#q");
    if (AU.state.q) q.value = AU.state.q;
    q.addEventListener("input", () => { AU.state.q = q.value.toLowerCase(); AU.save(); });
  });

  document.querySelector("#search-go").addEventListener("click", () => {
    const q = document.querySelector("#q").value.trim();
    const url = new URLSearchParams();
    if (q) url.set("q", q);
    url.set("from", AU.state.from); url.set("to", AU.state.to);
    url.set("adults", AU.state.adults); url.set("rooms", AU.state.rooms);
    window.location.href = "hotels.html?" + url.toString();
  });

  /* ------------------------------------------------------------ stays */
  const FEATURED = ["maree", "tamu", "kaminoyama", "gildedquay", "selva", "fjelllys"];
  document.querySelector("#stay-grid").innerHTML = FEATURED.map((id, i) =>
    AU.stayCard(A.byId(id), i)).join("");

  /* ------------------------------------------------------- destinations */
  document.querySelector("#dest-grid").innerHTML = A.destinations.map((d, i) => `
    <a class="dest-card reveal" data-delay="${i % 5}" href="hotels.html?q=${encodeURIComponent(d.name)}"
       aria-label="${AU.esc(d.name)}, ${AU.esc(d.country)}">
      <img src="${AU.img(d.img)}" alt="${AU.esc(d.name)}, ${AU.esc(d.country)}" loading="lazy" />
      <div class="body">
        <span class="count">${d.hotels} houses</span>
        <div class="name" style="font-family:var(--font-display);font-size:1.25rem;margin-top:6px">${AU.esc(d.name)}</div>
        <div class="place" style="font-size:.78rem;color:rgba(243,240,231,.7)">${AU.esc(d.country)} · from ${AU.money(d.from)}</div>
      </div>
    </a>`).join("");

  /* ------------------------------------------------------- experiences */
  document.querySelector("#exp-grid").innerHTML = A.experiences.map((e, i) => `
    <article class="exp-card glass card-lift reveal" data-delay="${i % 4}">
      <div class="thumb"><img src="${AU.img(e.img)}" alt="${AU.esc(e.name)}" loading="lazy" /></div>
      <div style="flex:1;min-width:0">
        <div class="cluster" style="--gap:10px;justify-content:space-between;width:100%">
          <h3 class="h4" style="font-family:var(--font-display)">${AU.esc(e.name)}</h3>
          <span class="tag tag-gold">${AU.esc(e.tag)}</span>
        </div>
        <p class="muted" style="font-size:.86rem;margin-top:6px">${AU.esc(e.blurb)}</p>
        <div class="meta">
          <span>${AU.esc(e.duration)}</span><span>·</span>
          <span>from ${AU.money(e.price)} per guest</span>
        </div>
      </div>
      <button class="icon-btn" data-add-exp="${e.id}" aria-label="Add ${AU.esc(e.name)} to a stay">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 5v14M5 12h14"/></svg>
      </button>
    </article>`).join("");

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-add-exp]");
    if (!b) return;
    const exp = A.experiences.find((x) => x.id === b.dataset.addExp);
    AU.toast(`${exp.name} added — pick a house to complete it`);
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12.5l5 5L20 6.5"/></svg>';
  });

  /* ----------------------------------------------------------- press band */
  const quotes = A.quotes.concat(A.quotes);
  document.querySelector("#press-track").innerHTML = quotes.map((q) =>
    `<span class="marquee-item">“${AU.esc(q.text.slice(0, 46))}…” <span style="color:var(--gold-2)">— ${AU.esc(q.source)}</span></span>`).join("");

  /* ------------------------------------------------------- testimonial slider */
  const card = document.querySelector("#quote-card");
  const dots = document.querySelector("#quote-dots");
  dots.innerHTML = A.quotes.map((_, i) => `<button data-dot="${i}" aria-label="Quote ${i + 1}"></button>`).join("");
  let qi = 0;
  function showQuote(i) {
    qi = i;
    const q = A.quotes[i];
    card.innerHTML = `
      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.2" style="color:var(--gold)">
        <path d="M10 6H6a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h2v3M20 6h-4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h2v3"/>
      </svg>
      <p class="q" style="margin-top:16px">${AU.esc(q.text)}</p>
      <div class="src">${AU.esc(q.source)} · ${q.year}</div>`;
    card.style.animation = "none";
    void card.offsetWidth;
    card.style.animation = "fadeUp .5s var(--ease)";
    $$dots();
  }
  function $$dots() {
    Array.from(dots.children).forEach((d, i) => d.classList.toggle("is-active", i === qi));
  }
  dots.addEventListener("click", (e) => {
    const d = e.target.closest("[data-dot]");
    if (d) showQuote(Number(d.dataset.dot));
  });
  showQuote(0);
  setInterval(() => showQuote((qi + 1) % A.quotes.length), 7000);
})();
