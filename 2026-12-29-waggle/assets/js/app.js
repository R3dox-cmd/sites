/* WAGGLE — theme, menu, reveal, dance tabs, the Dance Floor lab, the Sun Clock and the contact form. */
(function () {
  "use strict";

  var $ = function (sel, rootEl) { return (rootEl || document).querySelector(sel); };
  var $$ = function (sel, rootEl) { return Array.prototype.slice.call((rootEl || document).querySelectorAll(sel)); };
  var root = document.documentElement;
  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var mqDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : { matches: false };
  function isReduced() { return !!mqReduce.matches; }
  function onMQ(mq, fn) {
    if (mq.addEventListener) mq.addEventListener("change", fn);
    else if (mq.addListener) mq.addListener(fn);
  }
  window.Waggle = {
    isReduced: isReduced,
    onReduce: function (fn) { onMQ(mqReduce, fn); }
  };

  /* ---------------- theme ---------------- */
  var THEME_KEY = "waggle-theme";
  var themeBtn = $("#themeToggle");
  var themeAutos = $$("[data-theme-auto]");
  var themeMeta = $('meta[name="theme-color"]');
  var META_LIGHT = "#ffffff";
  var META_DARK = "#101012";

  function systemTheme() { return mqDark.matches ? "dark" : "light"; }
  function savedTheme() {
    try {
      var v = localStorage.getItem(THEME_KEY);
      return v === "dark" || v === "light" ? v : null;
    } catch (e) { return null; }
  }
  function applyTheme(t) {
    var dark = t === "dark";
    root.dataset.theme = dark ? "dark" : "light";
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
      themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      themeBtn.setAttribute("title", dark ? "Switch to light theme" : "Switch to dark theme");
    }
    if (themeMeta) themeMeta.setAttribute("content", dark ? META_DARK : META_LIGHT);
  }

  applyTheme(savedTheme() || (root.dataset.theme === "dark" ? "dark" : "light"));

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }
  themeAutos.forEach(function (btn) {
    btn.addEventListener("click", function () {
      try { localStorage.removeItem(THEME_KEY); } catch (e) {}
      applyTheme(systemTheme());
      themeAutos.forEach(function (b) { b.textContent = "Using system theme"; });
    });
  });
  onMQ(mqDark, function () { if (!savedTheme()) applyTheme(systemTheme()); });

  /* ---------------- mobile menu ---------------- */
  var menuBtn = $("#menuBtn");
  var menuPanel = $("#menuPanel");
  function setMenu(open, restore) {
    if (!menuBtn || !menuPanel) return;
    if (open) {
      menuPanel.hidden = false;
      menuBtn.setAttribute("aria-expanded", "true");
      menuBtn.setAttribute("aria-label", "Close menu");
      document.body.classList.add("menu-open");
    } else {
      menuPanel.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.setAttribute("aria-label", "Open menu");
      document.body.classList.remove("menu-open");
      if (restore) menuBtn.focus();
    }
  }
  if (menuBtn && menuPanel) {
    menuBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("click", function (e) {
      if (menuPanel.hidden) return;
      if (menuPanel.contains(e.target) || menuBtn.contains(e.target)) return;
      setMenu(false);
    });
    $$("a", menuPanel).forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menuPanel.hidden) {
        e.preventDefault();
        setMenu(false, true);
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1023 && !menuPanel.hidden) setMenu(false);
    });
  }

  /* ---------------- reveal on scroll ---------------- */
  var revealEls = $$(".reveal");
  if (revealEls.length) {
    if (!("IntersectionObserver" in window) || isReduced()) {
      revealEls.forEach(function (el) { el.classList.add("in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -5% 0px", threshold: 0.04 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }
})();

/* WAGGLE — pill tabs for the three dances (dance.html) */
(function () {
  "use strict";
  var tablist = document.querySelector(".tabs-bar[role='tablist']");
  if (!tablist) return;
  var tabs = Array.prototype.slice.call(tablist.querySelectorAll("[role='tab']"));

  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
  }

  tabs.forEach(function (tab, idx) {
    tab.addEventListener("click", function () { select(tab, false); });
    tab.addEventListener("keydown", function (e) {
      var next = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (idx + 1) % tabs.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabs.length - 1;
      if (next < 0) return;
      e.preventDefault();
      select(tabs[next], true);
    });
  });
})();

/* WAGGLE — The Dance Floor: canvas waggle-run synthesizer + polar-to-comb decoder (index.html) */
(function () {
  "use strict";

  var canvas = document.getElementById("labCanvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var root = document.documentElement;

  /* ---------- model constants ---------- */
  var K = 2.5 / 2625;            /* seconds of straight run per metre (NC State worked example: 2.5 s ~ 2,625 m) */
  var HZ = 15;                   /* waggle phase, cycles per second */
  var ROUND_MAX = 50;            /* under 50 m: round dance */
  var WAGGLE_MIN = 150;          /* over 150 m: full waggle dance */
  var DIST_MIN = 25, DIST_MAX = 3000;
  var DUR_MIN = 0.17, DUR_MAX = 3.0;
  var DEFAULT_DIST = 650, DEFAULT_BEAR = 35;

  /* ---------- DOM ---------- */
  var modeEncode = document.getElementById("modeEncode");
  var modeDecode = document.getElementById("modeDecode");
  var playBtn = document.getElementById("labPlay");
  var resetBtn = document.getElementById("labReset");
  var presetsWrap = document.getElementById("labPresets");
  var presetBtns = Array.prototype.slice.call(document.querySelectorAll(".preset-btn"));
  var ctrlDist = document.getElementById("ctrlDist");
  var ctrlDur = document.getElementById("ctrlDur");
  var distRange = document.getElementById("distRange");
  var distOut = document.getElementById("distOut");
  var durRange = document.getElementById("durRange");
  var durOut = document.getElementById("durOut");
  var bearRange = document.getElementById("bearRange");
  var bearOut = document.getElementById("bearOut");
  var bearLabel = document.getElementById("bearLabel");
  var verdictEl = document.getElementById("labVerdict");
  var statEls = [1, 2, 3, 4].map(function (i) {
    return {
      label: document.getElementById("s" + i + "Label"),
      value: document.getElementById("s" + i + "Value"),
      sub: document.getElementById("s" + i + "Sub")
    };
  });
  var section = document.getElementById("dance-floor");

  /* ---------- state ---------- */
  var mode = "encode";
  var dist = DEFAULT_DIST;
  var dur = DEFAULT_DIST * K;
  var bear = DEFAULT_BEAR;
  var phase = 0.18;
  var playing = false;
  var rafId = null;
  var lastTs = 0;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function reduced() { return !!(window.Waggle && window.Waggle.isReduced && window.Waggle.isReduced()); }
  function bandOf(d) { return d < ROUND_MAX ? "round" : d <= WAGGLE_MIN ? "sickle" : "waggle"; }
  function bandName(b) { return b === "round" ? "Round dance" : b === "sickle" ? "Sickle dance" : "Waggle dance"; }
  function bandShort(b) { return b === "round" ? "ROUND" : b === "sickle" ? "SICKLE" : "WAGGLE"; }

  function curDist() { return mode === "encode" ? dist : dur / K; }
  function curDur() { return mode === "encode" ? dist * K : dur; }
  function curBand() { return bandOf(curDist()); }

  function angleShort(v, unit) {
    if (Math.abs(v) < 0.5) return unit === "sun" ? "toward sun" : "straight up";
    return Math.abs(Math.round(v)) + "\u00B0 " + (v > 0 ? "right" : "left");
  }
  function angleLong(v, unit) {
    if (Math.abs(v) < 0.5) return unit === "sun" ? "straight toward the sun" : "straight up, toward the sun";
    return Math.abs(Math.round(v)) + "\u00B0 " + (v > 0 ? "right" : "left") + (unit === "sun" ? " of the sun" : " of vertical");
  }
  function metersText(d) {
    if (d >= 1000) return (d / 1000).toFixed(2) + " km";
    return Math.round(d) + " m";
  }
  function setFill(input, pct) {
    if (input) input.style.setProperty("--fill", clamp(pct, 0, 100).toFixed(1) + "%");
  }

  /* ---------- path synthesis (local dance coordinates: u = along the run, v = to its right) ---------- */
  function rot(u, v, deg) {
    var a = deg * Math.PI / 180;
    var s = Math.sin(a), c = Math.cos(a);
    return [u * s + v * c, -u * c + v * s];
  }
  function circlePts(cu, cv, radius, a0, a1, n) {
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
      pts.push([cu + radius * Math.cos(a), cv + radius * Math.sin(a)]);
    }
    return pts;
  }
  function buildPath(band, t, U, bearDeg) {
    var local = [], runs = [], i, s;
    if (band === "round") {
      var R = 0.62 * U;
      /* clockwise loop on the right, then anticlockwise loop on the left, both touching the centre */
      local = circlePts(R, 0, R, 180, -180, 56).concat(circlePts(-R, 0, R, 0, 360, 56));
      return { pts: local.map(function (p) { return [p[0], p[1]]; }), runs: [], rot: 0 };
    }
    var frac = Math.sqrt(clamp(t / (DUR_MAX), 0, 1));
    var L = U * (0.55 + 1.12 * frac);
    if (band === "sickle" && L < U * 0.72) L = U * 0.72;
    var r = L / 2;
    var wobAmp = (band === "sickle" ? 0.016 : 0.045) * U;
    var wobN = band === "sickle" ? 5 : 9;
    var bulge = band === "sickle" ? 0.30 * L : 0;

    function run(phaseShift) {
      /* every straight run travels the same way: from the tail of the axis to its tip (u = -L/2 to +L/2) */
      var pts = [];
      for (var j = 0; j <= 84; j++) {
        s = j / 84;
        var u = -L / 2 + L * s;
        var v = wobAmp * Math.sin(2 * Math.PI * wobN * s + phaseShift);
        pts.push([u, v]);
      }
      return pts;
    }
    function warp(p) {
      if (!bulge) return p;
      var k = Math.cos(Math.PI * p[0] / L);
      return [p[0], p[1] + bulge * k];
    }
    /* run tail->tip, right loop tip->tail via the right, run tail->tip, left loop tip->tail via the left */
    var runA = run(0), loopR = circlePts(0, 0, r, 0, 180, 40), runB = run(Math.PI), loopL = circlePts(0, 0, r, 360, 180, 40);
    runs = [runA, runB];
    var all = runA.concat(loopR, runB, loopL).map(warp);
    return {
      pts: all.map(function (p) { return rot(p[0], p[1], bearDeg); }),
      runs: runs.map(function (rn) { return rn.map(function (p) { return rot(p[0], p[1], bearDeg); }); }),
      rot: bearDeg
    };
  }
  function tracePoly(line, cum, s) {
    line.forEach(function (p) { ctx.lineTo(p.x, p.y); });
  }

  /* ---------- draw one frame ---------- */
  function draw() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    var dpr = window.devicePixelRatio || 1;
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var cs = getComputedStyle(root);
    function C(n, fb) { var v = cs.getPropertyValue(n).trim(); return v || fb; }
    var ink = C("--ink", "#1c1c1e");
    var ink2 = C("--ink-2", "#555a6a");
    var ink3 = C("--ink-3", "#6b6f7e");
    var surface = C("--surface", "#f7f8fa");
    var surfaceSoft = C("--surface-soft", "#fafbfc");
    var line = C("--line", "#e0e2e8");
    var lineSoft = C("--line-soft", "#eef0f3");
    var lineStrong = C("--line-strong", "#c7cad5");
    var blue = C("--blue", "#4262ff");
    var yellow = C("--yellow", "#ffd02f");
    var font = C("--font", "sans-serif");

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = surfaceSoft;
    ctx.fillRect(0, 0, w, h);

    var band = curBand();
    var t = curDur();
    var cx = w / 2, cy = h / 2 + 8;

    /* comb panel with a faint hex lattice */
    var combW = Math.min(w - 24, Math.max(w * 0.72, 300));
    var U = Math.min(combW * 0.42, (h - 150) * 0.52);
    var px = cx - combW / 2, py = 54, phh = h - 80;
    function rr(x, y, ww, hh, rad) {
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + ww, y, x + ww, y + hh, rad);
      ctx.arcTo(x + ww, y + hh, x, y + hh, rad);
      ctx.arcTo(x, y + hh, x, y, rad);
      ctx.arcTo(x, y, x + ww, y, rad);
      ctx.closePath();
    }
    rr(px, py, combW, phh, 16);
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = lineSoft;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    rr(px, py, combW, phh, 16);
    ctx.clip();
    var hs = 15, hw = Math.sqrt(3) * hs, rowH = hs * 1.5;
    ctx.strokeStyle = lineSoft;
    ctx.lineWidth = 1;
    for (var row = -1; row * rowH < phh + hs * 2; row++) {
      for (var col = -1; col * hw < combW + hw; col++) {
        var hx = px + col * hw + (row % 2 ? hw / 2 : 0);
        var hy = py + row * rowH;
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
          var ang = Math.PI / 180 * (60 * k - 30);
          var qx = hx + hs * Math.cos(ang), qy = hy + hs * Math.sin(ang);
          if (k === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();

    /* vertical axis: gravity */
    ctx.save();
    ctx.strokeStyle = lineStrong;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, py + 16);
    ctx.lineTo(cx, py + phh - 34);
    ctx.stroke();
    ctx.restore();

    /* sun at the top of the axis: straight up = toward the sun */
    var sunY = 28;
    ctx.save();
    ctx.fillStyle = yellow;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, sunY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (var rI = 0; rI < 8; rI++) {
      var ra = rI * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ra) * 11.5, sunY + Math.sin(ra) * 11.5);
      ctx.lineTo(cx + Math.cos(ra) * 15, sunY + Math.sin(ra) * 15);
      ctx.stroke();
    }
    ctx.fillStyle = ink3;
    ctx.font = "600 10.5px " + font;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    if (w >= 470) ctx.fillText("toward the sun", cx + 22, sunY + 1);
    ctx.restore();

    /* header labels */
    ctx.fillStyle = ink3;
    ctx.font = "600 10.5px " + font;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(w >= 580 ? "THE DANCE FLOOR \u00B7 COMB VIEW" : "THE DANCE FLOOR", 16, 20);
    ctx.textAlign = "right";
    ctx.fillStyle = ink;
    ctx.fillText(w >= 580 ? bandShort(band) + (mode === "decode" ? " \u00B7 DECODE" : " \u00B7 ENCODE") : bandShort(band), w - 16, 20);

    /* the dance path */
    var path = buildPath(band, t, U, bear);
    var pts = [];
    for (var i = 0; i < path.pts.length; i++) pts.push({ x: cx + path.pts[i][0], y: cy + path.pts[i][1] });
    var cum = [0];
    for (var j = 1; j < pts.length; j++) {
      var dx = pts[j].x - pts[j - 1].x, dy = pts[j].y - pts[j - 1].y;
      cum.push(cum[j - 1] + Math.sqrt(dx * dx + dy * dy));
    }
    var total = cum[cum.length - 1] || 1;

    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    /* base line */
    ctx.strokeStyle = band === "round" ? ink : lineStrong;
    ctx.lineWidth = band === "round" ? 4 : 5;
    ctx.beginPath();
    for (var p1 = 0; p1 < pts.length; p1++) { if (p1 === 0) ctx.moveTo(pts[p1].x, pts[p1].y); else ctx.lineTo(pts[p1].x, pts[p1].y); }
    ctx.stroke();
    /* straight (or curved) run segments in ink */
    if (path.runs.length) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      path.runs.forEach(function (rn) {
        ctx.beginPath();
        for (var q = 0; q < rn.length; q++) { var X = cx + rn[q][0], Y = cy + rn[q][1]; if (q === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y); }
        ctx.stroke();
      });
    }

    /* helpers to locate points along the path */
    function pointAt(s) {
      s = ((s % total) + total) % total;
      var lo = 0, hi = cum.length - 1;
      while (lo < hi - 1) { var mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
      var seg = cum[hi] - cum[lo] || 1;
      var f = (s - cum[lo]) / seg;
      return { x: pts[lo].x + (pts[hi].x - pts[lo].x) * f, y: pts[lo].y + (pts[hi].y - pts[lo].y) * f };
    }

    /* traced part of the path in blue */
    var sBee = phase * total;
    ctx.strokeStyle = blue;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    var acc = 0;
    for (var ti = 1; ti < pts.length; ti++) {
      if (cum[ti] <= sBee) ctx.lineTo(pts[ti].x, pts[ti].y);
      else {
        var pf = (sBee - cum[ti - 1]) / ((cum[ti] - cum[ti - 1]) || 1);
        if (pf > 0) ctx.lineTo(pts[ti - 1].x + (pts[ti].x - pts[ti - 1].x) * pf, pts[ti - 1].y + (pts[ti].y - pts[ti - 1].y) * pf);
        break;
      }
    }
    ctx.stroke();

    /* followers trailing the dancer */
    var followOffsets = [24, 48, 72];
    followOffsets.forEach(function (off, idx) {
      var fp = pointAt(sBee - off);
      ctx.beginPath();
      ctx.fillStyle = "#ff9d9d";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.arc(fp.x, fp.y, 5.6 - idx * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    /* the dancer */
    var bp = pointAt(sBee);
    ctx.save();
    ctx.translate(bp.x, bp.y);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-4.6, -9, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(4.6, -9, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = yellow;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3.6, 1.2); ctx.lineTo(3.6, 1.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2.6, 4.6); ctx.lineTo(2.6, 4.6); ctx.stroke();
    ctx.restore();

    /* angle arc from vertical to the run direction (only when direction is encoded) */
    if (band !== "round") {
      var arcR = 36;
      ctx.save();
      ctx.strokeStyle = blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (Math.abs(bear) < 0.5) {
        ctx.arc(cx, cy, arcR, -Math.PI / 2, -Math.PI / 2 + 0.001);
      } else {
        var a0 = -Math.PI / 2, a1 = a0 + bear * Math.PI / 180;
        ctx.arc(cx, cy, arcR, a0, a1, bear < 0);
      }
      ctx.stroke();
      var midA = (-90 + bear / 2) * Math.PI / 180;
      var lx = cx + Math.cos(midA) * (arcR + 20), ly = cy + Math.sin(midA) * (arcR + 20);
      ctx.fillStyle = blue;
      ctx.font = "600 11px " + font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(Math.abs(bear) < 0.5 ? "0\u00B0" : Math.abs(Math.round(bear)) + "\u00B0", lx, ly);
      ctx.restore();
    }

    /* footer labels inside the canvas */
    ctx.font = "600 10.5px " + font;
    ctx.fillStyle = ink2;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    if (band === "round") ctx.fillText(w >= 400 ? "no straight run \u00B7 direction not encoded" : "no straight run \u00B7 no direction", 16, h - 16);
    else ctx.fillText(t.toFixed(2) + " s run \u00B7 " + (t * HZ).toFixed(1) + " waggles", 16, h - 16);
    ctx.textAlign = "right";
    ctx.fillStyle = ink2;
    if (band === "round") ctx.fillText("round \u00B7 under " + ROUND_MAX + " m", w - 16, h - 16);
    else ctx.fillText(angleShort(bear, mode === "encode" ? "sun" : "comb"), w - 16, h - 16);
  }

  /* ---------- outputs ---------- */
  function update() {
    var band = curBand();
    var t = curDur();
    var d = curDist();

    if (distOut) distOut.textContent = metersText(dist);
    if (durOut) durOut.textContent = t.toFixed(2) + " s";
    if (bearOut) bearOut.textContent = angleLong(bear, mode === "encode" ? "sun" : "comb");
    setFill(distRange, (dist - DIST_MIN) / (DIST_MAX - DIST_MIN) * 100);
    setFill(durRange, (dur - DUR_MIN) / (DUR_MAX - DUR_MIN) * 100);
    setFill(bearRange, (bear + 180) / 360 * 100);

    if (mode === "encode") {
      statEls[0].label.textContent = "Band";
      statEls[0].value.textContent = bandName(band);
      statEls[0].sub.textContent = band === "round" ? "under 50 m \u2014 no direction" : band === "sickle" ? "50\u2013150 m \u2014 transitional" : "over 150 m \u2014 full figure-8";
      statEls[1].label.textContent = band === "round" ? "Nominal run" : "Waggle run";
      statEls[1].value.textContent = t.toFixed(2) + " s";
      statEls[1].sub.textContent = band === "round" ? "no waggle phase at this range" : (t * HZ).toFixed(1) + " waggles at 15 Hz";
      statEls[2].label.textContent = "Comb angle";
      statEls[2].value.textContent = angleShort(bear, "comb");
      statEls[2].sub.textContent = band === "round" ? "direction is not encoded" : "from vertical; up = toward the sun";
      statEls[3].label.textContent = "Distance";
      statEls[3].value.textContent = metersText(dist);
      statEls[3].sub.textContent = "food source from the hive";
      if (band === "round") {
        verdictEl.innerHTML = "<b>Round dance.</b> The food is close \u2014 under 50 m \u2014 so she circles clockwise and anticlockwise with no straight run. Direction is not encoded; recruits search nearby by scent.";
      } else if (band === "sickle") {
        verdictEl.innerHTML = "<b>Sickle dance.</b> Between 50 and 150 m the run bows into a crescent: a short waggle phase of about " + t.toFixed(2) + " s (" + (t * HZ).toFixed(1) + " waggles) pointing " + angleLong(bear, "comb") + ". Direction is rough, not exact.";
      } else {
        verdictEl.innerHTML = "<b>Waggle dance.</b> A straight run of " + t.toFixed(2) + " s \u2014 about " + (t * HZ).toFixed(1) + " waggles at 15 Hz \u2014 pointing " + angleLong(bear, "comb") + ", then a semicircle back. Followers read the angle against gravity, where straight up means toward the sun.";
      }
    } else {
      statEls[0].label.textContent = "Decoded distance";
      statEls[0].value.textContent = "\u2248 " + Math.round(d).toLocaleString("en-US") + " m";
      statEls[0].sub.textContent = "from the run duration, linear model";
      statEls[1].label.textContent = "Waggles counted";
      statEls[1].value.textContent = (t * HZ).toFixed(1);
      statEls[1].sub.textContent = (t * HZ).toFixed(1) + " cycles at 15 Hz over " + t.toFixed(2) + " s";
      statEls[2].label.textContent = "Decoded bearing";
      statEls[2].value.textContent = angleShort(bear, "sun");
      statEls[2].sub.textContent = "read from the run's angle to vertical";
      statEls[3].label.textContent = "Band check";
      statEls[3].value.textContent = "Waggle";
      statEls[3].sub.textContent = "a run this long implies over 150 m";
      verdictEl.innerHTML = "<b>Decoded.</b> A " + t.toFixed(2) + " s straight run at 15 Hz is about " + (t * HZ).toFixed(1) + " waggles and works out at roughly " + Math.round(d).toLocaleString("en-US") + " m, with the run tilted " + angleLong(bear, "comb") + " on the comb.";
    }

    presetBtns.forEach(function (btn) {
      var on = mode === "encode" && Math.abs(parseFloat(btn.getAttribute("data-dist")) - dist) < 0.01 && Math.abs(parseFloat(btn.getAttribute("data-bear")) - bear) < 0.01;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    draw();
  }

  /* ---------- animation ---------- */
  function cycleSeconds() {
    var band = curBand();
    if (band === "round") return 2.4;
    var t = curDur();
    var runUp = clamp(0.34 + t * 0.78, 0.42, 1.9);
    return runUp * 2 + 1.1;
  }
  function syncPlay() {
    if (!playBtn) return;
    playBtn.setAttribute("aria-pressed", playing ? "true" : "false");
    playBtn.innerHTML = playing
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause"/></svg><span>Pause</span>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-play"/></svg><span>Play</span>';
  }
  function stopPlay() {
    playing = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    syncPlay();
  }
  function frame(ts) {
    if (!playing) return;
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.06, (ts - lastTs) / 1000);
    lastTs = ts;
    phase = (phase + dt / cycleSeconds()) % 1;
    draw();
    rafId = requestAnimationFrame(frame);
  }
  function startPlay() {
    if (playing || reduced()) return;
    playing = true;
    lastTs = 0;
    syncPlay();
    rafId = requestAnimationFrame(frame);
  }
  function applyReduceState() {
    if (!playBtn) return;
    if (reduced()) {
      stopPlay();
      playBtn.disabled = true;
      playBtn.title = "Animation is off while reduced motion is requested \u2014 drag the sliders to redraw the frame.";
    } else {
      playBtn.disabled = false;
      playBtn.removeAttribute("title");
    }
    draw();
  }

  /* ---------- mode & presets ---------- */
  function setMode(next) {
    if (next !== "encode" && next !== "decode") return;
    if (next === mode) return;
    if (next === "decode") {
      dur = clamp(parseFloat((dist * K).toFixed(2)), DUR_MIN, DUR_MAX);
      durRange.value = dur.toFixed(2);
    } else {
      dist = clamp(Math.round((dur / K) / 5) * 5, DIST_MIN, DIST_MAX);
      distRange.value = String(dist);
    }
    mode = next;
    var enc = mode === "encode";
    if (modeEncode) modeEncode.setAttribute("aria-pressed", enc ? "true" : "false");
    if (modeDecode) modeDecode.setAttribute("aria-pressed", enc ? "false" : "true");
    if (ctrlDist) ctrlDist.hidden = !enc;
    if (ctrlDur) ctrlDur.hidden = enc;
    if (presetsWrap) presetsWrap.hidden = !enc;
    if (bearLabel) bearLabel.textContent = enc ? "Food direction relative to the sun" : "Angle of the straight run on the comb";
    phase = 0.18;
    update();
  }
  function selectPreset(btn) {
    var d = parseFloat(btn.getAttribute("data-dist"));
    var b = parseFloat(btn.getAttribute("data-bear"));
    if (mode !== "encode") setMode("encode");
    dist = clamp(d, DIST_MIN, DIST_MAX);
    bear = clamp(b, -180, 180);
    distRange.value = String(dist);
    bearRange.value = String(bear);
    phase = 0.18;
    update();
  }

  /* ---------- events ---------- */
  if (modeEncode) modeEncode.addEventListener("click", function () { setMode("encode"); });
  if (modeDecode) modeDecode.addEventListener("click", function () { setMode("decode"); });
  distRange.addEventListener("input", function () {
    dist = clamp(parseFloat(distRange.value), DIST_MIN, DIST_MAX);
    if (!playing) phase = 0.18;
    update();
  });
  durRange.addEventListener("input", function () {
    dur = clamp(parseFloat(durRange.value), DUR_MIN, DUR_MAX);
    if (!playing) phase = 0.18;
    update();
  });
  bearRange.addEventListener("input", function () {
    bear = clamp(parseFloat(bearRange.value), -180, 180);
    if (!playing) phase = 0.18;
    update();
  });
  presetBtns.forEach(function (btn) {
    btn.addEventListener("click", function () { selectPreset(btn); });
  });
  if (playBtn) playBtn.addEventListener("click", function () { if (playing) stopPlay(); else startPlay(); });
  if (resetBtn) resetBtn.addEventListener("click", function () {
    stopPlay();
    if (mode === "decode") {
      dur = DEFAULT_DIST * K;
      durRange.value = dur.toFixed(2);
    } else {
      dist = DEFAULT_DIST;
      distRange.value = String(dist);
    }
    bear = DEFAULT_BEAR;
    bearRange.value = String(bear);
    phase = 0.18;
    update();
  });

  window.addEventListener("resize", function () { draw(); });
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { draw(); });
    ro.observe(canvas);
  }
  if (window.MutationObserver) {
    new MutationObserver(function () { draw(); }).observe(root, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  }
  if (window.Waggle && window.Waggle.onReduce) window.Waggle.onReduce(function () { applyReduceState(); });
  if ("IntersectionObserver" in window && section) {
    var vis = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (!entry.isIntersecting && playing) stopPlay(); });
    }, { threshold: 0.03 });
    vis.observe(section);
  }

  /* ---------- init ---------- */
  distRange.value = String(dist);
  bearRange.value = String(bear);
  durRange.value = dur.toFixed(2);
  applyReduceState();
  syncPlay();
  update();
})();

