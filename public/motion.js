/**
 * KOFFEY scroll motion: reading progress line, photo parallax inside frames, floating photos,
 * headline word rise, and a ticker that speeds up while you scroll. Compositor-only (translate / scale / opacity).
 * Markup hooks: [data-parallax] on an <img> inside a .frame, [data-float="px"] on a figure,
 * [data-split] on a heading, .ticker-track for the facts ticker, [data-hero-drift] on the hero photo.
 */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wide = window.matchMedia("(min-width: 640px)");
  var header = document.querySelector(".site-header");

  // ---- Headline word rise (runs even with reduced motion: it then shows instantly via CSS) ----
  function splitWords(el) {
    var index = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/([ \t\n\r]+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) { return; }
            if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "w";
            var wi = document.createElement("span"); wi.className = "wi";
            wi.style.setProperty("--wi", index++);
            wi.textContent = part; w.appendChild(wi); frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) { walk(child); }
      });
    })(el);
    // the accent underline draws in after its words have risen
    Array.prototype.forEach.call(el.querySelectorAll("em"), function (em) {
      var words = em.querySelectorAll(".wi");
      if (words.length) { em.style.setProperty("--em-delay", (parseFloat(words[words.length - 1].style.getPropertyValue("--wi")) * 70 + 700) + "ms"); }
    });
    el.classList.add("is-split");
  }
  var splits = document.querySelectorAll("[data-split]");
  Array.prototype.forEach.call(splits, splitWords);
  if ("IntersectionObserver" in window) {
    var splitObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); splitObs.unobserve(e.target); } });
    }, { threshold: 0.4 });
    Array.prototype.forEach.call(splits, function (el) { splitObs.observe(el); });
  } else {
    Array.prototype.forEach.call(splits, function (el) { el.classList.add("is-in"); });
  }

  if (reduce) { return; }

  // ---- Reading progress line under the header ----
  var bar = document.createElement("div");
  bar.className = "scroll-progress"; bar.setAttribute("aria-hidden", "true");
  if (header) { header.appendChild(bar); }

  // ---- Parallax / float targets, tracked only while near the screen ----
  var targets = [];
  function addTargets(selector, kind) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (el) {
      targets.push({ el: el, kind: kind, frame: el.parentElement, watch: kind === "float" ? el : el.parentElement, near: true, amount: parseFloat(el.getAttribute(kind === "float" ? "data-float" : "data-parallax")) || 1 });
    });
  }
  addTargets("[data-parallax]", "parallax");
  addTargets("[data-float]", "float");
  if ("IntersectionObserver" in window) {
    var nearObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { for (var i = 0; i < targets.length; i++) { if (targets[i].watch === e.target) { targets[i].near = e.isIntersecting; } } });
    }, { rootMargin: "20% 0px" });
    targets.forEach(function (t) { t.near = false; nearObs.observe(t.watch); });
  }

  // ---- Ticker speed follows scroll speed ----
  var track = document.querySelector(".ticker-track");
  var tickerAnim = null, rate = 1, lastY = window.scrollY, vel = 0;

  var pending = false;
  function frame() {
    pending = false;
    var y = window.scrollY, vh = window.innerHeight;
    var p = document.documentElement.scrollHeight - vh;
    bar.style.transform = "scaleX(" + (p > 0 ? Math.min(1, y / p) : 0) + ")";

    var hero = document.querySelector("[data-hero-drift]");
    if (hero && y < vh * 1.2) { hero.style.translate = "0 " + (y * 0.12).toFixed(1) + "px"; }

    if (wide.matches) {
      for (var i = 0; i < targets.length; i++) {
        var t = targets[i];
        if (!t.near) { continue; }
        var r = (t.kind === "float" ? t.el : t.frame).getBoundingClientRect();
        var prog = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2); // -1 (below) .. 1 (above)
        prog = Math.max(-1, Math.min(1, prog));
        if (t.kind === "parallax") { t.el.style.translate = "0 " + (-prog * r.height * 0.055 * t.amount).toFixed(1) + "px"; }
        else { t.el.style.translate = "0 " + (prog * t.amount).toFixed(1) + "px"; }
      }
    }

    // ticker: smooth the scroll speed into a playback rate (1x idle, up to ~6x while scrolling fast)
    vel = vel * 0.85 + Math.abs(y - lastY) * 0.15; lastY = y;
    if (track) {
      if (!tickerAnim && track.getAnimations) { tickerAnim = track.getAnimations()[0] || null; }
      var target = 1 + Math.min(vel * 0.5, 5);
      rate += (target - rate) * 0.12;
      if (tickerAnim && Math.abs(tickerAnim.playbackRate - rate) > 0.02) { tickerAnim.playbackRate = rate; }
    }
    if (vel > 0.05 || Math.abs(rate - 1) > 0.03) { request(); }
  }
  function request() { if (!pending) { pending = true; window.requestAnimationFrame(frame); } }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  wide.addEventListener ? wide.addEventListener("change", request) : null;
  request();
})();
