/* MULL — theme, full-screen menu, reveal */
(function () {
  "use strict";

  var $ = function (sel, rootEl) { return (rootEl || document).querySelector(sel); };
  var $$ = function (sel, rootEl) { return Array.prototype.slice.call((rootEl || document).querySelectorAll(sel)); };
  var root = document.documentElement;
  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var mqDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : { matches: false };
  var mqWide = window.matchMedia ? window.matchMedia("(min-width: 1080px)") : { matches: false };
  function isReduced() { return !!mqReduce.matches; }
  function onMQ(mq, fn) {
    if (mq.addEventListener) mq.addEventListener("change", fn);
    else if (mq.addListener) mq.addListener(fn);
  }

  /* ---------------- theme ---------------- */
  var THEME_KEY = "mull-theme";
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
    if (themeMeta) themeMeta.setAttribute("content", dark ? "#160D0A" : "#F5E6E0");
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
      if (themeAuto) themeAuto.textContent = "Using system theme";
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
    window.setTimeout(function () { if (menu.classList.contains("open") && menuClose) menuClose.focus(); }, 40);
  }
  function closeMenu(restore) {
    if (!menu || !menu.classList.contains("open")) return;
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
  onMQ(mqWide, function () { if (mqWide.matches) closeMenu(false); });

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

/* MULL — the Mull Lab: flavour-wheel spice mixer, radar, presets, copy/share */
(function () {
  "use strict";

  var wheel = document.getElementById("wheel");
  if (!wheel) return;

  var WA_NUMBER = "919871222693";
  var LAB_URL = "https://txiaiw.studio/2026-12-25-mull/lab.html";
  var AXES = ["warm", "sweet", "citrus", "floral", "heat", "resin"];
  var ORDER = ["cinnamon", "clove", "star", "orange", "ginger", "cardamom", "pepper", "bay", "nutmeg"];

  /* Each tap adds one measure. per = how many physical units one measure is. */
  var SPICES = {
    cinnamon: {
      name: "Cinnamon", icon: "ic-cinnamon", max: 4, per: 1, unit: ["stick", "sticks"],
      vec: { warm: 3.2, sweet: 2.2, citrus: 0.4, floral: 0.4, heat: 0.7, resin: 1.4 },
      phrase: function (n) { return n + " cinnamon stick" + (n === 1 ? "" : "s"); }
    },
    clove: {
      name: "Clove", icon: "ic-clove", max: 4, per: 2, unit: ["clove", "cloves"],
      vec: { warm: 0.9, sweet: 0.25, citrus: 0.08, floral: 0.15, heat: 0.85, resin: 0.95 },
      phrase: function (n) { return n + " clove" + (n === 1 ? "" : "s"); }
    },
    star: {
      name: "Star anise", icon: "ic-star", max: 3, per: 1, unit: ["star", "stars"],
      vec: { warm: 2.0, sweet: 1.5, citrus: 0.1, floral: 0.5, heat: 0.3, resin: 2.8 },
      phrase: function (n) { return n + " star anise"; }
    },
    orange: {
      name: "Orange peel", icon: "ic-orange", max: 4, per: 1, unit: ["strip", "strips"],
      vec: { warm: 0.35, sweet: 0.7, citrus: 3.2, floral: 0.9, heat: 0.1, resin: 0.2 },
      phrase: function (n) { return n + " strip" + (n === 1 ? "" : "s") + " orange peel"; }
    },
    ginger: {
      name: "Ginger", icon: "ic-ginger", max: 4, per: 2, unit: ["slice", "slices"],
      vec: { warm: 0.9, sweet: 0.15, citrus: 0.6, floral: 0.25, heat: 2.3, resin: 0.3 },
      phrase: function (n) { return n + " slice" + (n === 1 ? "" : "s") + " fresh ginger"; }
    },
    cardamom: {
      name: "Cardamom", icon: "ic-cardamom", max: 4, per: 2, unit: ["pod", "pods"],
      vec: { warm: 0.7, sweet: 0.4, citrus: 1.0, floral: 2.3, heat: 0.35, resin: 0.6 },
      phrase: function (n) { return n + " green cardamom pod" + (n === 1 ? "" : "s"); }
    },
    pepper: {
      name: "Black pepper", icon: "ic-pepper", max: 4, per: 3, unit: ["peppercorn", "peppercorns"],
      vec: { warm: 0.45, sweet: 0, citrus: 0.3, floral: 0.1, heat: 2.2, resin: 0.9 },
      phrase: function (n) { return n + " black peppercorn" + (n === 1 ? "" : "s"); }
    },
    bay: {
      name: "Bay leaf", icon: "ic-bay", max: 2, per: 1, unit: ["leaf", "leaves"],
      vec: { warm: 0.7, sweet: 0.1, citrus: 0.8, floral: 0.5, heat: 0.1, resin: 1.9 },
      phrase: function (n) { return n + " bay leaf" + (n === 1 ? "" : "leaves"); }
    },
    nutmeg: {
      name: "Nutmeg", icon: "ic-nutmeg", max: 3, per: 4, unit: ["grate", "grates"],
      vec: { warm: 1.5, sweet: 0.6, citrus: 0.2, floral: 0.3, heat: 0.4, resin: 1.3 },
      phrase: function (n) { return n + (n === 1 ? " grate" : " grates") + " of nutmeg"; }
    }
  };

  var BASES = {
    red: { label: "Red wine", pot: "750 ml dry red wine", short: "red wine", steep: 2, vec: { warm: 0.8, sweet: 0.1, citrus: 0.2, floral: 0.3, heat: 0.1, resin: 0.6 } },
    cider: { label: "Dry cider", pot: "750 ml dry cider", short: "dry cider", steep: 1, vec: { warm: 0.4, sweet: 0.5, citrus: 1.0, floral: 0.5, heat: 0.1, resin: 0.1 } },
    white: { label: "White wine", pot: "750 ml dry white wine", short: "white wine", steep: 0, vec: { warm: 0.3, sweet: 0.2, citrus: 1.2, floral: 0.6, heat: 0, resin: 0.2 } },
    juice: { label: "Grape juice", pot: "750 ml grape juice (alcohol-free)", short: "grape juice", steep: 0, vec: { warm: 0.4, sweet: 1.6, citrus: 0.4, floral: 0.3, heat: 0, resin: 0.1 } }
  };

  var PRESETS = {
    house: { label: "House red", base: "red", counts: { cinnamon: 2, clove: 1, star: 1, orange: 1, ginger: 1, bay: 1 } },
    wassail: { label: "Orchard wassail", base: "cider", counts: { cinnamon: 2, clove: 1, orange: 2, ginger: 1, pepper: 1, nutmeg: 1 } },
    glogg: { label: "White glögg", base: "white", counts: { cinnamon: 1, clove: 1, orange: 2, ginger: 1, cardamom: 2, nutmeg: 1 } }
  };

  /* ---------------- model ---------------- */
  function profileFor(counts, baseId) {
    var raw = {};
    AXES.forEach(function (a) { raw[a] = BASES[baseId].vec[a]; });
    ORDER.forEach(function (k) {
      var n = counts[k] || 0;
      if (!n) return;
      AXES.forEach(function (a) { raw[a] += n * SPICES[k].vec[a]; });
    });
    var out = {};
    AXES.forEach(function (a) { out[a] = 10 * (1 - Math.exp(-raw[a] / 11)); });
    return out;
  }

  /* Reference palates. Glühwein / Glögg / Vin chaud are model blends; Wassail is a
     hand-set orchard-forward profile (cider, orange and ginger ahead of resin). */
  var STYLES = [
    { id: "gluhwein", name: "Glühwein-ish", serve: "65–75°C", pair: "Bratwurst, roast chestnuts and dark rye bread.", ref: profileFor({ cinnamon: 2, clove: 1, star: 1, orange: 1, ginger: 1, bay: 1 }, "red") },
    { id: "glogg", name: "Glögg-ish", serve: "60–70°C", pair: "Pepparkakor, blue cheese and toasted almonds.", ref: profileFor({ cinnamon: 1, clove: 1, orange: 2, ginger: 1, cardamom: 2, nutmeg: 1 }, "white") },
    { id: "vinchaud", name: "Vin chaud-ish", serve: "65–75°C", pair: "Fondue, comté and tartiflette.", ref: profileFor({ cinnamon: 1, orange: 3, star: 1, ginger: 1 }, "red") },
    { id: "wassail", name: "Wassail-ish", serve: "65–75°C", pair: "Roast pork, mince pies and sharp Cheddar.", ref: { warm: 6.1, sweet: 4.6, citrus: 5.7, floral: 2.4, heat: 4.5, resin: 4.2 } }
  ];

  function nearestStyle(p) {
    var best = STYLES[0], bestD = Infinity;
    STYLES.forEach(function (s) {
      var d = 0;
      AXES.forEach(function (a) { var diff = p[a] - s.ref[a]; d += diff * diff; });
      if (d < bestD) { bestD = d; best = s; }
    });
    return best;
  }

  function amtText(id, count) {
    var sp = SPICES[id], amt = count * sp.per;
    return amt + " " + sp.unit[amt === 1 ? 0 : 1];
  }

  /* ---------------- state ---------------- */
  var counts = {};
  var base = "red";
  var state = { units: 0, profile: null, style: STYLES[0], simmer: 16, serve: "65–75°C" };

  function totalUnits(c) {
    var t = 0;
    ORDER.forEach(function (k) { t += c[k] || 0; });
    return t;
  }

  /* ---------------- DOM refs ---------------- */
  var totalEl = document.getElementById("wheelTotal");
  var tray = document.getElementById("tray");
  var tokens = Array.prototype.slice.call(wheel.querySelectorAll(".spice-token"));
  var verdictName = document.getElementById("verdictName");
  var verdictSub = document.getElementById("verdictSub");
  var mSimmer = document.getElementById("mSimmer");
  var mServe = document.getElementById("mServe");
  var mMakes = document.getElementById("mMakes");
  var pairing = document.getElementById("pairing");
  var hintsEl = document.getElementById("hints");
  var radar = document.getElementById("radar");
  var presetBtns = Array.prototype.slice.call(document.querySelectorAll("[data-preset]"));
  var baseRadios = Array.prototype.slice.call(document.querySelectorAll('input[name="labBase"]'));
  var resetBtn = document.getElementById("labReset");
  var copyBtn = document.getElementById("copyRecipe");
  var copyLabel = document.getElementById("copyLabel");
  var copyStatus = document.getElementById("copyStatus");
  var shareLink = document.getElementById("shareRecipe");
  var liveEl = document.getElementById("labLive");
  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function isReduced() { return !!mqReduce.matches; }

  /* ---------------- radar ---------------- */
  var SVG_NS = "http://www.w3.org/2000/svg";
  var CX = 180, CY = 160, R = 110, LR = 132;
  var shape = null, dots = [];

  function axisPoint(i, v) {
    var ang = (-90 + i * 60) * Math.PI / 180;
    var r = R * (v / 10);
    return [CX + Math.cos(ang) * r, CY + Math.sin(ang) * r];
  }
  function pointsAttr(vals) {
    return AXES.map(function (a, i) {
      var q = axisPoint(i, vals[a]);
      return q[0].toFixed(1) + "," + q[1].toFixed(1);
    }).join(" ");
  }
  function paintRadar(vals) {
    if (!shape) return;
    shape.setAttribute("points", pointsAttr(vals));
    dots.forEach(function (d, i) {
      var q = axisPoint(i, vals[AXES[i]]);
      d.setAttribute("cx", q[0].toFixed(1));
      d.setAttribute("cy", q[1].toFixed(1));
    });
  }
  function buildRadar() {
    if (!radar) return;
    var zero = {};
    AXES.forEach(function (a) { zero[a] = 0; });
    [2, 4, 6, 8, 10].forEach(function (lv) {
      var ring = document.createElementNS(SVG_NS, "polygon");
      ring.setAttribute("class", "radar-grid");
      ring.setAttribute("points", pointsAttr((function () { var o = {}; AXES.forEach(function (a) { o[a] = lv; }); return o; })()));
      radar.appendChild(ring);
    });
    var spoke = document.createElementNS(SVG_NS, "g");
    AXES.forEach(function (a, i) {
      var end = axisPoint(i, 10);
      var line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("class", "radar-spoke");
      line.setAttribute("x1", CX); line.setAttribute("y1", CY);
      line.setAttribute("x2", end[0].toFixed(1)); line.setAttribute("y2", end[1].toFixed(1));
      spoke.appendChild(line);
    });
    radar.appendChild(spoke);
    shape = document.createElementNS(SVG_NS, "polygon");
    shape.setAttribute("class", "radar-shape");
    shape.setAttribute("points", pointsAttr(zero));
    radar.appendChild(shape);
    AXES.forEach(function (a, i) {
      var ang = (-90 + i * 60) * Math.PI / 180;
      var t = document.createElementNS(SVG_NS, "text");
      t.setAttribute("class", "radar-label");
      t.setAttribute("x", (CX + Math.cos(ang) * LR).toFixed(1));
      t.setAttribute("y", (CY + Math.sin(ang) * LR).toFixed(1));
      t.setAttribute("text-anchor", i === 0 || i === 3 ? "middle" : (i === 1 || i === 2 ? "start" : "end"));
      t.setAttribute("dominant-baseline", "middle");
      t.textContent = a.charAt(0).toUpperCase() + a.slice(1);
      radar.appendChild(t);
      var d = document.createElementNS(SVG_NS, "circle");
      d.setAttribute("class", "radar-dot");
      d.setAttribute("r", "4.5");
      d.setAttribute("cx", CX); d.setAttribute("cy", CY);
      radar.appendChild(d);
      dots.push(d);
    });
  }

  var display = null, target = null, raf = 0, tweenFrom = null, tweenStart = 0, TWEEN_MS = 420;
  function setProfile(next, instant) {
    target = next;
    if (display === null || instant || isReduced() || typeof window.requestAnimationFrame !== "function") {
      display = next;
      paintRadar(display);
      return;
    }
    tweenFrom = {};
    AXES.forEach(function (a) { tweenFrom[a] = display[a]; });
    tweenStart = 0;
    if (raf) window.cancelAnimationFrame(raf);
    function step(ts) {
      if (!tweenStart) tweenStart = ts;
      var k = Math.min(1, (ts - tweenStart) / TWEEN_MS);
      var e = 1 - Math.pow(1 - k, 3);
      var mid = {};
      AXES.forEach(function (a) { mid[a] = tweenFrom[a] + (target[a] - tweenFrom[a]) * e; });
      display = mid;
      paintRadar(display);
      if (k < 1) { raf = window.requestAnimationFrame(step); }
      else { display = target; paintRadar(display); raf = 0; }
    }
    raf = window.requestAnimationFrame(step);
  }

  /* ---------------- hints ---------------- */
  var LEAD = { warm: "warm", sweet: "sweet", citrus: "bright citrus", floral: "floral", heat: "hot", resin: "resinous" };

  function topTwo(p) {
    return AXES.slice().sort(function (a, b) { return p[b] - p[a]; }).slice(0, 2);
  }

  function buildHints(p, units) {
    var out = [];
    var c = counts;
    if (units === 0) {
      out.push({ warn: false, text: "Empty pot: that is just the base. Tap a spice on the wheel to start blending." });
      return out;
    }
    if ((c.clove || 0) + (c.star || 0) >= 6 || (c.star || 0) >= 3 || (c.clove || 0) >= 4) {
      out.push({ warn: true, text: "Bitter risk: this is a heavy load of clove and star anise. Past about six cloves and two stars per bottle, eugenol and anethole turn medicinal — pull one back." });
    }
    if (p.citrus < 3) {
      out.push({ warn: true, text: "Flat: citrus sits at " + p.citrus.toFixed(1) + " out of 10. One strip of orange peel lifts the whole pot." });
    }
    if (p.heat >= 6.5) {
      out.push({ warn: true, text: "Hot finish: ginger and pepper are loud at " + p.heat.toFixed(1) + " out of 10. Lovely with food; drop a measure for a quieter cup." });
    }
    if (p.sweet >= 6.5) {
      out.push({ warn: true, text: "Syrupy: the sweet axis reads " + p.sweet.toFixed(1) + " out of 10. Cut the sugar you add at the end — star anise and the base are already sweetening." });
    }
    if (units >= 22) {
      out.push({ warn: true, text: "Crowded pot: " + units + " measures flattens everything into one brown note. Four to six spices is plenty." });
    }
    if ((c.nutmeg || 0) > 0) {
      out.push({ warn: false, text: "Nutmeg is a finisher: grate it over the cup or stir it in off the heat so its oils do not steam away." });
    }
    if (!out.length) {
      out.push({ warn: false, text: "Balanced: a warm backbone, a bright edge and room for the wine. Taste at ten minutes before adding any sugar." });
    }
    return out;
  }

  /* ---------------- copy & share ---------------- */
  var copyResetTimer = 0;

  function recipeText() {
    var lines = ["MULL — my house mull (Issue 25, 25 December 2026)"];
    lines.push("Base: " + BASES[base].pot);
    if (state.units > 0) {
      lines.push("Spices: " + ORDER.filter(function (k) { return counts[k]; }).map(function (k) { return SPICES[k].phrase(counts[k] * SPICES[k].per); }).join(", "));
      lines.push("Simmer: " + state.simmer + " min at " + state.serve + " — steam at the edge, never a rolling boil");
      lines.push("Closest style: " + state.style.name);
      lines.push("Method: Warm the base with the spices over low heat to " + state.serve + " and hold for " + state.simmer + " minutes without boiling. Strain, sweeten to taste (start with 2–3 tbsp sugar or honey per 750 ml), and serve warm.");
    } else {
      lines.push("Spices: none yet");
      lines.push("Method: Warm the base gently to 65–75°C, then add spices to taste.");
    }
    lines.push("Blend your own: " + LAB_URL);
    return lines.join("\n");
  }

  function shareText() {
    if (state.units > 0) {
      var list = ORDER.filter(function (k) { return counts[k]; }).map(function (k) { return SPICES[k].phrase(counts[k] * SPICES[k].per); }).join(", ");
      return "Hi txiaiw — I blended a mull in the MULL lab: " + list + " on " + BASES[base].pot + ". Simmer " + state.simmer + " min at " + state.serve + ". Closest style: " + state.style.name + ".";
    }
    return "Hi txiaiw — I was playing with the Mull Lab on MULL and would love a second opinion on my blend.";
  }

  function updateShare() {
    if (shareLink) shareLink.href = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(shareText());
  }

  function copyDone(ok) {
    if (!copyStatus) return;
    if (ok) {
      copyStatus.textContent = "Copied — your blend is on the clipboard, ready to paste.";
      if (copyLabel) {
        copyLabel.textContent = "Copied";
        window.clearTimeout(copyResetTimer);
        copyResetTimer = window.setTimeout(function () { copyLabel.textContent = "Copy the recipe"; }, 2400);
      }
    } else {
      copyStatus.textContent = "Could not copy automatically. Your blend is listed in the pot; select it and copy by hand.";
    }
  }
  function copyFallback(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.left = "0";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      copyDone(!!ok);
    } catch (err) { copyDone(false); }
  }
  function copyRecipe() {
    var text = recipeText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { copyDone(true); }, function () { copyFallback(text); });
    } else {
      copyFallback(text);
    }
  }

  /* ---------------- live region ---------------- */
  /* Set the text straight away. An invisible trailing zero-width space alternates
     on every call so a repeated message still counts as a change and is read out. */
  var liveFlip = false;
  function announce(msg) {
    if (!liveEl) return;
    liveFlip = !liveFlip;
    liveEl.textContent = liveFlip ? msg + "\u200B" : msg;
  }

  /* ---------------- render ---------------- */
  function renderTray() {
    if (!tray) return;
    var ids = ORDER.filter(function (k) { return counts[k]; });
    if (!ids.length) {
      tray.innerHTML = '<li class="tray-empty">Nothing in the pot yet. Tap a spice on the wheel to add one measure.</li>';
      return;
    }
    tray.innerHTML = ids.map(function (k) {
      var sp = SPICES[k], n = counts[k], amt = amtText(k, n);
      return '<li class="tray-row" data-spice="' + k + '">' +
        '<span class="tray-ico" aria-hidden="true"><svg viewBox="0 0 64 64"><use href="#' + sp.icon + '"/></svg></span>' +
        '<span class="tray-txt"><b>' + sp.name + '</b><span>' + amt + ' · measure ' + n + ' of ' + sp.max + '</span></span>' +
        '<span class="stepper">' +
          '<button class="step-btn" type="button" data-step="-1" data-spice="' + k + '" aria-label="Remove one measure of ' + sp.name + ' (now ' + amt + ')">−</button>' +
          '<b aria-hidden="true">' + n + '</b>' +
          '<button class="step-btn" type="button" data-step="1" data-spice="' + k + '" aria-label="Add one measure of ' + sp.name + ' (now ' + amt + ')"' + (n >= sp.max ? ' disabled' : '') + '>+</button>' +
        '</span>' +
      '</li>';
    }).join("");
  }

  function renderTokens() {
    tokens.forEach(function (btn) {
      var k = btn.getAttribute("data-spice"), sp = SPICES[k], n = counts[k] || 0;
      btn.setAttribute("data-count", String(n));
      btn.setAttribute("aria-label", sp.name + ": " + amtText(k, n) + ", measure " + n + " of " + sp.max + ". " + (n >= sp.max ? "At the limit — activate to clear." : "Activate to add one measure."));
      var badge = btn.querySelector(".token-count");
      if (badge) badge.textContent = String(n);
    });
  }

  function renderHints(list) {
    if (!hintsEl) return;
    hintsEl.innerHTML = "";
    list.forEach(function (h) {
      var li = document.createElement("li");
      li.className = "hint" + (h.warn ? " hint--warn" : "");
      li.textContent = h.text;
      hintsEl.appendChild(li);
    });
  }

  var lastProfile = null;
  function render(instant) {
    var units = totalUnits(counts);
    var p = profileFor(counts, base);
    var style = units > 0 ? nearestStyle(p) : null;
    var simmer = Math.min(26, Math.max(10, Math.round(8 + 0.85 * units + BASES[base].steep)));
    state = { units: units, profile: p, style: style || STYLES[0], simmer: simmer, serve: style ? style.serve : "65–75°C" };

    if (totalEl) totalEl.textContent = String(units);
    renderTokens();
    renderTray();
    renderHints(buildHints(p, units));

    if (verdictName) verdictName.textContent = style ? style.name : "Empty pot";
    if (verdictSub) {
      if (style) {
        var tt = topTwo(p);
        verdictSub.textContent = LEAD[tt[0]].charAt(0).toUpperCase() + LEAD[tt[0]].slice(1) + " and " + LEAD[tt[1]] + " lead the blend.";
      } else {
        verdictSub.textContent = "Nothing but " + BASES[base].short + ". Add a spice to begin.";
      }
    }
    if (mSimmer) mSimmer.textContent = units > 0 ? simmer + " min" : "—";
    if (mServe) mServe.textContent = units > 0 ? state.serve : "—";
    if (mMakes) mMakes.textContent = "6 cups";
    if (pairing) {
      if (style) {
        pairing.innerHTML = "";
        var b = document.createElement("b");
        b.textContent = "Pair with: ";
        pairing.appendChild(b);
        pairing.appendChild(document.createTextNode(style.pair));
      } else {
        pairing.innerHTML = "";
        var b2 = document.createElement("b");
        b2.textContent = "Pair with: ";
        pairing.appendChild(b2);
        pairing.appendChild(document.createTextNode("whatever is on the table — there is nothing in the pot yet."));
      }
    }
    if (radar) {
      radar.setAttribute("aria-label", style
        ? "Flavour radar for a " + style.name.replace("-ish", "") + "-ish blend: " + AXES.map(function (a) { return a + " " + p[a].toFixed(1) + " out of 10"; }).join(", ") + "."
        : "Flavour radar: empty pot, just the base.");
    }
    setProfile(p, instant || lastProfile === null);
    lastProfile = p;
    updateShare();
  }

  /* ---------------- actions ---------------- */
  function setPressedPreset(name) {
    presetBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-preset") === name ? "true" : "false");
    });
  }

  function changeCount(id, next, source) {
    var sp = SPICES[id];
    next = Math.max(0, Math.min(sp.max, next));
    if (next) counts[id] = next; else delete counts[id];
    setPressedPreset(null);
    if (copyStatus) copyStatus.textContent = "";
    render();
    if (source === "wheel") {
      announce(next === 0
        ? sp.name + " cleared. In the pot: " + state.units + " measures."
        : sp.name + ": " + amtText(id, next) + ". In the pot: " + state.units + " measures" + (state.units ? ". Closest style: " + state.style.name + "." : "."));
    } else if (source === "tray") {
      announce(sp.name + ": " + amtText(id, next) + ". In the pot: " + state.units + " measures.");
    }
  }

  function applyPreset(name) {
    var pr = PRESETS[name];
    if (!pr) return;
    counts = {};
    ORDER.forEach(function (k) { if (pr.counts[k]) counts[k] = pr.counts[k]; });
    base = pr.base;
    baseRadios.forEach(function (r) { r.checked = r.value === base; });
    setPressedPreset(name);
    if (copyStatus) copyStatus.textContent = "";
    render();
    announce(pr.label + " loaded: " + ORDER.filter(function (k) { return counts[k]; }).map(function (k) { return SPICES[k].phrase(counts[k] * SPICES[k].per); }).join(", ") + " on " + BASES[base].short + ". Simmer " + state.simmer + " minutes.");
  }

  function resetLab() {
    counts = {};
    base = "red";
    baseRadios.forEach(function (r) { r.checked = r.value === "red"; });
    setPressedPreset(null);
    if (copyStatus) copyStatus.textContent = "";
    render();
    announce("Lab reset. Empty pot on red wine.");
  }

  wheel.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest(".spice-token") : null;
    if (!btn) return;
    var id = btn.getAttribute("data-spice");
    if (!SPICES[id]) return;
    var cur = counts[id] || 0;
    changeCount(id, cur >= SPICES[id].max ? 0 : cur + 1, "wheel");
  });

  /* Roving arrow-key navigation around the wheel (clockwise = next spice). */
  tokens.forEach(function (btn, i) {
    btn.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tokens[(i + 1) % tokens.length];
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tokens[(i - 1 + tokens.length) % tokens.length];
      else if (e.key === "Home") next = tokens[0];
      else if (e.key === "End") next = tokens[tokens.length - 1];
      if (next) { e.preventDefault(); next.focus(); }
    });
  });

  if (tray) {
    tray.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".step-btn") : null;
      if (!btn || btn.disabled) return;
      var id = btn.getAttribute("data-spice");
      var delta = parseInt(btn.getAttribute("data-step"), 10) || 0;
      if (!SPICES[id] || !delta) return;
      changeCount(id, (counts[id] || 0) + delta, "tray");
      var again = tray.querySelector('.step-btn[data-spice="' + id + '"][data-step="' + delta + '"]');
      if (again && !again.disabled) again.focus();
      else {
        var other = tray.querySelector('.step-btn[data-spice="' + id + '"]:not([disabled])');
        if (other) other.focus();
        else {
          var tok = wheel.querySelector('.spice-token[data-spice="' + id + '"]');
          if (tok) tok.focus();
        }
      }
    });
  }

  presetBtns.forEach(function (b) {
    b.addEventListener("click", function () { applyPreset(b.getAttribute("data-preset")); });
  });
  baseRadios.forEach(function (r) {
    r.addEventListener("change", function () {
      if (!r.checked) return;
      base = r.value;
      setPressedPreset(null);
      if (copyStatus) copyStatus.textContent = "";
      render();
      announce(BASES[base].label + " selected as the base. Simmer " + state.simmer + " minutes.");
    });
  });
  if (resetBtn) resetBtn.addEventListener("click", resetLab);
  if (copyBtn) copyBtn.addEventListener("click", copyRecipe);

  /* ---------------- boot ---------------- */
  /* Open on the House red preset so the wheel, radar and tray show a real blend. */
  (function boot() {
    var pr = PRESETS.house;
    ORDER.forEach(function (k) { if (pr.counts[k]) counts[k] = pr.counts[k]; });
    base = pr.base;
    baseRadios.forEach(function (r) { r.checked = r.value === base; });
    setPressedPreset("house");
    buildRadar();
    render(true);
  })();
  if (window.matchMedia) {
    var onReduce = function () { if (isReduced() && target) { if (raf) { window.cancelAnimationFrame(raf); raf = 0; } display = target; paintRadar(display); } };
    if (mqReduce.addEventListener) mqReduce.addEventListener("change", onReduce);
    else if (mqReduce.addListener) mqReduce.addListener(onReduce);
  }
})();

