/* ============================================================
   COUNTERFORM — interactions
   Theme · menu · reveals · specimen lab · axis bench ·
   reading bench · interpolation · contact form · copy
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var THEME_KEY = "counterform-theme";
  var metaTheme = document.getElementById("metaTheme");
  var toast = document.getElementById("toast");
  var toastTimer = null;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function round(n, d) { var f = Math.pow(10, d || 0); return Math.round(n * f) / f; }

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove("is-on"); }, 2200);
  }

  /* ---------- theme ---------- */

  function syncThemeButton() {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    var dark = root.dataset.theme === "dark";
    btn.setAttribute("aria-pressed", dark ? "true" : "false");
    btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    btn.setAttribute("title", dark ? "Switch to light theme" : "Switch to dark theme");
  }

  function setTheme(theme, save) {
    root.dataset.theme = theme === "dark" ? "dark" : "light";
    if (metaTheme) metaTheme.setAttribute("content", root.dataset.theme === "dark" ? "#0b0b0a" : "#f7f4ee");
    if (save) {
      try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (e) {}
    }
    syncThemeButton();
  }

  syncThemeButton();

  var themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      setTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
    });
  }

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onScheme = function (e) {
      var saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (err) {}
      if (saved !== "light" && saved !== "dark") setTheme(e.matches ? "dark" : "light", false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onScheme);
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
      if (!mobileNav.hidden && e.target && e.target.closest && !e.target.closest(".site-head")) setMenu(false);
    });
    $$("a", mobileNav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  }

  /* ---------- scroll progress + sticky state ---------- */

  var progressBar = document.getElementById("readProgress");
  var head = document.querySelector(".site-head");
  var ticking = false;
  function paintScroll() {
    ticking = false;
    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      progressBar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
    if (head) head.classList.toggle("is-stuck", window.scrollY > 8);
  }
  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(paintScroll); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  paintScroll();

  /* ---------- scroll reveals ---------- */

  var reveals = $$(".reveal");
  reveals.forEach(function (el) {
    var d = parseFloat(el.getAttribute("data-delay") || "0");
    if (d) el.style.setProperty("--d", d + "s");
  });
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -4% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- copy helper ---------- */

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = $(btn.getAttribute("data-copy"));
      if (!target) return;
      var text = (target.innerText || target.textContent || "").trim();
      if (!btn.dataset.label) btn.dataset.label = btn.textContent;
      copyText(text).then(function (ok) {
        if (ok) {
          btn.textContent = "Copied";
          showToast("Copied to clipboard");
          window.setTimeout(function () { btn.textContent = btn.dataset.label; }, 1600);
        } else {
          showToast("Select the snippet and copy manually");
        }
      });
    });
  });

  /* ---------- ranges ---------- */

  function paintRange(input) {
    var min = Number(input.min || 0), max = Number(input.max || 100), val = Number(input.value);
    var pct = max > min ? ((val - min) / (max - min)) * 100 : 50;
    input.style.setProperty("--range-fill", pct.toFixed(2) + "%");
  }
  $$('input[type="range"]').forEach(function (r) { paintRange(r); });

  function plainPaste(el, maxLen) {
    el.addEventListener("paste", function (e) {
      e.preventDefault();
      var clip = (e.clipboardData || window.clipboardData);
      var text = clip ? clip.getData("text/plain") : "";
      text = text.replace(/\s+/g, " ").trim().slice(0, maxLen || 48);
      try { document.execCommand("insertText", false, text); } catch (err) {}
    });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); el.blur(); }
    });
  }

  /* ---------- home: specimen lab ---------- */

  var lab = document.getElementById("lab");
  if (lab) {
    var labText = document.getElementById("specimenText");
    var labStage = $(".specimen-stage", lab);
    var labCss = document.getElementById("labCss");
    var labFaceTabs = $$(".face-tab", lab);
    var labPresetBtns = $$("[data-preset]", lab);
    var labGroups = {
      wdth: document.getElementById("ctrlWdth"),
      opsz: document.getElementById("ctrlOpsz"),
      soft: document.getElementById("ctrlSoft"),
      wonk: document.getElementById("ctrlWonk")
    };
    var labInputs = {
      wght: document.getElementById("labWght"),
      wdth: document.getElementById("labWdth"),
      opsz: document.getElementById("labOpsz"),
      soft: document.getElementById("labSoft"),
      wonk: document.getElementById("labWonk"),
      size: document.getElementById("labSize")
    };
    var labOutputs = {
      wght: document.getElementById("labWghtOut"),
      wdth: document.getElementById("labWdthOut"),
      opsz: document.getElementById("labOpszOut"),
      soft: document.getElementById("labSoftOut"),
      wonk: document.getElementById("labWonkOut"),
      size: document.getElementById("labSizeOut")
    };
    var labPresets = {
      display: { face: "archivo", wght: 800, wdth: 84, size: 112 },
      text: { face: "archivo", wght: 430, wdth: 100, size: 96 },
      narrow: { face: "archivo", wght: 760, wdth: 62, size: 118 },
      soft: { face: "fraunces", wght: 640, opsz: 144, soft: 55, wonk: 1, size: 116 }
    };
    var labDefault = { face: "archivo", wght: 800, wdth: 84, opsz: 120, soft: 35, wonk: 1, size: 112 };
    var labState = Object.assign({}, labDefault);

    var fitSpecimen = function () {
      if (!labText || !labStage) return;
      labText.style.setProperty("--fit", "1");
      var avail = labStage.clientWidth - 48;
      var w = labText.offsetWidth || 1;
      var scale = w > avail ? Math.max(0.18, avail / w) : 1;
      labText.style.setProperty("--fit", scale.toFixed(3));
    };

    var markLabPreset = function (name) {
      labPresetBtns.forEach(function (b) {
        var on = b.getAttribute("data-preset") === name;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    };

    var applyLab = function () {
      var serif = labState.face === "fraunces";
      lab.dataset.face = labState.face;
      labText.classList.toggle("is-serif", serif);
      labText.style.fontFamily = serif ? '"Fraunces", Georgia, serif' : '"Archivo", "Helvetica Neue", Arial, sans-serif';
      labText.style.fontStyle = serif ? "italic" : "normal";
      labText.style.fontSize = labState.size + "px";

      var css;
      if (serif) {
        labText.style.fontVariationSettings = '"wght" ' + labState.wght + ', "opsz" ' + labState.opsz + ', "SOFT" ' + labState.soft + ', "WONK" ' + round(labState.wonk, 1);
        css = 'font-family: "Fraunces", serif;\nfont-style: italic;\nfont-variation-settings: "wght" ' + labState.wght + ', "opsz" ' + labState.opsz + ', "SOFT" ' + labState.soft + ', "WONK" ' + round(labState.wonk, 1) + ";";
      } else {
        labText.style.fontVariationSettings = '"wght" ' + labState.wght + ', "wdth" ' + labState.wdth;
        css = 'font-family: "Archivo", sans-serif;\nfont-variation-settings: "wght" ' + labState.wght + ', "wdth" ' + labState.wdth + ";";
      }
      if (labCss) labCss.textContent = css;

      labGroups.wdth.hidden = serif;
      labGroups.opsz.hidden = !serif;
      labGroups.soft.hidden = !serif;
      labGroups.wonk.hidden = !serif;

      Object.keys(labInputs).forEach(function (key) {
        if (labInputs[key]) {
          labInputs[key].value = labState[key];
          paintRange(labInputs[key]);
        }
        if (labOutputs[key]) {
          var txt = String(labState[key]);
          if (key === "wdth" || key === "size") txt += key === "size" ? "px" : "%";
          if (key === "wonk") txt = round(labState.wonk, 1).toFixed(1);
          labOutputs[key].textContent = txt;
        }
      });

      labFaceTabs.forEach(function (b) {
        var on = b.getAttribute("data-face") === labState.face;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });

      fitSpecimen();
    };

    labFaceTabs.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var face = btn.getAttribute("data-face");
        if (face === labState.face) return;
        labState.face = face;
        markLabPreset("");
        applyLab();
      });
    });

    labPresetBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-preset");
        var preset = labPresets[name];
        if (!preset) return;
        Object.assign(labState, preset);
        markLabPreset(name);
        applyLab();
      });
    });

    Object.keys(labInputs).forEach(function (key) {
      var input = labInputs[key];
      if (!input) return;
      input.addEventListener("input", function () {
        labState[key] = key === "wonk" ? parseFloat(input.value) : Number(input.value);
        markLabPreset("");
        applyLab();
      });
    });

    var labReset = document.getElementById("labReset");
    if (labReset) {
      labReset.addEventListener("click", function () {
        labState = Object.assign({}, labDefault);
        if (labText) labText.textContent = "Counterform";
        markLabPreset("display");
        applyLab();
        showToast("Specimen reset");
      });
    }

    if (labText) {
      labText.addEventListener("input", fitSpecimen);
      plainPaste(labText, 44);
    }
    window.addEventListener("resize", fitSpecimen);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSpecimen);
    markLabPreset("display");
    applyLab();
  }

  /* ---------- axes: live Recursive bench ---------- */

  var axisPanel = document.getElementById("axisPanel");
  if (axisPanel) {
    var axisText = document.getElementById("axisText");
    var axisCss = document.getElementById("axisCss");
    var axisMode = document.getElementById("axisMode");
    var axisDefault = { slnt: -6, wght: 620, casl: 0.35, crsv: 0.5, mono: 0 };
    var axisState = Object.assign({}, axisDefault);
    var axisMap = [
      { key: "slnt", id: "axisSlnt", out: "axisSlntOut", digits: 0 },
      { key: "wght", id: "axisWght", out: "axisWghtOut", digits: 0 },
      { key: "casl", id: "axisCasl", out: "axisCaslOut", digits: 2 },
      { key: "crsv", id: "axisCrsv", out: "axisCrsvOut", digits: 1 },
      { key: "mono", id: "axisMono", out: "axisMonoOut", digits: 2 }
    ];

    var applyAxis = function () {
      var slnt = Math.round(axisState.slnt), wght = Math.round(axisState.wght);
      var casl = round(axisState.casl, 2), crsv = round(axisState.crsv, 1), mono = round(axisState.mono, 2);
      var fvs = '"slnt" ' + slnt + ', "wght" ' + wght + ', "CASL" ' + casl.toFixed(2) + ', "CRSV" ' + crsv.toFixed(1) + ', "MONO" ' + mono.toFixed(2);
      if (axisText) axisText.style.fontVariationSettings = fvs;
      if (axisCss) {
        axisCss.textContent = 'font-family: "Recursive", sans-serif;\nfont-variation-settings:\n  "slnt" ' + slnt + ',\n  "wght" ' + wght + ',\n  "CASL" ' + casl.toFixed(2) + ',\n  "CRSV" ' + crsv.toFixed(1) + ',\n  "MONO" ' + mono.toFixed(2) + ";";
      }
      if (axisMode) {
        axisMode.textContent = (casl >= 0.5 ? "Casual" : "Linear") + " · " + (mono >= 0.5 ? "Mono" : "Proportional") + (crsv >= 0.8 ? " · Cursive" : "");
      }
      axisMap.forEach(function (item) {
        var input = document.getElementById(item.id);
        var out = document.getElementById(item.out);
        if (input) { input.value = axisState[item.key]; paintRange(input); }
        if (out) out.textContent = item.digits ? Number(axisState[item.key]).toFixed(item.digits) : String(Math.round(axisState[item.key]));
      });
      axisPanel.dataset.mode = axisMode ? axisMode.textContent : "";
    };

    axisMap.forEach(function (item) {
      var input = document.getElementById(item.id);
      if (!input) return;
      input.addEventListener("input", function () {
        axisState[item.key] = Number(input.value);
        paintRange(input);
        applyAxis();
      });
    });

    var axisReset = document.getElementById("axisReset");
    if (axisReset) {
      axisReset.addEventListener("click", function () {
        axisState = Object.assign({}, axisDefault);
        if (axisText) axisText.textContent = "Variable, not multiple.";
        applyAxis();
        showToast("Axis bench reset");
      });
    }
    if (axisText) plainPaste(axisText, 60);
    applyAxis();
  }

  /* ---------- reading bench ---------- */

  var bench = document.getElementById("readingBench");
  if (bench) {
    var readSize = document.getElementById("readSize");
    var readMeasure = document.getElementById("readMeasure");
    var readLeading = document.getElementById("readLeading");
    var readSizeOut = document.getElementById("readSizeOut");
    var readMeasureOut = document.getElementById("readMeasureOut");
    var readLeadingOut = document.getElementById("readLeadingOut");
    var stressToggle = document.getElementById("spacingStress");
    var benchReset = document.getElementById("benchReset");
    var benchControls = document.querySelector(".bench-controls");
    var leadingControl = benchControls ? $(".control--leading", benchControls) : null;
    var readingFrame = document.querySelector(".reading-frame");
    var readingSample = document.getElementById("readingSample");
    var readingCss = document.getElementById("readingCss");
    var cplReadout = document.getElementById("cplReadout");
    var cplZone = document.getElementById("cplZone");
    var measureMarker = document.getElementById("measureMarker");
    var benchDefault = { size: 20, measure: 58, leading: 1.55, stress: false };
    var benchState = Object.assign({}, benchDefault);
    var measureCanvas = document.createElement("canvas");
    var measureCtx = measureCanvas.getContext("2d");

    var paintMeasure = function () {
      var min = Number(readMeasure.min), max = Number(readMeasure.max);
      var pct = ((benchState.measure - min) / (max - min)) * 100;
      if (measureMarker) measureMarker.style.left = clamp(pct, 0, 100) + "%";
    };

    var updateReading = function () {
      var st = benchState;
      if (readSizeOut) readSizeOut.textContent = st.size + " px";
      if (readMeasureOut) readMeasureOut.textContent = st.measure + " chars";
      if (readLeadingOut) readLeadingOut.textContent = round(st.leading, 2).toFixed(2);
      if (benchControls) benchControls.classList.toggle("is-overridden", st.stress);
      paintMeasure();

      var cssCh = (st.measure * 0.78).toFixed(1);

      if (readingFrame && readingSample) {
        var cs = window.getComputedStyle(readingFrame);
        var innerW = readingFrame.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        if (measureCtx) {
          measureCtx.font = '420 ' + st.size + 'px "Archivo", "Helvetica Neue", Arial, sans-serif';
          var probe = "the quick brown fox jumps over the lazy dog and keeps on reading along ";
          var baseAvg = measureCtx.measureText(probe).width / probe.length;
          var avg = baseAvg + (st.stress ? st.size * 0.12 + (st.size * 0.16) / 6.2 : 0);
          var chW = measureCtx.measureText("0").width || st.size * 0.56;
          var targetW = st.measure * avg;
          var actualW = Math.min(innerW, targetW);
          var cpl = Math.max(1, Math.floor(actualW / avg + 0.0001));
          var limited = targetW > innerW + 1;
          cssCh = (targetW / chW).toFixed(1);

          readingSample.style.fontSize = st.size + "px";
          readingSample.style.lineHeight = st.stress ? "1.5" : String(st.leading);
          readingSample.style.maxWidth = targetW.toFixed(1) + "px";
          readingSample.classList.toggle("is-stressed", st.stress);

          if (cplReadout) cplReadout.textContent = "Est. " + cpl + " characters per line";
          if (cplZone) {
            cplZone.className = "pill pill--zone";
            var label;
            if (limited) { cplZone.classList.add("is-note"); label = "Viewport sets the line"; }
            else if (cpl < 45) { cplZone.classList.add("is-warn"); label = "Narrow of the comfort zone"; }
            else if (cpl > 80) { cplZone.classList.add("is-warn"); label = "Wide of the comfort zone"; }
            else { cplZone.classList.add("is-good"); label = "Inside the 45–80 zone"; }
            cplZone.textContent = label;
          }
        }
      }

      if (readingCss) {
        var css = 'font-family: "Archivo", sans-serif;\nfont-size: ' + st.size + 'px;\nline-height: ' + (st.stress ? "1.50" : round(st.leading, 2).toFixed(2)) + ';\nmax-width: ' + cssCh + 'ch;';
        if (st.stress) css += '\nletter-spacing: 0.12em;\nword-spacing: 0.16em;\n/* p + p { margin-top: 2em; } */';
        readingCss.textContent = css;
      }
    };

    var syncBenchInputs = function () {
      if (readSize) { readSize.value = benchState.size; paintRange(readSize); }
      if (readMeasure) { readMeasure.value = benchState.measure; paintRange(readMeasure); }
      if (readLeading) { readLeading.value = benchState.leading; paintRange(readLeading); }
      if (stressToggle) stressToggle.checked = benchState.stress;
    };

    if (readSize) readSize.addEventListener("input", function () { benchState.size = Number(readSize.value); paintRange(readSize); updateReading(); });
    if (readMeasure) readMeasure.addEventListener("input", function () { benchState.measure = Number(readMeasure.value); paintRange(readMeasure); updateReading(); });
    if (readLeading) readLeading.addEventListener("input", function () { benchState.leading = Number(readLeading.value); paintRange(readLeading); updateReading(); });
    if (stressToggle) stressToggle.addEventListener("change", function () { benchState.stress = stressToggle.checked; updateReading(); });
    if (benchReset) {
      benchReset.addEventListener("click", function () {
        benchState = Object.assign({}, benchDefault);
        syncBenchInputs();
        updateReading();
        showToast("Reading bench reset");
      });
    }
    window.addEventListener("resize", updateReading);
    syncBenchInputs();
    updateReading();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateReading);
  }

  /* ---------- history: interpolation slider ---------- */

  var interpRange = document.getElementById("interpRange");
  if (interpRange) {
    var interpGlyph = document.getElementById("interpGlyph");
    var interpValue = document.getElementById("interpValue");
    var paintInterp = function () {
      var v = Number(interpRange.value);
      if (interpGlyph) interpGlyph.style.fontVariationSettings = '"wght" ' + v + ', "wdth" 84';
      if (interpValue) interpValue.textContent = "wght " + v;
      paintRange(interpRange);
    };
    interpRange.addEventListener("input", paintInterp);
    paintInterp();
  }

  /* ---------- contact form → WhatsApp ---------- */

  var form = document.getElementById("contactForm");
  if (form) {
    var cfName = document.getElementById("cfName");
    var cfMessage = document.getElementById("cfMessage");
    var cfCount = document.getElementById("cfMsgCount");
    var waPreview = document.getElementById("waPreview");
    var waSend = document.getElementById("waSend");
    var formError = document.getElementById("formError");
    var WA_BASE = "https://wa.me/919871222693?text=";

    var buildWaText = function (name, message) {
      return "Hi txiaiw — " + name + " here.\n\n" + message;
    };
    var updateContact = function () {
      var name = cfName ? cfName.value.trim() : "";
      var message = cfMessage ? cfMessage.value.trim() : "";
      var ready = name.length > 0 && message.length > 0;
      if (cfCount && cfMessage) cfCount.textContent = cfMessage.value.length + " / 900";
      if (waPreview) waPreview.textContent = buildWaText(name || "your name", message || "your message");
      if (waSend) waSend.setAttribute("aria-disabled", ready ? "false" : "true");
      if (ready) {
        form.dataset.waUrl = WA_BASE + encodeURIComponent(buildWaText(name, message));
        if (formError) formError.hidden = true;
      } else {
        delete form.dataset.waUrl;
      }
    };
    if (cfName) cfName.addEventListener("input", updateContact);
    if (cfMessage) cfMessage.addEventListener("input", updateContact);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = cfName ? cfName.value.trim() : "";
      var message = cfMessage ? cfMessage.value.trim() : "";
      if (!name || !message) {
        if (formError) formError.hidden = false;
        if (!name && cfName) cfName.focus();
        else if (cfMessage) cfMessage.focus();
        updateContact();
        return;
      }
      var url = WA_BASE + encodeURIComponent(buildWaText(name, message));
      form.dataset.waUrl = url;
      form.dataset.lastOpened = url;
      var a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast("Opening WhatsApp with your message");
    });
    updateContact();
  }
})();
