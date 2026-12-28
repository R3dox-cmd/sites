/* ============================================================
   LAUNCH WINDOW — interactions
   Theme · system menu · scroll signal · Player's Poll ·
   machine bay · launch-window timeline · contact form
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };
  var reduceMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function prefersReduced() { return !!(reduceMq && reduceMq.matches); }

  /* ---------------- theme ---------------- */
  var THEME_KEY = "launchwindow-theme";
  var themeBtn = $("#themeToggle");
  var themeLabel = $("#themeLabel");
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
      if (themeLabel) themeLabel.textContent = dark ? "Light" : "Dark";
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

  /* ---------------- system menu ---------------- */
  var menu = $("#menuOverlay");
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

  /* ---------------- scroll signal + pips ---------------- */
  var signal = $("#scrollSignal");
  var pips = $$("#scrollPips .pip");
  var ticking = false;

  function updateScroll() {
    var y = window.scrollY || window.pageYOffset;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? clamp(y / max, 0, 1) : 1;
    if (signal) signal.style.transform = "scaleX(" + p + ")";
    var on = Math.ceil(p * pips.length - 0.0001);
    pips.forEach(function (pip, i) { pip.classList.toggle("on", i < on); });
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

  /* ---------------- Player's Poll ---------------- */
  var pollForm = $("#pollForm");
  if (pollForm) {
    var POLL_KEY = "launchwindow-poll-2001";
    var pollError = $("#pollError");
    var pollResult = $("#pollResult");
    var pollThanks = $("#pollThanks");
    var pollBars = $("#pollBars");
    var pollSubmit = $("#pollSubmit");
    var pollReset = $("#pollReset");
    var pollRadios = $$("input[name=\"poll\"]", pollForm);
    var POLL_NAMES = { dreamcast: "Dreamcast", ps2: "PlayStation 2", gamecube: "GameCube", xbox: "Xbox" };
    var POLL_ORDER = ["dreamcast", "ps2", "gamecube", "xbox"];
    var POLL_BASE = { dreamcast: 34, ps2: 48, gamecube: 22, xbox: 16 };

    function pollRead() {
      try {
        var v = localStorage.getItem(POLL_KEY);
        return v && POLL_BASE.hasOwnProperty(v) ? v : null;
      } catch (e) { return null; }
    }
    function pollRender(choice) {
      var counts = { dreamcast: POLL_BASE.dreamcast, ps2: POLL_BASE.ps2, gamecube: POLL_BASE.gamecube, xbox: POLL_BASE.xbox };
      counts[choice] += 1;
      var total = 0;
      POLL_ORDER.forEach(function (k) { total += counts[k]; });
      pollThanks.textContent = "Vote cast: " + POLL_NAMES[choice] + ". Saved in this browser only.";
      pollBars.innerHTML = POLL_ORDER.map(function (k) {
        var pct = Math.round(counts[k] / total * 100);
        return "<div class=\"poll-row" + (k === choice ? " you" : "") + "\">" +
          "<div class=\"poll-row-label\"><span>" + POLL_NAMES[k] + (k === choice ? " <span class=\"you-pill\">YOU</span>" : "") + "</span><span>" + pct + "% · " + counts[k] + "</span></div>" +
          "<div class=\"poll-bar\"><i style=\"width:" + pct + "%\"></i></div>" +
          "</div>";
      }).join("");
      pollResult.classList.add("show");
      pollRadios.forEach(function (r) { r.checked = r.value === choice; r.disabled = true; });
      if (pollSubmit) pollSubmit.hidden = true;
      pollError.classList.remove("show");
    }
    function pollEnable() {
      pollResult.classList.remove("show");
      pollRadios.forEach(function (r) { r.checked = false; r.disabled = false; });
      if (pollSubmit) pollSubmit.hidden = false;
      pollError.classList.remove("show");
    }

    var savedVote = pollRead();
    if (savedVote) pollRender(savedVote);

    pollForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var picked = null;
      pollRadios.forEach(function (r) { if (r.checked) picked = r.value; });
      if (!picked) {
        pollError.classList.add("show");
        if (pollRadios[0]) pollRadios[0].focus();
        return;
      }
      try { localStorage.setItem(POLL_KEY, picked); } catch (e) {}
      pollRender(picked);
    });
    if (pollReset) {
      pollReset.addEventListener("click", function () {
        try { localStorage.removeItem(POLL_KEY); } catch (e) {}
        pollEnable();
        if (pollRadios[0]) pollRadios[0].focus();
      });
    }
  }

  /* ---------------- machine bay ---------------- */
  var machineLab = $("#machineLab");
  if (machineLab) {
    var mtabs = $$(".mtab", machineLab);
    var mpanels = $$(".m-panel", machineLab);

    function selectMachine(id, focusTab) {
      mtabs.forEach(function (tab) {
        var on = tab.getAttribute("data-machine") === id;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.setAttribute("tabindex", on ? "0" : "-1");
        if (on && focusTab) tab.focus();
      });
      mpanels.forEach(function (panel) {
        var show = panel.getAttribute("data-machine-panel") === id;
        panel.hidden = !show;
      });
    }

    mtabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { selectMachine(tab.getAttribute("data-machine"), false); });
      tab.addEventListener("keydown", function (e) {
        var n = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % mtabs.length;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + mtabs.length) % mtabs.length;
        else if (e.key === "Home") n = 0;
        else if (e.key === "End") n = mtabs.length - 1;
        if (n >= 0) {
          e.preventDefault();
          selectMachine(mtabs[n].getAttribute("data-machine"), true);
        }
      });
    });

    selectMachine("dreamcast", false);
  }

  /* ---------------- launch-window timeline ---------------- */
  var tlLab = $("#timelineLab");
  if (tlLab) {
    var ICON_PLAY = "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M7 4.5v15l12-7.5Z\"/></svg>";
    var ICON_PAUSE = "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z\"/></svg>";

    var EVENTS = [
      {
        date: "27 NOV 1998", month: "NOV 1998", day: "27", kind: "THE OPENING SHOT", tint: "dc", platforms: ["Dreamcast"],
        title: "Sega fires first — in Japan",
        text: "More than a year before PlayStation 2 reaches Japan, the Dreamcast arrives at \u00a529,000 with a 128-bit SH-4 processor and a built-in modem. Stock sells out by the end of the day. Sega has the next generation to itself — briefly.",
        stat: "\u00a529,000 at launch; four games on day one.",
        shelf: []
      },
      {
        date: "09 SEP 1999", month: "SEP 1999", day: "09", kind: "9.9.99 — THE AMERICAN LAUNCH", tint: "dc", platforms: ["Dreamcast"],
        title: "Dreamcast lands at $199",
        text: "Nineteen launch titles, a $199 price and a marketing blitz built around one date: 9.9.99. In its first 24 hours North America buys 225,132 Dreamcasts and spends $98.4m.",
        stat: "225,132 consoles and $98.4m in the first 24 hours.",
        shelf: ["Sonic Adventure", "Soulcalibur", "NFL 2K", "NBA 2K"]
      },
      {
        date: "04 MAR 2000", month: "MAR 2000", day: "04", kind: "PLAYSTATION 2 // JAPAN", tint: "ps2", platforms: ["PlayStation 2"],
        title: "PlayStation 2 opens in Tokyo",
        text: "Sony's Emotion Engine arrives in Japan at \u00a539,800 with 11 launch titles and a DVD drive. It is a games machine, a DVD player and — crucially — a PlayStation that can still play the old library. A million units sell through in the first weekend.",
        stat: "11 launch titles; 1m units sold in the first weekend.",
        shelf: ["Ridge Racer V", "Tekken Tag Tournament"]
      },
      {
        date: "SEP 2000", month: "2000", day: "SEP", kind: "PRICE WAR // DREAMCAST", tint: "dc", platforms: ["Dreamcast"],
        title: "Dreamcast cuts to $149",
        text: "With PlayStation 2 heading west, Sega cuts the Dreamcast to $149 in the United States — and to \u00a3149.99 in the UK from 8 September. It is now half the price of Sony's new machine, and Sega is losing money on every box.",
        stat: "$149 vs $299.99: half the price, a tenth of the balance sheet.",
        shelf: []
      },
      {
        date: "26 OCT 2000", month: "OCT 2000", day: "26", kind: "PLAYSTATION 2 // NORTH AMERICA", tint: "ps2", platforms: ["PlayStation 2"],
        title: "PlayStation 2 takes North America",
        text: "Twenty-nine launch titles, roughly 500,000 consoles shipped and a sell-out. Sony's machine is $299.99, plays DVDs and arrives with the weight of the original PlayStation's library behind it.",
        stat: "~500,000 shipped for launch; sold out.",
        shelf: ["Madden NFL 2001", "SSX", "Tekken Tag Tournament", "TimeSplitters"]
      },
      {
        date: "24 NOV 2000", month: "NOV 2000", day: "24", kind: "PLAYSTATION 2 // EUROPE", tint: "ps2", platforms: ["PlayStation 2"],
        title: "Europe gets the second wave",
        text: "PlayStation 2 reaches Europe at \u00a3299 with 30 launch titles. By the end of 2000 the machine has launched in three major markets and is already the console to beat.",
        stat: "30 European launch titles.",
        shelf: ["SSX", "Tekken Tag Tournament", "Ridge Racer V"]
      },
      {
        date: "21 DEC 2000", month: "DEC 2000", day: "21", kind: "THE MODEM PAYS OFF", tint: "dc", platforms: ["Dreamcast"],
        title: "Phantasy Star Online signs on",
        text: "Sega's online RPG launches in Japan, built around the modem that has sat inside every Dreamcast since day one. It becomes the first successful console online RPG and a template for what a console network could be.",
        stat: "A built-in 56k modem — standard in every box.",
        shelf: ["Phantasy Star Online"]
      },
      {
        date: "31 JAN 2001", month: "JAN 2001", day: "31", kind: "THE EXIT", tint: "dc", platforms: ["Dreamcast"],
        title: "Sega announces the end",
        text: "Sega confirms it will discontinue the Dreamcast and cuts the price to $99.85, effective 4 February. The company that launched the sixth generation is the first to leave it.",
        stat: "$99.85: the final North American price.",
        shelf: []
      },
      {
        date: "31 MAR 2001", month: "MAR 2001", day: "31", kind: "LAST CALL", tint: "dc", platforms: ["Dreamcast"],
        title: "Dreamcast production stops",
        text: "Manufacturing ends on 31 March 2001. The Dreamcast finishes with 9.13 million consoles sold worldwide and more than 600 games — a small, beloved library that refuses to disappear.",
        stat: "9.13m consoles · 600+ games.",
        shelf: []
      },
      {
        date: "19 JUN 2001", month: "JUN 2001", day: "19", kind: "ONE LAST RUN", tint: "dc", platforms: ["Dreamcast"],
        title: "Sonic Adventure 2 races out",
        text: "Sonic's Dreamcast swan song arrives in North America on 19 June and worldwide on 23 June, the hedgehog's 10th anniversary. Shadow makes his debut; it is the last major Sonic game on Sega hardware.",
        stat: "Worldwide release on Sonic's 10th anniversary, 23 June 2001.",
        shelf: ["Sonic Adventure 2"]
      },
      {
        date: "19 JUL 2001", month: "JUL 2001", day: "19", kind: "THE PLAYSTATION 2 JUGGERNAUT", tint: "ps2", platforms: ["PlayStation 2"],
        title: "Final Fantasy X speaks",
        text: "Square's role-playing epic launches in Japan, the first Final Fantasy with voice acting. It gives PlayStation 2 the kind of exclusive that moves hardware in every territory.",
        stat: "First Final Fantasy with voice acting.",
        shelf: ["Final Fantasy X"]
      },
      {
        date: "14 SEP 2001", month: "SEP 2001", day: "14", kind: "NINTENDO // JAPAN", tint: "gc", platforms: ["GameCube"],
        title: "GameCube arrives in Japan",
        text: "Nintendo's compact box launches in Japan for \u00a525,000, led by Luigi's Mansion, Wave Race: Blue Storm and Super Monkey Ball. It is small, cheap and focused squarely on games — no DVD playback in sight.",
        stat: "\u00a525,000 at launch; no DVD playback.",
        shelf: ["Luigi's Mansion", "Wave Race: Blue Storm", "Super Monkey Ball"]
      },
      {
        date: "SEP 2001", month: "SEP 2001", day: "SEP", kind: "THE QUIET CLASSIC", tint: "ps2", platforms: ["PlayStation 2"],
        title: "Ico checks in",
        text: "Team Ico's hand-holding puzzler arrives in North America to modest sales and extraordinary reviews. Its spare castles and wordless companionship become a critical touchstone — proof that the sixth generation could whisper as well as shout.",
        stat: "The long tail begins here: Ico's reputation only grew.",
        shelf: ["Ico"]
      },
      {
        date: "OCT 2001", month: "OCT 2001", day: "OCT", kind: "THE RULES CHANGE", tint: "ps2", platforms: ["PlayStation 2"],
        title: "Grand Theft Auto III lets chaos loose",
        text: "Rockstar's open-world crime sandbox arrives on PlayStation 2 in October 2001. Its Liberty City becomes the blueprint for a decade of blockbusters — and the year's biggest argument for owning a PS2.",
        stat: "A whole city, streamed from one DVD.",
        shelf: ["Grand Theft Auto III"]
      },
      {
        date: "13 NOV 2001", month: "NOV 2001", day: "13", kind: "SONY'S COUNTER-PROGRAMMING", tint: "ps2", platforms: ["PlayStation 2"],
        title: "Metal Gear Solid 2 ships west",
        text: "Hideo Kojima's sequel reaches North America two days before Xbox goes on sale. Its cinematic ambition and bait-and-switch hero make it the most argued-about game of the holiday.",
        stat: "Two days before Xbox: Sony's counter-programming.",
        shelf: ["Metal Gear Solid 2: Sons of Liberty"]
      },
      {
        date: "15 NOV 2001", month: "NOV 2001", day: "15", kind: "MICROSOFT // NORTH AMERICA", tint: "xb", platforms: ["Xbox"],
        title: "Xbox crashes the party",
        text: "Microsoft launches Xbox in North America at $299.99 with 19 games. A 733 MHz Pentium III, an Nvidia NV2A, 64 MB of DDR, an 8 GB hard drive and Ethernet: it is a games PC in a black box — with Halo.",
        stat: "19 launch titles · 8 GB hard drive · Ethernet built in.",
        shelf: ["Halo: Combat Evolved", "Dead or Alive 3", "Project Gotham Racing", "Oddworld: Munch's Oddysee"]
      },
      {
        date: "18 NOV 2001", month: "NOV 2001", day: "18", kind: "NINTENDO // NORTH AMERICA", tint: "gc", platforms: ["GameCube"],
        title: "GameCube follows three days later",
        text: "Nintendo launches GameCube in North America at $199.95 with 12 launch titles. It undercuts Xbox by $100, carries a handle on the back and sells more than 500,000 units in its first week, according to Nintendo.",
        stat: "$199.95 · 12 launch titles · 500,000+ in week one.",
        shelf: ["Luigi's Mansion", "Star Wars Rogue Squadron II: Rogue Leader", "Tony Hawk's Pro Skater 3", "Super Monkey Ball"]
      },
      {
        date: "21 NOV 2001", month: "NOV 2001", day: "21", kind: "THE SYSTEM SELLER", tint: "gc", platforms: ["GameCube"],
        title: "Melee opens in Japan",
        text: "Super Smash Bros. Melee arrives in Japan, built by HAL Laboratory in roughly 13 months. Less than two weeks later it reaches North America and becomes the GameCube's best-selling game.",
        stat: "13 months of development; ~7.09m sold for life.",
        shelf: ["Super Smash Bros. Melee"]
      },
      {
        date: "03 DEC 2001", month: "DEC 2001", day: "03", kind: "THE HOLIDAY MASCOT", tint: "gc", platforms: ["GameCube"],
        title: "Melee reaches North America",
        text: "The GameCube's killer app lands just as holiday buying peaks. Melee turns Nintendo's back catalogue into a party fighter and gives the little purple box its clearest reason to exist.",
        stat: "Best-seller on the GameCube: about 7.09m copies.",
        shelf: ["Super Smash Bros. Melee"]
      },
      {
        date: "17 DEC 2001", month: "DEC 2001", day: "17", kind: "THE SYSTEM SELLER, PART II", tint: "ps2", platforms: ["PlayStation 2"],
        title: "Final Fantasy X crosses the Pacific",
        text: "Final Fantasy X reaches North America on 17 December, giving PlayStation 2 a sprawling, voiced blockbuster in the final shopping week. The holiday belonged to Sony — and Square's epic helped seal it.",
        stat: "Ten main-series entries in, and the first with voices.",
        shelf: ["Final Fantasy X"]
      },
      {
        date: "19 DEC 2001", month: "DEC 2001", day: "19", kind: "THE SCOREBOARD LEAKS", tint: "all", platforms: ["PlayStation 2", "Xbox", "GameCube"],
        title: "Holiday numbers put PS2 ahead",
        text: "NPD figures reported by Game Developer show PlayStation 2 ahead through 8 December: 1.4 million PS2s, 934,000 Xboxes and 615,000 GameCubes sold in the US holiday season. Xbox is outselling GameCube; PS2 is outselling both.",
        stat: "Through 8 Dec 2001 (US): PS2 1.4m · Xbox 934k · GameCube 615k.",
        shelf: []
      },
      {
        date: "22 FEB 2002", month: "FEB 2002", day: "22", kind: "XBOX // JAPAN", tint: "xb", platforms: ["Xbox"],
        title: "Xbox tries Japan",
        text: "Microsoft launches Xbox in Japan at \u00a534,800. The market is harder than Redmond expects: Japan's shelves favour smaller boxes and domestic RPGs, and Xbox's Japanese momentum never matches its American start.",
        stat: "\u00a534,800: Xbox's Japanese price at launch.",
        shelf: ["Halo: Combat Evolved", "Dead or Alive 3"]
      },
      {
        date: "14 MAR 2002", month: "MAR 2002", day: "14", kind: "XBOX // EUROPE & AUSTRALIA", tint: "xb", platforms: ["Xbox"],
        title: "Xbox reaches Europe",
        text: "Xbox goes on sale in Europe and Australia on 14 March 2002, more than a year after PlayStation 2 and seven weeks before GameCube reaches Europe. In the UK it launches at \u00a3299.",
        stat: "\u00a3299 in the UK; roughly six months after North America.",
        shelf: ["Halo: Combat Evolved", "Project Gotham Racing"]
      },
      {
        date: "03 MAY 2002", month: "MAY 2002", day: "03", kind: "GAMECUBE // EUROPE", tint: "gc", platforms: ["GameCube"],
        title: "GameCube completes the class",
        text: "Nintendo brings GameCube to Europe at \u20ac199 / \u00a3129, the last of the four machines to arrive. The sixth generation is now fully assembled — and PlayStation 2 is already far ahead.",
        stat: "\u20ac199 / \u00a3129 at European launch, 3 May 2002.",
        shelf: ["Luigi's Mansion", "Super Smash Bros. Melee", "Star Wars Rogue Squadron II: Rogue Leader"]
      },
      {
        date: "15 NOV 2002", month: "NOV 2002", day: "15", kind: "XBOX LIVE // THE NETWORK", tint: "xb", platforms: ["Xbox"],
        title: "Xbox Live goes live",
        text: "A year after Xbox launches, Microsoft switches on Xbox Live: a single gamertag, a friends list and broadband voice chat for $49.95 a year. The Dreamcast's modem idea returns as a subscription service — and consoles never log off again.",
        stat: "Launched 15 Nov 2002 at $49.95 a year, broadband only.",
        shelf: ["MechAssault", "NFL 2K3", "NBA 2K3"]
      }
    ];

    var TOTAL = EVENTS.length;
    var idx = 0;
    var playing = false;
    var timer = null;
    var tlRange = $("#tlRange"), tlPrev = $("#tlPrev"), tlNext = $("#tlNext"), tlPlay = $("#tlPlay");
    var tlDate = $("#tlDate"), tlCount = $("#tlCount"), tlTicks = $("#tlTicks"), tlLanes = $("#tlLanes");
    var deckArt = $("#deckArt"), deckKind = $("#deckKind"), deckMonth = $("#deckMonth"), deckDay = $("#deckDay");
    var deckPlatforms = $("#deckPlatforms"), deckKicker = $("#deckKicker"), deckTitle = $("#deckTitle");
    var deckText = $("#deckText"), deckStat = $("#deckStat"), deckShelf = $("#deckShelf"), deckShelfList = $("#deckShelfList");
    var tlLive = $("#tlLive");
    var TICK_KINDS = ["OPENING", "LAUNCH", "LAUNCH", "PRICE", "LAUNCH", "LAUNCH", "ONLINE", "EXIT", "EXIT", "GAME", "GAME", "LAUNCH", "GAME", "GAME", "GAME", "LAUNCH", "LAUNCH", "GAME", "GAME", "GAME", "DATA", "LAUNCH", "LAUNCH", "LAUNCH", "ONLINE"];

    function laneInfo(i) {
      var dcState = i <= 7 ? "on" : "out";
      var dcText = i === 0 ? "Japan · \u00a529,000" : i <= 2 ? "$199 · On sale" : i <= 6 ? "$149 · On sale" : i === 7 ? "Last call · $99.85" : "Discontinued";
      var ps2State = i < 2 ? "off" : "on";
      var ps2Text = i === 2 || i === 3 ? "Japan · \u00a539,800" : i < 24 ? "$299.99 · On sale" : "$199.99 · On sale";
      var gcState = i < 11 ? "off" : "on";
      var gcText = i < 11 ? "Not on sale" : i < 16 ? "Japan · \u00a525,000" : "$199.95 · On sale";
      var xbState = i < 15 ? "off" : "on";
      var xbText = "Not on sale";
      if (i === 15) xbText = "$299.99 · On sale";
      else if (i >= 16 && i <= 20) xbText = "$299.99 · On sale";
      else if (i === 21) xbText = "Japan · \u00a534,800";
      else if (i === 22) xbText = "Europe · \u00a3299";
      else if (i >= 23) xbText = "$199.99 · On sale";

      return [
        { id: "dc", name: "Dreamcast", state: dcState, text: dcText },
        { id: "ps2", name: "PlayStation 2", state: ps2State, text: ps2Text },
        { id: "gc", name: "GameCube", state: gcState, text: gcText },
        { id: "xb", name: "Xbox", state: xbState, text: xbText }
      ].map(function (l) {
        var label = l.state === "on" ? "On sale" : l.state === "out" ? "Out of production" : "Not on sale";
        return "<div class=\"lane\" data-state=\"" + l.state + "\" data-lane=\"" + l.id + "\">" +
          "<div class=\"lane-top\"><strong>" + l.name + "</strong><span class=\"led\" aria-hidden=\"true\"></span></div>" +
          "<span class=\"lane-state\">" + l.text + "</span>" +
          "<span class=\"sr-only\">Status: " + label + "</span>" +
          "</div>";
      }).join("");
    }

    function buildTicks() {
      if (!tlTicks) return;
      tlTicks.innerHTML = EVENTS.map(function (ev, i) {
        return "<span title=\"" + ev.date + " — " + ev.kind + "\"></span>";
      }).join("");
    }

    function paintTicks() {
      if (!tlTicks) return;
      $$("span", tlTicks).forEach(function (t, i) {
        t.className = i === idx ? "active" : i < idx ? "passed" : "";
      });
    }

    function updatePlayButton() {
      if (!tlPlay) return;
      var label = tlPlay.querySelector("#tlPlayLabel");
      var icon = tlPlay.querySelector("#tlPlayIcon");
      var reduced = prefersReduced();
      tlPlay.disabled = reduced;
      if (reduced) {
        if (label) label.textContent = "Auto-play off";
        if (icon) icon.innerHTML = ICON_PLAY;
        tlPlay.setAttribute("aria-label", "Auto-play is off because reduced motion is enabled");
        return;
      }
      if (label) label.textContent = playing ? "Pause reel" : "Play reel";
      if (icon) icon.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      tlPlay.setAttribute("aria-label", playing ? "Pause the timeline reel" : "Play the timeline reel");
    }

    function stopPlay() {
      if (timer) { window.clearInterval(timer); timer = null; }
      playing = false;
      updatePlayButton();
    }

    function render() {
      var ev = EVENTS[idx];
      if (tlDate) tlDate.textContent = ev.date;
      if (tlLive) tlLive.textContent = ev.date + ". Moment " + (idx + 1) + " of " + TOTAL + ": " + ev.title;
      if (tlCount) tlCount.textContent = String(idx + 1).padStart(2, "0") + " / " + String(TOTAL).padStart(2, "0");
      if (tlRange) tlRange.value = String(idx);
      if (tlPrev) tlPrev.disabled = idx === 0;
      if (tlNext) tlNext.disabled = idx === TOTAL - 1;
      paintTicks();
      if (tlLanes) tlLanes.innerHTML = laneInfo(idx);

      if (deckArt) deckArt.setAttribute("data-tint", ev.tint);
      if (deckKind) deckKind.textContent = ev.kind;
      if (deckMonth) deckMonth.textContent = ev.month;
      if (deckDay) deckDay.textContent = ev.day;
      if (deckPlatforms) {
        deckPlatforms.innerHTML = ev.platforms.map(function (p) { return "<span class=\"p-chip\">" + p + "</span>"; }).join("");
      }
      if (deckKicker) deckKicker.textContent = "MOMENT " + String(idx + 1).padStart(2, "0") + " // " + ev.kind;
      if (deckTitle) deckTitle.textContent = ev.title;
      if (deckText) deckText.textContent = ev.text;
      if (deckStat) deckStat.textContent = ev.stat;
      if (deckShelf) {
        var hasShelf = ev.shelf && ev.shelf.length;
        deckShelf.hidden = !hasShelf;
        if (hasShelf && deckShelfList) {
          deckShelfList.innerHTML = ev.shelf.map(function (t) { return "<span class=\"shelf-tag\"><i></i>" + t + "</span>"; }).join("");
        }
      }
    }

    function go(n) {
      idx = clamp(n, 0, TOTAL - 1);
      render();
      if (idx === TOTAL - 1 && playing) stopPlay();
    }
    function step(delta) {
      stopPlay();
      go(idx + delta);
    }

    tlRange.min = "0";
    tlRange.max = String(TOTAL - 1);
    tlRange.value = "0";
    tlRange.addEventListener("input", function () { stopPlay(); go(parseInt(tlRange.value, 10) || 0); });
    if (tlPrev) tlPrev.addEventListener("click", function () { step(-1); });
    if (tlNext) tlNext.addEventListener("click", function () { step(1); });
    if (tlPlay) {
      tlPlay.addEventListener("click", function () {
        if (prefersReduced()) return;
        if (playing) { stopPlay(); return; }
        if (idx === TOTAL - 1) { idx = 0; render(); }
        playing = true;
        updatePlayButton();
        timer = window.setInterval(function () {
          if (idx >= TOTAL - 1) { stopPlay(); return; }
          idx += 1;
          render();
          if (idx >= TOTAL - 1) stopPlay();
        }, 2600);
      });
    }
    $$("[data-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        stopPlay();
        var n = parseInt(btn.getAttribute("data-jump"), 10);
        go(isNaN(n) ? 0 : n);
        if (tlLab.scrollIntoView) tlLab.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "start" });
        if (tlPlay && !tlPlay.disabled) tlPlay.focus({ preventScroll: true });
      });
    });
    if (reduceMq && reduceMq.addEventListener) {
      reduceMq.addEventListener("change", function () {
        if (prefersReduced()) { stopPlay(); updatePlayButton(); }
        else updatePlayButton();
      });
    }

    buildTicks();
    render();
    updatePlayButton();
  }

  /* ---------------- contact form ---------------- */
  var form = $("#contactForm");
  if (form) {
    var nameEl = $("#cName"), typeEl = $("#cType"), msgEl = $("#cMessage"), statusEl = $("#formStatus");
    var WA_NUMBER = "919871222693";
    var direct = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent("Hi txiaiw — I found LAUNCH WINDOW and would like to talk about a project.");

    function setStatus(text, error) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.classList.add("show");
      statusEl.classList.toggle("error", !!error);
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
        "Sent from the LAUNCH WINDOW field manual."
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
})();
