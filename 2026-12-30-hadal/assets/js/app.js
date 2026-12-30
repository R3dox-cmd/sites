/* HADAL — theme, menu, reveal, fauna plates, descent lab, pressure bench, crush chamber, TMAO curve, trench ladder, mapping scrubber and contact form. */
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
  window.Hadal = {
    isReduced: isReduced,
    onReduce: function (fn) { onMQ(mqReduce, fn); }
  };

  /* ---------------- theme ---------------- */
  var THEME_KEY = "hadal-theme";
  var themeBtn = $("#themeToggle");
  var themeAutos = $$("[data-theme-auto]");
  var themeMeta = $('meta[name="theme-color"]');
  var META_LIGHT = "#F6F5EE";
  var META_DARK = "#07100F";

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

  /* ---------------- header scrolled state ---------------- */
  var header = $(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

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
      }, { rootMargin: "0px 0px -4% 0px", threshold: 0.03 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }
})();

/* ---------------- shared pressure helper ---------------- */
function hadalPressureBar(z) {
  var max = 10935;
  var frac = Math.max(0, Math.min(max, z)) / max;
  return 1.01325 + (1086 - 1.01325) * frac;
}
function hadalFmt(n) {
  return Math.round(n).toLocaleString("en-US");
}

/* ---------------- life: fauna plate tabs ---------------- */
(function () {
  "use strict";
  var tablist = document.querySelector(".plate-tabs[role='tablist']");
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

/* ---------------- descent.html: the Trieste dive simulator ---------------- */
(function () {
  "use strict";
  var canvas = document.getElementById("diveCanvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var lab = document.getElementById("diveLab");
  var isReduced = window.Hadal.isReduced;
  var $id = function (id) { return document.getElementById(id); };

  var startBtn = $id("diveStart");
  var startLabel = $id("diveStartLabel");
  var startUse = startBtn ? startBtn.querySelector("use") : null;
  var shotBtn = $id("diveShot");
  var releaseBtn = $id("diveRelease");
  var resetBtn = $id("diveReset");
  var speedBtns = Array.prototype.slice.call(document.querySelectorAll(".speed-btn"));
  var stateEl = $id("diveState");
  var clockEl = $id("telClock");
  var depthEl = $id("telDepth");
  var speedEl = $id("telSpeed");
  var pressEl = $id("telPressure");
  var shotEl = $id("telShot");
  var hullEl = $id("telHull");
  var hullMeter = $id("hullMeter");
  var zoneEl = $id("telZone");
  var zoneNoteEl = $id("telZoneNote");
  var eventEl = $id("diveEvent");
  var logEl = $id("diveLog");
  var logItems = logEl ? Array.prototype.slice.call(logEl.querySelectorAll("li")) : [];

  /* model constants */
  var MAX = 10935;
  var V0 = 85;
  var COMP = 6.2e-6;
  var RHO0 = 1025, RHO_K = 0.0046;
  var GAS_WEIGHT = 62050;
  var FRAME = 12000;
  var SHOT_UNIT = 2000;
  var SHOT_MAX = 9;
  var DRAG_K = 10000;
  var G = 9.80665;
  var RI = 1.08, RO = 1.207;
  var HULL_FACTOR = (Math.pow(RO, 3) + 2 * Math.pow(RI, 3)) / (2 * (Math.pow(RO, 3) - Math.pow(RI, 3)));
  var YIELD = 690;

  var MILESTONES = [
    { ms: 200, msg: "200 m \u2014 sunlight is fading. Below 200 m there is not enough light for photosynthesis." },
    { ms: 1000, msg: "1,000 m \u2014 the last photon is gone. From here down, every light is made by an animal." },
    { ms: 3682, msg: "3,682 m \u2014 you have passed the average depth of the ocean." },
    { ms: 4000, msg: "4,000 m \u2014 the abyssal plains begin. The water here is close to freezing." },
    { ms: 6000, msg: "6,000 m \u2014 the hadal zone. From here, the ocean exists mostly in trenches." },
    { ms: 8336, msg: "8,336 m \u2014 deeper than any fish has been filmed (a snailfish, Izu-Ogasawara Trench, 2022)." },
    { ms: 8849, msg: "8,849 m \u2014 you are now deeper than Everest is tall. Its summit would still be 2,086 m above you." },
    { ms: 9000, msg: "9,000 m \u2014 a sharp crack: the outer Plexiglas pane of the entrance tube has failed. The steel sphere holds." },
    { ms: 10935, msg: "Challenger Deep." }
  ];

  /* state */
  var mode = "idle"; /* idle | diving | ascending | bottom | surfaced */
  var running = false;
  var depth = 0, maxDepth = 0, v = 0, shots = SHOT_MAX, elapsed = 0, timeScale = 300;
  var cracked = false;
  var shotParticles = [];
  var animT = 0;
  var W = 0, H = 0, dpr = 1;

  /* deterministic marine snow */
  var snow = [];
  (function () {
    var seed = 424242;
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    for (var i = 0; i < 54; i++) {
      snow.push({ x: rnd(), y: rnd(), r: 0.6 + rnd() * 1.7, ph: rnd() * 6.28, sp: 0.4 + rnd() * 0.8, o: 0.12 + rnd() * 0.38 });
    }
  })();

  function setEvent(msg) { if (eventEl) eventEl.textContent = msg; }
  function fmtClock(s) {
    s = Math.max(0, Math.floor(s));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    function p(n) { return n < 10 ? "0" + n : "" + n; }
    return p(h) + ":" + p(m) + ":" + p(sec);
  }
  function zoneFor(z) {
    if (z < 200) return ["Sunlit surface", "Top 200 m \u00b7 photosynthesis is still possible here."];
    if (z < 1000) return ["Twilight zone", "200\u20131,000 m \u00b7 light fades; no photosynthesis."];
    if (z < 4000) return ["Midnight zone", "1,000\u20134,000 m \u00b7 bathypelagic; only bioluminescence."];
    if (z < 6000) return ["Abyssal zone", "4,000\u20136,000 m \u00b7 abyssal plains, near-freezing water."];
    if (z < MAX) return ["Hadal zone", "Below 6,000 m \u00b7 trenches, 1\u20134 \u00b0C, no sunlight."];
    return ["Challenger Deep floor", "10,935 m \u00b7 the deepest known point in the ocean."];
  }

  function syncButtons() {
    if (!startBtn) return;
    var atEnd = mode === "bottom" || mode === "surfaced";
    startBtn.disabled = atEnd;
    if (mode === "bottom") startLabel.textContent = "At the bottom \u2014 release shot";
    else if (mode === "surfaced") startLabel.textContent = "Back at the surface";
    else if (running) startLabel.textContent = mode === "ascending" ? "Pause ascent" : "Pause dive";
    else if (mode === "idle") startLabel.textContent = "Start the dive";
    else startLabel.textContent = mode === "ascending" ? "Resume ascent" : "Resume dive";
    if (startUse) startUse.setAttribute("href", running ? "#i-pause" : "#i-play");
    var canDrop = shots > 0 && mode !== "idle" && mode !== "surfaced";
    if (shotBtn) shotBtn.disabled = !canDrop;
    if (releaseBtn) releaseBtn.disabled = !canDrop;
    speedBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", parseFloat(b.getAttribute("data-speed")) === timeScale ? "true" : "false");
    });
    if (lab) {
      lab.dataset.state = mode;
      lab.dataset.depth = String(Math.round(depth));
    }
  }

  function updateTelemetry() {
    var bar = hadalPressureBar(depth);
    var atm = bar / 1.01325;
    var mpa = bar / 10;
    var stress = mpa * HULL_FACTOR;
    var pct = Math.min(100, (stress / YIELD) * 100);
    var weight = GAS_WEIGHT + FRAME + shots * SHOT_UNIT;

    if (depthEl) depthEl.textContent = hadalFmt(depth) + " m";
    if (speedEl) speedEl.textContent = (mode === "bottom" || mode === "surfaced" || mode === "idle" || !running ? "0.00" : v.toFixed(2)) + " m/s";
    if (pressEl) {
      pressEl.textContent = (bar < 10 ? bar.toFixed(1) : hadalFmt(bar)) + " bar";
      var noteEl = pressEl.nextElementSibling;
      if (noteEl) noteEl.textContent = (atm < 10 ? atm.toFixed(1) : hadalFmt(atm)) + " atm";
    }
    if (shotEl) {
      shotEl.textContent = shots + " \u00d7 2 t";
      var shotNote = shotEl.nextElementSibling;
      if (shotNote) shotNote.textContent = hadalFmt(shots * SHOT_UNIT) + " kgf in water \u00b7 " + hadalFmt(weight) + " kgf total";
    }
    if (hullEl) {
      hullEl.innerHTML = stress.toFixed(0) + " MPa <span class=\"hull-pct\">\u00b7 " + pct.toFixed(0) + "% of yield</span>";
    }
    if (hullMeter) hullMeter.style.width = pct.toFixed(1) + "%";
    var zn = zoneFor(depth);
    if (zoneEl) zoneEl.textContent = zn[0];
    if (zoneNoteEl) zoneNoteEl.textContent = zn[1];
    if (clockEl) clockEl.textContent = fmtClock(elapsed);
    if (stateEl) {
      if (mode === "idle") stateEl.textContent = "Ready at the surface \u00b7 Guam";
      else if (mode === "diving") stateEl.textContent = running ? "Descending \u00b7 " + hadalFmt(depth) + " m" : "Paused on the way down \u00b7 " + hadalFmt(depth) + " m";
      else if (mode === "ascending") stateEl.textContent = running ? "Ascending \u00b7 " + hadalFmt(depth) + " m" : "Paused on the way up \u00b7 " + hadalFmt(depth) + " m";
      else if (mode === "bottom") stateEl.textContent = "On the floor of the Challenger Deep";
      else stateEl.textContent = "Back on the surface";
    }
    if (logItems.length) {
      logItems.forEach(function (li) {
        var ms = parseFloat(li.getAttribute("data-ms"));
        li.classList.toggle("done", maxDepth >= ms);
        li.classList.toggle("now", maxDepth >= ms && (MILESTONES.every(function (m) { return m.ms <= ms || maxDepth < m.ms; })));
      });
    }
  }

  function step(h) {
    if (mode !== "diving" && mode !== "ascending") return;
    var vol = V0 * (1 - COMP * depth);
    var rho = RHO0 + RHO_K * depth;
    var buoy = rho * vol;
    var weight = GAS_WEIGHT + FRAME + shots * SHOT_UNIT;
    var netDown = weight - buoy;
    var drag = DRAG_K * v * Math.abs(v);
    var a = ((netDown - drag) / weight) * G;
    v += a * h;
    depth += v * h;
    elapsed += h;

    if (mode === "diving" && v < -0.002) {
      mode = "ascending";
      setEvent("The float is now lighter than the water: Trieste is rising.");
      syncButtons();
    }

    if (depth <= 0) {
      depth = 0; v = 0;
      if (mode === "ascending") {
        mode = "surfaced"; running = false;
        setEvent("Back on the surface after " + fmtClock(elapsed) + " of simulated dive time. Trieste needed no engine to come home \u2014 only the release of its ballast.");
        syncButtons();
      }
      return;
    }
    if (depth >= MAX) {
      depth = MAX; v = 0;
      if (mode === "diving") {
        var prevMax = maxDepth;
        maxDepth = MAX;
        mode = "bottom"; running = false;
        setEvent("10,935 m \u2014 touchdown on the floor of the Challenger Deep. " + fmtClock(elapsed) + " after leaving the surface. Release all shot to begin the ascent.");
        syncButtons();
        return;
      }
    }
    if (depth > maxDepth) {
      var prev = maxDepth;
      maxDepth = depth;
      for (var i = 0; i < MILESTONES.length; i++) {
        var m = MILESTONES[i];
        if (m.ms < MAX && m.ms > prev && m.ms <= maxDepth) {
          setEvent(m.msg);
          if (m.ms === 9000) cracked = true;
        }
      }
      if (maxDepth >= 9000) cracked = true;
    }
  }

  function simulate(dtReal) {
    var scaled = Math.min(dtReal, 0.05) * timeScale;
    var h = 0.05;
    var steps = Math.ceil(scaled / h);
    if (steps < 1) steps = 1;
    var dh = scaled / steps;
    for (var i = 0; i < steps; i++) {
      step(dh);
      if (mode === "bottom" || mode === "surfaced") break;
    }
  }

  function spawnShotParticles(n) {
    if (W < 10) return;
    var scale = subScale();
    var sx = W / 2;
    var sy = subY(depth, scale);
    for (var i = 0; i < n; i++) {
      shotParticles.push({
        x: sx + (Math.random() - 0.5) * 34 * scale,
        y: sy + (34 + Math.random() * 12) * scale,
        vx: (Math.random() - 0.5) * 24,
        vy: 26 + Math.random() * 34,
        r: 1.4 + Math.random() * 2.2,
        life: 1
      });
    }
    if (shotParticles.length > 140) shotParticles = shotParticles.slice(-140);
  }

  /* ------- controls ------- */
  if (startBtn) {
    startBtn.addEventListener("click", function () {
      if (mode === "idle") {
        mode = "diving"; running = true;
        setEvent("The descent begins. Trieste is heavier than the water it displaces and floats down at about 0.7 m/s.");
      } else if (running) {
        running = false;
        setEvent("Dive paused at " + hadalFmt(depth) + " m. Resume when you are ready.");
      } else if (mode === "diving" || mode === "ascending") {
        running = true;
        setEvent(mode === "ascending" ? "Ascent resumed." : "Descent resumed at " + hadalFmt(depth) + " m.");
      }
      syncButtons();
    });
  }
  if (shotBtn) {
    shotBtn.addEventListener("click", function () {
      if (shots <= 0) return;
      shots -= 1;
      spawnShotParticles(12);
      if (mode === "diving" || mode === "ascending") {
        setEvent("Dropped 2 t of iron shot. " + shots + " \u00d7 2 t remain (" + hadalFmt(shots * SHOT_UNIT) + " kgf in water): the craft is lighter and slows.");
      }
      syncButtons();
    });
  }
  if (releaseBtn) {
    releaseBtn.addEventListener("click", function () {
      if (shots <= 0) return;
      var dropped = shots;
      shots = 0;
      spawnShotParticles(26);
      if (mode === "bottom" || mode === "diving" || mode === "ascending") {
        mode = "ascending"; running = true;
        setEvent("Released all " + dropped + " remaining slugs of shot (" + hadalFmt(dropped * SHOT_UNIT) + " kgf). Buoyancy wins: Trieste lifts off the floor and begins to rise.");
      }
      syncButtons();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      mode = "idle"; running = false;
      depth = 0; maxDepth = 0; v = 0; shots = SHOT_MAX; elapsed = 0; cracked = false;
      shotParticles = [];
      setEvent("Surface check complete. Start the dive to release the descent.");
      syncButtons();
      updateTelemetry();
    });
  }
  speedBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var val = parseFloat(btn.getAttribute("data-speed"));
      if (val === 100 || val === 300 || val === 1000) {
        timeScale = val;
        syncButtons();
      }
    });
  });

  /* ------- canvas ------- */
  function subScale() {
    if (W < 420) return 0.8;
    if (W < 600) return 0.9;
    return 1;
  }
  function subY(z, scale) {
    var top = 26;
    var floorY = H - 26;
    var plotBottom = floorY - 62 * scale;
    return top + (Math.max(0, Math.min(MAX, z)) / MAX) * (plotBottom - top);
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function resize() {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var nd = Math.min(window.devicePixelRatio || 1, 2);
    var nw = Math.round(rect.width), nh = Math.round(rect.height);
    if (nw !== W || nh !== H || nd !== dpr) {
      W = nw; H = nh; dpr = nd;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
  }

  function draw(t, vdt) {
    if (!W || !H) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var top = 26, floorY = H - 26;
    var scale = subScale();
    var sx = W / 2;
    var sy = subY(depth, scale);
    var plotBottom = floorY - 62 * scale;

    /* water */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#155159");
    g.addColorStop(0.22, "#0D3A41");
    g.addColorStop(0.55, "#071F24");
    g.addColorStop(1, "#020809");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    /* depth grid */
    ctx.save();
    ctx.font = "500 10.5px 'JetBrains Mono', ui-monospace, monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (var d = 0; d <= 10000; d += 2000) {
      var gy = top + (d / MAX) * (plotBottom - top);
      ctx.strokeStyle = "rgba(169,240,228,.14)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]);
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(169,240,228,.55)";
      ctx.fillText(d === 0 ? "0 m" : hadalFmt(d) + " m", W - 10, gy - 8);
    }
    /* Everest line */
    var ey = top + (8849 / MAX) * (plotBottom - top);
    ctx.strokeStyle = "rgba(240,179,92,.72)";
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(0, ey); ctx.lineTo(W, ey); ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(240,179,92,.92)";
    ctx.font = "500 10px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText("EVEREST 8,849 m", 10, ey - 8);
    /* 6,000 m line */
    var hy = top + (6000 / MAX) * (plotBottom - top);
    ctx.strokeStyle = "rgba(169,240,228,.28)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(W, hy); ctx.stroke();
    ctx.fillStyle = "rgba(169,240,228,.72)";
    ctx.fillText("HADAL ZONE \u00b7 6,000 m", 10, hy - 8);
    ctx.restore();

    /* trench walls */
    function wall(mirror) {
      ctx.save();
      if (mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      var a = top + 0.24 * (floorY - top);
      var b = top + 0.58 * (floorY - top);
      ctx.beginPath();
      ctx.moveTo(-1, a);
      ctx.bezierCurveTo(W * 0.12, a + 0.08 * (floorY - top), W * 0.16, b + 0.12 * (floorY - top), W * 0.34, floorY);
      ctx.lineTo(-1, floorY);
      ctx.closePath();
      ctx.fillStyle = "rgba(3,12,14,.82)";
      ctx.fill();
      ctx.strokeStyle = "rgba(169,240,228,.24)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      /* strata lines */
      ctx.strokeStyle = "rgba(127,217,204,.13)";
      ctx.lineWidth = 1;
      for (var k = 1; k <= 4; k++) {
        var off = k * 16;
        ctx.beginPath();
        ctx.moveTo(-1, a + off);
        ctx.bezierCurveTo(W * 0.1, a + off + 14, W * 0.15, b + off * 0.7, W * 0.29, floorY - 10 + k * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    wall(false); wall(true);

    /* seabed floor */
    ctx.fillStyle = "#030C0E";
    ctx.fillRect(0, floorY, W, H - floorY);
    ctx.strokeStyle = "rgba(169,240,228,.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(W, floorY); ctx.stroke();
    ctx.fillStyle = "rgba(240,179,92,.35)";
    for (var sd = 0; sd < 9; sd++) {
      var sdx = sx - 74 + sd * 19 + Math.sin(sd * 2.3) * 1.5;
      ctx.beginPath(); ctx.arc(sdx, floorY + 9 + (sd % 3) * 4, 1.6, 0, 6.283); ctx.fill();
    }

    /* marine snow, drifting with virtual depth */
    ctx.save();
    for (var i = 0; i < snow.length; i++) {
      var p = snow[i];
      var drift = (p.y - (depth / MAX) * 0.55 * p.sp + animT * 0.003 * p.sp) % 1;
      if (drift < 0) drift += 1;
      var px = p.x * W + Math.sin(animT * 0.25 + p.ph) * 5;
      var py = 8 + drift * (floorY - 16);
      ctx.globalAlpha = p.o;
      ctx.fillStyle = "#DDF5EE";
      ctx.beginPath(); ctx.arc(px, py, p.r, 0, 6.283); ctx.fill();
    }
    ctx.restore();

    /* descent guide line */
    ctx.save();
    ctx.strokeStyle = "rgba(169,240,228,.28)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2, 7]);
    ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx, Math.max(top, sy - 34 * scale)); ctx.stroke();
    ctx.restore();

    /* sonar rings */
    var cxs = sx, cys = sy + 38 * scale;
    ctx.save();
    var maxR = Math.min(150, W * 0.3);
    if (isReduced()) {
      ctx.strokeStyle = "rgba(169,240,228,.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cxs, cys, maxR * 0.45, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.arc(cxs, cys, maxR * 0.85, 0, 6.283); ctx.stroke();
    } else {
      for (var k = 0; k < 3; k++) {
        var frac = ((animT * 0.26 + k / 3) % 1);
        ctx.strokeStyle = "rgba(169,240,228," + (0.34 * (1 - frac)).toFixed(3) + ")";
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(cxs, cys, 14 + frac * maxR, 0, 6.283); ctx.stroke();
      }
    }
    ctx.restore();

    /* light cone */
    ctx.save();
    var cone = ctx.createLinearGradient(0, sy + 14 * scale, 0, sy + 190 * scale);
    cone.addColorStop(0, "rgba(240,179,92,.34)");
    cone.addColorStop(0.5, "rgba(240,179,92,.1)");
    cone.addColorStop(1, "rgba(240,179,92,0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(sx - 18 * scale, sy + 14 * scale);
    ctx.lineTo(sx - 96 * scale, Math.min(floorY, sy + 200 * scale));
    ctx.lineTo(sx + 96 * scale, Math.min(floorY, sy + 200 * scale));
    ctx.lineTo(sx + 18 * scale, sy + 14 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    /* submersible */
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);
    /* glow */
    if (!isReduced()) {
      var gl = ctx.createRadialGradient(0, 34, 4, 0, 34, 72);
      gl.addColorStop(0, "rgba(240,179,92,.24)");
      gl.addColorStop(1, "rgba(240,179,92,0)");
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(0, 34, 72, 0, 6.283); ctx.fill();
    }
    /* gasoline float */
    rr(-38, -26, 76, 42, 13);
    ctx.fillStyle = "#0F3B40";
    ctx.fill();
    ctx.strokeStyle = "#EDF3EC";
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = "rgba(169,240,228,.35)";
    ctx.lineWidth = 1.2;
    for (var r = -18; r <= 18; r += 18) {
      ctx.beginPath(); ctx.moveTo(r, -22); ctx.lineTo(r, 12); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-34, -6); ctx.lineTo(34, -6); ctx.stroke();
    /* conning tower */
    rr(-12, -36, 24, 12, 3.5);
    ctx.fillStyle = "#0F3B40"; ctx.fill();
    ctx.strokeStyle = "#EDF3EC"; ctx.lineWidth = 2; ctx.stroke();
    /* side ballast blocks */
    ctx.fillStyle = "rgba(240,179,92,.85)";
    rr(-47, 1, 9, 15, 2); ctx.fill();
    rr(38, 1, 9, 15, 2); ctx.fill();
    /* lights */
    rr(-17, 10, 11, 7, 2); ctx.fill();
    rr(6, 10, 11, 7, 2); ctx.fill();
    /* pressure sphere */
    ctx.beginPath(); ctx.arc(0, 38, 22, 0, 6.283);
    ctx.fillStyle = "#051214"; ctx.fill();
    ctx.strokeStyle = "#EDF3EC"; ctx.lineWidth = 3.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 38, 16.5, 0, 6.283);
    ctx.strokeStyle = "rgba(127,217,204,.55)"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 38, 5.6, 0, 6.283);
    ctx.fillStyle = "#F0B35C"; ctx.fill();
    if (cracked) {
      ctx.strokeStyle = "#FF8A6B"; ctx.lineWidth = 1.8; ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(11, 20); ctx.lineTo(16, 27); ctx.lineTo(12, 31); ctx.lineTo(19, 36);
      ctx.moveTo(16, 27); ctx.lineTo(21, 25);
      ctx.stroke();
    }
    ctx.restore();

    /* shot particles */
    if (shotParticles.length) {
      ctx.save();
      for (var s = 0; s < shotParticles.length; s++) {
        var q = shotParticles[s];
        ctx.globalAlpha = Math.max(0, q.life);
        ctx.fillStyle = "#F0B35C";
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }

    /* seabed cloud when on the floor */
    if (mode === "bottom") {
      ctx.save();
      var puff = ctx.createRadialGradient(sx, floorY, 4, sx, floorY, 120 * scale);
      puff.addColorStop(0, "rgba(190,170,120,.26)");
      puff.addColorStop(1, "rgba(190,170,120,0)");
      ctx.fillStyle = puff;
      ctx.beginPath(); ctx.ellipse(sx, floorY, 120 * scale, 26 * scale, 0, 0, 6.283); ctx.fill();
      ctx.restore();
    }
  }

  function updateShotParticles(dt) {
    for (var i = shotParticles.length - 1; i >= 0; i--) {
      var p = shotParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 30 * dt;
      p.life -= dt * 0.9;
      if (p.life <= 0) shotParticles.splice(i, 1);
    }
  }

  var lastTs = 0;
  function frame(ts) {
    var dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0;
    lastTs = ts;
    resize();
    if (running) {
      simulate(dt);
      animT += dt;
      updateShotParticles(dt);
    }
    updateTelemetry();
    draw(ts / 1000, dt);
    window.requestAnimationFrame(frame);
  }

  syncButtons();
  updateTelemetry();
  window.requestAnimationFrame(frame);
})();

/* ---------------- pressure.html: pressure bench + crush chamber ---------------- */
(function () {
  "use strict";
  var range = document.getElementById("plDepth");
  if (!range) return;

  var out = document.getElementById("plDepthOut");
  var landmark = document.getElementById("plLandmark");
  var note = document.getElementById("plNote");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".pl-chip"));
  var els = {
    bar: document.getElementById("plBar"), atm: document.getElementById("plAtm"),
    psi: document.getElementById("plPsi"), mpa: document.getElementById("plMpa"),
    kgcm: document.getElementById("plKgcm"), feet: document.getElementById("plFeet")
  };

  var NOTES = {
    0: "At sea level the air already presses down with 1.01 bar \u2014 about one kilogram on every square centimetre. Everything below adds to it.",
    200: "200 m \u00b7 the edge of the continental shelf. Light is dimming fast and photosynthesis is running out of road.",
    332: "332 m \u00b7 the deepest scuba dive on record (Ahmed Gabr, Red Sea, 2014). The air in a diver\u2019s lungs is squeezed to about one thirty-third of its surface volume.",
    1000: "1,000 m \u00b7 the last sunlight is gone. Below this line the ocean is dark all the way down, and pressure is already about 99 atmospheres.",
    3682: "3,682 m \u00b7 the average depth of the ocean. Most of the seafloor lies between roughly 3,000 and 6,000 m, on abyssal plains.",
    6000: "6,000 m \u00b7 the top of the hadal zone. From here down the ocean exists mostly in trenches: 1\u20134 \u00b0C, pitch dark and nearly 600 bar.",
    8336: "8,336 m \u00b7 where a juvenile snailfish was filmed in the Izu-Ogasawara Trench in 2022, close to the deepest water any fish is known to tolerate.",
    8849: "8,849 m \u00b7 the height of Mount Everest, measured downward from the sea surface. You are 867 atmospheres down and still 2,086 m above the deepest floor.",
    10935: "10,935 m \u00b7 the Challenger Deep. About 1,086 bar \u2014 15,751 psi, or 11.07 tonnes pressing on every square centimetre. Enough to implode a sealed bottle in an instant."
  };
  var LANDMARKS = [
    [0, "Sea level"], [200, "Shelf edge"], [332, "Deepest scuba"], [1000, "Last light"],
    [3682, "Average ocean depth"], [6000, "Hadal zone"], [8336, "Deepest fish"], [8849, "Height of Everest"], [10935, "Challenger Deep"]
  ];

  function genericNote(z) {
    if (z < 200) return "Still on the sunlit shelf. Every ten metres adds roughly one atmosphere to the 1.01 bar you started with.";
    if (z < 1000) return "The twilight zone: light is fading and pressure is climbing toward 100 bar. Most of the ocean\u2019s fish live above this line.";
    if (z < 4000) return "The midnight zone. No sunlight reaches this water; pressure is between 100 and 400 bar.";
    if (z < 6000) return "Abyssal depths. The seafloor lies mostly between 3,000 and 6,000 m, so this is deep ocean before the trenches begin.";
    return "The hadal zone. Pressure is above 590 bar and rising by one atmosphere every ten metres toward the trench floor.";
  }
  function setFill(input, pct) {
    if (input) input.style.setProperty("--fill", Math.max(0, Math.min(100, pct)).toFixed(1) + "%");
  }
  function render() {
    var z = parseFloat(range.value);
    var bar = hadalPressureBar(z);
    var atm = bar / 1.01325;
    var psi = bar * 14.5038;
    var mpa = bar / 10;
    var kgcm = bar / 98.0665;
    var feet = z * 3.28084;

    out.textContent = hadalFmt(z) + " m";
    els.bar.textContent = bar < 10 ? bar.toFixed(2) : bar < 100 ? bar.toFixed(1) : hadalFmt(bar);
    els.atm.textContent = atm < 10 ? atm.toFixed(1) : hadalFmt(atm);
    els.psi.textContent = psi < 100 ? psi.toFixed(1) : hadalFmt(psi);
    els.mpa.textContent = mpa < 1 ? mpa.toFixed(2) : mpa < 10 ? mpa.toFixed(1) : mpa.toFixed(1);
    els.kgcm.textContent = kgcm < 1 ? kgcm.toFixed(2) : kgcm.toFixed(2);
    els.feet.textContent = hadalFmt(feet);
    setFill(range, (z / 10935) * 100);

    var exact = null;
    chips.forEach(function (c) {
      var d = parseFloat(c.getAttribute("data-depth"));
      var on = Math.abs(d - z) < 0.6;
      c.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) exact = d;
    });
    var lm = null;
    for (var i = 0; i < LANDMARKS.length; i++) if (Math.abs(LANDMARKS[i][0] - z) < 0.6) lm = LANDMARKS[i];
    if (lm) {
      landmark.textContent = lm[1];
      note.textContent = NOTES[lm[0]];
    } else {
      landmark.textContent = z < 6000 ? "Open water" : "Hadal water";
      note.textContent = genericNote(z);
    }
  }
  range.addEventListener("input", render);
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      range.value = c.getAttribute("data-depth");
      render();
    });
  });
  render();

  /* -------- crush chamber -------- */
  var cRange = document.getElementById("crushRange");
  if (!cRange) return;
  var cDepth = document.getElementById("crushDepth");
  var cTag = document.getElementById("crushDepthTag");
  var cName = document.getElementById("crushObjName");
  var cVol = document.getElementById("crushVol");
  var cVolLabel = document.getElementById("crushVolLabel");
  var cRatio = document.getElementById("crushRatio");
  var cVerdict = document.getElementById("crushVerdict");
  var cBtns = Array.prototype.slice.call(document.querySelectorAll(".crush-btn"));
  var cChips = Array.prototype.slice.call(document.querySelectorAll(".crush-chip"));
  var shapes = Array.prototype.slice.call(document.querySelectorAll(".crush-shape"));

  var OBJ = {
    bottle: { name: "Sealed bottle", label: "Gas volume", kind: "gas", v0: 1 },
    balloon: { name: "Balloon", label: "Gas volume", kind: "gas", v0: 2 },
    cup: { name: "Foam cup", label: "Foam volume", kind: "cup" },
    steel: { name: "Steel sphere", label: "Solid volume", kind: "steel" }
  };
  var objKey = "bottle";

  function fmtVol(v) {
    if (v >= 0.1) return v.toFixed(3) + " L";
    return (v * 1000).toFixed(2) + " mL";
  }
  function crushScale(key, ratio) {
    if (key === "bottle") {
      var lin = Math.pow(1 / ratio, 1 / 3);
      return [0.45 + 0.55 * lin, Math.max(0.14, lin)];
    }
    if (key === "balloon") {
      var l2 = Math.max(0.16, Math.pow(1 / ratio, 1 / 3));
      return [l2, l2];
    }
    if (key === "cup") {
      var l3 = 0.30 + 0.70 * Math.pow(ratio, -0.5);
      return [l3, l3];
    }
    return [1, 1];
  }
  function crushRender() {
    var z = parseFloat(cRange.value);
    var ratio = 1 + z / 10;
    var o = OBJ[objKey];
    var sc = crushScale(objKey, ratio);
    var lin = sc[0];

    cDepth.textContent = hadalFmt(z) + " m";
    cTag.textContent = hadalFmt(z) + " m \u00b7 " + (z === 0 ? "1.0" : ratio < 100 ? ratio.toFixed(1) : hadalFmt(ratio)) + " atm";
    cName.textContent = o.name;
    cVolLabel.textContent = o.label;
    setFill(cRange, (z / 10935) * 100);

    shapes.forEach(function (s) {
      var on = s.getAttribute("data-shape") === objKey;
      s.classList.toggle("is-on", on);
      if (on) s.style.transform = "scale(" + sc[0].toFixed(3) + "," + sc[1].toFixed(3) + ")";
    });

    if (o.kind === "gas") {
      var vol = o.v0 / ratio;
      cVol.textContent = fmtVol(vol);
      cRatio.textContent = "1 : " + hadalFmt(ratio);
      var nm = hadalFmt(z) + " m";
      if (z === 0) {
        cVerdict.textContent = objKey === "bottle"
          ? "A sealed one-litre bottle of air at the surface. Lower the chamber and the gas inside has nowhere to go."
          : "A two-litre balloon of air at the surface. Lower the chamber and the gas inside is squeezed in step with the pressure.";
      } else if (objKey === "bottle") {
        cVerdict.textContent = "At " + nm + " the air in a sealed 1 L bottle occupies " + fmtVol(vol) + " \u2014 a " + hadalFmt(ratio) + "\u00d7 squeeze. Boyle\u2019s law holds the gas; a real glass bottle would implode and flood long before this depth (" + (z > 300 ? "well before " : "just below ") + nm + ").";
      } else {
        cVerdict.textContent = "At " + nm + " a 2 L balloon holds only " + fmtVol(vol) + " of gas, squeezed " + hadalFmt(ratio) + " times over. The latex collapses with the gas; the rubber itself barely compresses.";
      }
    } else if (o.kind === "cup") {
      cVol.textContent = Math.round(lin * 100) + "% of surface size";
      cRatio.textContent = "1 : " + (1 / lin).toFixed(1);
      if (z === 0) {
        cVerdict.textContent = "A foam cup at the surface, full of gas-filled cells. Lower the chamber: the plastic barely compresses, but the cells do.";
      } else {
        cVerdict.textContent = "At " + hadalFmt(z) + " m the foam cup is about " + Math.round(lin * 100) + "% of its original size. The plastic itself barely shrinks; gas trapped in the foam cells is forced out, and the cup does not spring back when brought up.";
      }
    } else {
      cVol.textContent = "no measurable change";
      cRatio.textContent = "1 : 1.001";
      if (z === 0) {
        cVerdict.textContent = "A solid steel sphere barely notices pressure. Even at the bottom of the Challenger Deep it compresses by less than a tenth of a percent.";
      } else {
        cVerdict.textContent = "At " + hadalFmt(z) + " m a solid steel sphere compresses by less than 0.1% \u2014 no collapse, no crush. This is why Trieste\u2019s cabin was a 127 mm steel sphere rather than a box.";
      }
    }

    cBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-obj") === objKey ? "true" : "false"); });
    cChips.forEach(function (b) { b.setAttribute("aria-pressed", Math.abs(parseFloat(b.getAttribute("data-depth")) - z) < 0.6 ? "true" : "false"); });
  }
  cBtns.forEach(function (b) {
    b.addEventListener("click", function () { objKey = b.getAttribute("data-obj"); crushRender(); });
  });
  cChips.forEach(function (b) {
    b.addEventListener("click", function () { cRange.value = b.getAttribute("data-depth"); crushRender(); });
  });
  cRange.addEventListener("input", crushRender);
  crushRender();
})();

