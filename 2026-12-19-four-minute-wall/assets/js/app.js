/* ============================================================
   THE WALL — interactions
   Theme · mobile menu · pinned / swipe race + scroll clock ·
   Quarter Lab · contact form
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduce = !!(reduceMq && reduceMq.matches);
  if (reduceMq && reduceMq.addEventListener) {
    reduceMq.addEventListener("change", function (e) { reduce = e.matches; });
  }

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function motionOK() { return !reduce; }

  /* "M:SS.d" from seconds (0 – 239.4) */
  function fmtClock(sec) {
    var t = Math.round(Math.max(0, sec) * 10);
    var m = Math.floor(t / 600);
    var rem = t - m * 600;
    var whole = Math.floor(rem / 10);
    var tenth = rem % 10;
    return m + ":" + (whole < 10 ? "0" : "") + whole + "." + tenth;
  }

  /* ---------- theme ---------- */
  var THEME_KEY = "fourminutewall-theme";
  var metaTheme = document.getElementById("metaTheme");
  var themeBtn = document.getElementById("themeToggle");

  function syncThemeButton() {
    if (!themeBtn) return;
    var dark = root.dataset.theme === "dark";
    themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
    themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    themeBtn.setAttribute("title", dark ? "Switch to light theme" : "Switch to dark theme");
  }

  function applyTheme(theme, save) {
    root.dataset.theme = theme === "dark" ? "dark" : "light";
    if (metaTheme) metaTheme.setAttribute("content", root.dataset.theme === "dark" ? "#0F0E12" : "#E5E5E5");
    if (save) {
      try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (e) {}
    }
    syncThemeButton();
  }

  syncThemeButton();
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
    });
  }
  if (window.matchMedia) {
    var schemeMq = window.matchMedia("(prefers-color-scheme: dark)");
    var onScheme = function (e) {
      var saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (err) {}
      if (saved !== "light" && saved !== "dark") applyTheme(e.matches ? "dark" : "light", false);
    };
    if (schemeMq.addEventListener) schemeMq.addEventListener("change", onScheme);
  }

  /* ---------- mobile menu ---------- */
  var menuBtn = document.getElementById("menuBtn");
  var mobileNav = document.getElementById("mobileNav");
  if (menuBtn && mobileNav) {
    var setMenu = function (open) {
      mobileNav.hidden = !open;
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    setMenu(false);
    menuBtn.addEventListener("click", function () { setMenu(mobileNav.hidden); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !mobileNav.hidden) { setMenu(false); menuBtn.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (!mobileNav.hidden && e.target && e.target.closest && !e.target.closest(".masthead")) setMenu(false);
    });
    $$("a", mobileNav).forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1159 && !mobileNav.hidden) setMenu(false);
    });
  }

  /* ============================================================
     THE RACE — pinned horizontal chapters + scroll-linked stopwatch
     ============================================================ */
  (function initRace() {
    var race = document.getElementById("race");
    if (!race) return;
    var wrap = document.getElementById("raceWrap");
    var track = document.getElementById("raceTrack");
    var panels = $$(".race-panel", race);
    var railBtns = $$(".rail-btn", race);
    var clockEl = document.getElementById("raceClock");
    var clockLabel = document.getElementById("raceClockLabel");
    var hudTime = document.getElementById("hudTime");
    var hudSub = document.getElementById("hudSub");
    var hudHand = $('[data-hand="hudHand"]', race);
    var progressBar = document.getElementById("raceProgress");
    if (!wrap || !track || !panels.length) return;

    var DURATION = 239.4; // seconds in 3:59.4
    var SUBS = ["The start", "Q1 banked · 57.5", "Halfway · 1:58.2", "Three quarters · 3:00.7", "300 yards out", "The wall, broken"];

    // Cumulative race time (seconds) when each chapter is centred.
    // 199.4 s = 3:00.7 at three quarters + 140 of the last 440 yards at 58.7 s pace.
    var TIMES = [0, 57.5, 118.2, 180.7, 199.4, 239.4];

    var currentMode = "static";
    var travel = 0;
    var panelLefts = [];
    var anchors = [];
    var lastClock = "";
    var lastLabel = "";
    var lastActive = -1;
    var ticking = false;

    function timeAt(pos, list) {
      if (!list.length) return 0;
      if (pos <= list[0]) return TIMES[0];
      for (var i = 1; i < list.length; i++) {
        if (pos <= list[i]) {
          var a = list[i - 1], b = list[i];
          var f = b > a ? (pos - a) / (b - a) : 1;
          return TIMES[i - 1] + (TIMES[i] - TIMES[i - 1]) * f;
        }
      }
      return TIMES[TIMES.length - 1];
    }

    function paintClock(p, sec) {
      p = clamp(p, 0, 1);
      sec = clamp(sec, 0, DURATION);
      var txt = fmtClock(sec);
      if (txt !== lastClock) {
        if (clockEl) clockEl.textContent = txt;
        if (hudTime) hudTime.textContent = txt;
        lastClock = txt;
      }
      if (hudHand) hudHand.setAttribute("transform", "rotate(" + (sec * 6).toFixed(2) + " 200 200)");
      if (progressBar) progressBar.style.width = (p * 100).toFixed(2) + "%";
      var label = p >= 0.999 ? "Final time" : "Clock";
      if (label !== lastLabel) {
        if (clockLabel) clockLabel.textContent = label;
        lastLabel = label;
      }
    }

    function paintState(idx, p, sec) {
      paintClock(p, sec);
      idx = clamp(idx, 0, panels.length - 1);
      if (idx !== lastActive) {
        lastActive = idx;
        railBtns.forEach(function (b) {
          var on = Number(b.getAttribute("data-ch")) === idx;
          b.classList.toggle("is-active", on);
          if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
        });
        if (hudSub) hudSub.textContent = SUBS[idx] || SUBS[SUBS.length - 1];
      }
    }

    function measurePinned() {
      track.style.transform = "translate3d(0,0,0)";
      travel = Math.max(0, track.scrollWidth - window.innerWidth);
      wrap.style.height = (window.innerHeight + travel) + "px";
      panelLefts = panels.map(function (pn) { return pn.offsetLeft; });
      anchors = panelLefts.map(function (l) { return Math.min(l, travel); });
    }

    function nearest(x, list) {
      var best = 0, bestD = Infinity;
      for (var i = 0; i < list.length; i++) {
        var d = Math.abs(x - list[i]);
        if (d < bestD - 0.5) { bestD = d; best = i; }
      }
      return best;
    }

    function tickPinned() {
      var scrollY = window.pageYOffset || root.scrollTop || 0;
      var wrapTop = wrap.getBoundingClientRect().top + scrollY;
      if (travel <= 0) { paintState(0, 0, 0); return; }
      var y = scrollY - wrapTop;
      var p = clamp(y / travel, 0, 1);
      if (p > 0.999) p = 1;
      var x = p * travel;
      track.style.transform = "translate3d(" + (-x).toFixed(2) + "px,0,0)";
      paintState(nearest(x, anchors), p, timeAt(x, anchors));
    }

    function tickSwipe() {
      var max = Math.max(0, track.scrollWidth - track.clientWidth);
      var p = max > 0 ? clamp(track.scrollLeft / max, 0, 1) : 0;
      if (p > 0.999) p = 1;
      var sl = track.scrollLeft;
      var tr = track.getBoundingClientRect();
      var mid = tr.left + tr.width / 2;
      var list = [];
      for (var i = 0; i < panels.length; i++) {
        var r = panels[i].getBoundingClientRect();
        var a = clamp((r.left + r.width / 2) - mid + sl, 0, max);
        list.push(i && a < list[i - 1] ? list[i - 1] : a);
      }
      paintState(nearest(sl, list), p, timeAt(sl, list));
    }

    function setMode(next) {
      currentMode = next;
      race.setAttribute("data-race-mode", next);
      wrap.style.height = "";
      track.style.transform = "";
      lastClock = "";
      lastLabel = "";
      lastActive = -1;

      if (next === "static") {
        if (clockEl) clockEl.textContent = "3:59.4";
        if (hudTime) hudTime.textContent = "3:59.4";
        if (hudHand) hudHand.setAttribute("transform", "rotate(356.4 200 200)");
        if (hudSub) hudSub.textContent = "The wall, broken";
        if (clockLabel) clockLabel.textContent = "Final time";
        if (progressBar) progressBar.style.width = "0%";
        railBtns.forEach(function (b, i) {
          b.classList.toggle("is-active", i === 0);
          if (i === 0) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
        });
      } else if (next === "pinned") {
        track.scrollLeft = 0;
        measurePinned();
        tickPinned();
      } else if (next === "swipe") {
        tickSwipe();
      }
    }

    function desiredMode() {
      if (!motionOK()) return "static";
      return window.innerWidth >= 960 ? "pinned" : "swipe";
    }

    function refresh(force) {
      var want = desiredMode();
      if (want !== currentMode || force) {
        setMode(want);
      } else if (want === "pinned") {
        measurePinned();
        tickPinned();
      } else if (want === "swipe") {
        tickSwipe();
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        if (currentMode === "pinned") tickPinned();
        else if (currentMode === "swipe") tickSwipe();
      });
    }

    railBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (currentMode !== "pinned" || travel <= 0) return;
        var i = Number(btn.getAttribute("data-ch"));
        var left = panelLefts[i] !== undefined ? panelLefts[i] : 0;
        var targetX = Math.min(left, travel);
        var p = targetX / travel;
        var wrapTop = wrap.getBoundingClientRect().top + (window.pageYOffset || root.scrollTop || 0);
        var top = wrapTop + p * (wrap.offsetHeight - window.innerHeight);
        if (p < 1) top += 1;
        window.scrollTo({ top: top, behavior: motionOK() ? "smooth" : "auto" });
      });
    });

    track.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var dir = e.key === "ArrowRight" ? 1 : -1;
      if (currentMode === "pinned") {
        var nextIdx = clamp((lastActive < 0 ? 0 : lastActive) + dir, 0, panels.length - 1);
        e.preventDefault();
        if (railBtns[nextIdx]) railBtns[nextIdx].click();
      } else if (currentMode === "swipe") {
        e.preventDefault();
        var w = panels[0] ? panels[0].getBoundingClientRect().width + 14 : 300;
        if (track.scrollBy) track.scrollBy({ left: dir * w, behavior: motionOK() ? "smooth" : "auto" });
        else track.scrollLeft += dir * w;
      }
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () { refresh(false); }, { passive: true });
    if (reduceMq && reduceMq.addEventListener) {
      reduceMq.addEventListener("change", function () { refresh(false); });
    }
    window.addEventListener("load", function () { refresh(false); });
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(function () {
        if (currentMode === "pinned") { measurePinned(); tickPinned(); }
      });
    }

    refresh(true);
  })();

  /* ============================================================
     QUARTER LAB
     ============================================================ */
  (function initLab() {
    var lab = document.getElementById("quarterLab");
    if (!lab) return;
    var btns = $$(".q-btn", lab);
    var hand = $('[data-hand="labHand"]', lab);
    var pips = $$(".lab-pip", lab);
    var cumEl = document.getElementById("labCum");
    var cumLabel = document.getElementById("labCumLabel");
    var splitEl = document.getElementById("labSplit");
    var cumListEl = document.getElementById("labCumulative");
    var speedEl = document.getElementById("labSpeed");
    var deltaEl = document.getElementById("labDelta");
    var noteEl = document.getElementById("labNote");
    var rows = $$(".delta-row");
    if (!btns.length) return;

    var angle = 239.4 * 6;
    var raf = 0;

    function setHand() {
      if (hand) hand.setAttribute("transform", "rotate(" + angle.toFixed(2) + " 200 200)");
    }

    function spinTo(target) {
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      if (!motionOK() || Math.abs(target - angle) < 0.01) { angle = target; setHand(); return; }
      var from = angle, delta = target - from, t0 = null, dur = 720;
      function step(now) {
        if (t0 === null) t0 = now;
        var t = clamp((now - t0) / dur, 0, 1);
        var e = 1 - Math.pow(1 - t, 3);
        angle = from + delta * e;
        setHand();
        if (t < 1) raf = window.requestAnimationFrame(step); else raf = 0;
      }
      raf = window.requestAnimationFrame(step);
    }

    function select(q) {
      var btn = btns[q];
      if (!btn) return;
      btns.forEach(function (b, i) {
        var on = i === q;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var cum = parseFloat(btn.getAttribute("data-cum"));
      if (cumEl) cumEl.textContent = fmtClock(cum);
      if (cumLabel) cumLabel.textContent = btn.getAttribute("data-cumlabel") || "";
      if (splitEl) splitEl.textContent = btn.getAttribute("data-split") + " s";
      if (cumListEl) cumListEl.textContent = fmtClock(cum);
      if (speedEl) speedEl.textContent = btn.getAttribute("data-speed") + " km/h";
      if (deltaEl) deltaEl.textContent = btn.getAttribute("data-delta");
      if (noteEl) noteEl.textContent = btn.getAttribute("data-note");
      pips.forEach(function (p, i) { p.classList.toggle("is-on", i <= q); });
      rows.forEach(function (r) {
        r.classList.toggle("is-active", Number(r.getAttribute("data-dq")) === q);
      });
      spinTo(cum * 6);
    }

    btns.forEach(function (b, i) {
      b.addEventListener("click", function () { select(i); });
    });

    var initial = btns.length - 1;
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].classList.contains("is-active")) { initial = i; break; }
    }
    angle = parseFloat(btns[initial].getAttribute("data-cum")) * 6;
    select(initial);
  })();

  /* ============================================================
     CONTACT FORM → prefilled WhatsApp message
     ============================================================ */
  (function initContact() {
    var form = document.getElementById("waForm");
    if (!form) return;
    var WA_NUMBER = "919871222693";
    var HELLO = "Hi txiaiw — I’m reading The Wall and wanted to say hello.";
    var nameEl = document.getElementById("waName");
    var msgEl = document.getElementById("waMessage");
    var nameErr = document.getElementById("waNameErr");
    var msgErr = document.getElementById("waMsgErr");
    var nameField = document.getElementById("nameField");
    var msgField = document.getElementById("msgField");
    var countEl = document.getElementById("waMsgCount");
    var preview = document.getElementById("waPreview");
    var send = document.getElementById("waSend");
    if (!nameEl || !msgEl || !send) return;

    var touchedName = false, touchedMsg = false, attempted = false;

    function state() {
      var n = nameEl.value.trim();
      var m = msgEl.value.trim();
      return { n: n, m: m, ok: n.length > 0 && m.length > 0 };
    }

    function setErr(field, errEl, show, fallback) {
      if (errEl) {
        if (show && fallback) errEl.textContent = fallback;
        errEl.hidden = !show;
      }
      if (field) {
        field.classList.toggle("has-error", show);
        var inp = field.querySelector("input, textarea");
        if (inp) {
          if (show) inp.setAttribute("aria-invalid", "true");
          else inp.removeAttribute("aria-invalid");
        }
      }
    }

    function update() {
      var s = state();
      if (countEl) countEl.textContent = msgEl.value.length + " / 600";
      if (preview) {
        preview.textContent = "Hi txiaiw — " + (s.n || "your name") + ".\n\n" + (s.m || "Your message will appear here.");
      }
      if (s.ok) {
        var full = "Hi txiaiw — " + s.n + ".\n\n" + s.m;
        send.setAttribute("href", "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(full));
        send.classList.remove("is-disabled");
        send.setAttribute("aria-disabled", "false");
      } else {
        send.classList.add("is-disabled");
        send.setAttribute("aria-disabled", "true");
        send.setAttribute("href", "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(HELLO));
      }
      setErr(nameField, nameErr, !s.n && (touchedName || attempted));
      setErr(msgField, msgErr, !s.m && (touchedMsg || attempted));
    }

    nameEl.addEventListener("input", function () {
      if (nameEl.value.trim()) touchedName = false;
      update();
    });
    msgEl.addEventListener("input", function () {
      if (msgEl.value.trim()) touchedMsg = false;
      update();
    });
    nameEl.addEventListener("blur", function () {
      if (!nameEl.value.trim()) { touchedName = true; update(); }
    });
    msgEl.addEventListener("blur", function () {
      if (!msgEl.value.trim()) { touchedMsg = true; update(); }
    });

    send.addEventListener("click", function (e) {
      var s = state();
      if (!s.ok) {
        e.preventDefault();
        attempted = true;
        update();
        if (!s.n) nameEl.focus(); else msgEl.focus();
      }
    });

    nameEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        msgEl.focus();
      }
    });
    msgEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        var s = state();
        if (s.ok) send.click();
        else {
          attempted = true;
          update();
          if (!s.n) nameEl.focus();
        }
      }
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });

    update();
  })();
})();