/* WAGGLE — Sun Clock: the same feeder swings across the comb as the sun moves (compass.html) */
(function () {
  "use strict";

  var range = document.getElementById("scRange");
  var sunG = document.getElementById("scSunG");
  var arc = document.getElementById("scArc");
  var combRun = document.getElementById("scCombRun");
  var outTime = document.getElementById("scTime");
  var rangeOut = document.getElementById("scRangeOut");
  var outSun = document.getElementById("scSun");
  var outRel = document.getElementById("scRel");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".sc-chip"));
  if (!range || !sunG || !combRun) return;

  var CX = 130, CY = 118, SUN_R = 92, FEEDER = 180;
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function norm180(a) { a = ((a + 180) % 360 + 360) % 360 - 180; return a === -180 ? 180 : a; }

  function render(h) {
    var sunAz = 90 + 15 * (h - 6);           /* 06:00 east (90°), 12:00 south (180°), 18:00 west (270°) */
    var rel = norm180(FEEDER - sunAz);       /* feeder due south of the hive */
    var sa = sunAz * Math.PI / 180;
    var sx = CX + SUN_R * Math.sin(sa), sy = CY - SUN_R * Math.cos(sa);
    sunG.setAttribute("transform", "translate(" + (sx - CX).toFixed(1) + " " + (sy - CY).toFixed(1) + ")");

    /* arc from sun azimuth to feeder bearing, radius 46 around the hive */
    var ar = 46;
    var a0 = sunAz * Math.PI / 180, a1 = FEEDER * Math.PI / 180;
    var x0 = CX + ar * Math.sin(a0), y0 = CY - ar * Math.cos(a0);
    var x1 = CX + ar * Math.sin(a1), y1 = CY - ar * Math.cos(a1);
    var sweep = rel >= 0 ? 1 : 0;
    arc.setAttribute("d", "M" + x0.toFixed(1) + " " + y0.toFixed(1) + " A" + ar + " " + ar + " 0 0 " + sweep + " " + x1.toFixed(1) + " " + y1.toFixed(1));
    arc.setAttribute("opacity", Math.abs(rel) < 1 ? "0" : "1");

    combRun.setAttribute("transform", "rotate(" + rel.toFixed(1) + " 100 122)");

    var hh = Math.floor(h + 1e-6), mm = Math.round((h - hh) * 60);
    if (mm === 60) { hh += 1; mm = 0; }
    outTime.textContent = pad(hh) + ":" + pad(mm);
    if (rangeOut) rangeOut.textContent = pad(hh) + ":" + pad(mm);
    outSun.textContent = Math.round(sunAz) + "\u00B0";
    outRel.textContent = Math.abs(rel) < 0.5 ? "Straight up" : Math.round(Math.abs(rel)) + "\u00B0 " + (rel > 0 ? "right" : "left");
    chips.forEach(function (c) {
      c.setAttribute("aria-pressed", Math.abs(parseFloat(c.getAttribute("data-hour")) - h) < 0.01 ? "true" : "false");
    });
  }

  range.addEventListener("input", function () { render(parseFloat(range.value)); });
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      var h = parseFloat(c.getAttribute("data-hour"));
      range.value = String(h);
      render(h);
    });
  });
  render(parseFloat(range.value));
})();