/* ---------------- life.html: TMAO depth curve ---------------- */
(function () {
  "use strict";
  var range = document.getElementById("tmaoRange");
  if (!range) return;
  var out = document.getElementById("tmaoOut");
  var depthOut = document.getElementById("tmaoDepthOut");
  var stateText = document.getElementById("tmaoStateText");
  var focus = document.getElementById("tmaoFocus");
  var guide = document.getElementById("tmaoGuide");
  var marker = document.getElementById("tmaoMarker");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".tmao-chip"));

  var MEASURED = [[0, 40], [1000, 90], [2000, 135], [3000, 180], [4000, 225], [4850, 261], [7000, 386]];
  var MAX = 10935;

  function xOf(z) { return 64 + (z / MAX) * 666; }
  function yOf(v) { return 276 - (v / 520) * 252; }
  function tmaoAt(z) {
    if (z > 8400) return null;
    if (z <= 7000) {
      for (var i = 0; i < MEASURED.length - 1; i++) {
        var a = MEASURED[i], b = MEASURED[i + 1];
        if (z <= b[0]) return a[1] + ((z - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
      }
      return 386;
    }
    if (z <= 8200) return 386 + ((z - 7000) / 1200) * (455 - 386);
    return 455 + ((z - 8200) / 200) * (466 - 455);
  }
  function setFill(input, pct) { input.style.setProperty("--fill", Math.max(0, Math.min(100, pct)).toFixed(1) + "%"); }

  function render() {
    var z = parseFloat(range.value);
    var v = tmaoAt(z);
    setFill(range, (z / MAX) * 100);

    if (z === 0) depthOut.textContent = "Surface \u00b7 0 m";
    else if (z >= MAX) depthOut.textContent = "Challenger Deep \u00b7 10,935 m";
    else depthOut.textContent = hadalFmt(z) + " m down";

    if (v === null) {
      out.textContent = "\u2014";
      if (focus) focus.style.visibility = "hidden";
      stateText.textContent = "At " + hadalFmt(z) + " m you are below the fish line. No bony fish has ever been recorded below roughly 8,400 m. The deepest filmed was a juvenile snailfish at 8,336 m in the Izu-Ogasawara Trench in 2022. Amphipods, octopuses and other invertebrates carry on.";
    } else {
      out.textContent = Math.round(v) + "";
      if (focus) focus.style.visibility = "visible";
      var gx = xOf(z).toFixed(1), gy = yOf(v).toFixed(1);
      if (guide) { guide.setAttribute("x1", gx); guide.setAttribute("x2", gx); }
      if (marker) { marker.setAttribute("cx", gx); marker.setAttribute("cy", gy); }

      if (z < 1000) {
        stateText.textContent = "At " + hadalFmt(z) + " m the water is still in the twilight zone. Shallow-water fish carry roughly 40\u201390 mmol/kg of TMAO; the stabilising effect matters most as pressure climbs. Modelled value here: " + Math.round(v) + " mmol/kg.";
      } else if (z < 4850) {
        stateText.textContent = "Teleost fishes raise TMAO steadily with depth: from about 40 mmol/kg at the surface to 261 mmol/kg at 4,850 m. At " + hadalFmt(z) + " m the curve reads " + Math.round(v) + " mmol/kg.";
      } else if (z < 7000) {
        stateText.textContent = "Below 4,850 m the trend keeps climbing toward the hadal snailfish. At 7,000 m, Notoliparis kermadecensis was measured at 386 \u00b1 18 mmol/kg. At " + hadalFmt(z) + " m the curve reads " + Math.round(v) + " mmol/kg.";
      } else if (z < 8200) {
        stateText.textContent = "Past 7,000 m the curve is extrapolated. At " + hadalFmt(z) + " m a fish would need about " + Math.round(v) + " mmol/kg of TMAO to keep its proteins in shape \u2014 approaching seawater\u2019s osmolality.";
      } else if (z <= 8400) {
        stateText.textContent = "At about 8,200 m (estimates range from 8,000 to 8,500 m) the TMAO needed to protect proteins reaches the osmolality of seawater. This is the predicted ceiling for bony fish. The deepest filmed fish, at 8,336 m, sits right here.";
      } else {
        stateText.textContent = "No bony fish has been recorded below roughly 8,400 m.";
      }
      if (z > 8200) {
        stateText.textContent = "At about 8,200 m (estimates range from 8,000 to 8,500 m) the TMAO needed to protect proteins reaches the osmolality of seawater. This is the predicted ceiling for bony fish \u2014 and the deepest fish ever filmed, a snailfish at 8,336 m, sits just above it.";
      }
    }
    chips.forEach(function (c) {
      c.setAttribute("aria-pressed", Math.abs(parseFloat(c.getAttribute("data-depth")) - z) < 0.6 ? "true" : "false");
    });
  }
  range.addEventListener("input", render);
  chips.forEach(function (c) {
    c.addEventListener("click", function () { range.value = c.getAttribute("data-depth"); render(); });
  });
  render();
})();

