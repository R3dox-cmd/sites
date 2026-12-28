/* ============================================================
   PAPER FORTUNES — interactions
   Theme · mobile menu · reading progress · Mania Machine ·
   stage explorer · chapter index · Fragility Lab · contact form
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
  function fmt(n) {
    return Number(n).toLocaleString("en-GB", { maximumFractionDigits: 2 });
  }
  function smoothPath(points) {
    if (!points.length) return "";
    var d = "M" + points[0].px.toFixed(1) + " " + points[0].py.toFixed(1);
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[i - 1] || points[i];
      var p1 = points[i];
      var p2 = points[i + 1];
      var p3 = points[i + 2] || p2;
      var c1x = p1.px + (p2.px - p0.px) / 6;
      var c1y = p1.py + (p2.py - p0.py) / 6;
      var c2x = p2.px - (p3.px - p1.px) / 6;
      var c2y = p2.py - (p3.py - p1.py) / 6;
      d += " C" + c1x.toFixed(1) + " " + c1y.toFixed(1) + " " + c2x.toFixed(1) + " " + c2y.toFixed(1) + " " + p2.px.toFixed(1) + " " + p2.py.toFixed(1);
    }
    return d;
  }

  /* ---------- theme ---------- */

  var THEME_KEY = "paperfortunes-theme";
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
    if (metaTheme) metaTheme.setAttribute("content", root.dataset.theme === "dark" ? "#14171C" : "#FFF1E5");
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
    $$("a", mobileNav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  }

  /* ---------- reading progress + condensed header ---------- */

  var masthead = $(".masthead");
  var progressBar = document.querySelector(".read-progress i");
  var scrollTicking = false;

  function paintScroll() {
    scrollTicking = false;
    var y = window.pageYOffset || root.scrollTop || 0;
    if (masthead) masthead.classList.toggle("is-condensed", y > 36);
    if (progressBar) {
      var max = root.scrollHeight - window.innerHeight;
      var pct = max > 0 ? clamp(y / max, 0, 1) * 100 : 0;
      progressBar.style.width = pct.toFixed(2) + "%";
    }
  }
  function onScroll() {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(paintScroll);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  paintScroll();

  /* ============================================================
     HOME — The Mania Machine
     ============================================================ */

  var machine = document.getElementById("maniaMachine");
  if (machine) {
    var dataEl = document.getElementById("maniaData");
    var MData = dataEl ? JSON.parse(dataEl.textContent) : null;
    if (MData && MData.episodes && MData.episodes.length) {
      var mmChart = document.getElementById("mmChart");
      var mmLegend = document.getElementById("mmLegend");
      var mmNote = document.getElementById("mmNote");
      var mmKicker = document.getElementById("mmKicker");
      var mmZoneTitle = document.getElementById("mmZoneTitle");
      var mmZoneDate = document.getElementById("mmZoneDate");
      var mmZoneText = document.getElementById("mmZoneText");
      var mmZoneFact = document.getElementById("mmZoneFact");
      var mmZoneFeel = document.getElementById("mmZoneFeel");
      var mmProgress = document.getElementById("mmProgress");
      var mmPlay = document.getElementById("mmPlay");
      var mmPlayLabel = document.getElementById("mmPlayLabel");
      var mmChartTitle = document.getElementById("mmChartTitle");
      var mmChartSub = document.getElementById("mmChartSub");
      var mmTabs = $$(".m-tab", machine);
      var mmSteps = $$(".m-step", machine);
      var mmLegendItems = mmLegend ? $$("li", mmLegend) : [];
      var machineState = { epId: MData.episodes[0].id, stage: 0, timer: null, playing: false };
      var mmGeo = null;
      var mmChartEls = {};

      function currentEp() {
        for (var i = 0; i < MData.episodes.length; i++) {
          if (MData.episodes[i].id === machineState.epId) return MData.episodes[i];
        }
        return MData.episodes[0];
      }

      function drawAnim(scope) {
        if (reduce || !scope || !scope.animate) return;
        try {
          var line = $(".mm-line", scope);
          var area = $(".mm-area", scope);
          if (line) {
            var len = line.getTotalLength();
            line.animate(
              [{ strokeDasharray: len + " " + len, strokeDashoffset: len }, { strokeDasharray: len + " " + len, strokeDashoffset: 0 }],
              { duration: 1050, easing: "cubic-bezier(.25,.1,.25,1)" }
            );
          }
          if (area) {
            area.animate(
              [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
              { duration: 900, easing: "ease-out", fill: "backwards" }
            );
          }
        } catch (e) {}
      }

      function renderChart(ep, animate) {
        var rect = mmChart.getBoundingClientRect();
        var W = Math.round(rect.width);
        if (!W || W < 220) W = 720;
        W = clamp(W, 280, 760);
        var compact = W < 520;
        var H = compact ? 300 : 372;
        var L = compact ? 36 : 46;
        var R = compact ? 12 : 24;
        var T = 26;
        var B = compact ? 38 : 42;
        var PW = W - L - R;
        var PH = H - T - B;
        var MAXV = 110;

        function px(pct) { return L + (pct / 100) * PW; }
        function py(v) { return T + PH * (1 - v / MAXV); }

        var pts = ep.points.map(function (p) {
          var nv = (p.v / ep.peak) * 100;
          return { px: px(p.x), py: py(nv), x: p.x, v: nv, label: p.label };
        });

        var lineD = smoothPath(pts);
        var baseY = py(0);
        var areaD = lineD + " L" + pts[pts.length - 1].px.toFixed(1) + " " + baseY.toFixed(1) + " L" + pts[0].px.toFixed(1) + " " + baseY.toFixed(1) + " Z";

        var peakIdx = 0;
        for (var pi = 1; pi < pts.length; pi++) if (pts[pi].v > pts[peakIdx].v) peakIdx = pi;
        var peakPt = pts[peakIdx];

        var out = "";

        // horizontal grid + y labels
        var yTicks = compact ? [0, 50, 100] : [0, 25, 50, 75, 100];
        yTicks.forEach(function (v) {
          var yy = py(v);
          out += '<line class="mm-grid" x1="' + L + '" y1="' + yy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + yy.toFixed(1) + '"/>';
          out += '<text class="mm-grid-label" x="' + (L - 7) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="end">' + v + "</text>";
        });
        out += '<line class="mm-axis" x1="' + L + '" y1="' + baseY.toFixed(1) + '" x2="' + (W - R) + '" y2="' + baseY.toFixed(1) + '"/>';

        // stage dividers
        ep.zones.slice(1).forEach(function (z) {
          var dx = px(z.s).toFixed(1);
          out += '<line class="mm-divider" x1="' + dx + '" y1="' + T + '" x2="' + dx + '" y2="' + (T + PH) + '"/>';
        });

        // active band + stage flag (filled later by updateStage)
        out += '<rect class="mm-band" id="mmBand" x="' + L + '" y="' + T + '" width="' + (PW * (ep.zones[0].e / 100)).toFixed(1) + '" height="' + PH + '"/>';
        out += '<line class="mm-flag-tick" id="mmFlagTick" x1="' + px(ep.zones[0].s / 2).toFixed(1) + '" y1="20" x2="' + px(ep.zones[0].s / 2).toFixed(1) + '" y2="' + (T + PH) + '"/>';
        out += '<text class="mm-flag" id="mmFlag" x="' + L + '" y="15" text-anchor="start"></text>';

        // area + line
        out += '<path class="mm-area" d="' + areaD + '"/>';
        out += '<path class="mm-line" d="' + lineD + '"/>';

        // points
        pts.forEach(function (p, i) {
          if (i === peakIdx) return;
          out += '<circle class="mm-dot" cx="' + p.px.toFixed(1) + '" cy="' + p.py.toFixed(1) + '" r="3.4"/>';
        });
        out += '<circle class="mm-dot mm-dot--peak" cx="' + peakPt.px.toFixed(1) + '" cy="' + peakPt.py.toFixed(1) + '" r="5"/>';

        // peak label
        var peakText = "Peak · " + (ep.unit === "£" ? "£" : "") + fmt(ep.peak);
        var pAnchor = peakPt.px > L + PW * 0.66 ? "end" : "start";
        var pLabelX = peakPt.px + (pAnchor === "start" ? 9 : -9);
        var pLabelY = Math.max(T + 10, peakPt.py - 10);
        out += '<text class="mm-peak-label" x="' + pLabelX.toFixed(1) + '" y="' + pLabelY.toFixed(1) + '" text-anchor="' + pAnchor + '">' + peakText + "</text>";

        // x ticks
        var ticks;
        if (compact) {
          var peakTick = ep.xticks[0];
          var bestD = Infinity;
          ep.xticks.forEach(function (tk) {
            var d = Math.abs(tk.x - peakPt.x);
            if (d < bestD) { bestD = d; peakTick = tk; }
          });
          var cands = [ep.xticks[0], peakTick, ep.xticks[ep.xticks.length - 1]];
          ticks = [];
          cands.forEach(function (tk) {
            if (ticks.indexOf(tk) !== -1) return;
            if (ticks.length && Math.abs(tk.x - ticks[ticks.length - 1].x) < 11) return;
            ticks.push(tk);
          });
          ticks.sort(function (a, b) { return a.x - b.x; });
        } else {
          ticks = ep.xticks.slice();
        }
        ticks.forEach(function (tk, i) {
          var anchor = i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle";
          var tx = i === 0 ? L : i === ticks.length - 1 ? W - R : px(tk.x);
          out += '<text class="mm-tick" x="' + tx.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="' + anchor + '">' + tk.t + "</text>";
        });

        mmChart.setAttribute("viewBox", "0 0 " + W + " " + H);
        mmChart.innerHTML = out;

        mmGeo = { W: W, H: H, L: L, R: R, T: T, B: B, PW: PW, PH: PH, compact: compact };
        mmChartEls = {
          band: document.getElementById("mmBand"),
          flag: document.getElementById("mmFlag"),
          tick: document.getElementById("mmFlagTick")
        };

        if (animate) drawAnim(mmChart);
      }

      function updateStage(index) {
        machineState.stage = clamp(index, 0, 4);
        var ep = currentEp();
        var z = ep.zones[machineState.stage];
        var st = MData.stages[machineState.stage];

        if (mmKicker) mmKicker.textContent = "Stage " + st.num + " · " + st.name;
        if (mmZoneTitle) mmZoneTitle.textContent = z.title;
        if (mmZoneDate) mmZoneDate.textContent = z.date;
        if (mmZoneText) mmZoneText.textContent = z.text;
        if (mmZoneFact) mmZoneFact.textContent = z.fact;
        if (mmZoneFeel) mmZoneFeel.textContent = z.feel;
        if (mmProgress) mmProgress.textContent = "Stage " + (machineState.stage + 1) + " of 5";
        if (mmNote) mmNote.textContent = ep.note;

        mmSteps.forEach(function (btn) {
          var on = Number(btn.dataset.stage) === machineState.stage;
          btn.classList.toggle("is-active", on);
          btn.setAttribute("aria-pressed", on ? "true" : "false");
        });
        mmLegendItems.forEach(function (li, i) {
          li.classList.toggle("is-active", i === machineState.stage);
        });

        if (mmGeo && mmChartEls.band) {
          var g = mmGeo;
          var bandX = g.L + (z.s / 100) * g.PW;
          var bandW = ((z.e - z.s) / 100) * g.PW;
          mmChartEls.band.setAttribute("x", bandX.toFixed(1));
          mmChartEls.band.setAttribute("width", bandW.toFixed(1));
          mmChartEls.band.setAttribute("y", g.T);
          mmChartEls.band.setAttribute("height", g.PH);

          var center = bandX + bandW / 2;
          var anchor = "middle";
          var fx = center;
          if (center < g.L + g.PW * 0.26) { anchor = "start"; fx = Math.max(g.L, bandX); }
          else if (center > g.L + g.PW * 0.74) { anchor = "end"; fx = Math.min(g.W - g.R, bandX + bandW); }
          var tickX = clamp(center, g.L + 3, g.W - g.R - 3);
          mmChartEls.flag.textContent = st.num + " · " + st.name.toUpperCase();
          mmChartEls.flag.setAttribute("x", fx.toFixed(1));
          mmChartEls.flag.setAttribute("y", "15");
          mmChartEls.flag.setAttribute("text-anchor", anchor);
          mmChartEls.tick.setAttribute("x1", tickX.toFixed(1));
          mmChartEls.tick.setAttribute("x2", tickX.toFixed(1));
          mmChartEls.tick.setAttribute("y1", "20");
          mmChartEls.tick.setAttribute("y2", g.T + g.PH);
        }

        if (mmChart) {
          mmChart.setAttribute(
            "aria-label",
            "Charted price path of " + ep.name + " (" + ep.sub + "), indexed to a peak of 100, with stage " + (machineState.stage + 1) + " of 5, " + st.name + ", highlighted."
          );
        }
      }

      function stopPlayback() {
        if (machineState.timer) { window.clearInterval(machineState.timer); machineState.timer = null; }
        machineState.playing = false;
        if (mmPlay) {
          mmPlay.setAttribute("aria-pressed", "false");
          if (mmPlayLabel) mmPlayLabel.textContent = "Play the cycle";
        }
      }

      function startPlayback() {
        if (machineState.stage === 4) updateStage(0);
        machineState.playing = true;
        if (mmPlay) mmPlay.setAttribute("aria-pressed", "true");
        if (mmPlayLabel) mmPlayLabel.textContent = "Pause the cycle";
        machineState.timer = window.setInterval(function () {
          if (machineState.stage >= 4) { stopPlayback(); return; }
          updateStage(machineState.stage + 1);
          if (machineState.stage === 4) stopPlayback();
        }, 1900);
      }

      function selectEpisode(id, animate) {
        var found = MData.episodes[0];
        for (var i = 0; i < MData.episodes.length; i++) {
          if (MData.episodes[i].id === id) { found = MData.episodes[i]; break; }
        }
        stopPlayback();
        machineState.epId = found.id;
        machineState.stage = 0;
        mmTabs.forEach(function (tab) {
          var on = tab.dataset.episode === found.id;
          tab.classList.toggle("is-active", on);
          tab.setAttribute("aria-pressed", on ? "true" : "false");
        });
        if (mmChartTitle) mmChartTitle.textContent = found.name;
        if (mmChartSub) mmChartSub.textContent = found.sub;
        if (mmNote) mmNote.textContent = found.note;
        renderChart(found, !!animate);
        updateStage(0);
      }

      mmTabs.forEach(function (tab) {
        tab.addEventListener("click", function () { selectEpisode(tab.dataset.episode, true); });
      });
      mmSteps.forEach(function (btn) {
        btn.addEventListener("click", function () {
          stopPlayback();
          updateStage(Number(btn.dataset.stage));
        });
      });
      if (mmPlay) {
        mmPlay.addEventListener("click", function () {
          if (machineState.playing) stopPlayback();
          else startPlayback();
        });
      }

      // initial paint (no animation yet)
      selectEpisode(MData.episodes[0].id, false);

      // first-time view animation + responsive redraw
      if (!reduce && "IntersectionObserver" in window) {
        var seen = false;
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !seen) {
              seen = true;
              drawAnim(mmChart);
              io.disconnect();
            }
          });
        }, { threshold: 0.25 });
        io.observe(machine);
      }

      var resizeTimer = null;
      var lastW = Math.round(mmChart.getBoundingClientRect().width);
      window.addEventListener("resize", function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          var w = Math.round(mmChart.getBoundingClientRect().width);
          if (Math.abs(w - lastW) < 14) return;
          lastW = w;
          renderChart(currentEp(), false);
          updateStage(machineState.stage);
        }, 140);
      });
    }
  }

  /* ============================================================
     STAGES — stage explorer tabs
     ============================================================ */

  var explorer = document.getElementById("stageExplorer");
  if (explorer) {
    var exTabs = $$(".ex-tab", explorer);
    var exPanels = $$(".ex-panel", explorer);
    var exSegs = $$(".stage-seg", explorer);
    var exMarker = document.getElementById("stageMarker");

    var moveMarker = function (seg) {
      if (!exMarker || !seg || !seg.getPointAtLength) return;
      try {
        var pt = seg.getPointAtLength(seg.getTotalLength() * 0.58);
        exMarker.setAttribute("cx", pt.x.toFixed(1));
        exMarker.setAttribute("cy", pt.y.toFixed(1));
      } catch (e) {}
    };

    var setExStage = function (index, focusTab) {
      index = clamp(index, 0, exTabs.length - 1);
      exTabs.forEach(function (tab, i) {
        var on = i === index;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.setAttribute("tabindex", on ? "0" : "-1");
        if (on && focusTab) tab.focus();
      });
      exPanels.forEach(function (panel) {
        panel.hidden = Number(panel.dataset.stage) !== index;
      });
      exSegs.forEach(function (seg, i) {
        seg.classList.toggle("is-active", i === index);
      });
      moveMarker(exSegs[index]);
    };

    exTabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { setExStage(i, false); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight") next = (i + 1) % exTabs.length;
        else if (e.key === "ArrowLeft") next = (i - 1 + exTabs.length) % exTabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = exTabs.length - 1;
        if (next !== null) { e.preventDefault(); setExStage(next, true); }
      });
    });

    setExStage(0, false);
  }

  /* ============================================================
     EPISODES — sticky chapter index highlighting
     ============================================================ */

  var chapterLinks = $$(".chapter-nav a[data-chapter]");
  if (chapterLinks.length) {
    var chapterSections = chapterLinks.map(function (a) { return document.getElementById(a.dataset.chapter); }).filter(Boolean);
    var chapterTicking = false;

    var paintChapter = function () {
      chapterTicking = false;
      if (!chapterSections.length) return;
      var y = window.pageYOffset || root.scrollTop || 0;
      var offset = window.innerWidth > 1000 ? 112 : 88;
      var line = y + offset;
      var currentId = chapterSections[0].id;
      for (var i = 0; i < chapterSections.length; i++) {
        var top = chapterSections[i].getBoundingClientRect().top + y;
        if (top <= line) currentId = chapterSections[i].id;
      }
      if (y + window.innerHeight >= root.scrollHeight - 4) {
        currentId = chapterSections[chapterSections.length - 1].id;
      }
      chapterLinks.forEach(function (a) {
        var on = a.dataset.chapter === currentId;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    var onChapterScroll = function () {
      if (!chapterTicking) {
        chapterTicking = true;
        window.requestAnimationFrame(paintChapter);
      }
    };
    window.addEventListener("scroll", onChapterScroll, { passive: true });
    window.addEventListener("resize", onChapterScroll);
    window.addEventListener("hashchange", onChapterScroll);
    chapterLinks.forEach(function (a) {
      a.addEventListener("click", function () {
        chapterLinks.forEach(function (b) { b.classList.remove("is-active"); b.removeAttribute("aria-current"); });
        a.classList.add("is-active");
        a.setAttribute("aria-current", "true");
      });
    });
    paintChapter();
    window.setTimeout(paintChapter, 350);
  }

  /* ============================================================
     LAB — the Fragility Lab
     ============================================================ */

  var lab = document.getElementById("labApp");
  if (lab) {
    var labDefaults = { credit: 60, leverage: 55, entrants: 65, exit: 30 };
    var labPresets = {
      southsea: {
        name: "South Sea 1720", credit: 80, leverage: 55, entrants: 75, exit: 35,
        note: "Closest preset: South Sea 1720 — a debt-for-equity swap and lending on its own shares ended with the stock down roughly 88% from its June peak."
      },
      wallstreet: {
        name: "The 1929 crash", credit: 80, leverage: 90, entrants: 70, exit: 20,
        note: "Closest preset: The 1929 crash — more than $8.5bn of brokers’ loans turned margin calls into a stampede, and the Dow fell 89% from its September 1929 peak."
      },
      dotcom: {
        name: "Dot-com 2000", credit: 60, leverage: 35, entrants: 95, exit: 25,
        note: "Closest preset: Dot-com 2000 — a rush of new listings into a narrow exit took the Nasdaq down 78% from its March 2000 peak."
      },
      stayhome: {
        name: "Stay-at-home 2021", credit: 85, leverage: 60, entrants: 90, exit: 30,
        note: "Closest preset: Stay-at-home 2021 — zero rates and a crowd of first-time buyers; the Nasdaq-100 fell 34% from its November 2021 peak."
      }
    };
    var labKeys = ["southsea", "wallstreet", "dotcom", "stayhome"];
    var sliders = {
      credit: document.getElementById("labCredit"),
      leverage: document.getElementById("labLeverage"),
      entrants: document.getElementById("labEntrants"),
      exit: document.getElementById("labExit")
    };
    var outs = {
      credit: document.getElementById("outCredit"),
      leverage: document.getElementById("outLeverage"),
      entrants: document.getElementById("outEntrants"),
      exit: document.getElementById("outExit")
    };
    var chips = $$(".chip[data-preset]", lab);
    var resetBtn = document.getElementById("labReset");
    var labScore = document.getElementById("labScore");
    var labBand = document.getElementById("labBand");
    var labChart = document.getElementById("labChart");
    var labPeakGain = document.getElementById("labPeakGain");
    var labDrop = document.getElementById("labDrop");
    var labEcho = document.getElementById("labEcho");
    var labEchoNote = document.getElementById("labEchoNote");
    var labMeterMark = document.getElementById("labMeterMark");

    function readSliders() {
      return {
        credit: Number(sliders.credit.value),
        leverage: Number(sliders.leverage.value),
        entrants: Number(sliders.entrants.value),
        exit: Number(sliders.exit.value)
      };
    }

    function computeModel(v) {
      var c = v.credit / 100;
      var l = v.leverage / 90;
      var e = v.entrants / 100;
      var x = (v.exit - 5) / 95;
      var score = Math.round(100 * (0.22 * c + 0.35 * l + 0.28 * e + 0.15 * (1 - x)));
      var hype = 0.40 * c + 0.30 * e + 0.30 * l;
      var peak = Math.round(10 + 160 * hype);
      var drop = Math.round(Math.min(82, 8 + 0.74 * score));
      var band = score < 30 ? "Calm" : score < 50 ? "Stretched" : score < 70 ? "Fragile" : "Powder keg";
      var cv = [c, l, e, x];
      var bestId = labKeys[0], bestD = Infinity;
      labKeys.forEach(function (k) {
        var p = labPresets[k];
        var pv = [p.credit / 100, p.leverage / 90, p.entrants / 100, (p.exit - 5) / 95];
        var d = 0;
        for (var i = 0; i < 4; i++) { var diff = cv[i] - pv[i]; d += diff * diff; }
        if (d < bestD - 1e-9) { bestD = d; bestId = k; }
      });
      return { score: score, peak: peak, drop: drop, band: band, nearest: bestId };
    }

    function drawLabChart(m) {
      if (!labChart) return;
      var W = 640, H = 300, L = 12, R = 12, T = 22, B = 34;
      var PW = W - L - R, PH = H - T - B;
      var MAXV = 112;
      function px(t) { return L + (t / 100) * PW; }
      function py(v) { return T + PH * (1 - v / MAXV); }

      var v0 = 100 - 0.72 * m.drop;
      var vBoomStart = v0 + 0.12 * (100 - v0);
      var vBoomEnd = v0 + 0.52 * (100 - v0);
      var vProfitEnd = 100 - 0.28 * m.drop;
      var vTrough = 100 - m.drop;

      var segs = [
        { a: 0, b: 14, f: function (u) { return v0 + (vBoomStart - v0) * (1 - Math.pow(1 - u, 1.7)); } },
        { a: 14, b: 38, f: function (u) { return vBoomStart + (vBoomEnd - vBoomStart) * Math.pow(u, 1.35); } },
        { a: 38, b: 62, f: function (u) { return vBoomEnd + (100 - vBoomEnd) * Math.pow(u, 1.9); } },
        { a: 62, b: 79, f: function (u) { return 100 - (100 - vProfitEnd) * Math.pow(u, 1.65); } },
        { a: 79, b: 100, f: function (u) { return vProfitEnd - (vProfitEnd - vTrough) * Math.pow(u, 0.62); } }
      ];

      var pts = [];
      segs.forEach(function (s) {
        var n = 10;
        for (var i = pts.length ? 1 : 0; i <= n; i++) {
          var u = i / n;
          pts.push({ px: px(s.a + (s.b - s.a) * u), py: py(s.f(u)), v: s.f(u) });
        }
      });

      var lineD = smoothPath(pts);
      var baseY = py(0);
      var areaD = lineD + " L" + pts[pts.length - 1].px.toFixed(1) + " " + baseY.toFixed(1) + " L" + pts[0].px.toFixed(1) + " " + baseY.toFixed(1) + " Z";

      var out = "";
      [28, 56, 84, 112].forEach(function (gv) {
        var yy = py(gv);
        if (yy > T - 3) out += '<line class="lab-grid-line" x1="' + L + '" y1="' + yy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + yy.toFixed(1) + '"/>';
      });
      out += '<line class="lab-grid-line" x1="' + L + '" y1="' + baseY.toFixed(1) + '" x2="' + (W - R) + '" y2="' + baseY.toFixed(1) + '"/>';

      [14, 38, 62, 79].forEach(function (bx) {
        out += '<line class="lab-divider" x1="' + px(bx).toFixed(1) + '" y1="' + T + '" x2="' + px(bx).toFixed(1) + '" y2="' + (H - B) + '"/>';
      });

      var zc = [7, 26, 50, 70.5, 89.5];
      for (var zi = 0; zi < 5; zi++) {
        out += '<text class="lab-zone-num" x="' + px(zc[zi]).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle">0' + (zi + 1) + "</text>";
      }

      out += '<path class="lab-area" d="' + areaD + '"/>';
      out += '<path class="lab-line" d="' + lineD + '"/>';

      var pk = pts[0];
      pts.forEach(function (p) { if (p.v > pk.v) pk = p; });
      var tr = pts[pts.length - 1];

      out += '<circle class="lab-peak-dot" cx="' + pk.px.toFixed(1) + '" cy="' + pk.py.toFixed(1) + '" r="4.6"/>';
      out += '<circle class="lab-trough-dot" cx="' + tr.px.toFixed(1) + '" cy="' + tr.py.toFixed(1) + '" r="4.2"/>';
      out += '<text class="lab-anno" x="' + pk.px.toFixed(1) + '" y="' + Math.max(T - 4, pk.py - 12).toFixed(1) + '" text-anchor="middle">Peak +' + m.peak + "%</text>";
      out += '<text class="lab-anno lab-anno--muted" x="' + (tr.px - 6).toFixed(1) + '" y="' + (tr.py + 19).toFixed(1) + '" text-anchor="end">−' + m.drop + "% from peak</text>";

      labChart.innerHTML = out;
      labChart.setAttribute(
        "aria-label",
        "Illustrative cycle curve under the current settings: a climb of " + m.peak + "% to a peak, then a " + m.drop + "% fall from peak to trough across five zones."
      );
    }

    function paintLab() {
      var v = readSliders();
      var rows = [
        ["credit", sliders.credit, 100],
        ["leverage", sliders.leverage, 90],
        ["entrants", sliders.entrants, 100],
        ["exit", sliders.exit, 100]
      ];
      rows.forEach(function (row) {
        var key = row[0], el = row[1], max = row[2];
        if (!el) return;
        var min = Number(el.min) || 0;
        var pct = ((Number(el.value) - min) / (max - min)) * 100;
        el.style.setProperty("--fill", pct.toFixed(1) + "%");
        if (outs[key]) outs[key].textContent = el.value;
      });

      var m = computeModel(v);
      if (labScore) labScore.textContent = m.score;
      if (labBand) labBand.textContent = m.band;
      if (labPeakGain) labPeakGain.textContent = "+" + m.peak + "%";
      if (labDrop) labDrop.textContent = "−" + m.drop + "%";
      if (labMeterMark) labMeterMark.style.left = m.score + "%";
      if (labEcho) labEcho.textContent = labPresets[m.nearest].name;
      if (labEchoNote) labEchoNote.textContent = labPresets[m.nearest].note;

      chips.forEach(function (chip) {
        var p = labPresets[chip.dataset.preset];
        var exact = !!p && p.credit === v.credit && p.leverage === v.leverage && p.entrants === v.entrants && p.exit === v.exit;
        chip.setAttribute("aria-pressed", exact ? "true" : "false");
      });

      drawLabChart(m);
    }

    function applyLabValues(v) {
      if (sliders.credit) sliders.credit.value = v.credit;
      if (sliders.leverage) sliders.leverage.value = v.leverage;
      if (sliders.entrants) sliders.entrants.value = v.entrants;
      if (sliders.exit) sliders.exit.value = v.exit;
      paintLab();
    }

    Object.keys(sliders).forEach(function (k) {
      if (sliders[k]) sliders[k].addEventListener("input", paintLab);
      if (sliders[k]) sliders[k].addEventListener("change", paintLab);
    });
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var p = labPresets[chip.dataset.preset];
        if (p) applyLabValues(p);
      });
    });
    if (resetBtn) resetBtn.addEventListener("click", function () { applyLabValues(labDefaults); });

    paintLab();
  }

  /* ============================================================
     CONTACT — two-field WhatsApp message builder
     ============================================================ */

  var waForm = document.getElementById("waForm");
  if (waForm) {
    var waName = document.getElementById("waName");
    var waMessage = document.getElementById("waMessage");
    var waNameErr = document.getElementById("waNameErr");
    var waMsgErr = document.getElementById("waMsgErr");
    var waMsgCount = document.getElementById("waMsgCount");
    var waPreview = document.getElementById("waPreview");
    var waSend = document.getElementById("waSend");
    var nameField = document.getElementById("nameField");
    var msgField = document.getElementById("msgField");
    var WA_NUMBER = "919871222693";
    var WA_HELLO = "Hi txiaiw — I’m reading Paper Fortunes and wanted to say hello.";
    var waUrl = function (msg) { return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg); };
    var waTouched = { name: false, message: false };

    var waShowErr = function (which, show) {
      var isName = which === "name";
      var field = isName ? nameField : msgField;
      var input = isName ? waName : waMessage;
      var err = isName ? waNameErr : waMsgErr;
      if (field) field.classList.toggle("is-invalid", !!show);
      if (input) {
        if (show) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      }
      if (err) err.hidden = !show;
    };

    var waValues = function () {
      var name = waName ? waName.value.trim() : "";
      var msg = waMessage ? waMessage.value.trim() : "";
      return { name: name, msg: msg, okName: name.length > 0, okMsg: msg.length > 0 };
    };

    var waSync = function (showErrors) {
      var st = waValues();
      if (waPreview) {
        waPreview.textContent = "Hi txiaiw — " + (st.name || "your name") + ".\n\n" + (st.msg || "Your message will appear here.");
      }
      if (waMsgCount && waMessage) waMsgCount.textContent = waMessage.value.length + " / 600";

      var badName = !st.okName;
      var badMsg = !st.okMsg;
      if (showErrors) {
        waShowErr("name", badName);
        waShowErr("msg", badMsg);
      } else {
        if (waTouched.name) waShowErr("name", badName);
        if (waTouched.message) waShowErr("msg", badMsg);
      }

      if (waSend) {
        if (!badName && !badMsg) {
          waSend.href = waUrl("Hi txiaiw — " + st.name + ".\n\n" + st.msg);
          waSend.classList.remove("is-disabled");
          waSend.removeAttribute("aria-disabled");
        } else {
          waSend.href = waUrl(WA_HELLO);
          waSend.classList.add("is-disabled");
          waSend.setAttribute("aria-disabled", "true");
        }
      }
    };

    var waOpen = function (evt) {
      var st = waValues();
      if (!st.okName || !st.okMsg) {
        if (evt) evt.preventDefault();
        waTouched.name = true;
        waTouched.message = true;
        waSync(true);
        var firstBad = !st.okName ? waName : waMessage;
        if (firstBad) firstBad.focus();
        return false;
      }
      waSync(false);
      return true;
    };

    if (waName) {
      waName.addEventListener("input", function () { waTouched.name = true; waSync(false); });
      waName.addEventListener("blur", function () { waTouched.name = true; waSync(false); });
      waName.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          if (waOpen(null) && waSend) window.open(waSend.href, "_blank", "noopener");
        }
      });
    }
    if (waMessage) {
      waMessage.addEventListener("input", function () { waTouched.message = true; waSync(false); });
      waMessage.addEventListener("blur", function () { waTouched.message = true; waSync(false); });
    }
    if (waSend) {
      waSend.addEventListener("click", function (e) { waOpen(e); });
    }
    waForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (waOpen(null) && waSend) window.open(waSend.href, "_blank", "noopener");
    });

    waSync(false);
  }
})();