/* WAGGLE — contact form: validate, build a prefilled WhatsApp message, open in a new tab */
(function () {
  "use strict";

  var form = document.getElementById("contactForm");
  if (!form) return;

  var WA_NUMBER = "919871222693";
  var name = document.getElementById("cName");
  var msg = document.getElementById("cMsg");
  var nameErr = document.getElementById("cNameErr");
  var msgErr = document.getElementById("cMsgErr");
  var status = document.getElementById("formStatus");
  var fallback = document.getElementById("waFallback");

  var KINDS = {
    project: "A project",
    correction: "A correction to the guide",
    hello: "Just saying hello"
  };

  function chosenKind() {
    var c = form.querySelector('input[name="kind"]:checked');
    return c && KINDS[c.value] ? c.value : "project";
  }

  function setErr(input, errEl, text) {
    if (!input || !errEl) return;
    if (text) {
      input.setAttribute("aria-invalid", "true");
      errEl.textContent = text;
    } else {
      input.removeAttribute("aria-invalid");
      errEl.textContent = "";
    }
  }

  function nameProblem() {
    var v = name.value.trim();
    if (!v) return "Please tell me your name.";
    if (v.length < 2) return "Please use at least two characters for your name.";
    return "";
  }
  function msgProblem() {
    var v = msg.value.trim();
    if (!v) return "Please write a short note.";
    if (v.length < 10) return "A little more detail, please \u2014 at least 10 characters.";
    return "";
  }
  function checkName() {
    var p = nameProblem();
    setErr(name, nameErr, p);
    return !p;
  }
  function checkMsg() {
    var p = msgProblem();
    setErr(msg, msgErr, p);
    return !p;
  }

  function buildText() {
    var n = name.value.trim().replace(/\s+/g, " ");
    var m = msg.value.trim();
    return "Hi txiaiw \u2014 " + n + " here.\n\n" + m + "\n\nTopic: " + KINDS[chosenKind()] + " \u00B7 sent from WAGGLE";
  }

  function waUrl(text) {
    return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text);
  }

  if (name) {
    name.addEventListener("blur", function () {
      if (name.value.trim() || name.getAttribute("aria-invalid") === "true") checkName();
    });
    name.addEventListener("input", function () {
      if (name.getAttribute("aria-invalid") === "true" && !nameProblem()) setErr(name, nameErr, "");
    });
  }
  if (msg) {
    msg.addEventListener("blur", function () {
      if (msg.value.trim() || msg.getAttribute("aria-invalid") === "true") checkMsg();
    });
    msg.addEventListener("input", function () {
      if (msg.getAttribute("aria-invalid") === "true" && !msgProblem()) setErr(msg, msgErr, "");
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (status) {
      status.textContent = "";
      status.classList.remove("is-error");
    }
    if (fallback) {
      fallback.hidden = true;
      fallback.setAttribute("href", waUrl(buildText()));
    }
    var okName = checkName();
    var okMsg = checkMsg();
    if (!okName || !okMsg) {
      if (status) {
        status.textContent = "Almost there \u2014 check the highlighted fields.";
        status.classList.add("is-error");
      }
      var bad = form.querySelector('[aria-invalid="true"]');
      if (bad) bad.focus();
      return;
    }
    var url = waUrl(buildText());
    if (fallback) {
      fallback.setAttribute("href", url);
      fallback.hidden = false;
    }
    try { window.open(url, "_blank", "noopener"); } catch (err) {}
    if (status) {
      status.textContent = "Opening WhatsApp in a new tab with your note ready \u2014 press send there. If nothing opened, use the link below.";
    }
  });
})();
