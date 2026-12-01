/**
 * KOFFEY site script: mobile menu, header hide-on-scroll, one-shot reveals, pre-order link, hero start gate.
 * Add the Shopify pre-order link in SHOPIFY_URL below; every .js-preorder button picks it up.
 */
(function () {
  var SHOPIFY_URL = ""; // e.g. "https://koffey.myshopify.com/products/journey-no-01" (set once the store link is confirmed)
  // On Home and Journey the pre-order band is on the page; on other pages go to the Home band
  var ROOT = document.body.dataset.root || "./";
  var PREORDER_FALLBACK = document.getElementById("preorder") ? "#preorder" : ROOT + "index.html#preorder";
  var root = document.documentElement;
  root.classList.add("js");

  // Pre-order buttons: one source of truth
  document.querySelectorAll(".js-preorder").forEach(function (a) {
    a.setAttribute("href", SHOPIFY_URL || PREORDER_FALLBACK);
    if (SHOPIFY_URL) { a.setAttribute("rel", "noopener"); }
  });

  // Hero starts once fonts and the hero photo are ready (never later than 1.2s)
  var heroImg = document.querySelector(".hero-media img");
  var ready = [document.fonts ? document.fonts.ready : Promise.resolve()];
  if (heroImg && heroImg.decode) { ready.push(heroImg.decode().catch(function () {})); }
  Promise.race([Promise.all(ready), new Promise(function (r) { setTimeout(r, 1200); })]).then(function () {
    root.classList.add("is-ready");
  });

  // Facts ticker: clone the set once for a seamless loop, speed set by width (about 55px per second)
  var track = document.querySelector(".ticker-track");
  if (track) {
    var setWidth = track.scrollWidth;
    Array.prototype.slice.call(track.children).forEach(function (li) {
      var copy = li.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    });
    track.style.setProperty("--dur", Math.round(setWidth / 55) + "s");
  }

  // Reveals
  var items = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("is-in"); });
  }

  // Header: hide on scroll down, show on scroll up
  var header = document.querySelector(".site-header");
  var nav = document.getElementById("site-nav");
  var toggle = document.querySelector(".menu-toggle");
  var lastY = window.scrollY;
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) { return; }
    ticking = true;
    window.requestAnimationFrame(function () {
      var y = window.scrollY;
      var menuOpen = nav && nav.classList.contains("is-open");
      if (header && !menuOpen) {
        if (y > lastY + 4 && y > 160) { header.classList.add("is-hidden"); }
        else if (y < lastY - 4 || y < 80) { header.classList.remove("is-hidden"); }
      }
      lastY = y;
      ticking = false;
    });
  }, { passive: true });

  // Mobile menu
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () { setOpen(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) { setOpen(false); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setOpen(false); } });
  }
})();
