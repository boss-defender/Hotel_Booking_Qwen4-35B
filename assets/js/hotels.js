/* ==========================================================================
   AURELIA — stays listing
   ========================================================================== */
(function () {
  "use strict";
  const A = window.AURELIA, AU = window.AU;
  const F = AU.state.filters;

  /* ---------------------------------------------------------- header chips */
  function paintChips() {
    const s = AU.searchSummary();
    document.querySelectorAll("[data-from]").forEach((n) => {
      n.textContent = AU.fmtDate(s.from, { day: "numeric", month: "short" });
    });
    document.querySelectorAll("[data-to]").forEach((n) => {
      n.textContent = AU.fmtDate(s.to, { day: "numeric", month: "short" });
    });
    const g = document.querySelector("[data-guests]");
    if (g && !g.querySelector(".stepper")) g.innerHTML = AU.stepperHTML("adults");
    if (g) g.querySelector(".val").textContent = s.adults;
  }
  document.addEventListener("au:dates", paintChips);
  document.addEventListener("au:guests", paintChips);

  /* ------------------------------------------------------- amenities list */
  const amenityHost = document.querySelector("#amenity-list");
  amenityHost.innerHTML = A.amenities.map((a) => `
    <label class="check ${F.amenities.includes(a) ? "is-on" : ""}">
      <input type="checkbox" value="${AU.esc(a)}" ${F.amenities.includes(a) ? "checked" : ""} />
      <span>${AU.esc(a)}</span>
    </label>`).join("");
  amenityHost.addEventListener("change", (e) => {
    const box = e.target;
    if (box.type !== "checkbox") return;
    const i = F.amenities.indexOf(box.value);
    if (box.checked && i === -1) F.amenities.push(box.value);
    if (!box.checked && i > -1) F.amenities.splice(i, 1);
    box.closest(".check").classList.toggle("is-on", box.checked);
    AU.save(); render();
  });

  /* ------------------------------------------------------------- controls */
  const q = document.querySelector("#f-q");
  q.value = AU.state.q || "";
  let t;
  q.addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(() => { AU.state.q = q.value.trim().toLowerCase(); AU.save(); render(); }, 180);
  });

  const price = document.querySelector("#f-price");
  const priceLabel = document.querySelector("#price-label");
  function paintPrice() {
    price.value = F.max;
    price.style.setProperty("--fill", ((F.max - 150) / (2000 - 150) * 100).toFixed(1) + "%");
    priceLabel.textContent = F.max >= 2000 ? "Any rate" : "Up to " + AU.money(F.max);
  }
  price.addEventListener("input", () => {
    F.max = Number(price.value); AU.save(); paintPrice(); render();
  });

  document.querySelectorAll("[data-rating]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-rating]").forEach((x) => x.classList.remove("is-active"));
      b.classList.add("is-active");
      F.minRating = Number(b.dataset.rating); AU.save(); render();
    });
  });
  document.querySelectorAll("#star-chips .chip").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#star-chips .chip").forEach((x) => x.classList.remove("is-active"));
      b.classList.add("is-active");
      F.stars = Number(b.dataset.stars); AU.save(); render();
    });
  });
  const sort = document.querySelector("#f-sort");
  sort.value = F.sort;
  sort.addEventListener("change", () => { F.sort = sort.value; AU.save(); render(); });

  document.querySelector("#reset-filters").addEventListener("click", resetAll);
  document.querySelector("#empty-reset").addEventListener("click", resetAll);
  function resetAll() {
    F.max = 2000; F.minRating = 0; F.stars = 0; F.amenities = []; F.sort = "recommended";
    AU.state.q = ""; AU.save();
    q.value = ""; sort.value = "recommended";
    document.querySelectorAll("#amenity-list input").forEach((i) => {
      i.checked = false; i.closest(".check").classList.remove("is-on");
    });
    document.querySelectorAll("[data-rating]").forEach((x) => x.classList.remove("is-active"));
    document.querySelector('[data-rating="0"]').classList.add("is-active");
    document.querySelectorAll("#star-chips .chip").forEach((x) => x.classList.remove("is-active"));
    document.querySelector('#star-chips [data-stars="0"]').classList.add("is-active");
    paintPrice(); render();
    AU.toast("Filters cleared");
  }

  const toggle = document.querySelector("#filters-toggle");
  toggle.addEventListener("click", () => {
    const panel = document.querySelector("#filters");
    const open = panel.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });

  /* ------------------------------------------------------------- filtering */
  function matches(h) {
    if (h.price > F.max) return false;
    if (h.rating < F.minRating) return false;
    if (F.stars && h.stars < F.stars) return false;
    if (F.amenities.length && !F.amenities.every((a) => h.amenities.includes(a))) return false;
    if (AU.state.q) {
      const hay = [h.name, h.city, h.country, h.region, h.blurb, ...h.tags].join(" ").toLowerCase();
      if (!hay.includes(AU.state.q)) return false;
    }
    return true;
  }

  const SORTS = {
    recommended: (a, b) => (b.rating * 100 + b.reviews) - (a.rating * 100 + a.reviews),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
    reviews: (a, b) => b.reviews - a.reviews,
  };
  const SORT_LABEL = {
    recommended: "Recommended", "price-asc": "Rate: low to high",
    "price-desc": "Rate: high to low", rating: "Guest score", reviews: "Most reviewed",
  };

  const host = document.querySelector("#results");
  const empty = document.querySelector("#empty");
  const count = document.querySelector("#result-count");
  const note = document.querySelector("#results-note");
  const nights = document.querySelector("#price-nights");

  function row(h, i) {
    const s = AU.searchSummary();
    const total = h.price * Math.max(1, s.nights);
    return `
    <article class="result glass card-lift reveal" data-delay="${i % 4}">
      <a class="thumb" href="hotel.html?id=${h.id}" aria-label="${AU.esc(h.name)}">
        <img src="${AU.img(h.img)}" alt="${AU.esc(h.name)}" loading="lazy" />
      </a>
      <div>
        <div class="cluster" style="--gap:10px">
          <h3 class="h4" style="font-family:var(--font-display);font-size:1.15rem">${AU.esc(h.name)}</h3>
          ${AU.stars(h.stars)}
        </div>
        <p class="muted" style="font-size:.85rem;margin-top:4px">${AU.esc(h.city)}, ${AU.esc(h.country)} · ${AU.esc(h.region)}</p>
        <p class="muted" style="font-size:.88rem;margin-top:10px;max-width:52ch">${AU.esc(h.blurb)}</p>
        <div class="amenities">
          ${h.amenities.slice(0, 4).map((a) => `<span class="tag">${AU.esc(a)}</span>`).join("")}
          <span class="tag tag-gold">${h.rooms.length} room types</span>
        </div>
        <div class="cluster" style="--gap:14px;margin-top:12px">
          <span class="rating"><b>${h.rating.toFixed(1)}</b><span>Excellent · ${h.reviews} reviews</span></span>
        </div>
      </div>
      <div class="buy">
        <div class="price">${AU.money(h.price)}<small>per night · ${s.nights || 1} night${(s.nights || 1) === 1 ? "" : "s"} = ${AU.money(total)}</small></div>
        <div class="cluster" style="--gap:8px;margin-top:12px;justify-content:flex-end">
          <button class="icon-btn ${AU.isFav(h.id) ? "is-active" : ""}" data-fav="${h.id}" aria-pressed="${AU.isFav(h.id)}" aria-label="Save ${AU.esc(h.name)}">${AU.icons.heart}</button>
          <a class="btn btn-primary btn-sm" href="hotel.html?id=${h.id}">View house</a>
        </div>
      </div>
    </article>`;
  }

  function render() {
    const list = A.hotels.filter(matches).sort(SORTS[F.sort] || SORTS.recommended);
    host.innerHTML = list.map(row).join("");
    empty.hidden = list.length > 0;
    count.textContent = list.length + (list.length === 1 ? " house" : " houses");
    note.textContent = "Sorting by " + (SORT_LABEL[F.sort] || SORT_LABEL.recommended);
    const s = AU.searchSummary();
    const cheapest = list.length ? Math.min(...list.map((h) => h.price)) : 0;
    nights.textContent = s.nights ? `≈ ${AU.money(s.nights * cheapest)}+ total` : "";
    AU.observeReveals();
    const url = new URLSearchParams(location.search);
    if (AU.state.q) url.set("q", AU.state.q); else url.delete("q");
    url.set("sort", F.sort);
    history.replaceState(null, "", location.pathname + "?" + url.toString());
  }

  document.addEventListener("au:ready", () => { paintChips(); paintPrice(); render(); });
  document.addEventListener("au:dates", render);
  document.addEventListener("au:guests", render);
  document.addEventListener("au:favs", () => {
    host.querySelectorAll("[data-fav]").forEach((b) => {
      const on = AU.isFav(b.dataset.fav);
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  });
})();
