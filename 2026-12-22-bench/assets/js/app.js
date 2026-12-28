/* ============================================================
   BENCH — interactions
   Theme · station menu · progress · trail draw · bench lab ·
   contact form
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };

  /* ---------------- theme ---------------- */
  var THEME_KEY = "bench-theme";
  var themeBtn = $("#themeToggle");
  var themeAuto = $("[data-theme-auto]");
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function systemTheme() { return mq && mq.matches ? "dark" : "light"; }
  function savedTheme() {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
  }
  function applyTheme(t) {
    root.dataset.theme = t;
    if (themeBtn) {
      var dark = t === "dark";
      themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
      themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    }
  }
  applyTheme(savedTheme() || systemTheme());

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }
  if (themeAuto) {
    themeAuto.addEventListener("click", function () {
      try { localStorage.removeItem(THEME_KEY); } catch (e) {}
      applyTheme(systemTheme());
    });
  }
  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function () {
      if (!savedTheme()) applyTheme(systemTheme());
    });
  }

  /* ---------------- station menu ---------------- */
  var menu = $("#stationMenu");
  var menuBtn = $("#menuBtn");
  var menuClose = $("#menuClose");
  var lastFocus = null;

  function menuFocusables() {
    if (!menu) return [];
    return $$("a[href], button:not([disabled])", menu).filter(function (el) {
      return el.offsetWidth > 0 || el.offsetHeight > 0;
    });
  }
  function openMenu() {
    if (!menu) return;
    lastFocus = menuBtn || document.activeElement;
    menu.classList.add("open");
    menu.setAttribute("aria-hidden", "false");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    /* the overlay transitions from visibility:hidden — move focus once it is actually visible */
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (menu.classList.contains("open") && menuClose) menuClose.focus();
      });
    });
  }
  function closeMenu(restore) {
    if (!menu) return;
    menu.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
    if (restore && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (menuBtn) menuBtn.addEventListener("click", openMenu);
  if (menuClose) menuClose.addEventListener("click", function () { closeMenu(true); });
  if (menu) {
    $$("a[href]", menu).forEach(function (a) {
      a.addEventListener("click", function () { closeMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (!menu.classList.contains("open")) return;
      if (e.key === "Escape") { e.preventDefault(); closeMenu(true); return; }
      if (e.key !== "Tab") return;
      var f = menuFocusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------------- scroll: progress, header, float, trail ---------------- */
  var header = $(".masthead");
  var bar = $("#progressBar");
  var floatBtn = $(".wa-float");
  var trailBody = $("#trailBody");
  var trailDraw = $("#trailDraw");
  var trailMarker = $("#trailMarker");
  var trailStops = $$(".trail-list li");
  var ticking = false;

  function updateScroll() {
    var y = window.scrollY || window.pageYOffset;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? clamp(y / max, 0, 1) : 0) + ")";
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (floatBtn) floatBtn.classList.toggle("is-visible", y > 320);

    if (trailBody && trailDraw && trailMarker) {
      var r = trailBody.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = clamp((vh * 0.62 - r.top) / Math.max(1, r.height), 0, 1);
      trailDraw.style.strokeDashoffset = String(1 - p);
      trailMarker.style.top = (p * 100) + "%";

      var active = -1;
      for (var i = 0; i < trailStops.length; i++) {
        var sr = trailStops[i].getBoundingClientRect();
        if (sr.top < vh * 0.58) active = i;
      }
      trailStops.forEach(function (li, i) {
        li.classList.toggle("is-here", i === active);
      });
    }
    ticking = false;
  }
  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScroll);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  updateScroll();

  /* ---------------- bench lab ---------------- */
  var lab = $("#benchLab");
  if (lab) {
    var state = { h: 450, d: 430, a: 105, arm: true };
    var hRange = $("#hRange"), dRange = $("#dRange"), aRange = $("#aRange");
    var hOut = $("#hOut"), dOut = $("#dOut"), aOut = $("#aOut");
    var armBtn = $("#armToggle");
    var scoreValue = $("#scoreValue"), scoreVerdict = $("#scoreVerdict"), scoreNote = $("#scoreNote");
    var criteriaEl = $("#criteria"), drawing = $("#labDrawing");

    var GROUND = 372, BACK_X = 250, SCALE = 0.36, BACK_MM = 430, ARM_MM = 200;
    var BACK_PX = BACK_MM * SCALE;
    var ARM_PX = ARM_MM * SCALE;

    function rules() {
      var h = state.h, d = state.d, a = state.a, arm = state.arm;
      return [
        {
          label: "Seat height",
          value: h + " mm",
          pass: h >= 450 && h <= 475,
          fail: h < 450
            ? "Too low: knees sit above the hips, which makes standing up harder."
            : "Too high: shorter sitters cannot put their feet flat on the ground."
        },
        {
          label: "Seat depth",
          value: d + " mm",
          pass: d >= 400 && d <= 450,
          fail: d < 400
            ? "Too shallow: the back cannot support the whole thigh."
            : "Too deep: the backrest sits behind the sitter, so the back goes unsupported."
        },
        {
          label: "Back angle",
          value: a + "°",
          pass: a >= 100 && a <= 110,
          fail: a < 100
            ? "Too upright: the back takes the load without support."
            : "Too reclined: it is comfortable to slump, awkward to stand."
        },
        {
          label: "Armrests",
          value: arm ? "Fitted" : "None",
          pass: arm,
          fail: "No push-off point: harder for older and disabled sitters to stand."
        }
      ];
    }

    function benchMarkup() {
      var h = state.h, d = state.d, a = state.a, arm = state.arm;
      var seatY = GROUND - h * SCALE;
      var frontX = BACK_X + d * SCALE;
      var rad = (a - 90) * Math.PI / 180;
      var topX = BACK_X - Math.sin(rad) * BACK_PX;
      var topY = seatY - Math.cos(rad) * BACK_PX;
      var armY = seatY - ARM_PX;
      var armBackX = BACK_X - Math.sin(rad) * ARM_PX;
      var rearLeg = BACK_X + 38;
      var frontLeg = frontX - 30;
      var dimX = Math.min(frontX + 82, 668);
      var dimY = 412;
      var s = "";

      /* sitter (schematic, 1.70 m) */
      var hipX = BACK_X + 44, hipY = seatY - 4;
      var kneeX = hipX + 92, kneeY = GROUND - 150;
      var shoulderX = hipX - 10, shoulderY = seatY - 120;
      var headX = hipX - 24, headY = seatY - 148;
      s += '<g class="b-figure">';
      s += '<circle cx="' + headX + '" cy="' + headY + '" r="17"/>';
      s += '<path d="M' + headX + ' ' + (headY + 17) + ' L' + shoulderX + ' ' + shoulderY + ' L' + hipX + ' ' + hipY + '"/>';
      s += '<path d="M' + hipX + ' ' + hipY + ' L' + kneeX + ' ' + kneeY + ' L' + kneeX + ' ' + GROUND + '"/>';
      s += '<path d="M' + kneeX + ' ' + GROUND + ' L' + (kneeX + 34) + ' ' + GROUND + '"/>';
      s += '<path d="M' + shoulderX + ' ' + (shoulderY + 6) + ' L' + (hipX + 42) + ' ' + (arm ? armY + 2 : seatY - 58) + '"/>';
      s += '</g>';

      /* back */
      var bx = topX - BACK_X, by = topY - seatY;
      var blen = Math.sqrt(bx * bx + by * by) || 1;
      var px = -by / blen, py = bx / blen;
      s += '<line class="b-ink" x1="' + BACK_X + '" y1="' + seatY + '" x2="' + topX + '" y2="' + topY + '" stroke-width="13"/>';
      [0.26, 0.48, 0.70].forEach(function (t) {
        var cx = BACK_X + bx * t, cy = seatY + by * t;
        s += '<line x1="' + (cx - px * 8) + '" y1="' + (cy - py * 8) + '" x2="' + (cx + px * 8) + '" y2="' + (cy + py * 8) + '" stroke="var(--paper)" stroke-width="3"/>';
      });
      /* seat */
      s += '<line class="b-ink" x1="' + (BACK_X - 4) + '" y1="' + seatY + '" x2="' + (frontX + 4) + '" y2="' + seatY + '" stroke-width="13"/>';
      /* legs */
      s += '<line class="b-med" x1="' + rearLeg + '" y1="' + (seatY + 5) + '" x2="' + rearLeg + '" y2="' + GROUND + '"/>';
      s += '<line class="b-med" x1="' + frontLeg + '" y1="' + (seatY + 5) + '" x2="' + frontLeg + '" y2="' + GROUND + '"/>';
      s += '<line class="b-med" x1="' + rearLeg + '" y1="' + (GROUND - 54) + '" x2="' + frontLeg + '" y2="' + (GROUND - 54) + '"/>';
      /* armrest */
      if (arm) {
        s += '<line class="b-med" x1="' + armBackX + '" y1="' + armY + '" x2="' + (frontX - 4) + '" y2="' + armY + '"/>';
        s += '<line class="b-med" x1="' + (frontX - 4) + '" y1="' + armY + '" x2="' + (frontX - 4) + '" y2="' + seatY + '"/>';
        s += '<line class="b-thin" x1="' + (armBackX - 6) + '" y1="' + armY + '" x2="' + (armBackX + 6) + '" y2="' + armY + '"/>';
      }
      /* ground */
      s += '<line class="b-ground" x1="110" y1="' + GROUND + '" x2="612" y2="' + GROUND + '"/>';
      for (var gx = 118; gx < 610; gx += 22) {
        s += '<line class="b-ground-tick" x1="' + gx + '" y1="' + GROUND + '" x2="' + (gx - 8) + '" y2="' + (GROUND + 8) + '"/>';
      }
      /* height dimension */
      s += '<line class="b-dim" x1="' + dimX + '" y1="' + GROUND + '" x2="' + dimX + '" y2="' + seatY + '"/>';
      s += '<line class="b-dim" x1="' + (dimX - 7) + '" y1="' + GROUND + '" x2="' + (dimX + 7) + '" y2="' + GROUND + '"/>';
      s += '<line class="b-dim" x1="' + (dimX - 7) + '" y1="' + seatY + '" x2="' + (dimX + 7) + '" y2="' + seatY + '"/>';
      s += '<text class="b-dimtext" x="' + (dimX + 10) + '" y="' + ((GROUND + seatY) / 2) + '" transform="rotate(-90 ' + (dimX + 10) + ' ' + ((GROUND + seatY) / 2) + ')" text-anchor="middle">' + h + " mm</text>";
      /* depth dimension */
      s += '<line class="b-dim" x1="' + BACK_X + '" y1="' + dimY + '" x2="' + frontX + '" y2="' + dimY + '"/>';
      s += '<line class="b-dim" x1="' + BACK_X + '" y1="' + (dimY - 7) + '" x2="' + BACK_X + '" y2="' + (dimY + 7) + '"/>';
      s += '<line class="b-dim" x1="' + frontX + '" y1="' + (dimY - 7) + '" x2="' + frontX + '" y2="' + (dimY + 7) + '"/>';
      s += '<text class="b-dimtext" x="' + ((BACK_X + frontX) / 2) + '" y="' + (dimY - 7) + '" text-anchor="middle">' + d + " mm</text>";
      /* angle */
      var ar = 58;
      var ax = BACK_X, ay = seatY;
      var ex = ax - Math.sin(rad) * ar, ey = ay - Math.cos(rad) * ar;
      s += '<path class="b-dim" d="M' + ax + ' ' + (ay - ar) + ' A ' + ar + ' ' + ar + ' 0 0 0 ' + ex + ' ' + ey + '"/>';
      s += '<text class="b-dimtext" x="' + (ax - 68) + '" y="' + (ay - 48) + '" text-anchor="end">' + a + "°</text>";
      /* scale note */
      s += '<text class="b-text" x="110" y="' + (GROUND + 34) + '">SECTION A–A · 1:10 · MM</text>';
      s += '<text class="b-text" x="612" y="' + (GROUND + 34) + '" text-anchor="end">SITTER 1.70 M</text>';
      return s;
    }

    function paint() {
      if (hOut) hOut.textContent = state.h + " mm";
      if (dOut) dOut.textContent = state.d + " mm";
      if (aOut) aOut.textContent = state.a + "°";
      if (armBtn) {
        armBtn.setAttribute("aria-checked", state.arm ? "true" : "false");
        armBtn.textContent = state.arm ? "Fitted" : "None";
      }
      if (drawing) drawing.innerHTML = benchMarkup();

      var rs = rules();
      var score = rs.filter(function (r) { return r.pass; }).length;
      if (scoreValue) scoreValue.textContent = score + "/4";
      var verdict = score === 4 ? "Works for most bodies."
        : score === 3 ? "One dimension away."
        : score === 2 ? "A bench for some."
        : score === 1 ? "Hard to use."
        : "Not a place to rest.";
      if (scoreVerdict) scoreVerdict.textContent = verdict;
      if (scoreNote) {
        var fails = rs.filter(function (r) { return !r.pass; }).map(function (r) { return r.label.toLowerCase(); });
        scoreNote.textContent = fails.length
          ? "Fix: " + fails.join(", ") + ". " + rs.filter(function (r) { return !r.pass; })[0].fail
          : "Feet flat, back supported, and a way to push up. This is a bench that welcomes people.";
      }
      if (criteriaEl) {
        criteriaEl.innerHTML = rs.map(function (r) {
          return '<li class="' + (r.pass ? "" : "fail") + '">' +
            '<span class="mark" aria-hidden="true"></span>' +
            '<span>' + r.label + ' · ' + r.value + (r.pass ? "" : '<br><span class="criteria-fail">' + r.fail + '</span>') + '</span>' +
            '<span class="state">' + (r.pass ? "Pass" : "Fix") + '</span>' +
            '</li>';
        }).join("");
      }
    }

    function setState(next) {
      state.h = clamp(Math.round(next.h), 380, 560);
      state.d = clamp(Math.round(next.d), 350, 560);
      state.a = clamp(Math.round(next.a), 90, 120);
      state.arm = !!next.arm;
      if (hRange) hRange.value = String(state.h);
      if (dRange) dRange.value = String(state.d);
      if (aRange) aRange.value = String(state.a);
      $$(".preset[data-preset]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      paint();
    }

    if (hRange) hRange.addEventListener("input", function () { state.h = +hRange.value; paint(); });
    if (dRange) dRange.addEventListener("input", function () { state.d = +dRange.value; paint(); });
    if (aRange) aRange.addEventListener("input", function () { state.a = +aRange.value; paint(); });
    if (armBtn) armBtn.addEventListener("click", function () { state.arm = !state.arm; paint(); });

    $$(".preset[data-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var p = JSON.parse(btn.getAttribute("data-preset"));
        setState(p);
        btn.setAttribute("aria-pressed", "true");
      });
    });

    paint();
  }

  /* ---------------- contact form ---------------- */
  var form = $("#contactForm");
  if (form) {
    var nameEl = $("#cName"), typeEl = $("#cType"), msgEl = $("#cMessage"), statusEl = $("#formStatus");
    var WA_NUMBER = "919871222693";
    var direct = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent("Hi txiaiw — I found the BENCH field guide and would like to talk about a project.");

    function setStatus(text, error) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.classList.toggle("is-error", !!error);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = nameEl ? nameEl.value.trim() : "";
      var msg = msgEl ? msgEl.value.trim() : "";
      var type = typeEl ? typeEl.value : "";

      if (nameEl) nameEl.setAttribute("aria-invalid", name ? "false" : "true");
      if (msgEl) msgEl.setAttribute("aria-invalid", msg ? "false" : "true");
      if (!name || !msg) {
        setStatus("Add your name and a line about the project, then try again.", true);
        if (!name && nameEl) nameEl.focus();
        else if (msgEl) msgEl.focus();
        return;
      }

      var lines = [
        "Hi txiaiw — I'm " + name + ".",
        type ? "Project: " + type + "." : "",
        "",
        msg,
        "",
        "Sent from the BENCH field guide."
      ].filter(function (l, i) { return l !== "" || i === 2; }).join("\n");

      var url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(lines);
      var a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setStatus("WhatsApp is opening with your message written. Nothing is sent until you press send there.", false);
    });

    var directLink = $("#directWa");
    if (directLink) directLink.href = direct;
  }

  /* ---------------- year ---------------- */
  $$("[data-year]").forEach(function (el) { el.textContent = "2026"; });
})();
