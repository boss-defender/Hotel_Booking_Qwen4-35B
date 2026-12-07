/* ==========================================================================
   AURELIA — checkout & confirmation
   ========================================================================== */
(function () {
  "use strict";
  const A = window.AURELIA, AU = window.AU;
  const P = AU.params;

  const H = A.byId(P.get("h")) || A.hotels[0];
  const roomKey = P.get("room") || H.rooms[0].key;
  const room = H.rooms.find((r) => r.key === roomKey) || H.rooms[0];
  if (P.get("from")) AU.state.from = P.get("from");
  if (P.get("to")) AU.state.to = P.get("to");
  if (P.get("adults")) AU.state.adults = Number(P.get("adults"));
  AU.save();

  const TAX = 0.12;
  const extras = new Map();   /* experience id -> price */
  let pay = "card";

  /* --------------------------------------------------------------- summary */
  const img = document.querySelector("#sum-img");
  img.src = AU.img(H.img);
  img.alt = H.name;
  document.querySelector("#sum-tag").textContent = H.region;
  document.querySelector("#sum-name").textContent = H.name;
  document.querySelector("#sum-place").textContent = `${H.city}, ${H.country}`;

  function paintChips() {
    const s = AU.searchSummary();
    document.querySelectorAll("[data-from]").forEach((n) => {
      n.textContent = AU.fmtDate(s.from, { day: "numeric", month: "short", year: "numeric" });
    });
    document.querySelectorAll("[data-to]").forEach((n) => {
      n.textContent = AU.fmtDate(s.to, { day: "numeric", month: "short", year: "numeric" });
    });
    const g = document.querySelector("[data-guests]");
    if (g && !g.querySelector(".stepper")) g.innerHTML = AU.stepperHTML("adults");
    if (g) g.querySelector(".val").textContent = s.adults;
    const note = document.querySelector("#stay-note");
    note.textContent = `${s.nights} night${s.nights === 1 ? "" : "s"} · ${s.adults} guest${s.adults === 1 ? "" : "s"} · ${AU.state.rooms} room${AU.state.rooms === 1 ? "" : "s"} · ${room.name}`;
  }

  function totals() {
    const s = AU.searchSummary();
    const n = Math.max(1, s.nights);
    const base = room.price * n;
    let add = 0;
    extras.forEach((v) => { add += v; });
    const tax = Math.round((base + add) * TAX);
    return { n, base, add, tax, total: base + add + tax, s };
  }

  function paintSummary() {
    const t = totals();
    document.querySelector("#sum-room").textContent = room.name;
    document.querySelector("#sum-lines").innerHTML = `
      <div class="line-item"><span>${AU.esc(room.name)} × ${t.n} night${t.n === 1 ? "" : "s"}</span><b>${AU.money(t.base)}</b></div>
      ${extras.size ? `<div class="line-item"><span>Add-ons (${extras.size})</span><b>${AU.money(t.add)}</b></div>` : ""}
      <div class="line-item"><span>Taxes &amp; service (12%)</span><b>${AU.money(t.tax)}</b></div>
      <div class="line-item"><span>Booking fee</span><b>$0</b></div>
      <div class="price-line total"><span>Total due</span><b>${AU.money(t.total)}</b></div>`;
  }

  /* --------------------------------------------------------------- add-ons */
  const addonHost = document.querySelector("#addons");
  const pool = H.experiences.map((id) => A.experiences.find((e) => e.id === id)).filter(Boolean)
    .concat(A.experiences.filter((e) => !H.experiences.includes(e.id))).slice(0, 5);
  addonHost.innerHTML = pool.map((e) => `
    <label class="check" style="width:100%;justify-content:space-between">
      <span style="display:flex;align-items:center;gap:12px">
        <input type="checkbox" data-addon="${e.id}" />
        <span>
          <b style="font-family:var(--font-display)">${AU.esc(e.name)}</b>
          <span class="hint" style="display:block">${AU.esc(e.duration)} · ${AU.esc(e.blurb)}</span>
        </span>
      </span>
      <b style="font-family:var(--font-display)">${AU.money(e.price)}</b>
    </label>`).join("");

  addonHost.addEventListener("change", (e) => {
    const box = e.target.closest("[data-addon]");
    if (!box) return;
    const id = box.dataset.addon;
    const exp = A.experiences.find((x) => x.id === id);
    if (box.checked) extras.set(id, exp.price); else extras.delete(id);
    box.closest(".check").classList.toggle("is-on", box.checked);
    paintSummary();
    AU.toast(box.checked ? `${exp.name} added` : `${exp.name} removed`);
  });

  /* ------------------------------------------------------------- payment */
  const opts = document.querySelector("#pay-opts");
  opts.addEventListener("change", (e) => {
    const r = e.target;
    if (r.name !== "pay") return;
    pay = r.value;
    Array.from(opts.querySelectorAll(".pay-opt")).forEach((o) => {
      o.classList.toggle("is-on", o.querySelector("input").checked);
    });
    document.querySelector("#card-fields").style.display = pay === "card" ? "" : "none";
  });

  document.querySelector("#change-dates").addEventListener("click", () => {
    const chip = document.querySelector('[data-dp="from"]');
    chip.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => chip.click(), 350);
  });

  /* ------------------------------------------------------------- validation */
  function validate() {
    let ok = true;
    const need = [
      ["#g-first", (v) => v.length > 1, "Required"],
      ["#g-last", (v) => v.length > 1, "Required"],
      ["#g-email", (v) => /.+@.+\..+/.test(v), "Enter a valid email"],
    ];
    need.forEach(([sel, test, msg]) => {
      const el = document.querySelector(sel);
      const good = test(el.value.trim());
      el.classList.toggle("input-error", !good);
      const hint = el.parentElement.querySelector(".hint");
      if (hint && sel === "#g-email") hint.textContent = good ? "" : msg;
      if (!good) ok = false;
    });
    if (pay === "card") {
      const num = document.querySelector("#c-num");
      const good = num.value.replace(/\D/g, "").length >= 12;
      num.classList.toggle("input-error", !good);
      if (!good) ok = false;
    }
    return ok;
  }

  /* ----------------------------------------------------------- confirmation */
  function confirmBooking() {
    if (!validate()) {
      AU.toast("Check the highlighted fields", "error");
      document.querySelector(".input-error")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const t = totals();
    const ref = "AUR-" + String(Date.now()).slice(-6) + "-" +
      (H.id.slice(0, 3).toUpperCase()) + "-" + String(Math.floor(Math.random() * 90) + 10);
    const first = document.querySelector("#g-first").value.trim();
    const last = document.querySelector("#g-last").value.trim();

    document.querySelector("#ref-code").textContent = ref;
    document.querySelector("#ticket").innerHTML = `
      <div class="row"><span class="hint">Guest</span><b>${AU.esc(first)} ${AU.esc(last)}</b></div>
      <div class="row"><span class="hint">House</span><b>${AU.esc(H.name)}, ${AU.esc(H.city)}</b></div>
      <div class="row"><span class="hint">Room</span><b>${AU.esc(room.name)}</b></div>
      <div class="row"><span class="hint">Arrival</span><b>${AU.fmtDate(t.s.from)}</b></div>
      <div class="row"><span class="hint">Departure</span><b>${AU.fmtDate(t.s.to)}</b></div>
      <div class="row"><span class="hint">Nights</span><b>${t.n}</b></div>
      <div class="row"><span class="hint">Guests</span><b>${t.s.adults} adult${t.s.adults === 1 ? "" : "s"} · ${AU.state.rooms} room${AU.state.rooms === 1 ? "" : "s"}</b></div>
      <div class="row"><span class="hint">Add-ons</span><b>${extras.size ? Array.from(extras.keys()).length + " selected" : "None"}</b></div>
      <div class="row"><span class="hint">Paid</span><b>${AU.money(t.total)} · ${pay === "card" ? "card" : "at the house"}</b></div>`;

    document.querySelector("#checkout-section").hidden = true;
    document.querySelector("#confirmed").hidden = false;
    document.querySelector("#step-2").classList.remove("is-current");
    document.querySelector("#step-2").classList.add("is-done");
    document.querySelector("#step-3").classList.add("is-current");
    window.scrollTo({ top: 0, behavior: "smooth" });
    AU.toast("Reservation confirmed — see you soon");
  }

  document.querySelector("#confirm").addEventListener("click", confirmBooking);
  document.querySelector("#print-btn").addEventListener("click", () => window.print());

  document.addEventListener("au:dates", () => { paintChips(); paintSummary(); });
  document.addEventListener("au:guests", () => { paintChips(); paintSummary(); });
  document.addEventListener("au:ready", () => { paintChips(); paintSummary(); });
})();
