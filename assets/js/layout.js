/* ==========================================================================
   AURELIA — shared chrome: backdrop, nav, mobile nav, footer
   ========================================================================== */
(function () {
  "use strict";
  const I = window.AU.icons;

  const NAV = [
    { id: "home", label: "Overview", href: "index.html" },
    { id: "stays", label: "Stays", href: "hotels.html" },
    { id: "destinations", label: "Destinations", href: "index.html#destinations" },
    { id: "experiences", label: "Experiences", href: "index.html#experiences" },
    { id: "concierge", label: "Concierge", href: "booking.html" },
  ];

  function backdrop() {
    const b = document.createElement("div");
    b.className = "backdrop";
    b.setAttribute("aria-hidden", "true");
    document.body.prepend(b);
    const g = document.createElement("div");
    g.className = "grain";
    g.setAttribute("aria-hidden", "true");
    document.body.prepend(g);
  }

  function nav() {
    const page = document.body.dataset.page || "home";
    const el = document.createElement("header");
    el.className = "nav";
    el.innerHTML = `
      <div class="container nav-inner">
        <a class="brand" href="index.html" aria-label="AURELIA home">
          <span class="brand-mark">A</span>
          <span>
            <span class="brand-name">AURELIA</span>
            <span class="brand-sub">Hotel Collection</span>
          </span>
        </a>
        <nav class="nav-links" aria-label="Primary">
          ${NAV.map((n) => `<a href="${n.href}" class="${n.id === page ? "is-active" : ""}">${n.label}</a>`).join("")}
        </nav>
        <div class="nav-actions">
          <button class="icon-btn" data-theme-toggle aria-label="Toggle theme">${I.moon}</button>
          <button class="icon-btn" data-burger aria-expanded="false" aria-label="Open menu">${I.menu}</button>
          <a class="btn btn-primary btn-sm" href="hotels.html">Book a stay</a>
        </div>
      </div>`;
    document.body.prepend(el);

    const m = document.createElement("div");
    m.className = "nav-mobile glass glass-strong";
    m.innerHTML = NAV.map((n) => `<a href="${n.href}" class="${n.id === page ? "is-active" : ""}">${n.label}</a>`).join("");
    el.after(m);
  }

  function footer() {
    const el = document.createElement("footer");
    el.className = "footer";
    el.innerHTML = `
      <div class="container">
        <hr class="divider" />
        <div class="section-tight">
          <div class="footer-grid">
            <div>
              <a class="brand" href="index.html">
                <span class="brand-mark">A</span>
                <span><span class="brand-name">AURELIA</span><span class="brand-sub">Hotel Collection</span></span>
              </a>
              <p class="muted" style="margin-top:18px;max-width:34ch;font-size:.9rem">
                Twelve houses. One standard. Sleep well, travel lightly.
              </p>
              <div class="newsletter">
                <input class="input" type="email" placeholder="you@somewhere.com" aria-label="Email address" />
                <button class="btn btn-primary btn-sm" data-newsletter>Join</button>
              </div>
              <p class="hint">Two letters a year. No promotions.</p>
            </div>
            <div>
              <h4>Collection</h4>
              <ul>
                <li><a href="hotels.html">All stays</a></li>
                <li><a href="hotels.html?sort=price">Budget finds</a></li>
                <li><a href="index.html#destinations">Destinations</a></li>
                <li><a href="index.html#experiences">Experiences</a></li>
                <li><a href="booking.html">Concierge</a></li>
              </ul>
            </div>
            <div>
              <h4>House</h4>
              <ul>
                <li><a href="index.html#story">Our standard</a></li>
                <li><a href="index.html#press">Press</a></li>
                <li><a href="hotels.html#faq">Questions</a></li>
                <li><a href="booking.html#policy">Cancellation</a></li>
              </ul>
            </div>
            <div>
              <h4>Elsewhere</h4>
              <ul>
                <li><a href="#">Instagram</a></li>
                <li><a href="#">Journal</a></li>
                <li><a href="#">Careers</a></li>
                <li><a href="#">Contact</a></li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} Aurelia Collection — a fictional portfolio build.</span>
            <span class="cluster" style="--gap:18px">
              <a href="#policy">Privacy</a><a href="#terms">Terms</a><a href="#cookies">Cookies</a>
            </span>
          </div>
        </div>
      </div>`;
    document.body.appendChild(el);
    document.addEventListener("click", (e) => {
      if (!e.target.closest("[data-newsletter]")) return;
      const input = e.target.closest(".newsletter").querySelector("input");
      if (!input.value || !input.value.includes("@")) {
        input.classList.add("input-error");
        window.AU.toast("Enter a valid email", "error");
        return;
      }
      input.classList.remove("input-error");
      input.value = "";
      window.AU.toast("You're on the list. Two letters a year.");
    });
  }

  backdrop();
  nav();
  footer();
})();