/* MULL — recipe scaler: 6 / 12 / 18 cups (1 / 2 / 3 bottles) */
(function () {
  "use strict";

  var bar = document.querySelector(".pourbar");
  if (!bar) return;

  var btns = Array.prototype.slice.call(bar.querySelectorAll("[data-scale]"));
  var qtys = Array.prototype.slice.call(document.querySelectorAll(".qty[data-qty]"));
  var summary = document.getElementById("pourSummary");
  var cups = document.getElementById("pourCups");

  var BOTTLES = {
    "1": "1 bottle · 750 ml",
    "2": "2 bottles · 1.5 litres",
    "3": "3 bottles · 2.25 litres"
  };
  var CUPS = {
    "1": "About 6 cups of 125 ml · every quantity below is scaled",
    "2": "About 12 cups of 125 ml · every quantity below is scaled",
    "3": "About 18 cups of 125 ml · every quantity below is scaled"
  };

  function fmt(n) {
    return String(Math.round(n * 100) / 100);
  }

  function setScale(scale) {
    var s = String(scale);
    btns.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-scale") === s ? "true" : "false");
    });
    qtys.forEach(function (el) {
      var baseQty = parseFloat(el.getAttribute("data-qty"));
      if (isNaN(baseQty)) return;
      var unit = el.getAttribute("data-unit") || "";
      var plural = el.getAttribute("data-plural") || unit;
      var n = baseQty * scale;
      el.textContent = fmt(n) + (unit ? " " + (n === 1 ? unit : plural) : "");
    });
    if (summary) summary.textContent = BOTTLES[s] || "";
    if (cups) cups.textContent = CUPS[s] || "";
  }

  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      var scale = parseInt(b.getAttribute("data-scale"), 10);
      if (scale === 1 || scale === 2 || scale === 3) setScale(scale);
    });
  });

  setScale(1);
})();

/* MULL — contact form: validate, build a prefilled WhatsApp message, open in a new tab */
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
    return "Hi txiaiw — " + n + " here.\n\n" + m + "\n\nTopic: " + KINDS[chosenKind()] + " · sent from MULL";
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
    var opened = null;
    try { opened = window.open(url, "_blank", "noopener"); } catch (err) { opened = null; }
    if (status) {
      status.textContent = "Opening WhatsApp in a new tab with your note ready — press send there. If nothing opened, use the link below.";
    }
  });
})();
