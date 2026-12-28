/* SETT — theme, full-screen menu, reveal */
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
  var THEME_KEY = "sett-theme";
  var themeBtn = $("#themeToggle");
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
    if (themeMeta) themeMeta.setAttribute("content", dark ? "#1A0C07" : "#FFFFFF");
  }

  applyTheme(savedTheme() || (root.dataset.theme === "dark" ? "dark" : "light"));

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
      themeAuto.textContent = "Using system theme";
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
    menu.removeAttribute("inert");
    menu.setAttribute("aria-hidden", "false");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    window.setTimeout(function () { if (menu.classList.contains("open") && menuClose) menuClose.focus(); }, 40);
  }
  function closeMenu(restore) {
    if (!menu || !menu.classList.contains("open")) return;
    menu.classList.remove("open");
    menu.setAttribute("inert", "");
    menu.setAttribute("aria-hidden", "true");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
    if (restore) {
      var target = lastFocus && lastFocus !== document.body && typeof lastFocus.focus === "function" ? lastFocus : menuBtn;
      if (target) target.focus();
    }
  }
  if (menu) menu.setAttribute("inert", "");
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
      }, { rootMargin: "0px 0px -5% 0px", threshold: 0.04 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }
})();

/* SETT — tartan threadcount grammar, colour library, 2/2 twill drawdown engine */
(function () {
  "use strict";

  var COLORS = {
    K: { name: "Black", hex: "#1B1B1F" },
    R: { name: "Red", hex: "#B52D2D" },
    B: { name: "Blue", hex: "#2B4C8C" },
    DB: { name: "Dark blue", hex: "#1D3557" },
    G: { name: "Green", hex: "#1F5A3A" },
    HG: { name: "Hunting green", hex: "#1B4630" },
    Y: { name: "Yellow", hex: "#D9A92F" },
    W: { name: "White", hex: "#F2ECE0" },
    WW: { name: "White (double)", hex: "#F2ECE0" },
    A: { name: "Azure", hex: "#3F7FA6" },
    DP: { name: "Dark purple", hex: "#42213F" },
    C: { name: "Charcoal", hex: "#54402F" },
    T: { name: "Tan", hex: "#A9825C" },
    P: { name: "Purple", hex: "#6A3B6E" },
    O: { name: "Orange", hex: "#C4632B" },
    N: { name: "Grey", hex: "#8A8780" }
  };
  var COLOR_ORDER = ["K", "R", "B", "DB", "G", "HG", "Y", "W", "WW", "A", "DP", "C", "T", "P", "O", "N"];

  /* Six researched setts, threadcounts as recorded in the Scottish Register of Tartans. */
  var PRESETS = [
    { id: "black-watch", name: "Black Watch (Government)", ref: "277", detailStart: 21, text: "DB/44 K4 DB4 K4 DB4 K32 G32 K4 G32 K32 DB32 K4 DB/4" },
    { id: "royal-stewart", name: "Royal Stewart", ref: "3958", detailStart: 137, text: "R/144 B16 K24 Y8 K8 WW8 K8 G32 R16 K8 R8 WW/8" },
    { id: "macleod-lewis", name: "MacLeod of Lewis", ref: "2640", detailStart: 49, text: "K/32 Y4 K32 Y48 R/4" },
    { id: "caledonia", name: "Caledonia", ref: "468", detailStart: 207, text: "DP/4 R26 A18 DP18 Y4 G24 R26 A6 R/26" },
    { id: "hunting-stewart", name: "Hunting Stewart", ref: "3934", detailStart: 2, text: "...B9 HG4 B9 K3 B3 K3 B3 K8 HG27 R4 HG27 K8 HG5 K13 HG4 K13 HG5 K8 HG27 Y4 HG27 K8 B3 K3 B3 K3..." },
    { id: "macleod-red", name: "MacLeod Black & Red", ref: "2633", detailStart: 33, text: "R/2 K24 R16 K2 R/16" }
  ];

  var STYLE_LABEL = {
    symmetric: "Symmetric half-sett",
    asymmetric: "Asymmetric full sett",
    repeat: "Repeating full sett"
  };
  var MAX_BANDS = 36;
  var MAX_THREADS = 4800;

  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  var RGB = {};
  Object.keys(COLORS).forEach(function (k) { RGB[k] = hexToRgb(COLORS[k].hex); });

  function formatThreadcount(tokens, style) {
    if (style === "symmetric") {
      return tokens.map(function (t, i) {
        return (i === 0 || i === tokens.length - 1) ? t.c + "/" + t.n : t.c + t.n;
      }).join(" ");
    }
    if (style === "asymmetric") {
      return "..." + tokens.map(function (t) { return t.c + t.n; }).join(" ") + "...";
    }
    return tokens.map(function (t) { return t.c + t.n; }).join(" ");
  }

  function parseThreadcount(input) {
    var raw = String(input == null ? "" : input).trim();
    if (!raw) return { ok: false, error: "Enter a threadcount — for example DB/44 K4 DB4 K4 DB4 K32 G32 K4 G32 K32 DB32 K4 DB/4." };
    var wrapped = /^\.{3}/.test(raw) || /\.{3}$/.test(raw);
    var s = raw.replace(/^\.{3}\s*/, "").replace(/\s*\.{3}$/, "");
    if (s.indexOf("...") !== -1) return { ok: false, error: "Dots only go around the whole asymmetric sett: ...B9 HG4 ... K3..." };
    var re = /([A-Za-z]{1,2})(\s*\/)?\s*(\d+)/g;
    var tokens = [];
    var hasSlash = false;
    var last = 0;
    var m;
    while ((m = re.exec(s))) {
      var between = s.slice(last, m.index);
      if (between.trim() !== "") return { ok: false, error: "Could not read “" + between.trim() + "” — separate bands with spaces, like K4 DB32." };
      var code = m[1].toUpperCase();
      if (!COLORS[code]) return { ok: false, error: "Unknown colour code “" + m[1].toUpperCase() + "”. Use K, R, B, DB, G, HG, Y, W, WW, A, DP, C, T, P, O or N." };
      var n = parseInt(m[3], 10);
      if (n < 1 || n > 999) return { ok: false, error: "Each band needs a thread count from 1 to 999." };
      if (m[2]) hasSlash = true;
      tokens.push({ c: code, n: n });
      last = re.lastIndex;
    }
    var rest = s.slice(last).trim();
    if (rest !== "") return { ok: false, error: "Could not read “" + rest + "” — use CODE + count pairs, for example DB32 G32." };
    if (!tokens.length) return { ok: false, error: "No bands found. Try DB/44 K4 DB4 K4 DB4 K32 G32 K4 G32 K32 DB32 K4 DB/4." };
    if (tokens.length < 2) return { ok: false, error: "A tartan needs at least two colour bands — add one more CODE + count pair." };
    if (tokens.length > MAX_BANDS) return { ok: false, error: "That is " + tokens.length + " bands; the loom holds " + MAX_BANDS + " bands. Try a shorter sett." };
    var style = wrapped ? "asymmetric" : hasSlash ? "symmetric" : "repeat";
    var full = style === "symmetric"
      ? tokens.concat(tokens.slice(1, -1).reverse().map(function (t) { return { c: t.c, n: t.n }; }))
      : tokens.map(function (t) { return { c: t.c, n: t.n }; });
    var total = 0;
    full.forEach(function (b) { total += b.n; });
    if (total > MAX_THREADS) return { ok: false, error: "That full sett runs to " + total + " threads — too long for this loom. Keep it under " + MAX_THREADS + "." };

    var expanded = [];
    full.forEach(function (b) {
      var code = b.c === "WW" ? "W" : b.c; /* W and WW are the same white in the cloth */
      for (var i = 0; i < b.n; i++) expanded.push(code);
    });

    var byCode = {};
    var order = [];
    expanded.forEach(function (c) {
      if (!byCode[c]) { byCode[c] = 0; order.push(c); }
      byCode[c]++;
    });
    var colors = order.map(function (c) {
      return { code: c, name: COLORS[c].name, hex: COLORS[c].hex, threads: byCode[c], share: byCode[c] / total };
    });

    var writtenSum = 0;
    tokens.forEach(function (t) { writtenSum += t.n; });

    return {
      ok: true,
      raw: raw,
      style: style,
      styleLabel: STYLE_LABEL[style],
      tokens: tokens,
      full: full,
      expanded: expanded,
      total: total,
      writtenTotal: writtenSum,
      colors: colors,
      halfBands: tokens.length,
      fullBands: full.length,
      widthIn: total / 60,
      widthCm: total / 60 * 2.54
    };
  }

  var cache = {};
  function presetModel(id) {
    if (cache[id]) return cache[id];
    var p = null;
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) p = PRESETS[i];
    if (!p) return null;
    var parsed = parseThreadcount(p.text);
    parsed.id = p.id;
    parsed.name = p.name;
    parsed.ref = p.ref;
    parsed.detailStart = p.detailStart;
    parsed.isPreset = true;
    parsed.text = formatThreadcount(parsed.tokens, parsed.style);
    cache[id] = parsed;
    return parsed;
  }

  function findPresetByText(text) {
    var norm = String(text || "").replace(/\s+/g, " ").trim().toLowerCase();
    for (var i = 0; i < PRESETS.length; i++) {
      var p = PRESETS[i];
      var t = formatThreadcount(parseThreadcount(p.text).tokens, parseThreadcount(p.text).style).toLowerCase();
      if (t === norm) return p.id;
    }
    return null;
  }

  /* Deterministic per-thread variation, so the same sett always looks the same. */
  function vary(i, seed) {
    var x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  var NOISE = new Float32Array(8192);
  for (var ni = 0; ni < NOISE.length; ni++) NOISE[ni] = vary(ni, 3.7) - 0.5;

  /* Builds a 2/2 twill drawdown as an ImageData-like buffer.
     warp and weft both follow the full sett; over = ((x + y) mod 4) < 2. */
  function buildCloth(model, view, W, H) {
    var expanded = model.expanded;
    var T = expanded.length;
    var cols, rows, cell, ox, oy;
    if (view === "detail") {
      cols = 72;
      cell = W / cols;
      rows = Math.floor(H / cell);
      ox = model.detailStart || 0;
      oy = model.detailStart || 0;
    } else {
      cell = Math.min(5.6, Math.max(1.9, W / T));
      cols = Math.ceil(W / cell);
      rows = Math.ceil(H / cell);
      ox = 0;
      oy = 0;
    }
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var img = ctx.createImageData(W, H);
    var data = img.data;

    /* precompute per-pixel column data */
    var colR = new Float32Array(W), colG = new Float32Array(W), colB = new Float32Array(W);
    var colFx = new Float32Array(W), colTx = new Int32Array(W), colVar = new Float32Array(W);
    var x;
    for (x = 0; x < W; x++) {
      var tx = Math.floor(x / cell);
      var fx = x / cell - tx;
      var code = expanded[(tx + ox) % T];
      var rgb = RGB[code] || RGB.K;
      colR[x] = rgb[0]; colG[x] = rgb[1]; colB[x] = rgb[2];
      colFx[x] = fx; colTx[x] = tx;
      colVar[x] = 0.93 + vary(tx + ox * 7, 11.3) * 0.14;
    }
    /* precompute per-row weft data */
    var rowR = new Float32Array(H), rowG = new Float32Array(H), rowB = new Float32Array(H);
    var rowFy = new Float32Array(H), rowTy = new Int32Array(H), rowVar = new Float32Array(H);
    var y;
    for (y = 0; y < H; y++) {
      var ty = Math.floor(y / cell);
      var fy = y / cell - ty;
      var wcode = expanded[(ty + oy) % T];
      var wrgb = RGB[wcode] || RGB.K;
      rowR[y] = wrgb[0]; rowG[y] = wrgb[1]; rowB[y] = wrgb[2];
      rowFy[y] = fy; rowTy[y] = ty;
      rowVar[y] = 0.9 + vary(ty + oy * 13, 29.7) * 0.15;
    }

    var idx = 0, nlen = NOISE.length;
    for (y = 0; y < H; y++) {
      var fy2 = rowFy[y], ty2 = rowTy[y], wv = rowVar[y];
      var weftAcross = 0.7 + 0.27 * Math.sin(Math.PI * fy2);
      var r0 = rowR[y], g0 = rowG[y], b0 = rowB[y];
      for (x = 0; x < W; x++, idx += 4) {
        var over = ((colTx[x] + ty2) & 3) < 2;
        var sh, cR, cG, cB;
        if (over) {
          var wacross = 0.78 + 0.3 * Math.sin(Math.PI * colFx[x]);
          sh = wacross * (0.94 + 0.06 * Math.sin(Math.PI * fy2)) * colVar[x];
          cR = colR[x]; cG = colG[x]; cB = colB[x];
        } else {
          sh = weftAcross * (0.93 + 0.07 * Math.sin(Math.PI * colFx[x])) * wv * 0.9;
          cR = r0; cG = g0; cB = b0;
        }
        sh *= 1 + NOISE[(x * 7 + y * 13) & 8191] * 0.055;
        var rr = cR * sh, gg = cG * sh, bb = cB * sh;
        data[idx] = rr > 255 ? 255 : rr < 0 ? 0 : rr;
        data[idx + 1] = gg > 255 ? 255 : gg < 0 ? 0 : gg;
        data[idx + 2] = bb > 255 ? 255 : bb < 0 ? 0 : bb;
        data[idx + 3] = 255;
      }
    }
    return { img: img, W: W, H: H, cols: cols, rows: rows, cell: cell, ox: ox, oy: oy };
  }

  window.SETT = {
    COLORS: COLORS,
    COLOR_ORDER: COLOR_ORDER,
    PRESETS: PRESETS,
    MAX_BANDS: MAX_BANDS,
    STYLE_LABEL: STYLE_LABEL,
    parseThreadcount: parseThreadcount,
    formatThreadcount: formatThreadcount,
    presetModel: presetModel,
    findPresetByText: findPresetByText,
    buildCloth: buildCloth,
    hexToRgb: hexToRgb
  };
})();

