/* MECHANE — theme, mobile Contents drawer, reveal */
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
  window.Mechane = {
    isReduced: isReduced,
    onReduce: function (fn) { onMQ(mqReduce, fn); }
  };

  /* ---------------- theme ---------------- */
  var THEME_KEY = "mechane-theme";
  var themeBtn = $("#themeToggle");
  var themeAuto = $("[data-theme-auto]");
  var themeMeta = $('meta[name="theme-color"]');
  var META_LIGHT = "#495945";
  var META_DARK = "#2B382A";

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
  if (themeAuto) {
    themeAuto.addEventListener("click", function () {
      try { localStorage.removeItem(THEME_KEY); } catch (e) {}
      applyTheme(systemTheme());
      themeAuto.textContent = "Using system theme";
    });
  }
  onMQ(mqDark, function () { if (!savedTheme()) applyTheme(systemTheme()); });

  /* ---------------- mobile Contents drawer ---------------- */
  var cBtn = $("#contentsBtn");
  var cPanel = $("#contentsPanel");
  function setContents(open, restore) {
    if (!cBtn || !cPanel) return;
    if (open) {
      cPanel.hidden = false;
      cBtn.setAttribute("aria-expanded", "true");
      cBtn.setAttribute("aria-label", "Close contents");
    } else {
      cPanel.hidden = true;
      cBtn.setAttribute("aria-expanded", "false");
      cBtn.setAttribute("aria-label", "Open contents");
      if (restore) cBtn.focus();
    }
  }
  if (cBtn && cPanel) {
    cBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setContents(cBtn.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("click", function (e) {
      if (cPanel.hidden) return;
      if (cPanel.contains(e.target) || cBtn.contains(e.target)) return;
      setContents(false);
    });
    $$("a", cPanel).forEach(function (a) {
      a.addEventListener("click", function () { setContents(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !cPanel.hidden) {
        e.preventDefault();
        setContents(false, true);
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1019 && !cPanel.hidden) setContents(false);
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

/* MECHANE — flat tab filters for the plate wall and the fragment atlas */
(function () {
  "use strict";

  function setup(tabsSel, gridSel, statusSel, noun) {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(tabsSel));
    var grid = document.querySelector(gridSel);
    var status = document.querySelector(statusSel);
    if (!tabs.length || !grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll("[data-cat]"));
    var total = cards.length;

    function apply(filter, active) {
      var shown = 0;
      cards.forEach(function (card) {
        var match = filter === "all" || card.getAttribute("data-cat") === filter;
        card.hidden = !match;
        if (match) {
          card.classList.add("in");
          shown++;
        }
      });
      tabs.forEach(function (t) {
        var on = t === active;
        t.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (status) {
        status.textContent = filter === "all"
          ? "Showing all " + total + " " + noun
          : "Showing " + shown + " of " + total + " " + noun;
      }
    }

    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        apply(t.getAttribute("data-filter") || "all", t);
      });
    });

    var initial = tabs.filter(function (t) { return t.getAttribute("aria-pressed") === "true"; })[0] || tabs[0];
    apply(initial.getAttribute("data-filter") || "all", initial);
  }

  setup(".cat-tab[data-filter]", "#catalogGrid", "#catalogCount", "plates");
  setup(".atlas-tab[data-filter]", "#atlasGrid", "#atlasCount", "pieces");
})();

/* MECHANE — The Crank Room: hand-cranked SVG gear trains and a ratio bench */
(function () {
  "use strict";

  var svgHost = document.getElementById("trainSvg");
  var crankSvg = document.getElementById("crankSvg");
  if (!svgHost || !crankSvg) return;

  var $ = function (id) { return document.getElementById(id); };
  var layer = $("trainLayer");
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".train-tab"));
  var panel = $("trainPanel");

  /* ---------- exact train definitions (all ratios relative to b1 = 1 turn/year) ---------- */
  var R64_38 = 64 / 38, R48_24 = 48 / 24, R127_32 = 127 / 32, R53_96 = 53 / 96;
  var R15_53 = 15 / 53, R27_223 = 27 / 223, R57_60 = 57 / 60, R15_60 = 15 / 60;
  var R12_60 = 12 / 60, R188_53 = 188 / 53, R30_54 = 30 / 54, R20_60 = 20 / 60;
  var MET = 5 / 19, SAR = 940 / 4237;
  var M3_OM = R64_38 * R53_96; /* m1 / m2 / m3 share one arbor */

  var TRAINS = {
    moon: {
      tab: "Moon", name: "Moon — the sidereal month",
      blurb: "How do you make one wheel turn 13.37 times for every turn of the year? Three meshes and a 127-tooth prime.",
      ratioText: "254 / 19", ratio: 254 / 19, turnsText: "254 / 19 = 13.368421",
      product: "(64/38) × (48/24) × (127/32)",
      modelText: "27.3216 days", modernText: "27.3217 days (sidereal month)",
      diffText: "−0.0002% · about 5 seconds a month",
      outputName: "e2 & k2 — Moon pointer",
      note: "Crank b1 once and the Moon pointer laps the zodiac 13.37 times: (64/38)(48/24)(127/32) = 254/19 turns. The 127-tooth wheel d2 is the giveaway — you only choose 127 if you want a month that refuses to be simplified. A pin on e5 rides a slot in k2, the 1:1 coupling shown last.",
      foot: "Modelled sidereal month 27.3216 days against the modern 27.3217 days: five seconds a month.",
      stages: [
        { kind: "mesh", a: { label: "b2", n: 64, om: 1 }, b: { label: "c1", n: 38, om: -R64_38 } },
        { kind: "mesh", a: { label: "c2", n: 48, om: -R64_38 }, b: { label: "d1", n: 24, om: R64_38 * R48_24 } },
        { kind: "mesh", a: { label: "d2", n: 127, om: R64_38 * R48_24 }, b: { label: "e2", n: 32, om: -(254 / 19) } },
        { kind: "pinslot", a: { label: "e5", n: 50, om: -(254 / 19) }, b: { label: "k2", n: 50, om: -(254 / 19) } }
      ]
    },
    apsides: {
      tab: "Apsides", name: "Lunar apsides — the slow wobble",
      blurb: "The Moon's orbit is not a circle. This branch turns once in 8.88 years, driving the pin-and-slot that speeds the Moon up and slows it down.",
      ratioText: "477 / 4237", ratio: 477 / 4237, turnsText: "477 / 4237 = 0.112580",
      product: "(64/38) × (53/96) × (27/223)",
      modelText: "8.883 years (3,244.3 days)", modernText: "8.85 years (3,232.4 days)",
      diffText: "+0.37% · the slowest wheel in the box",
      outputName: "e3 — line of apsides",
      note: "From b2 (64) the branch runs through l1/l2 (38/53) and m1/m3 (96/27) to the great 223-tooth wheel e3: (64/38)(53/96)(27/223) = 477/4237 turns per crank turn. On e3 the k1/k2 pin-and-slot pair sits on axes about 1.1 mm apart and adds or subtracts up to 6.53° of lunar anomaly.",
      foot: "8.883 years modelled, 8.85 years modern. The slow wobble is what turns a mean Moon into a real one.",
      stages: [
        { kind: "mesh", a: { label: "l2", n: 53, om: -R64_38 }, b: { label: "m1", n: 96, om: M3_OM } },
        { kind: "mesh", a: { label: "m3", n: 27, om: M3_OM }, b: { label: "e3", n: 223, om: -(477 / 4237) } }
      ]
    },
    metonic: {
      tab: "Metonic", name: "Metonic — 235 months in 19 years",
      blurb: "The calendar wheel: five turns of the spiral, 235 lunar months, and seven extra months to keep the festivals in their seasons.",
      ratioText: "5 / 19", ratio: 5 / 19, turnsText: "5 / 19 = 0.263158",
      product: "(64/38) × (53/96) × (15/53)",
      modelText: "5 turns in 19 cranks = 6,939.69 days", modernText: "235 modern lunations = 6,939.69 days",
      diffText: "within 2 minutes in 19 years",
      outputName: "n1 — Metonic spiral",
      note: "The branch leaves b2 (64) for l1/l2 (38/53) and m1/m2 (96/15), ending at n1 (53): (64/38)(53/96)(15/53) = 5/19 turns per crank turn. After 19 cranks the n1 arbor has made five turns, carrying the spiral pointer through 235 cells — and 19 cranks is 6,939.6 days.",
      foot: "The spiral counts 235 lunar months across five turns; the rear dials on the Cosmos page turn with exactly this ratio.",
      stages: [
        { kind: "mesh", a: { label: "b2", n: 64, om: 1 }, b: { label: "l1", n: 38, om: -R64_38 } },
        { kind: "mesh", a: { label: "l2", n: 53, om: -R64_38 }, b: { label: "m1", n: 96, om: M3_OM } },
        { kind: "mesh", a: { label: "m2", n: 15, om: M3_OM }, b: { label: "n1", n: 53, om: -MET } }
      ]
    },
    games: {
      tab: "Games", name: "Games — the four-year round",
      blurb: "From n1's arbor, a 57-tooth wheel drives the 60-tooth o1: a quarter-turn per year, one crowded Greek summer at a time.",
      ratioText: "1 / 4", ratio: 1 / 4, turnsText: "(5/19) × (57/60) = 0.250000",
      product: "(5/19) × (57/60)",
      modelText: "4.000 years per turn (1,460.99 days)", modernText: "4-year Olympiad cycle",
      diffText: "exact by design",
      outputName: "o1 — Games dial",
      note: "The Games train hangs off the Metonic arbor: n2 (57) drives o1 (60), so the pointer advances a quarter turn per crank turn: (5/19)(57/60) = 1/4. Four sectors: Year 1 Isthmia and Olympia; Year 2 Nemea and Naa; Year 3 Isthmia and Pythia; Year 4 Nemea and Halieia.",
      foot: "Four turns of the crank, four turns of the pointer, four years of games.",
      stages: [
        { kind: "mesh", a: { label: "n2", n: 57, om: -MET }, b: { label: "o1", n: 60, om: 1 / 4 } }
      ]
    },
    callippic: {
      tab: "Callippic", name: "Callippic — 76 years on one dial",
      blurb: "Four Metonic cycles make a Callippic cycle. A 15-tooth wheel starts the reduction; two 60-tooth wheels bring it home in 76 years.",
      ratioText: "1 / 76", ratio: 1 / 76, turnsText: "1 / 76 = 0.013158",
      product: "(5/19) × (15/60) × (12/60)",
      modelText: "1 turn in 76 cranks = 27,758.75 days", modernText: "940 modern lunations = 27,758.75 days",
      diffText: "within 6 minutes in 76 years",
      outputName: "q1 — Callippic dial",
      note: "From n3 (15) the train passes to p1/p2 (60/60) and q1 (60): (5/19)(15/60)(12/60) = 1/76 turn per crank turn. One full turn of the dial takes 76 years, with a one-day correction after the fourth Metonic cycle.",
      foot: "76 cranks, one turn of q1. The Callippic dial sits beside the Games dial on the back face.",
      stages: [
        { kind: "mesh", a: { label: "n3", n: 15, om: -MET }, b: { label: "p1", n: 60, om: (5 / 19) * R15_60 } },
        { kind: "mesh", a: { label: "p2", n: 12, om: (5 / 19) * R15_60 }, b: { label: "q1", n: 60, om: -(1 / 76) } }
      ]
    },
    saros: {
      tab: "Saros", name: "Saros — the eclipse cycle",
      blurb: "223 lunar months bring the Sun, Earth and Moon back into line. Three meshes turn that long count into four turns of a 223-cell spiral.",
      ratioText: "940 / 4237", ratio: 940 / 4237, turnsText: "940 / 4237 = 0.221855",
      product: "(64/38) × (53/96) × (27/223) × (188/53) × (30/54)",
      modelText: "4 turns for 223 months = 6,585.32 days", modernText: "223 modern lunations = 6,585.32 days",
      diffText: "within 2 minutes in 18 years",
      outputName: "g1 — Saros spiral",
      note: "The Saros branch runs from m3 (27) to e3 (223), then e4 (188) to f1 (53), then f2 (30) to g1 (54): (64/38)(53/96)(27/223)(188/53)(30/54) = 940/4237 turns per crank turn. After about 18 cranks, g1 has made four turns and the pointer has counted 223 eclipse cells.",
      foot: "Four turns of g1 track 223 synodic months. Against 223 modern lunations the model is short by about a minute and a half.",
      stages: [
        { kind: "mesh", a: { label: "m3", n: 27, om: M3_OM }, b: { label: "e3", n: 223, om: -M3_OM * R27_223 } },
        { kind: "mesh", a: { label: "e4", n: 188, om: -(477 / 4237) }, b: { label: "f1", n: 53, om: (477 / 4237) * R188_53 } },
        { kind: "mesh", a: { label: "f2", n: 30, om: (477 / 4237) * R188_53 }, b: { label: "g1", n: 54, om: -((477 / 4237) * R188_53 * R30_54) } }
      ]
    },
    exeligmos: {
      tab: "Exeligmos", name: "Exeligmos — the three-Saros correction",
      blurb: "One Saros is not enough to pin down the hour. Two more meshes turn the Saros arbor into a three-sector dial: +0, +8 and +16 hours.",
      ratioText: "235 / 12711", ratio: 235 / 12711, turnsText: "235 / 12711 = 0.018488",
      product: "(940/4237) × (20/60) × (15/60)",
      modelText: "1 turn in about 54.1 cranks = 19,755.96 days", modernText: "669 modern lunations = 19,755.96 days",
      diffText: "within 4 minutes in 54 years",
      outputName: "i1 — Exeligmos dial",
      note: "From g2 (20) the train runs through h1/h2 (60/15) to i1 (60): (940/4237)(20/60)(15/60) = 235/12711 turns per crank turn. Three turns of the Exeligmos dial span 669 synodic months, or three Saros cycles; each sector adds eight hours to the eclipse time.",
      foot: "Sector 0: +0 hours. Sector Η: +8 hours. Sector Ις: +16 hours. A Saros is about eight hours longer than a whole number of days.",
      stages: [
        { kind: "mesh", a: { label: "g2", n: 20, om: -SAR }, b: { label: "h1", n: 60, om: SAR * R20_60 } },
        { kind: "mesh", a: { label: "h2", n: 15, om: SAR * R20_60 }, b: { label: "i1", n: 60, om: -(SAR * R20_60 * (15 / 60)) } }
      ]
    }
  };

  /* ---------- geometry ---------- */
  var PALETTE = [
    ["#495945", "#73976A"], ["#A98A4E", "#5E8B77"], ["#495945", "#DD6523"], ["#73976A", "#A98A4E"], ["#5E8B77", "#495945"]
  ];
  var GAP = 44, CY = 192, VB_W = 980, VB_H = 412;

  function gearD(N, R) {
    var add = Math.max(2.2, R * 0.078), ded = Math.max(2.3, R * 0.086);
    var ro = R + add, rr = R - ded, p = 360 / N;
    var rootHalf = p * 0.31, tipHalf = p * 0.125;
    var d = "";
    for (var i = 0; i < N; i++) {
      var a = i * p;
      var pts = [[rr, a - rootHalf], [ro, a - tipHalf], [ro, a + tipHalf], [rr, a + rootHalf]];
      for (var j = 0; j < pts.length; j++) {
        var ang = pts[j][1] * Math.PI / 180, r = pts[j][0];
        d += (d ? "L" : "M") + (r * Math.sin(ang)).toFixed(1) + " " + (-r * Math.cos(ang)).toFixed(1);
      }
    }
    return d + "Z";
  }

  function wheelBody(N, R, fill) {
    var ri = R * 0.77, sw = 1.8, spokeW = Math.max(3.2, R * 0.135);
    var spokeCount = R > 55 ? 4 : R > 30 ? 3 : 2;
    var s = '<path d="' + gearD(N, R) + '" fill="' + fill + '" stroke="#17201A" stroke-width="' + sw + '" stroke-linejoin="round"/>';
    s += '<circle r="' + ri.toFixed(1) + '" fill="#FFFFFF" stroke="#17201A" stroke-width="1.3"/>';
    for (var i = 0; i < spokeCount; i++) {
      var a = (180 / spokeCount) * i;
      var rad = a * Math.PI / 180;
      var x = (ri * Math.sin(rad)).toFixed(1), y = (-ri * Math.cos(rad)).toFixed(1);
      s += '<line x1="' + x + '" y1="' + y + '" x2="' + (-x) + '" y2="' + (-y) + '" stroke="' + fill + '" stroke-width="' + spokeW.toFixed(1) + '"/>';
    }
    s += '<circle r="' + (R * 0.23).toFixed(1) + '" fill="' + fill + '" stroke="#17201A" stroke-width="1.5"/>';
    s += '<circle r="' + Math.max(2.4, R * 0.07).toFixed(1) + '" fill="#FFFFFF" stroke="#17201A" stroke-width="1"/>';
    return s;
  }

  function escapeXml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* ---------- state ---------- */
  var activeId = "moon";
  var crankDeg = 0;
  var stageMeta = [];
  var playing = false, rafId = null, lastTs = 0;
  var dragging = false, dragOffset = 0;
  var section = document.getElementById("crank");
  var playBtn = $("crankPlay"), resetBtn = $("crankReset"), minusBtn = $("crankMinus"), plusBtn = $("crankPlus");
  var rotor = null;

  function reduced() { return !!(window.Mechane && window.Mechane.isReduced && window.Mechane.isReduced()); }

  /* ---------- draw a train ---------- */
  function renderTrain(t) {
    var stages = t.stages;
    stageMeta = [];
    var maxN = 2, sumCoef = 0;
    stages.forEach(function (st) {
      maxN = Math.max(maxN, st.a.n, st.b.n);
      sumCoef += st.kind === "pinslot" ? 1.12 * st.a.n : (st.a.n + st.b.n);
    });
    var gaps = GAP * (stages.length - 1);
    var m = Math.min(2.8, 262 / maxN, (900 - gaps) / sumCoef);
    var totalW = m * sumCoef + gaps;
    var x = (VB_W - totalW) / 2;
    var parts = [];

    parts.push('<line x1="24" y1="' + CY + '" x2="956" y2="' + CY + '" stroke="#E2DED3" stroke-width="1.5" stroke-dasharray="2 6"/>');
    parts.push('<text x="24" y="21" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700" letter-spacing="1.2" fill="#B24A0E">CRANK → b1 · 1 TURN = 1 YEAR</text>');
    parts.push('<text x="956" y="21" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700" letter-spacing="1.2" fill="#4B5947">RECONSTRUCTED TRAIN · FREETH ET AL. 2021</text>');

    stages.forEach(function (st, i) {
      var cols = PALETTE[i % PALETTE.length];
      var fillA = cols[0], fillB = cols[1];
      var stageStart = x;
      var cxA, cxB, Ra, Rb, width, lblTopX, lblBotX, topY, botY, eq;

      if (st.kind === "mesh") {
        Ra = st.a.n * m / 2; Rb = st.b.n * m / 2;
        cxA = x + Ra; cxB = cxA + Ra + Rb;
        width = 2 * (Ra + Rb);
        var pA = 360 / st.a.n, pB = 360 / st.b.n;
        var rotA0 = 90 - Math.round(90 / pA) * pA;
        var rotB0 = 270 + pB / 2 - Math.round((270 + pB / 2) / pB) * pB;
        parts.push('<g id="w-' + i + '-a" transform="translate(' + cxA.toFixed(1) + ' ' + CY + ') rotate(' + rotA0.toFixed(2) + ')">' + wheelBody(st.a.n, Ra, fillA) + '</g>');
        parts.push('<g id="w-' + i + '-b" transform="translate(' + cxB.toFixed(1) + ' ' + CY + ') rotate(' + rotB0.toFixed(2) + ')">' + wheelBody(st.b.n, Rb, fillB) + '</g>');
        lblTopX = cxA; lblBotX = cxB;
        topY = CY - Ra - 14; botY = CY + Rb + 27;
        eq = st.a.n + " / " + st.b.n;
        stageMeta.push({ kind: "mesh", i: i, cxA: cxA, cxB: cxB, cy: CY, omA: st.a.om, omB: st.b.om, rotA0: rotA0, rotB0: rotB0 });
      } else {
        Ra = st.a.n * m / 2; Rb = st.b.n * m / 2;
        var off = Ra * 0.24, ecc = Ra * 0.55;
        cxA = x + Ra; cxB = cxA + off;
        width = 2 * Ra + off;
        parts.push('<g id="w-' + i + '-a" transform="translate(' + cxA.toFixed(1) + ' ' + CY + ')">' + wheelBody(st.a.n, Ra, fillA) + '</g>');
        parts.push('<g id="w-' + i + '-b" opacity="0.8" transform="translate(' + cxB.toFixed(1) + ' ' + CY + ')">' + wheelBody(st.b.n, Rb, fillB) +
          '<line x1="0" y1="' + (-Rb * 0.86).toFixed(1) + '" x2="0" y2="' + (Rb * 0.86).toFixed(1) + '" stroke="#17201A" stroke-width="10"/>' +
          '<line x1="0" y1="' + (-Rb * 0.86).toFixed(1) + '" x2="0" y2="' + (Rb * 0.86).toFixed(1) + '" stroke="#F2EFE9" stroke-width="3.5"/></g>');
        parts.push('<circle id="pin-' + i + '" cx="' + cxA.toFixed(1) + '" cy="' + (CY - ecc).toFixed(1) + '" r="' + Math.max(6.5, Ra * 0.14).toFixed(1) + '" fill="#DD6523" stroke="#17201A" stroke-width="2"/>');
        lblTopX = (cxA + cxB) / 2; lblBotX = (cxA + cxB) / 2;
        topY = CY - Math.max(Ra, Rb) - 14; botY = CY + Math.max(Ra, Rb) + 27;
        eq = st.a.label + " ⊕ " + st.b.label + " · 1:1";
        stageMeta.push({ kind: "pinslot", i: i, cxA: cxA, cxB: cxB, cy: CY, omA: st.a.om, off: off, ecc: ecc });
      }

      parts.push('<text x="' + lblTopX.toFixed(1) + '" y="' + topY.toFixed(1) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="#17201A">' + escapeXml(st.a.label + " · " + st.a.n) + '</text>');
      parts.push('<text x="' + lblBotX.toFixed(1) + '" y="' + botY.toFixed(1) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="#17201A">' + escapeXml(st.b.label + " · " + st.b.n) + '</text>');
      parts.push('<text x="' + ((stageStart + width / 2)).toFixed(1) + '" y="386" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" letter-spacing=".6" fill="#4B5947">' + escapeXml(eq) + '</text>');

      x += width + GAP;
    });

    /* stage arrows in the gaps between consecutive stages */
    var stageWidths = [];
    stages.forEach(function (st, idx) {
      var w;
      if (st.kind === "mesh") {
        var Ra2 = st.a.n * m / 2, Rb2 = st.b.n * m / 2;
        w = 2 * (Ra2 + Rb2);
      } else {
        var R2 = st.a.n * m / 2;
        w = 2 * R2 + R2 * 0.24;
      }
      stageWidths.push(w);
    });
    var xx = (VB_W - totalW) / 2;
    for (var k = 0; k < stages.length; k++) {
      var wK = stageWidths[k];
      if (k < stages.length - 1) {
        parts.push('<text x="' + (xx + wK + GAP / 2).toFixed(1) + '" y="' + (CY + 6) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700" fill="#DD6523">→</text>');
      }
      xx += wK + GAP;
    }

    layer.innerHTML = parts.join("");
    /* refresh meta elements */
    stageMeta.forEach(function (sm) {
      sm.aEl = document.getElementById("w-" + sm.i + "-a");
      sm.bEl = document.getElementById("w-" + sm.i + "-b");
      if (sm.kind === "pinslot") sm.pinEl = document.getElementById("pin-" + sm.i);
    });

    $("trainSvgTitle").textContent = t.name + " — gear train";
    $("trainSvgDesc").textContent = "A reconstructed chain of meshing bronze gear wheels for the " + t.name + " train: " + stages.map(function (st) {
      return st.a.label + " with " + st.a.n + " teeth paired with " + st.b.label + " with " + st.b.n + " teeth";
    }).join("; ") + ". Crank b1 to turn every wheel.";
  }

  /* ---------- update every wheel for the current crank angle ---------- */
  function applyTrainAngles() {
    stageMeta.forEach(function (s) {
      if (s.kind === "mesh") {
        s.aEl.setAttribute("transform", "translate(" + s.cxA.toFixed(1) + " " + s.cy + ") rotate(" + (s.rotA0 + crankDeg * s.omA).toFixed(2) + ")");
        s.bEl.setAttribute("transform", "translate(" + s.cxB.toFixed(1) + " " + s.cy + ") rotate(" + (s.rotB0 + crankDeg * s.omB).toFixed(2) + ")");
      } else {
        var phi = crankDeg * s.omA;
        var rad = phi * Math.PI / 180;
        var dx = -s.off + s.ecc * Math.sin(rad);
        var dy = -s.ecc * Math.cos(rad);
        var psi = Math.atan2(dx, -dy) * 180 / Math.PI;
        s.aEl.setAttribute("transform", "translate(" + s.cxA.toFixed(1) + " " + s.cy + ") rotate(" + phi.toFixed(2) + ")");
        s.bEl.setAttribute("transform", "translate(" + s.cxB.toFixed(1) + " " + s.cy + ") rotate(" + psi.toFixed(2) + ")");
        s.pinEl.setAttribute("cx", (s.cxA + s.ecc * Math.sin(rad)).toFixed(1));
        s.pinEl.setAttribute("cy", (s.cy - s.ecc * Math.cos(rad)).toFixed(1));
      }
    });
  }

  /* ---------- crank wheel ---------- */
  function buildCrank() {
    var N = 48, R = 58, cx = 90, cy = 90;
    var rotorInner = wheelBody(N, R, "#495945");
    rotorInner += '<line x1="0" y1="0" x2="0" y2="-48" stroke="#17201A" stroke-width="13" stroke-linecap="butt"/>';
    rotorInner += '<line x1="0" y1="0" x2="0" y2="-48" stroke="#F2EFE9" stroke-width="5.5" stroke-linecap="butt"/>';
    rotorInner += '<circle cx="0" cy="-54" r="21" fill="#DD6523" stroke="#17201A" stroke-width="2.6"/>';
    rotorInner += '<circle cx="0" cy="-54" r="8" fill="#F2EFE9" stroke="#17201A" stroke-width="2"/>';
    rotorInner += '<circle cx="0" cy="-54" r="2.2" fill="#17201A"/>';
    crankSvg.innerHTML = '<title>Crank handle, wheel a1 with 48 teeth</title>' +
      '<circle cx="90" cy="90" r="85" fill="#F8F7F5" stroke="#1B241B" stroke-width="2"/>' +
      '<circle cx="90" cy="90" r="52" fill="none" stroke="#C9C4B8" stroke-width="1.3" stroke-dasharray="3 5"/>' +
      '<g id="crankRotor" transform="rotate(0 90 90)"><g transform="translate(90 90)">' + rotorInner + '</g></g>' +
      '<circle cx="90" cy="90" r="15" fill="#A98A4E" stroke="#17201A" stroke-width="2"/><circle cx="90" cy="90" r="4.5" fill="#17201A"/>';
    rotor = document.getElementById("crankRotor");
  }

  function normDeg() { return ((crankDeg % 360) + 360) % 360; }
  function roundDeg(d) { return Math.round(d * 100) / 100; }

  function updateCrank() {
    var t = TRAINS[activeId];
    var turns = crankDeg / 360;
    var nd = normDeg();
    if (rotor) rotor.setAttribute("transform", "rotate(" + nd.toFixed(2) + " 90 90)");
    crankSvg.setAttribute("aria-valuenow", String(Math.round(nd)));
    crankSvg.setAttribute("aria-valuetext", Math.round(nd) + " degrees; " + turns.toFixed(2) + " turns of b1");
    $("crankOut").textContent = Math.round(nd) + "°";
    $("crankTurns").textContent = turns.toFixed(2) + " turns of b1";
    $("outputTurns").textContent = (turns * t.ratio).toFixed(3) + " revs";
    applyTrainAngles();
  }

  /* ---------- play / pause ---------- */
  function syncPlayLabel() {
    if (!playBtn) return;
    playBtn.textContent = playing ? "Pause" : "Play";
    playBtn.setAttribute("aria-pressed", playing ? "true" : "false");
  }
  function stopPlay() {
    playing = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    syncPlayLabel();
  }
  function applyReduceState() {
    if (!playBtn) return;
    if (reduced()) {
      stopPlay();
      playBtn.disabled = true;
      playBtn.title = "Autoplay is off while reduced motion is requested — use −30° and +30°.";
    } else {
      playBtn.disabled = false;
      playBtn.removeAttribute("title");
    }
  }
  function frame(ts) {
    if (!playing) return;
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.08, (ts - lastTs) / 1000);
    lastTs = ts;
    crankDeg += 30 * dt;
    updateCrank();
    rafId = requestAnimationFrame(frame);
  }
  function startPlay() {
    if (playing || reduced()) return;
    playing = true; lastTs = 0;
    syncPlayLabel();
    rafId = requestAnimationFrame(frame);
  }

  /* ---------- switch trains ---------- */
  function setTrain(id, focusTab) {
    if (!TRAINS[id]) return;
    stopPlay();
    activeId = id;
    crankDeg = 0;
    var t = TRAINS[id];
    tabs.forEach(function (tab) {
      var on = tab.getAttribute("data-train") === id;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.setAttribute("tabindex", on ? "0" : "-1");
      if (on && focusTab) tab.focus();
    });
    if (panel) panel.setAttribute("aria-labelledby", "tab-" + id);
    $("trainName").textContent = t.name;
    $("trainBlurb").textContent = t.blurb;
    $("trainRatio").textContent = t.ratioText;
    $("trainNote").textContent = t.note;
    $("benchProduct").textContent = t.product;
    $("benchTurns").textContent = t.turnsText;
    $("benchModel").textContent = t.modelText;
    $("benchModern").textContent = t.modernText;
    $("benchDiff").textContent = t.diffText;
    $("benchFoot").textContent = t.foot;
    $("outputName").textContent = t.outputName;
    renderTrain(t);
    updateCrank();
  }

  /* ---------- events ---------- */
  tabs.forEach(function (tab, idx) {
    tab.addEventListener("click", function () { setTrain(tab.getAttribute("data-train")); });
    tab.addEventListener("keydown", function (e) {
      var next = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (idx + 1) % tabs.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabs.length - 1;
      if (next < 0) return;
      e.preventDefault();
      setTrain(tabs[next].getAttribute("data-train"), true);
    });
  });

  if (minusBtn) minusBtn.addEventListener("click", function () { stopPlay(); crankDeg -= 30; updateCrank(); });
  if (plusBtn) plusBtn.addEventListener("click", function () { stopPlay(); crankDeg += 30; updateCrank(); });
  if (playBtn) playBtn.addEventListener("click", function () { if (playing) stopPlay(); else startPlay(); });
  if (resetBtn) resetBtn.addEventListener("click", function () { stopPlay(); crankDeg = 0; updateCrank(); });

  crankSvg.addEventListener("keydown", function (e) {
    var step = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") step = 15;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") step = -15;
    else if (e.key === "PageUp") step = 90;
    else if (e.key === "PageDown") step = -90;
    else if (e.key === "Home") { e.preventDefault(); stopPlay(); crankDeg = 0; updateCrank(); return; }
    if (step === null) return;
    e.preventDefault();
    stopPlay();
    crankDeg += step;
    updateCrank();
  });

  function angleAt(e) {
    var r = crankSvg.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return Math.atan2(e.clientX - cx, -(e.clientY - cy)) * 180 / Math.PI;
  }
  crankSvg.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    stopPlay();
    dragging = true;
    dragOffset = crankDeg - angleAt(e);
    crankSvg.classList.add("dragging");
    try { crankSvg.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  crankSvg.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var next = angleAt(e) + dragOffset;
    while (next - crankDeg > 180) next -= 360;
    while (next - crankDeg < -180) next += 360;
    crankDeg = next;
    updateCrank();
    e.preventDefault();
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    crankSvg.classList.remove("dragging");
    try { crankSvg.releasePointerCapture(e.pointerId); } catch (err) {}
  }
  crankSvg.addEventListener("pointerup", endDrag);
  crankSvg.addEventListener("pointercancel", endDrag);
  crankSvg.addEventListener("lostpointercapture", function () { dragging = false; crankSvg.classList.remove("dragging"); });

  if (window.Mechane && window.Mechane.onReduce) {
    window.Mechane.onReduce(function () { applyReduceState(); });
  }

  /* pause the animation whenever the Crank Room leaves the viewport */
  if ("IntersectionObserver" in window && section) {
    var vis = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting && playing) stopPlay();
      });
    }, { threshold: 0.04 });
    vis.observe(section);
  }

  buildCrank();
  applyReduceState();
  setTrain("moon");
})();

