/* 兮面视维 — interaction layer */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------
     Navigation state + scroll progress
     --------------------------------------------------------- */
  var nav = document.getElementById("nav");
  var progressBar = document.getElementById("progress-bar");

  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    nav.classList.toggle("is-scrolled", y > 30);

    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) {
      progressBar.style.width = (max > 0 ? Math.min(y / max, 1) * 100 : 0) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------------------------------------------------
     Mobile menu
     --------------------------------------------------------- */
  var toggle = document.getElementById("nav-toggle");
  var menu = document.getElementById("mobile-menu");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
    menu.hidden = !open;
    nav.classList.toggle("is-menu-open", open);
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
  }

  /* ---------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------- */
  var revealEls = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });

    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------------------------------------------------------
     Counters
     --------------------------------------------------------- */
  var counters = document.querySelectorAll("[data-count]");

  function runCounter(el) {
    var target = parseFloat(el.dataset.count) || 0;
    var suffix = el.dataset.suffix || "";
    var pad = parseInt(el.dataset.pad || "0", 10);
    var duration = 1500;
    var start = null;

    function format(value) {
      var text = String(Math.round(value));
      if (pad && text.length < pad) text = "0".repeat(pad - text.length) + text;
      return text + suffix;
    }

    if (reduceMotion) {
      el.textContent = format(target);
      return;
    }

    function tick(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 4);
      el.textContent = format(target * eased);
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if ("IntersectionObserver" in window) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { counterObserver.observe(el); });
  } else {
    counters.forEach(function (el) { el.textContent = el.dataset.count + (el.dataset.suffix || ""); });
  }

  /* ---------------------------------------------------------
     Hero dimension field — perspective dot grid
     --------------------------------------------------------- */
  var canvas = document.getElementById("dimension-field");
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  var field = { w: 0, h: 0, dpr: 1, visible: true };
  var startTime = performance.now();

  function sizeCanvas() {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    field.dpr = Math.min(window.devicePixelRatio || 1, 2);
    field.w = rect.width;
    field.h = rect.height;
    canvas.width = Math.round(rect.width * field.dpr);
    canvas.height = Math.round(rect.height * field.dpr);
    ctx.setTransform(field.dpr, 0, 0, field.dpr, 0, 0);
  }

  function drawField(time) {
    if (!ctx) return;
    var w = field.w;
    var h = field.h;
    if (!w || !h) return;

    ctx.clearRect(0, 0, w, h);

    var t = reduceMotion ? 0 : time * 0.00022;
    var horizon = h * 0.30;
    var rows = 26;
    var cols = 40;

    for (var r = 0; r < rows; r++) {
      var d = (r + 1) / rows;
      var depth = Math.pow(d, 2.05);
      var y = horizon + depth * (h - horizon) * 1.02;
      var spread = w * (0.14 + d * 1.32);
      var alphaBase = 0.10 + d * 0.4;

      for (var c = 0; c < cols; c++) {
        var u = c / (cols - 1) - 0.5;
        var x = w * 0.5 + u * spread;
        if (x < -20 || x > w + 20) continue;

        var wave = Math.sin(u * 7.4 + t * 9 + d * 4.2) * (4 + d * 16);
        var lift = Math.cos(u * 3.1 - t * 5.2) * d * 7;
        var py = y + wave + lift;

        var edge = 1 - Math.min(Math.abs(u) * 1.85, 1);
        var alpha = alphaBase * (0.22 + edge * 0.78);
        alpha *= 0.55 + 0.45 * Math.sin(u * 5 + t * 7.5);

        var size = 0.9 + d * 1.8;
        ctx.fillStyle = "rgba(" + Math.round(96 + d * 110) + "," + Math.round(150 + d * 80) + ",255," + alpha.toFixed(3) + ")";
        ctx.fillRect(x, py, size, size);
      }
    }

    // Horizon haze line
    var haze = ctx.createLinearGradient(0, horizon - 40, 0, horizon + 40);
    haze.addColorStop(0, "rgba(60,120,255,0)");
    haze.addColorStop(0.5, "rgba(90,150,255,0.09)");
    haze.addColorStop(1, "rgba(60,120,255,0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizon - 40, w, 80);
  }

  function loop(now) {
    if (!field.visible || document.hidden) return;
    drawField(now - startTime);
    requestAnimationFrame(loop);
  }

  if (ctx) {
    sizeCanvas();
    if (reduceMotion) {
      drawField(0);
    } else {
      requestAnimationFrame(loop);
    }

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        sizeCanvas();
        if (reduceMotion) drawField(0);
      }, 180);
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        var wasVisible = field.visible;
        field.visible = entries[0].isIntersecting;
        if (field.visible && !wasVisible && !reduceMotion) requestAnimationFrame(loop);
      }, { threshold: 0 }).observe(canvas);
    }

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && field.visible && !reduceMotion) requestAnimationFrame(loop);
    });
  }

  /* ---------------------------------------------------------
     Footer year
     --------------------------------------------------------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------------------------------------------------------
     Page load entrance
     --------------------------------------------------------- */
  window.addEventListener("load", function () {
    document.body.classList.add("is-loaded");
  });
})();