/* ---------------- atlas.html: trench ladder ---------------- */
(function () {
  "use strict";
  var ladder = document.getElementById("ladder");
  if (!ladder) return;
  var rows = Array.prototype.slice.call(ladder.querySelectorAll(".ladder-row"));
  var nameEl = document.getElementById("ldName");
  var locEl = document.getElementById("ldLoc");
  var depthEl = document.getElementById("ldDepth");
  var oceanEl = document.getElementById("ldOcean");
  var surveyEl = document.getElementById("ldSurvey");
  var noteEl = document.getElementById("ldNote");
  var toggle = document.getElementById("everestToggle");
  var everestState = document.getElementById("everestState");

  function selectRow(row) {
    rows.forEach(function (r) { r.setAttribute("aria-pressed", r === row ? "true" : "false"); });
    nameEl.textContent = row.getAttribute("data-name");
    locEl.innerHTML = row.getAttribute("data-loc");
    depthEl.innerHTML = row.getAttribute("data-depth");
    oceanEl.textContent = row.getAttribute("data-ocean");
    surveyEl.textContent = row.getAttribute("data-survey");
    noteEl.innerHTML = row.getAttribute("data-note");
  }
  rows.forEach(function (row) {
    row.addEventListener("click", function () { selectRow(row); });
  });
  function updateEverest() {
    var on = !!(toggle && toggle.checked);
    ladder.classList.toggle("everest-on", on);
    if (everestState) {
      everestState.textContent = on
        ? "Everest (8,849 m) reaches 80.9% of the way down to the Challenger Deep floor. Four of these ten deeps \u2014 Milwaukee, Meteor, Java and Molloy \u2014 are shallower than the mountain is tall."
        : "Everest is switched off. Turn it on to draw the mountain\u2019s 8,849 m down from the surface on every bar.";
    }
  }
  if (toggle) toggle.addEventListener("change", updateEverest);
  updateEverest();
})();

