/* SIXFOLD — theme, menu, reveal, symmetry table, weather explorer, crystal lab, contact */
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

  /* ---------------- theme ---------------- */
  var THEME_KEY = "sixfold-theme";
  var themeBtn = $("#themeToggle");
  var themeLabel = $("#themeLabel");
  var themeAuto = $("[data-theme-auto]");
  var themeMeta = $('meta[name="theme-color"]');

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
    if (themeLabel) themeLabel.textContent = dark ? "Light" : "Dark";
    if (themeMeta) themeMeta.setAttribute("content", dark ? "#0d0d0f" : "#ffffff");
  }

  applyTheme(savedTheme() || (root.dataset.theme === "dark" ? "dark" : root.dataset.theme === "light" ? "light" : systemTheme()));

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
  onMQ(mqDark, function () { if (!savedTheme()) applyTheme(systemTheme()); });

  /* ---------------- full-screen menu ---------------- */
  var menu = $("#menuOverlay");
  var menuBtn = $("#menuBtn");
  var menuClose = $("#menuClose");
  var lastFocus = null;

  function menuFocusables() {
    if (!menu) return [];
    return $$("a[href], button:not([disabled])", menu).filter(function (el) {
      return el.getClientRects().length > 0;
    });
  }
  function openMenu() {
    if (!menu) return;
    lastFocus = document.activeElement;
    menu.classList.add("open");
    menu.setAttribute("aria-hidden", "false");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    window.setTimeout(function () { if (menu.classList.contains("open") && menuClose) menuClose.focus(); }, 30);
  }
  function closeMenu(restore) {
    if (!menu) return;
    menu.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
    if (restore) {
      var target = lastFocus && lastFocus !== document.body && typeof lastFocus.focus === "function" ? lastFocus : menuBtn;
      if (target) target.focus();
    }
  }
  if (menuBtn) menuBtn.addEventListener("click", openMenu);
  if (menuClose) menuClose.addEventListener("click", function () { closeMenu(true); });
  if (menu) {
    $$("a[href]", menu).forEach(function (a) {
      a.addEventListener("click", function () { closeMenu(false); });
    });
  }
  document.addEventListener("keydown", function (e) {
    if (!menu || !menu.classList.contains("open")) return;
    if (e.key === "Escape") { e.preventDefault(); closeMenu(true); return; }
    if (e.key === "Tab") {
      var f = menuFocusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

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
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------------- symmetry table (six-sides.html) ---------------- */
  var symStage = $("#symStage");
  if (symStage) {
    var symCrystal = $("#symCrystal");
    var symLattice = $("#symLattice");
    var symRange = $("#symRotate");
    var symOut = $("#symRotateOut");
    var symStatus = $("#symStatus");
    var symMirror = $("#symMirror");
    var symLatticeBtn = $("#symLatticeBtn");
    var symNudge = $("#symNudge");
    var symReset = $("#symReset");
    var symAngle = 0, symMirrored = false, symLatticeOn = true;

    var renderSym = function () {
      symCrystal.style.transform = "rotate(" + symAngle + "deg) scaleX(" + (symMirrored ? -1 : 1) + ")";
      symRange.value = String(symAngle);
      symOut.textContent = symAngle + "°";
      symRange.setAttribute("aria-valuetext", symAngle === 60 ? "60 degrees, the same as 0 degrees" : symAngle + " degrees");
      symMirror.setAttribute("aria-pressed", symMirrored ? "true" : "false");
      symLatticeBtn.setAttribute("aria-pressed", symLatticeOn ? "true" : "false");
      symLatticeBtn.textContent = symLatticeOn ? "Honeycomb on" : "Honeycomb off";
      symLattice.hidden = !symLatticeOn;

      var msg;
      if (symAngle === 0) {
        msg = "At 0° the six arms sit on the hexagonal lattice. Turn the crystal and watch when it lines up again.";
      } else if (symAngle === 60) {
        msg = "60° is one full sixth of a circle: the outline lands exactly back where it started. That is six-fold symmetry.";
      } else if (symAngle === 30) {
        msg = "At 30° the arms sit between the lattice lines, yet the shape is unchanged — it has simply been turned. Only 0° and 60° line the outline back up with the honeycomb.";
      } else {
        msg = "At " + symAngle + "° the crystal is turned. Only multiples of 60° bring the six arms back onto the honeycomb directions.";
      }
      if (symMirrored) msg += " Mirrored across the vertical axis: the reflection matches its twin.";
      symStatus.textContent = msg;
    };

    symRange.addEventListener("input", function () { symAngle = +symRange.value; renderSym(); });
    symNudge.addEventListener("click", function () { symAngle = Math.min(60, symAngle + 15); renderSym(); });
    symMirror.addEventListener("click", function () { symMirrored = !symMirrored; renderSym(); });
    symLatticeBtn.addEventListener("click", function () { symLatticeOn = !symLatticeOn; renderSym(); });
    symReset.addEventListener("click", function () { symAngle = 0; symMirrored = false; symLatticeOn = true; renderSym(); });
    renderSym();
  }

  /* ---------------- weather explorer (weather.html) ---------------- */
  var weatherTemp = $("#weatherTemp");
  if (weatherTemp) {
    var weatherHum = $("#weatherHum");
    var weatherTempOut = $("#weatherTempOut");
    var weatherHumOut = $("#weatherHumOut");
    var nakayaMarker = $("#nakayaMarker");
    var nakayaSvg = $("#nakayaSvg");
    var plotScroll = $("#plotScroll");
    var habitNameEl = $("#habitName");
    var habitTextEl = $("#habitText");
    var habitClimateEl = $("#habitClimate");
    var habitHintEl = $("#habitHint");
    var habitPanels = $$(".habit-art[data-habit]");

    var HABITS = {
      plate: {
        name: "Solid plate",
        climate: "Near −2 °C or −15 °C · dry air",
        text: "Slow, even growth lets every face fill in. The crystal stays a flat hexagonal plate, often with delicate ridges or rings that mark earlier layers.",
        hint: "Look for: a clear six-sided flake with no branches."
      },
      sector: {
        name: "Sectored plate",
        climate: "−10 to −15 °C (also near −2 °C) · moderate to high moisture",
        text: "Six ridges run from the corners toward the centre, dividing the plate into wedge-shaped sectors. Give it a little more moisture and the sectors can widen into a broad-branched star.",
        hint: "Look for: a hexagon ruled with six spokes, often with alternating bright and shaded wedges."
      },
      needle: {
        name: "Needles",
        climate: "About −5 °C · moist air",
        text: "At this temperature the crystal prefers to grow along one axis. Long, thin hollow needles form, often in bundles, and make the fine grains that squeak underfoot in cold snow.",
        hint: "Look for: slender glassy rods, single or clustered."
      },
      hollow: {
        name: "Hollow column",
        climate: "About −5 to −8 °C, or below −22 °C · moderate moisture",
        text: "The crystal extends as a hexagonal prism, but its ends grow faster than their centres. The result is a tiny clear column with cup-shaped hollows at each end.",
        hint: "Look for: a short, glassy pencil with a dark hollow at one end."
      },
      capped: {
        name: "Capped column",
        climate: "Two air layers · column air, then plate air",
        text: "A column drifts from one temperature zone into another, and plate-forming air caps one or both ends. These double-ended crystals — sometimes called dumbbells — are a sign the crystal fell through changing weather.",
        hint: "Look for: a short column wearing one or two flat hexagonal hats."
      },
      stellar: {
        name: "Stellar dendrite",
        climate: "−12 to −16 °C · moist air",
        text: "Six main arms with short side branches: the classic snowflake. Around −15 °C, water vapour is plentiful enough to feed fast growth, and the arms spread before the air runs out.",
        hint: "Look for: a six-pointed star with plump, feathered arms."
      },
      fern: {
        name: "Fernlike dendrite",
        climate: "Near −15 °C · near water saturation",
        text: "Give a stellar dendrite more moisture and its branches sprout branches of their own. These fernlike crystals can grow to several millimetres across before they settle.",
        hint: "Look for: long arms with fine, comb-like side branches."
      }
    };

    // Matches the zone boundaries drawn in the nakayaSvg() generator in assemble.mjs.
    var habitFor = function (t, h) {
      if (t > -3.5) return h >= 70 ? "sector" : "plate";
      if (t > -8) return h >= 62 ? "needle" : "hollow";
      if (t > -11.5) return h >= 78 ? "sector" : "plate";
      if (t > -17) {
        if (h >= 86) return "fern";
        if (h >= 62) return "stellar";
        return "plate";
      }
      if (t > -22) return h >= 80 ? "sector" : "plate";
      return h >= 75 ? "capped" : "hollow";
    };

    var fmtTemp = function (t) { return "−" + Math.abs(t).toFixed(1) + " °C"; };

    var updateWeather = function () {
      var t = +weatherTemp.value;
      var h = +weatherHum.value;
      var id = habitFor(t, h);
      var x = 70 + (-t / 30) * 600;
      var y = 360 - (h / 100) * 320;
      nakayaMarker.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")");
      weatherTempOut.textContent = fmtTemp(t);
      weatherHumOut.textContent = Math.round(h) + "%";
      weatherTemp.setAttribute("aria-valuetext", Math.abs(t).toFixed(1) + " degrees below zero Celsius");
      weatherHum.setAttribute("aria-valuetext", Math.round(h) + " percent moisture");

      var d = HABITS[id];
      habitNameEl.textContent = d.name;
      habitClimateEl.textContent = d.climate;
      habitTextEl.textContent = d.text;
      habitHintEl.textContent = d.hint;
      habitPanels.forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-habit") !== id;
      });

      if (plotScroll && plotScroll.scrollWidth > plotScroll.clientWidth + 2) {
        plotScroll.scrollLeft = Math.max(0, (x / 720) * plotScroll.scrollWidth - plotScroll.clientWidth / 2);
      }
    };

    weatherTemp.addEventListener("input", updateWeather);
    weatherHum.addEventListener("input", updateWeather);

    $$(".jump-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        weatherTemp.value = btn.getAttribute("data-temp");
        weatherHum.value = btn.getAttribute("data-hum");
        updateWeather();
      });
    });

    if (nakayaSvg) {
      nakayaSvg.addEventListener("click", function (e) {
        var r = nakayaSvg.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var x = ((e.clientX - r.left) / r.width) * 720;
        var y = ((e.clientY - r.top) / r.height) * 420;
        x = Math.min(670, Math.max(70, x));
        y = Math.min(360, Math.max(40, y));
        var t = -((x - 70) / 600) * 30;
        t = Math.min(-1, Math.max(-30, Math.round(t * 2) / 2));
        var h = ((360 - y) / 320) * 100;
        h = Math.min(100, Math.max(10, Math.round(h)));
        weatherTemp.value = String(t);
        weatherHum.value = String(h);
        updateWeather();
      });
    }

    var weatherResizeTimer;
    window.addEventListener("resize", function () {
      window.clearTimeout(weatherResizeTimer);
      weatherResizeTimer = window.setTimeout(updateWeather, 120);
    });

    updateWeather();
  }

  /* ---------------- crystal lab (lab.html) — Reiter's hexagonal automaton ---------------- */
  (function initLab() {
    var canvas = $("#labCanvas");
    if (!canvas || !canvas.getContext) return;

    var N = 201;
    var C = (N - 1) / 2;
    var R = C - 4;
    var total = N * N;
    var center = C * N + C;

    var PRESETS = [
      { id: "stellar", name: "Stellar dendrite", a: 1, b: 0.4, g: 0.001 },
      { id: "fern", name: "Fernlike star", a: 1, b: 0.35, g: 0.001 },
      { id: "needle", name: "Needle star", a: 1, b: 0.3, g: 0.0001 },
      { id: "broad", name: "Broad branches", a: 1, b: 0.5, g: 0.003 },
      { id: "sectored", name: "Sectored plate", a: 1, b: 0.65, g: 0.0001 },
      { id: "fernplate", name: "Fern plate", a: 1, b: 0.8, g: 0.002 },
      { id: "lace", name: "Lace hexagon", a: 1, b: 0.95, g: 0.001 },
      { id: "plate", name: "Solid plate", a: 1, b: 0.9, g: 0.05 },
      { id: "thin", name: "Thin star", a: 2, b: 0.4, g: 0.0001 }
    ];

    var state = { alpha: 1, beta: 0.4, gamma: 0.001, presetId: "stellar", style: "ice", speed: 10, paused: false };

    var alphaEl = $("#labAlpha"), betaEl = $("#labBeta"), gammaEl = $("#labGamma");
    var alphaOut = $("#labAlphaOut"), betaOut = $("#labBetaOut"), gammaOut = $("#labGammaOut");
    var speedEl = $("#labSpeed"), speedOut = $("#labSpeedOut"), styleEl = $("#labStyle");
    var pauseBtn = $("#labPause"), pauseLabel = $("#labPauseLabel"), growBtn = $("#labGrow"), pngBtn = $("#labPng");
    var resetWeatherBtn = $("#labResetWeather");
    var statusEl = $("#labStatus"), stageLabel = $("#labStageLabel"), reducedNote = $("#labReducedNote");
    if (!alphaEl || !canvas.getContext) return;

    /* ---------- grid ---------- */
    var s = new Float32Array(total);
    var u = new Float32Array(total);
    var frozen = new Uint8Array(total);
    var receptive = new Uint8Array(total);
    var born = new Uint32Array(total);
    var dist = new Float32Array(total);
    var neighbors = new Int32Array(total * 6);
    var insideList = [];
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
    var h3 = Math.sqrt(3) / 2;
    (function setupGrid() {
      for (var r = 0; r < N; r++) {
        for (var q = 0; q < N; q++) {
          var dq = q - C, dr = r - C;
          var d = Math.sqrt((dq + dr / 2) * (dq + dr / 2) + (dr * h3) * (dr * h3));
          var i = r * N + q;
          dist[i] = d;
          for (var k = 0; k < 6; k++) {
            var qq = Math.min(N - 1, Math.max(0, q + dirs[k][0]));
            var rr = Math.min(N - 1, Math.max(0, r + dirs[k][1]));
            neighbors[i * 6 + k] = rr * N + qq;
          }
          if (d < R) insideList.push(i);
        }
      }
    })();
    var inside = Int32Array.from(insideList);
    var steps = 0, done = false, maxDist = 0, stepBudget = 0, dirty = true, lastT = 0;

    function refreshAir() {
      for (var i = 0; i < total; i++) {
        if (dist[i] >= R) { s[i] = state.beta; u[i] = state.beta; }
      }
    }
    function freezeCell(i) {
      frozen[i] = 1;
      born[i] = steps;
      receptive[i] = 1;
      for (var k = 0; k < 6; k++) receptive[neighbors[i * 6 + k]] = 1;
      if (dist[i] > maxDist) maxDist = dist[i];
    }
    function resetCrystal() {
      s.fill(state.beta);
      u.fill(state.beta);
      frozen.fill(0);
      receptive.fill(0);
      born.fill(0);
      steps = 0;
      done = false;
      maxDist = 0;
      stepBudget = 0;
      freezeCell(center);
      s[center] = 1;
      state.paused = false;
      syncPauseUI();
      dirty = true;
    }
    function step() {
      var a = state.alpha, g = state.gamma;
      var n = inside.length, j, i, k;
      for (j = 0; j < n; j++) {
        i = inside[j];
        u[i] = receptive[i] ? 0 : s[i];
      }
      var half = a / 2;
      for (j = 0; j < n; j++) {
        i = inside[j];
        var b = i * 6;
        var sum = u[i] + u[neighbors[b]] + u[neighbors[b + 1]] + u[neighbors[b + 2]] + u[neighbors[b + 3]] + u[neighbors[b + 4]] + u[neighbors[b + 5]];
        var ui = u[i];
        var nu = ui + half * (sum / 7 - ui);
        s[i] = receptive[i] ? s[i] + g + nu : nu;
      }
      steps++;
      for (j = 0; j < n; j++) {
        i = inside[j];
        if (!frozen[i] && s[i] >= 1) freezeCell(i);
      }
      if (maxDist >= R * 0.82 || steps >= 2500) done = true;
    }
    function growToEnd() {
      var guard = 0;
      while (!done && guard < 2600) { step(); guard++; }
      if (!done) done = true;
    }

    /* ---------- canvas & rendering ---------- */
    var ctx = canvas.getContext("2d");
    var img = null, lookup = null, pixels = null, colors = new Uint32Array(total), builtW = 0;
    var clamp8 = function (v) { v = Math.round(v); return v < 0 ? 0 : v > 255 ? 255 : v; };
    var pack = function (r, g, b) { return ((255 << 24) | (clamp8(b) << 16) | (clamp8(g) << 8) | clamp8(r)) >>> 0; };
    var hsl = function (h, sat, l) {
      var f = function (n) {
        var k = (n + h / 30) % 12;
        var amt = sat * Math.min(l, 1 - l);
        return 255 * (l - amt * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
      };
      return pack(f(0), f(8), f(4));
    };

    function buildLookup() {
      var w = canvas.width, h = canvas.height;
      img = ctx.createImageData(w, h);
      pixels = new Uint32Array(img.data.buffer);
      lookup = new Int32Array(w * h).fill(-1);
      var sp = (Math.min(w, h) / 2 - 2) / (R * 0.88);
      for (var py = 0; py < h; py++) {
        var y = (py + 0.5 - h / 2) / sp;
        var fr = y / h3;
        for (var px = 0; px < w; px++) {
          var x = (px + 0.5 - w / 2) / sp;
          var fq = x - fr / 2;
          var rq = Math.round(fq), rr = Math.round(fr), rs = Math.round(-fq - fr);
          var dq = Math.abs(rq - fq), dr = Math.abs(rr - fr), ds = Math.abs(rs + fq + fr);
          if (dq > dr && dq > ds) rq = -rr - rs;
          else if (dr > ds) rr = -rq - rs;
          var q = rq + C, rr2 = rr + C;
          if (q < 0 || rr2 < 0 || q >= N || rr2 >= N) continue;
          var idx = rr2 * N + q;
          if (dist[idx] < R) lookup[py * w + px] = idx;
        }
      }
    }

    var PALETTES = {
      ice:   { bg: [8, 18, 36],  air: [38, 72, 122], ice0: [92, 148, 214], ice1: [186, 220, 250], ice2: [255, 255, 255] },
      rings: { bg: [7, 15, 29],  air: [24, 46, 78] },
      paper: { bg: [15, 27, 52], paper: [246, 248, 252] }
    };

    function render() {
      if (!img || !lookup) return;
      var style = state.style;
      var pal = PALETTES[style] || PALETTES.ice;
      var bg = pal.bg;
      var bg32 = pack(bg[0], bg[1], bg[2]);
      var paper32 = style === "paper" && pal.paper ? pack(pal.paper[0], pal.paper[1], pal.paper[2]) : 0;
      var last = Math.max(1, steps);
      var airScale = 0.9 / Math.max(0.05, state.beta);
      var nInside = inside.length, j, i;
      for (j = 0; j < nInside; j++) {
        i = inside[j];
        if (frozen[i]) {
          if (style === "rings") {
            var f = born[i] / last;
            colors[i] = hsl(200 + f * 160, 0.62, 0.68 - f * 0.12);
          } else if (style === "paper") {
            colors[i] = paper32;
          } else {
            var t = Math.min(1, (s[i] - 1) / 1.1);
            var c1 = t < 0.5 ? pal.ice0 : pal.ice1;
            var c2 = t < 0.5 ? pal.ice1 : pal.ice2;
            var tt = t < 0.5 ? t * 2 : t * 2 - 1;
            var up = neighbors[i * 6 + 3];
            var m = 1 + Math.max(-0.22, Math.min(0.22, (s[i] - s[up]) * 1.5));
            colors[i] = pack(
              (c1[0] + (c2[0] - c1[0]) * tt) * m,
              (c1[1] + (c2[1] - c1[1]) * tt) * m,
              (c1[2] + (c2[2] - c1[2]) * tt) * m
            );
          }
        } else if (style === "paper") {
          colors[i] = bg32;
        } else {
          var air = pal.air || bg;
          var ta = Math.min(0.9, Math.max(0, s[i] * airScale));
          colors[i] = pack(
            bg[0] + (air[0] - bg[0]) * ta,
            bg[1] + (air[1] - bg[1]) * ta,
            bg[2] + (air[2] - bg[2]) * ta
          );
        }
      }
      var len = pixels.length;
      for (var p = 0; p < len; p++) {
        var ci = lookup[p];
        pixels[p] = ci < 0 ? bg32 : colors[ci];
      }
      ctx.putImageData(img, 0, 0);
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var cssW = rect.width || 600;
      var px = Math.min(840, Math.max(240, Math.round(cssW * dpr)));
      if (px === builtW && lookup) return;
      builtW = px;
      canvas.width = px;
      canvas.height = px;
      buildLookup();
      dirty = true;
    }

    /* ---------- UI sync ---------- */
    var presetBtns = {};
    $$("#labPresets [data-preset]").forEach(function (btn) {
      presetBtns[btn.getAttribute("data-preset")] = btn;
    });

    var gToSlider = function (g) { return Math.log10(g / 0.00005) / 3; };
    var sliderToG = function (v) { return 0.00005 * Math.pow(10, v * 3); };
    var fmtGamma = function (g) { return g < 0.001 ? g.toExponential(1) : g.toFixed(4); };

    function updateStatus() {
      if (!statusEl) return;
      if (done) statusEl.textContent = "Fully grown in " + steps.toLocaleString("en-US") + " steps.";
      else if (state.paused) statusEl.textContent = "Paused at step " + steps.toLocaleString("en-US") + ".";
      else statusEl.textContent = "Growing · step " + steps.toLocaleString("en-US");
    }
    function syncPauseUI() {
      if (!pauseBtn) return;
      var reduced = isReduced();
      pauseBtn.disabled = reduced || done;
      pauseBtn.setAttribute("aria-pressed", state.paused ? "true" : "false");
      pauseBtn.setAttribute("aria-label", done ? "Crystal fully grown" : state.paused ? "Resume growth" : "Pause growth");
      if (pauseLabel) pauseLabel.textContent = state.paused ? "Resume" : "Pause";
    }
    function syncOutputs() {
      alphaEl.value = String(state.alpha);
      betaEl.value = String(state.beta);
      gammaEl.value = String(gToSlider(state.gamma));
      speedEl.value = String(state.speed);
      styleEl.value = state.style;
      alphaOut.textContent = Number(state.alpha).toFixed(2);
      betaOut.textContent = Number(state.beta).toFixed(2);
      gammaOut.textContent = fmtGamma(state.gamma);
      speedOut.textContent = String(state.speed);
      var active = null;
      PRESETS.forEach(function (p) {
        var btn = presetBtns[p.id];
        if (!btn) return;
        var on = p.id === state.presetId;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) active = p;
      });
      if (stageLabel) stageLabel.textContent = active ? active.name : "Custom weather";
      if (resetWeatherBtn) resetWeatherBtn.textContent = active ? "Back to preset" : "Reset to Stellar dendrite";
    }
    function renderNow() {
      render();
      updateStatus();
      dirty = false;
    }
    function startNew() {
      resetCrystal();
      if (isReduced()) {
        growToEnd();
        renderNow();
        syncPauseUI();
      } else {
        lastT = 0;
        updateStatus();
      }
    }
    function setPreset(id, regrow) {
      var p = null;
      for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) p = PRESETS[i];
      if (!p) return;
      state.alpha = p.a;
      state.beta = p.b;
      state.gamma = p.g;
      state.presetId = p.id;
      syncOutputs();
      if (regrow !== false) startNew();
    }
    function markCustom() {
      state.presetId = "";
      syncOutputs();
    }

    /* ---------- events ---------- */
    Object.keys(presetBtns).forEach(function (id) {
      presetBtns[id].addEventListener("click", function () { setPreset(id); });
    });

    alphaEl.addEventListener("input", function () {
      state.alpha = +alphaEl.value;
      markCustom();
    });
    alphaEl.addEventListener("change", function () {
      if (done) startNew();
    });

    betaEl.addEventListener("input", function () {
      state.beta = +betaEl.value;
      markCustom();
      refreshAir();
      dirty = true;
    });
    betaEl.addEventListener("change", function () {
      if (done) startNew();
      else refreshAir();
    });

    gammaEl.addEventListener("input", function () {
      state.gamma = sliderToG(+gammaEl.value);
      markCustom();
    });
    gammaEl.addEventListener("change", function () {
      if (done) startNew();
    });

    if (resetWeatherBtn) {
      resetWeatherBtn.addEventListener("click", function () {
        setPreset(state.presetId || "stellar");
      });
    }

    styleEl.addEventListener("change", function () {
      state.style = styleEl.value;
      renderNow();
    });

    speedEl.addEventListener("input", function () {
      state.speed = Math.max(3, Math.min(26, +speedEl.value));
      if (speedOut) speedOut.textContent = String(state.speed);
    });

    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        if (isReduced() || done) return;
        state.paused = !state.paused;
        syncPauseUI();
        updateStatus();
      });
    }
    if (growBtn) growBtn.addEventListener("click", function () { startNew(); });
    if (pngBtn) {
      pngBtn.addEventListener("click", function () {
        renderNow();
        var name = "sixfold-crystal-" + (state.presetId || "custom") + ".png";
        if (canvas.toBlob) {
          canvas.toBlob(function (blob) {
            if (!blob) return;
            var a = document.createElement("a");
            var url = URL.createObjectURL(blob);
            a.href = url;
            a.download = name;
            a.style.display = "none";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
            if (statusEl) statusEl.textContent = "Saved " + name + ".";
          }, "image/png");
        }
      });
    }

    function applyReducedUI() {
      if (isReduced()) {
        state.paused = false;
        if (!done) growToEnd();
        renderNow();
      }
      syncPauseUI();
      if (reducedNote) reducedNote.hidden = !isReduced();
      lastT = 0;
    }
    onMQ(mqReduce, applyReducedUI);

    /* ---------- rAF loop ---------- */
    function loop(now) {
      window.requestAnimationFrame(loop);
      var f = lastT ? Math.min(5, ((now - lastT) * 60) / 1000) : 1;
      lastT = now;
      if (!isReduced() && !state.paused && !done) {
        stepBudget += state.speed * f;
        var n = Math.floor(stepBudget);
        stepBudget -= n;
        for (var i = 0; i < n && !done; i++) step();
        if (done) syncPauseUI();
        dirty = true;
      }
      if (dirty) renderNow();
    }

    /* ---------- boot ---------- */
    resize();
    syncOutputs();
    syncPauseUI();
    if (reducedNote) reducedNote.hidden = !isReduced();
    startNew();
    window.addEventListener("resize", resize);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { resize(); });
      ro.observe(canvas);
    }
    window.requestAnimationFrame(loop);
  })();

  /* ---------------- field guide filter (field-guide.html) ---------------- */
  var guideFilters = $("#guideFilters");
  if (guideFilters) {
    var filterBtns = $$(".filter-btn", guideFilters);
    var guideCards = $$("#guideGrid .guide-card");
    var guideCount = $("#guideCount");
    var CAT_LABELS = { all: "crystals", plate: "plates", dendrite: "dendrites", column: "columns", rime: "rimed crystals" };

    var applyFilter = function (cat) {
      var shown = 0;
      guideCards.forEach(function (card) {
        var on = cat === "all" || card.getAttribute("data-cat") === cat;
        card.hidden = !on;
        if (on) {
          shown++;
          card.classList.add("in");
        }
      });
      filterBtns.forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-filter") === cat ? "true" : "false");
      });
      if (guideCount) {
        var noun = CAT_LABELS[cat] || "crystals";
        guideCount.textContent = "Showing " + shown + " of " + guideCards.length + " " + noun;
      }
    };

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyFilter(btn.getAttribute("data-filter"));
      });
    });
  }

  /* ---------------- contact form (contact.html) ---------------- */
  var form = $("#contactForm");
  if (form) {
    var nameEl = $("#cName"), typeEl = $("#cType"), msgEl = $("#cMessage"), statusEl = $("#formStatus");
    var WA_NUMBER = "919871222693";

    var setFormStatus = function (text, isError) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.classList.add("show");
      statusEl.classList.toggle("error", !!isError);
      statusEl.classList.toggle("is-error", !!isError);
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = nameEl ? nameEl.value.trim() : "";
      var msg = msgEl ? msgEl.value.trim() : "";
      var type = typeEl ? typeEl.value : "";

      if (nameEl) nameEl.setAttribute("aria-invalid", name ? "false" : "true");
      if (msgEl) msgEl.setAttribute("aria-invalid", msg ? "false" : "true");
      if (!name || !msg) {
        setFormStatus("Add your name and a line about what you have in mind, then try again.", true);
        if (!name && nameEl) nameEl.focus();
        else if (msgEl) msgEl.focus();
        return;
      }

      var lines = [
        "Hi txiaiw — I'm " + name + ".",
        type ? "About: " + type + "." : "",
        "",
        msg,
        "",
        "Sent from SIXFOLD — the weather, in six lines."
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

      setFormStatus("WhatsApp is opening with your message written. Nothing is sent until you press send there.", false);
    });
  }
})();