/* SETT — the Sett Lab: presets, parser, band builder, twill drawdown, export */
(function () {
  "use strict";

  var S = window.SETT;
  if (!S) return;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $("settCanvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var W = 1200, H = 800;
  canvas.width = W; canvas.height = H;

  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function isReduced() { return !!mqReduce.matches; }

  var els = {
    wrap: $("canvasWrap"),
    presets: Array.prototype.slice.call(document.querySelectorAll(".preset")),
    threadInput: $("threadInput"),
    threadError: $("threadError"),
    weaveText: $("weaveText"),
    resetSett: $("resetSett"),
    bandRows: $("bandRows"),
    bandMode: $("bandMode"),
    addBand: $("addBand"),
    weaveBands: $("weaveBands"),
    bandNote: $("bandNote"),
    viewBtns: Array.prototype.slice.call(document.querySelectorAll(".view-btn")),
    stageRef: $("stageRef"),
    capLeft: $("capLeft"),
    capRight: $("capRight"),
    weaveAgain: $("weaveAgain"),
    roSett: $("roSett"), roSettNote: $("roSettNote"),
    roFull: $("roFull"), roFullNote: $("roFullNote"),
    roColors: $("roColors"), roColorsNote: $("roColorsNote"),
    roSize: $("roSize"), roSizeNote: $("roSizeNote"),
    legendTitle: $("legendTitle"),
    legendList: $("legendList"),
    weaveStatus: $("weaveStatus"),
    copyCount: $("copyCount"),
    savePng: $("savePng"),
    shareWa: $("shareWa")
  };

  var BAND_CODES = S.COLOR_ORDER.filter(function (c) { return c !== "WW"; });
  var PAGE_URL = "https://txiaiw.studio/2026-12-26-sett/weaver.html";
  var NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];

  var state = { model: null, view: "whole", built: null, buf: null, bufCtx: null, raf: 0, animId: 0, weaving: false };

  function cloneTokens(tokens) {
    return tokens.map(function (t) { return { c: t.c, n: t.n }; });
  }

  /* Pick the 72-thread window that shows the most colours (custom setts). */
  function bestDetailStart(expanded) {
    var T = expanded.length;
    var N = Math.min(72, T);
    var counts = {}, distinct = 0, i;
    for (i = 0; i < N; i++) {
      var c0 = expanded[i];
      if (!counts[c0]) { counts[c0] = 0; distinct++; }
      counts[c0]++;
    }
    var best = 0, bestDistinct = distinct, bestScore = distinct;
    for (var start = 1; start < T; start++) {
      var out = expanded[start - 1];
      counts[out]--;
      if (counts[out] === 0) distinct--;
      var inc = expanded[(start + N - 1) % T];
      if (!counts[inc]) { counts[inc] = 0; distinct++; }
      counts[inc]++;
      /* prefer more colours, then fewer distinct-frequency extremes (more even mix) */
      var score = distinct * 1000 - N;
      if (score > bestScore) { bestScore = score; bestDistinct = distinct; best = start; }
    }
    return best;
  }

  function modelFromParse(res) {
    res.detailStart = bestDetailStart(res.expanded);
    res.id = "custom";
    res.name = "Custom sett";
    res.ref = null;
    res.isPreset = false;
    res.text = S.formatThreadcount(res.tokens, res.style);
    return res;
  }

  /* ---------------- errors & status ---------------- */
  function showError(msg) {
    if (els.threadError) els.threadError.textContent = msg;
    if (els.threadInput) els.threadInput.setAttribute("aria-invalid", "true");
    if (els.weaveStatus) els.weaveStatus.textContent = "The loom kept the last good cloth. Fix the threadcount and weave again.";
  }
  function clearError() {
    if (els.threadError) els.threadError.textContent = "";
    if (els.threadInput) els.threadInput.removeAttribute("aria-invalid");
    if (els.bandRows) {
      Array.prototype.forEach.call(els.bandRows.querySelectorAll(".band-count"), function (inp) {
        inp.removeAttribute("aria-invalid");
        inp.removeAttribute("title");
      });
    }
  }

  /* ---------------- readouts, legend, captions ---------------- */
  function refreshReadouts(m) {
    if (els.roSett) els.roSett.textContent = String(m.writtenTotal);
    if (els.roSettNote) els.roSettNote.textContent = m.style === "symmetric" ? "threads written · half-sett" : "threads written · full sett";
    if (els.roFull) els.roFull.textContent = String(m.total);
    if (els.roFullNote) els.roFullNote.textContent = "threads in one whole repeat";
    if (els.roColors) els.roColors.textContent = String(m.colors.length);
    if (els.roColorsNote) els.roColorsNote.textContent = m.colors.map(function (c) { return c.name.toLowerCase().replace(" (double)", ""); }).join(", ");
    if (els.roSize) els.roSize.textContent = (m.total / 60).toFixed(1) + " in";
    if (els.roSizeNote) els.roSizeNote.textContent = (m.total / 60 * 2.54).toFixed(1) + " cm wide · " + m.fullBands + " bands";
  }

  function refreshLegend(m) {
    if (!els.legendList) return;
    if (els.legendTitle) {
      var w = NUMBER_WORDS[m.colors.length] || String(m.colors.length);
      els.legendTitle.textContent = w + (m.colors.length === 1 ? " colour" : " colours") + " in this sett";
    }
    var html = m.colors.map(function (c) {
      var pct = (c.share * 100).toFixed(1);
      return '<li class="legend-item">' +
        '<i class="legend-sw" style="background:' + c.hex + '" aria-hidden="true"></i>' +
        '<div class="legend-id"><b>' + c.name + '</b><small>' + c.code + ' · ' + c.threads + ' threads</small></div>' +
        '<div class="legend-share"><b>' + pct + '%</b><span class="legend-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span></div>' +
        '</li>';
    }).join("");
    els.legendList.innerHTML = html;
  }

  function refreshStageText(m) {
    if (els.stageRef) {
      els.stageRef.innerHTML = m.isPreset
        ? 'Ref <b>' + m.ref + '</b> · ' + m.styleLabel
        : '<b>Custom sett</b> · ' + m.styleLabel;
    }
    if (els.capLeft) {
      els.capLeft.textContent = m.isPreset
        ? m.name + " · ref " + m.ref + " · 2/2 twill, warp and weft on the same sett."
        : "Custom sett · 2/2 twill, warp and weft each follow the full sett.";
    }
    if (els.capRight) {
      els.capRight.textContent = state.view === "whole"
        ? "Whole sett · " + m.total + " threads across, repeating"
        : "Thread detail · 72 threads from thread " + ((m.detailStart || 0) + 1);
    }
    canvas.setAttribute("aria-label", "Handwoven 2/2 twill drawdown of " + (m.isPreset ? m.name : "a custom sett") + ", " + m.fullBands + " bands and " + m.total + " threads in one full sett, shown " + (state.view === "whole" ? "as the whole repeating sett" : "as a 72-thread close-up") + ".");
    if (state.view !== "whole" && state.view !== "detail") state.view = "whole";
    els.viewBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.view === state.view ? "true" : "false");
    });
  }

  function refreshShare(m) {
    if (!els.shareWa) return;
    var text = (m.isPreset ? m.name + " (ref " + m.ref + ")" : "A custom tartan sett") +
      "\n" + S.formatThreadcount(m.tokens, m.style) +
      "\nWoven in the Sett Lab, SETT — a field guide to tartan: " +
      PAGE_URL + (m.isPreset ? "?sett=" + m.id : "");
    els.shareWa.setAttribute("href", "https://wa.me/?text=" + encodeURIComponent(text));
  }

  function setPresetPressed(id) {
    els.presets.forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.preset === id ? "true" : "false");
    });
  }

  function setModel(m) {
    state.model = m;
    setPresetPressed(m.isPreset ? m.id : "");
    refreshReadouts(m);
    refreshLegend(m);
    refreshStageText(m);
    refreshShare(m);
  }

  /* ---------------- cloth rendering ---------------- */
  function drawFinal(built) {
    state.animId++;
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    state.weaving = false;
    ctx.putImageData(built.img, 0, 0);
    if (els.wrap) els.wrap.dataset.weaving = "false";
  }

  function weaveAnimated() {
    var built = state.built;
    if (!built) return;
    if (isReduced()) {
      drawFinal(built);
      return;
    }
    if (!state.buf) {
      state.buf = document.createElement("canvas");
      state.buf.width = W; state.buf.height = H;
      state.bufCtx = state.buf.getContext("2d");
    }
    state.bufCtx.putImageData(built.img, 0, 0);
    state.animId++;
    var myId = state.animId;
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    state.weaving = true;
    if (els.wrap) els.wrap.dataset.weaving = "true";
    var DUR = 1100;
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    ctx.clearRect(0, 0, W, H);

    function frame(now) {
      if (myId !== state.animId) return;
      var p = Math.min(1, (now - t0) / DUR);
      var eased = 1 - Math.pow(1 - p, 2.2);
      var slice = Math.max(1, Math.round(eased * H));
      ctx.drawImage(state.buf, 0, 0, W, slice, 0, 0, W, slice);
      if (p < 1) {
        state.raf = requestAnimationFrame(frame);
      } else {
        state.raf = 0;
        state.weaving = false;
        ctx.drawImage(state.buf, 0, 0);
        if (els.wrap) els.wrap.dataset.weaving = "false";
        onWeaveDone();
      }
    }
    state.raf = requestAnimationFrame(frame);
  }

  function onWeaveDone() {
    var m = state.model;
    if (!m || !els.weaveStatus) return;
    var label = m.isPreset ? m.name + " (ref " + m.ref + ")" : "custom sett";
    els.weaveStatus.textContent = "Woven: " + label + " — " + m.fullBands + " bands, " + m.total + " threads in the full sett, about " + (m.total / 60).toFixed(1) + " in at 60 threads per inch.";
  }

  function renderCloth(opts) {
    opts = opts || {};
    var m = state.model;
    if (!m) return;
    var built = S.buildCloth(m, state.view, W, H);
    state.built = built;
    refreshStageText(m);
    if (opts.animate && !isReduced()) {
      if (els.weaveStatus) els.weaveStatus.textContent = "Weaving " + (m.isPreset ? m.name : "your sett") + " row by row…";
      weaveAnimated();
    } else {
      drawFinal(built);
      if (opts.animate && isReduced() && els.weaveStatus) {
        els.weaveStatus.textContent = "Woven at once — reduced motion is on, so the cloth appears without the row-by-row animation. " + (m.isPreset ? m.name : "Custom sett") + ": " + m.fullBands + " bands, " + m.total + " threads in the full sett.";
      } else {
        onWeaveDone();
      }
    }
  }

  /* ---------------- band builder ---------------- */
  function countInputs() {
    return Array.prototype.slice.call(els.bandRows.querySelectorAll(".band-count"));
  }
  function refreshBandMeta() {
    var rows = Array.prototype.slice.call(els.bandRows.querySelectorAll(".band-row"));
    rows.forEach(function (r, i) {
      var btn = r.querySelector(".band-remove");
      if (btn) btn.disabled = rows.length <= 1;
      var sel = r.querySelector(".band-select");
      var cnt = r.querySelector(".band-count");
      if (sel) sel.setAttribute("aria-label", "Band " + (i + 1) + " colour");
      if (cnt) cnt.setAttribute("aria-label", "Band " + (i + 1) + " thread count");
    });
    if (els.bandNote) els.bandNote.textContent = rows.length + (rows.length === 1 ? " band" : " bands") + " in the box";
    if (els.addBand) els.addBand.disabled = rows.length >= S.MAX_BANDS;
  }

  function makeBandRow(code, n) {
    var row = document.createElement("div");
    row.className = "band-row";
    var sel = document.createElement("select");
    sel.className = "band-select";
    BAND_CODES.forEach(function (c) {
      var o = document.createElement("option");
      o.value = c;
      o.textContent = c + " — " + S.COLORS[c].name;
      sel.appendChild(o);
    });
    sel.value = S.COLORS[code] ? (code === "WW" ? "W" : code) : "K";
    var cnt = document.createElement("input");
    cnt.type = "number"; cnt.className = "band-count"; cnt.min = "1"; cnt.max = "999"; cnt.step = "1";
    cnt.inputMode = "numeric"; cnt.value = String(n);
    var del = document.createElement("button");
    del.type = "button"; del.className = "band-remove"; del.setAttribute("aria-label", "Remove band");
    del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-x"/></svg>';
    row.appendChild(sel); row.appendChild(cnt); row.appendChild(del);

    sel.addEventListener("change", function () { applyBands(); });
    cnt.addEventListener("change", function () { applyBands(); });
    del.addEventListener("click", function () {
      var rows = els.bandRows.querySelectorAll(".band-row");
      if (rows.length <= 1) return;
      row.parentNode.removeChild(row);
      refreshBandMeta();
      applyBands();
    });
    return row;
  }

  function buildBandRows(tokens) {
    if (!els.bandRows) return;
    els.bandRows.innerHTML = "";
    tokens.forEach(function (t) { els.bandRows.appendChild(makeBandRow(t.c, t.n)); });
    refreshBandMeta();
  }

  /* ---------------- applying text & bands ---------------- */
  function applyModel(m, opts) {
    opts = opts || {};
    setModel(m);
    if (opts.syncText && els.threadInput) els.threadInput.value = S.formatThreadcount(m.tokens, m.style);
    if (opts.syncBands) {
      buildBandRows(m.tokens);
      if (els.bandMode) els.bandMode.value = m.style;
    }
    renderCloth({ animate: true });
    if (opts.rememberUrl !== false) {
      try {
        var url = m.isPreset ? "?sett=" + encodeURIComponent(m.id) : "?sett=custom";
        if (window.history && history.replaceState) history.replaceState(null, "", url);
      } catch (e) {}
    }
  }

  function applyText() {
    if (!els.threadInput) return false;
    var res = S.parseThreadcount(els.threadInput.value);
    if (!res.ok) { showError(res.error); return false; }
    clearError();
    var canonical = S.formatThreadcount(res.tokens, res.style);
    var presetId = S.findPresetByText(canonical);
    var m = presetId ? S.presetModel(presetId) : modelFromParse(res);
    applyModel(m, { syncText: true, syncBands: true });
    return true;
  }

  function applyBands() {
    if (!els.bandRows) return false;
    var rows = Array.prototype.slice.call(els.bandRows.querySelectorAll(".band-row"));
    var tokens = [];
    var bad = null;
    rows.forEach(function (r) {
      var sel = r.querySelector(".band-select");
      var cnt = r.querySelector(".band-count");
      var v = String(cnt.value).trim();
      var n = /^\d+$/.test(v) ? parseInt(v, 10) : NaN;
      if (!(n >= 1 && n <= 999)) {
        cnt.setAttribute("aria-invalid", "true");
        cnt.title = "Use a whole number from 1 to 999";
        if (!bad) bad = cnt;
      } else {
        cnt.removeAttribute("aria-invalid");
        cnt.removeAttribute("title");
      }
      tokens.push({ c: sel.value, n: isNaN(n) ? 0 : n });
    });
    if (bad) {
      var msg = "Each band needs a whole number of threads from 1 to 999.";
      if (els.threadError) els.threadError.textContent = msg;
      if (els.threadInput) els.threadInput.setAttribute("aria-invalid", "true");
      if (els.weaveStatus) els.weaveStatus.textContent = "The loom kept the last good cloth. Fix the highlighted band and weave again.";
      return false;
    }
    var style = els.bandMode ? els.bandMode.value : "symmetric";
    var text = S.formatThreadcount(tokens, style);
    var res = S.parseThreadcount(text);
    if (!res.ok) { showError(res.error); return false; }
    clearError();
    var canonical = S.formatThreadcount(res.tokens, res.style);
    var presetId = S.findPresetByText(canonical);
    var m = presetId ? S.presetModel(presetId) : modelFromParse(res);
    applyModel(m, { syncText: true, syncBands: false });
    return true;
  }

  function loadPreset(id, opts) {
    opts = opts || {};
    var m = S.presetModel(id);
    if (!m) return false;
    clearError();
    if (els.threadInput) els.threadInput.value = m.text;
    if (els.bandMode) els.bandMode.value = m.style;
    buildBandRows(m.tokens);
    setModel(m);
    renderCloth({ animate: opts.animate !== false });
    if (opts.rememberUrl !== false) {
      try { if (window.history && history.replaceState) history.replaceState(null, "", "?sett=" + encodeURIComponent(m.id)); } catch (e) {}
    }
    return true;
  }

  /* ---------------- events ---------------- */
  els.presets.forEach(function (btn) {
    btn.addEventListener("click", function () { loadPreset(btn.dataset.preset); });
  });
  if (els.weaveText) els.weaveText.addEventListener("click", applyText);
  if (els.weaveBands) els.weaveBands.addEventListener("click", applyBands);
  if (els.resetSett) els.resetSett.addEventListener("click", function () { loadPreset("black-watch"); });
  if (els.threadInput) {
    els.threadInput.addEventListener("input", function () {
      if (els.threadInput.getAttribute("aria-invalid") === "true" && S.parseThreadcount(els.threadInput.value).ok) {
        els.threadInput.removeAttribute("aria-invalid");
        if (els.threadError) els.threadError.textContent = "";
      }
    });
  }
  if (els.bandMode) els.bandMode.addEventListener("change", function () { applyBands(); });
  if (els.addBand) {
    els.addBand.addEventListener("click", function () {
      var rows = els.bandRows.querySelectorAll(".band-row");
      if (rows.length >= S.MAX_BANDS) return;
      var last = rows.length ? rows[rows.length - 1].querySelector(".band-select").value : "K";
      var idx = BAND_CODES.indexOf(last);
      var next = BAND_CODES[(idx + 3) % BAND_CODES.length];
      els.bandRows.appendChild(makeBandRow(next, 8));
      refreshBandMeta();
      applyBands();
    });
  }
  els.viewBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var v = btn.dataset.view === "detail" ? "detail" : "whole";
      if (v === state.view) return;
      state.view = v;
      renderCloth({ animate: false });
      if (els.weaveStatus) {
        els.weaveStatus.textContent = v === "detail"
          ? "Thread detail: 72 threads across, starting at thread " + ((state.model.detailStart || 0) + 1) + ". Look for the diagonal twill lines."
          : "Whole sett: " + state.model.total + " threads across, repeating to fill the cloth.";
      }
    });
  });

  if (els.weaveAgain) {
    els.weaveAgain.addEventListener("click", function () {
      renderCloth({ animate: true });
      if (isReduced()) {
        /* renderCloth already wrote the reduced-motion message via drawFinal path */
      }
    });
  }

  if (els.copyCount) {
    els.copyCount.addEventListener("click", function () {
      var m = state.model;
      if (!m) return;
      var text = S.formatThreadcount(m.tokens, m.style);
      var done = function (ok) {
        if (ok) {
          if (els.weaveStatus) els.weaveStatus.textContent = "Threadcount copied to your clipboard — paste it into a note, a message or a mill order.";
        } else {
          if (els.threadInput) {
            try { els.threadInput.focus(); els.threadInput.select(); } catch (e) {}
          }
          if (els.weaveStatus) els.weaveStatus.textContent = "Couldn't copy automatically — the threadcount is selected in the box above; press Ctrl+C (or long-press) to copy it.";
        }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  }

  if (els.savePng) {
    els.savePng.addEventListener("click", function () {
      var m = state.model;
      if (!m) return;
      if (els.savePng.disabled) return;
      var built = state.built || S.buildCloth(m, state.view, W, H);
      var out = document.createElement("canvas");
      out.width = W; out.height = H;
      out.getContext("2d").putImageData(built.img, 0, 0);
      var fname = "sett-" + (m.isPreset ? m.id : "custom") + "-" + state.view + ".png";
      var finish = function (blob) {
        if (!blob) {
          if (els.weaveStatus) els.weaveStatus.textContent = "Sorry — this browser could not prepare the PNG. Try a screenshot of the cloth instead.";
          return;
        }
        try {
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url; a.download = fname; a.style.display = "none";
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 5000);
          if (els.weaveStatus) els.weaveStatus.textContent = "PNG saved — " + fname + " (1200 × 800, " + (state.view === "whole" ? "whole sett" : "thread detail") + ").";
        } catch (e) {
          if (els.weaveStatus) els.weaveStatus.textContent = "Sorry — this browser could not save the PNG. Try a screenshot of the cloth instead.";
        }
      };
      els.savePng.disabled = true;
      window.setTimeout(function () { if (els.savePng) els.savePng.disabled = false; }, 600);
      if (out.toBlob) out.toBlob(finish, "image/png");
      else {
        try {
          var bin = atob(out.toDataURL("image/png").split(",")[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          finish(new Blob([arr], { type: "image/png" }));
        } catch (e) { finish(null); }
      }
    });
  }

  /* ---------------- boot ---------------- */
  var want = "";
  try {
    var params = new URLSearchParams(window.location.search);
    want = params.get("sett") || "";
  } catch (e) { want = ""; }
  var known = S.PRESETS.some(function (p) { return p.id === want; });
  var booted = loadPreset(known ? want : "black-watch", { animate: true, rememberUrl: false });
  if (booted && els.weaveStatus) {
    if (want && !known) {
      els.weaveStatus.textContent = "No sett called “" + want + "” in the lab, so here is Black Watch (Government) — pick another from the list.";
    } else if (!want) {
      /* default load: keep the status to a short load note */
      els.weaveStatus.textContent = "Black Watch (Government) loaded — ref 277, symmetric half-sett. Pick a preset or edit the threadcount.";
    }
  }

  window.SETTLAB = {
    loadPreset: loadPreset,
    applyText: applyText,
    applyBands: applyBands,
    setView: function (v) { state.view = v === "detail" ? "detail" : "whole"; renderCloth({ animate: false }); },
    getModel: function () { return state.model; },
    isWeaving: function () { return state.weaving; }
  };
})();

/* SETT — contact form: validate, build a prefilled WhatsApp message, open in a new tab */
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
    correction: "A correction",
    hello: "Just saying hi"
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
    if (v.length < 10) return "A little more detail, please — at least 10 characters.";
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
    return "Hi txiaiw — " + n + " here.\n\n" + m + "\n\nTopic: " + KINDS[chosenKind()] + " · sent from SETT";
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
    if (status) status.textContent = "";
    if (fallback) {
      fallback.hidden = true;
      fallback.setAttribute("href", waUrl(buildText()));
    }
    var okName = checkName();
    var okMsg = checkMsg();
    if (!okName || !okMsg) {
      if (status) status.textContent = "Almost there — check the highlighted fields.";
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
      status.textContent = "Opening WhatsApp in a new tab with your note ready — press send there. If nothing opened, use the link below.";
    }
  });
})();