/* ---------------- atlas.html: seabed mapping scrubber ---------------- */
(function () {
  "use strict";
  var range = document.getElementById("mapRange");
  if (!range) return;
  var grid = document.getElementById("mapGrid");
  var yearEl = document.getElementById("mapYear");
  var pctEl = document.getElementById("mapPct");
  var noteEl = document.getElementById("mapNote");
  var paceEl = document.getElementById("mapPace");
  var facts2 = document.getElementById("mapFacts2");
  var areaEl = document.getElementById("mapArea");
  var addedEl = document.getElementById("mapAdded");
  var unmappedEl = document.getElementById("mapUnmapped");

  var OCEAN = 361; /* million km2 */
  var STEPS = [
    { year: 2017, pct: 6.0, note: "Seabed 2030 begins. Around 6% of the ocean floor is mapped to modern standards \u2014 about 21.7 million km\u00b2 out of roughly 361 million km\u00b2." },
    { year: 2022, pct: 23.4, note: "23.4% mapped. Five years in, the total has nearly quadrupled as crowdsourced, donated and regional surveys are folded into the GEBCO grid." },
    { year: 2024, pct: 26.1, note: "26.1% mapped \u2014 just over a quarter of the seafloor now rests on modern multibeam measurements." },
    { year: 2025, pct: 27.3, note: "27.3% mapped, reported at the International Hydrographic Organization assembly. The annual gain is slowing in percentage-point terms even as absolute coverage grows." },
    { year: 2026, pct: 28.7, note: "28.7% mapped in GEBCO_2026: about 104 million km\u00b2, with almost 5 million km\u00b2 added in the past year by 220 contributing organisations." }
  ];
  var cells = [];
  if (grid) {
    for (var i = 0; i < 100; i++) {
      var c = document.createElement("i");
      grid.appendChild(c);
      cells.push(c);
    }
  }
  function setFill(input, pct) { input.style.setProperty("--fill", pct.toFixed(1) + "%"); }

  function render() {
    var idx = Math.max(0, Math.min(STEPS.length - 1, parseInt(range.value, 10) || 0));
    var s = STEPS[idx];
    setFill(range, (idx / (STEPS.length - 1)) * 100);

    if (yearEl) yearEl.textContent = String(s.year);
    if (pctEl) pctEl.textContent = s.pct.toFixed(1) + "%";
    if (noteEl) noteEl.textContent = s.note;

    var full = Math.floor(s.pct + 1e-9);
    var part = s.pct - full;
    cells.forEach(function (cell, ci) {
      if (ci < full) { cell.className = "on"; cell.style.removeProperty("--p"); }
      else if (ci === full && part > 0.04) { cell.className = "part"; cell.style.setProperty("--p", (part * 100).toFixed(1) + "%"); }
      else { cell.className = ""; cell.style.removeProperty("--p"); }
    });

    var area = OCEAN * s.pct / 100;
    var added = OCEAN * (s.pct - 6) / 100;
    var unmapped = OCEAN * (100 - s.pct) / 100;
    if (areaEl) areaEl.textContent = area.toFixed(1) + " million km\u00b2";
    if (addedEl) addedEl.textContent = added.toFixed(1) + " million km\u00b2";
    if (unmappedEl) unmappedEl.textContent = unmapped.toFixed(1) + " million km\u00b2";

    if (paceEl) {
      if (s.year === 2017) {
        paceEl.textContent = "The clock starts in 2017: 6.0% of the seafloor mapped, 94.0% still to go, and 13 years until the 2030 target.";
      } else {
        var avg = (s.pct - 6) / (s.year - 2017);
        var remaining = 100 - s.pct;
        var finish = Math.round(s.year + remaining / avg);
        var yearsLeft = Math.max(1, 2030 - s.year);
        var needed = remaining / yearsLeft;
        var mult = needed / avg;
        var multTxt = mult >= 10 ? String(Math.round(mult)) : mult.toFixed(1);
        paceEl.textContent = "Between 2017 and " + s.year + ", mapped coverage grew by " + avg.toFixed(2) + " percentage points a year. At that pace, the remaining " + remaining.toFixed(1) + " points would take until about " + finish + " \u2014 finishing by 2030 needs " + needed.toFixed(1) + " points a year, about " + multTxt + "\u00d7 the average pace so far.";
      }
    }
    if (facts2) {
      facts2.textContent = "For scale, the whole ocean floor is about 361 million km\u00b2. GEBCO_2026 counts about 104 million km\u00b2 mapped, with almost 5 million km\u00b2 added in the past year and 220 contributing organisations.";
    }
  }
  range.addEventListener("input", render);
  render();
})();

/* ---------------- contact form: validate, build a prefilled WhatsApp message, open in a new tab ---------------- */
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
    correction: "A correction to the brief",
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
  function checkName() { var p = nameProblem(); setErr(name, nameErr, p); return !p; }
  function checkMsg() { var p = msgProblem(); setErr(msg, msgErr, p); return !p; }
  function buildText() {
    var n = name.value.trim().replace(/\s+/g, " ");
    var m = msg.value.trim();
    return "Hi txiaiw \u2014 " + n + " here.\n\n" + m + "\n\nTopic: " + KINDS[chosenKind()] + " \u00b7 sent from HADAL";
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
    if (status) { status.textContent = ""; status.classList.remove("is-error"); }
    if (fallback) { fallback.hidden = true; fallback.setAttribute("href", waUrl(buildText())); }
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
    if (fallback) { fallback.setAttribute("href", url); fallback.hidden = false; }
    try { window.open(url, "_blank", "noopener"); } catch (err) {}
    if (status) {
      status.textContent = "Opening WhatsApp in a new tab with your note ready \u2014 press send there. If nothing opened, use the link below.";
    }
  });
})();