/* MECHANE — Cosmos: turn the sky on the front Cosmos dial and the five rear dials */
(function () {
  "use strict";

  var front = document.getElementById("skyFront");
  var rangeA = document.getElementById("skyRange");
  if (!front || !rangeA) return;

  var NS = "http://www.w3.org/2000/svg";
  function $(id) { return document.getElementById(id); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function mod(a, n) { return ((a % n) + n) % n; }

  /* ---------- constants: all cycles derive from one crank turn = one year ---------- */
  var YEAR = 365.2467;                         /* days in one turn of b1 */
  var SYN = 29.530588;                         /* modern mean synodic month, days */
  var D_MET = 19 * YEAR;                       /* 5 turns of n1 / Metonic spiral: 6,939.69 d */
  var D_GAMES = 4 * YEAR;                      /* 1 turn of o1: 1,460.99 d */
  var D_SAR = (4 * YEAR) / (940 / 4237);       /* 4 turns of g1, 223 months: 6,585.32 d */
  var D_CAL = 76 * YEAR;                       /* 1 turn of q1: 27,758.75 d */
  var D_EXE = YEAR / (235 / 12711);            /* 1 turn of i1, 3 Saros: 19,755.96 d */
  var MAX = Math.round(D_CAL * 100) / 100;

  var R = 294, CX = 320, CY = 320;
  var LEN_SUN = R * 0.96, LEN_MOON = R * 0.925, BALL_R = R * 0.056;
  var MET = { cx: 232, cy: 208, rIn: 28, rOut: 150, turns: 5 };
  var SAR = { cx: 232, cy: 512, rIn: 20, rOut: 108, turns: 4 };

  var ZOD_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  var ZOD_GLYPHS = ["\u2648", "\u2649", "\u264A", "\u264B", "\u264C", "\u264D", "\u264E", "\u264F", "\u2650", "\u2651", "\u2652", "\u2653"];
  var EGYPT = ["Thoth", "Phaophi", "Athyr", "Choiak", "Tybi", "Mechir", "Phamenoth", "Pharmouthi", "Pachon", "Payni", "Epiphi", "Mesore"];

  /* Metonic spiral: 235 cells = 19 years x 12 months + 7 intercalary Machaneus months (years 3,5,8,11,14,16,19) */
  var MONTH_SEQ = ["Phoinikaios", "Kraneios", "Lanotropios", "Machaneus", "Dodekateus", "Eukleios", "Artemisios", "Psydreus", "Gameilios", "Agrianios", "Panamos", "Apellaios"];
  var INTERCALARY = { 3: 1, 5: 1, 8: 1, 11: 1, 14: 1, 16: 1, 19: 1 };
  var metMonths = [];
  (function () {
    for (var y = 1; y <= 19; y++) {
      for (var m = 0; m < 12; m++) {
        metMonths.push({ name: MONTH_SEQ[m], year: y, inter: false });
        if (m === 3 && INTERCALARY[y]) metMonths.push({ name: "Machaneus", year: y, inter: true });
      }
    }
  })();

  /* modelled sample of eclipse glyphs on the Saros spiral (same positions as the engraved plates) */
  var SAR_MARKS = { 34: "\u03A3", 71: "\u0397", 118: "\u0397", 147: "\u03A3", 196: "\u03A3" };

  var GAMES = [
    { name: "Isthmia + Olympia", note: "Isthmian games at Corinth and the Olympics at Olympia." },
    { name: "Nemea + Naa", note: "Nemean games at Nemea and the Naia at Dodona." },
    { name: "Isthmia + Pythia", note: "Isthmian games at Corinth and the Pythian games at Delphi." },
    { name: "Nemea + Halieia", note: "Nemean games at Nemea and the Halieia on Rhodes." }
  ];
  var EXE = [
    { label: "0", add: "+0 hours", note: "Base Saros: this eclipse falls in the first third of the day." },
    { label: "\u0397", add: "+8 hours", note: "One Saros on, the eclipse falls about 8 hours later in the day." },
    { label: "\u0399\u03C2", add: "+16 hours", note: "Two Saros on, about 16 hours later; after three the hour comes round again." }
  ];

  /* ---------- DOM: front dial ---------- */
  var sunPtr = front.querySelector("#frontSun .ptr");
  var moonPtr = front.querySelector("#frontMoon .ptr");
  var phaseBall = front.querySelector("#frontMoon .phaseBall");
  var phasePath = phaseBall ? phaseBall.querySelector("path") : null;

  /* ---------- DOM: rear dial ---------- */
  var metPtr = $("metonicPtr"), metPtrHi = $("metonicPtrHi"), metDot = $("metonicDot");
  var sarPtr = $("sarosPtr"), sarPtrHi = $("sarosPtrHi"), sarDot = $("sarosDot");
  var gamesPtr = $("gamesPtr"), callPtr = $("callippicPtr"), exePtr = $("exeligmosPtr");

  /* ---------- DOM: controls + readouts ---------- */
  var rangeB = $("skyRangeRear");
  var outDays = $("skyDays"), outYears = $("skyYears");
  var outDaysR = $("skyRearDays"), outYearsR = $("skyRearYears");
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-days]"));

  var ro = {
    sunSign: $("roSunSign"), sunSub: $("roSunSub"),
    moonSign: $("roMoonSign"), moonSub: $("roMoonSub"),
    phase: $("roPhase"), phaseSub: $("roPhaseSub"),
    cal: $("roCal"), calSub: $("roCalSub"),
    metVal: $("metVal"), metSub: $("metSub"), metBar: $("metBar"),
    sarVal: $("sarVal"), sarSub: $("sarSub"), sarBar: $("sarBar"),
    gamesVal: $("gamesVal"), gamesSub: $("gamesSub"), gamesBar: $("gamesBar"),
    callVal: $("callVal"), callSub: $("callSub"), callBar: $("callBar"),
    exeVal: $("exeVal"), exeSub: $("exeSub"), exeBar: $("exeBar")
  };

  function setText(el, html) { if (el) el.innerHTML = html; }
  function fmtDays(v) { return v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function spiralPoint(cx, cy, rIn, rOut, turns, p) {
    var a = (-90 + p * turns * 360) * Math.PI / 180;
    var r = rIn + (rOut - rIn) * p;
    return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  }
  function zodiac(lon) {
    var n = mod(lon, 360);
    var idx = Math.floor(n / 30) % 12;
    return { idx: idx, name: ZOD_NAMES[idx], glyph: ZOD_GLYPHS[idx], deg: n - idx * 30 };
  }
  function phaseName(e) {
    if (e < 8 || e >= 352) return "New moon";
    if (e < 82) return "Waxing crescent";
    if (e < 98) return "First quarter";
    if (e < 172) return "Waxing gibbous";
    if (e < 188) return "Full moon";
    if (e < 262) return "Waning gibbous";
    if (e < 278) return "Last quarter";
    return "Waning crescent";
  }
  function setBar(el, frac) { if (el) el.style.width = (clamp(frac, 0, 1) * 100).toFixed(1) + "%"; }

  /* ---------- draw the front dial for a given day count ---------- */
  function drawFront(days) {
    var sunLon = mod(51 + 360 * days / YEAR, 360);
    var moonLon = mod(sunLon + 180 + 360 * days / SYN, 360);
    var elong = mod(moonLon - sunLon, 360);

    if (sunPtr) sunPtr.setAttribute("transform", "translate(" + CX + " " + CY + ") rotate(" + sunLon.toFixed(2) + ")");
    if (moonPtr) moonPtr.setAttribute("transform", "translate(" + CX + " " + CY + ") rotate(" + moonLon.toFixed(2) + ")");

    /* phase disc: dark path over the paper ball; bright limb faces the Sun's disc on the dial */
    if (phasePath) {
      var sRad = sunLon * Math.PI / 180, mRad = moonLon * Math.PI / 180;
      var sx = CX + LEN_SUN * Math.sin(sRad), sy = CY - LEN_SUN * Math.cos(sRad);
      var mx = CX + LEN_MOON * Math.sin(mRad), my = CY - LEN_MOON * Math.cos(mRad);
      var dx = sx - mx, dy = sy - my;
      var thetaD = (dx * dx + dy * dy < 1e-6) ? (moonLon + 180) : Math.atan2(dy, dx) * 180 / Math.PI;
      var localRot = thetaD - moonLon;
      var c = Math.cos(elong * Math.PI / 180);
      var rx = BALL_R * Math.abs(c);
      var sweep = (elong > 90 && elong < 270) ? 1 : 0;
      var rS = BALL_R.toFixed(2), rxS = rx.toFixed(2);
      phasePath.setAttribute("d",
        "M0," + (-BALL_R).toFixed(2) + " A" + rS + "," + rS + " 0 0 0 0," + BALL_R.toFixed(2) +
        " A" + rxS + "," + rS + " 0 0 " + sweep + " 0," + (-BALL_R).toFixed(2) + " Z");
      phasePath.setAttribute("transform", "rotate(" + localRot.toFixed(1) + ")");
    }

    /* readouts */
    var zs = zodiac(sunLon), zm = zodiac(moonLon);
    setText(ro.sunSign, '<span class="zglyph" aria-hidden="true">' + zs.glyph + "</span>" + zs.name + " " + zs.deg.toFixed(1) + "\u00B0");
    setText(ro.sunSub, "Ecliptic longitude " + sunLon.toFixed(1) + "\u00B0 \u00B7 one turn a year");
    setText(ro.moonSign, '<span class="zglyph" aria-hidden="true">' + zm.glyph + "</span>" + zm.name + " " + zm.deg.toFixed(1) + "\u00B0");
    setText(ro.moonSub, "Ecliptic longitude " + moonLon.toFixed(1) + "\u00B0 \u00B7 " + elong.toFixed(1) + "\u00B0 from the Sun");

    var lit = (1 - Math.cos(elong * Math.PI / 180)) / 2;
    var age = elong / 360 * SYN;
    setText(ro.phase, phaseName(elong));
    setText(ro.phaseSub, Math.round(lit * 100) + "% illuminated \u00B7 " + age.toFixed(1) + " days into a 29.53-day lunation");

    var doy = Math.floor(mod(days, 365));
    var calName;
    if (doy < 360) calName = EGYPT[Math.floor(doy / 30)] + " " + (doy % 30 + 1);
    else calName = "Epagomenal " + (doy - 359);
    setText(ro.cal, calName);
    setText(ro.calSub, "Modelled 365-day wandering year \u00B7 day " + (doy + 1) + " of 365 \u00B7 12 months of 30 days + 5");
  }

  /* ---------- draw the five rear dials ---------- */
  function drawRear(days) {
    /* Metonic */
    var fM = mod(days, D_MET) / D_MET;
    var cf = fM * 235;
    var cell = Math.min(235, Math.floor(cf) + 1);
    var turn = Math.min(5, Math.floor(cf / 47) + 1);
    var month = metMonths[cell - 1];
    var mp = spiralPoint(MET.cx, MET.cy, MET.rIn, MET.rOut, MET.turns, fM);
    [[metPtr, mp], [metPtrHi, mp]].forEach(function (pair) {
      if (pair[0]) { pair[0].setAttribute("x2", mp[0].toFixed(2)); pair[0].setAttribute("y2", mp[1].toFixed(2)); }
    });
    if (metDot) { metDot.setAttribute("cx", mp[0].toFixed(2)); metDot.setAttribute("cy", mp[1].toFixed(2)); }
    setText(ro.metVal, "Turn " + turn + " \u00B7 cell " + cell);
    setText(ro.metSub, "Month " + cell + " of 235 \u00B7 " + month.name + (month.inter ? " (intercalary)" : "") + " \u00B7 year " + month.year + " of 19");
    setBar(ro.metBar, fM);

    /* Saros */
    var fS = mod(days, D_SAR) / D_SAR;
    var mf = fS * 223;
    var sCell = Math.min(223, Math.floor(mf) + 1);
    var sTurn = Math.min(4, Math.floor(mf / (223 / 4)) + 1);
    var sp = spiralPoint(SAR.cx, SAR.cy, SAR.rIn, SAR.rOut, SAR.turns, fS);
    [[sarPtr, sp], [sarPtrHi, sp]].forEach(function (pair) {
      if (pair[0]) { pair[0].setAttribute("x2", sp[0].toFixed(2)); pair[0].setAttribute("y2", sp[1].toFixed(2)); }
    });
    if (sarDot) { sarDot.setAttribute("cx", sp[0].toFixed(2)); sarDot.setAttribute("cy", sp[1].toFixed(2)); }
    var glyph = SAR_MARKS[sCell];
    setText(ro.sarVal, "Turn " + sTurn + " \u00B7 cell " + sCell);
    setText(ro.sarSub, glyph
      ? "Eclipse glyph " + glyph + " (" + (glyph === "\u0397" ? "Sun" : "Moon") + ") \u00B7 modelled sample of the spiral"
      : "No glyph in this cell \u00B7 the engraved spiral carries eclipse marks in some cells only");
    setBar(ro.sarBar, fS);

    /* Games */
    var fG = mod(days, D_GAMES) / D_GAMES;
    var gK = Math.min(3, Math.floor(fG * 4));
    if (gamesPtr) gamesPtr.setAttribute("transform", "rotate(" + (45 + fG * 360).toFixed(2) + " " + 512 + " " + 124 + ")");
    setText(ro.gamesVal, "Year " + (gK + 1) + " of 4 \u00B7 " + GAMES[gK].name);
    setText(ro.gamesSub, GAMES[gK].note + " A quarter turn of the pointer each year.");
    setBar(ro.gamesBar, fG);

    /* Callippic */
    var fC = mod(days, D_CAL) / D_CAL;
    var cQ = Math.min(3, Math.floor(fC * 4));
    if (callPtr) callPtr.setAttribute("transform", "rotate(" + (30 + fC * 360).toFixed(2) + " " + 512 + " " + 248 + ")");
    setText(ro.callVal, "Quadrant " + (cQ + 1) + " of 4 \u00B7 year " + (fC * 76).toFixed(1) + " of 76");
    setText(ro.callSub, "Four Metonic cycles make one Callippic cycle of 76 years; the dial deducts a day after the fourth.");
    setBar(ro.callBar, fC);

    /* Exeligmos */
    var fE = mod(days, D_EXE) / D_EXE;
    var eS = Math.min(2, Math.floor(fE * 3));
    if (exePtr) exePtr.setAttribute("transform", "rotate(" + (40 + fE * 360).toFixed(2) + " " + 512 + " " + 512 + ")");
    setText(ro.exeVal, "Sector " + EXE[eS].label + " \u00B7 " + EXE[eS].add);
    setText(ro.exeSub, EXE[eS].note + " Three turns of the dial span 669 months.");
    setBar(ro.exeBar, fE);
  }

  /* ---------- single source of truth: days from the epoch ---------- */
  var days = 0;
  function setDays(next) {
    var d = clamp(Math.round(next * 100) / 100, 0, MAX);
    days = d;
    [rangeA, rangeB].forEach(function (r) {
      if (r && Math.abs(parseFloat(r.value) - d) > 0.0001) r.value = d;
    });
    var ds = fmtDays(d), ys = (d / YEAR).toFixed(2);
    if (outDays) outDays.textContent = ds;
    if (outYears) outYears.textContent = ys;
    if (outDaysR) outDaysR.textContent = ds;
    if (outYearsR) outYearsR.textContent = ys;
    chips.forEach(function (chip) {
      var pd = parseFloat(chip.getAttribute("data-days"));
      chip.setAttribute("aria-pressed", Math.abs(pd - d) < 0.02 ? "true" : "false");
    });
    drawFront(d);
    drawRear(d);
  }

  /* ---------- events ---------- */
  [rangeA, rangeB].forEach(function (r) {
    if (!r) return;
    r.setAttribute("max", String(MAX));
    r.addEventListener("input", function () { setDays(parseFloat(r.value)); });
    r.addEventListener("keydown", function (e) {
      var cur = parseFloat(r.value), step = null;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") step = e.shiftKey ? 10 : 1;
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") step = e.shiftKey ? -10 : -1;
      else if (e.key === "PageUp") step = YEAR;
      else if (e.key === "PageDown") step = -YEAR;
      else if (e.key === "Home") step = -1e9;
      else if (e.key === "End") step = 1e9;
      if (step === null) return;
      e.preventDefault();
      setDays(cur + step);
    });
  });

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      setDays(parseFloat(chip.getAttribute("data-days")));
    });
  });

  setDays(0);
})();

/* MECHANE — contact form: validate, build a prefilled WhatsApp message, open in a new tab */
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
    return "Hi txiaiw — " + n + " here.\n\n" + m + "\n\nTopic: " + KINDS[chosenKind()] + " · sent from MECHANE";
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
        status.textContent = "Almost there — check the highlighted fields.";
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
      status.textContent = "Opening WhatsApp in a new tab with your note ready — press send there. If nothing opened, use the link below.";
    }
  });
})();
