/* ============================================================
   BOOKLET — interactions
   Theme · mobile menu · catalogue drawer · quick-find ·
   scroll progress + hairline reveals · ICAO 9303 MRZ lab ·
   contact form
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduce = !!(reduceMq && reduceMq.matches);
  if (reduceMq && reduceMq.addEventListener) {
    reduceMq.addEventListener("change", function (e) { reduce = e.matches; if (reduce) revealAll(); });
  }

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------- theme ---------- */
  var THEME_KEY = "booklet-theme";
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
    if (metaTheme) metaTheme.setAttribute("content", root.dataset.theme === "dark" ? "#111111" : "#ffffff");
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
      if (!mobileNav.hidden && e.target && e.target.closest && !e.target.closest(".topbar")) setMenu(false);
    });
    $$("a", mobileNav).forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1220 && !mobileNav.hidden) setMenu(false);
    });
  }

  /* ---------- catalogue drawer (mobile / tablet) ---------- */
  var catBtn = document.getElementById("catalogueBtn");
  var rail = document.getElementById("catalogueRail");
  var railClose = document.getElementById("railClose");
  var railBackdrop = document.getElementById("railBackdrop");
  if (catBtn && rail) {
    var setRail = function (open) {
      document.body.classList.toggle("rail-open", open);
      catBtn.setAttribute("aria-expanded", open ? "true" : "false");
      catBtn.setAttribute("aria-label", open ? "Close catalogue" : "Open catalogue");
    };
    setRail(false);
    catBtn.addEventListener("click", function () {
      var open = !document.body.classList.contains("rail-open");
      setRail(open);
      if (open) {
        var find = document.getElementById("railFind");
        if (find) {
          window.setTimeout(function () {
            if (!document.body.classList.contains("rail-open")) return;
            try { find.focus({ preventScroll: true }); } catch (e) { find.focus(); }
          }, 70);
        }
      }
    });
    if (railClose) railClose.addEventListener("click", function () { setRail(false); catBtn.focus(); });
    if (railBackdrop) railBackdrop.addEventListener("click", function () { setRail(false); catBtn.focus(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("rail-open")) { setRail(false); catBtn.focus(); }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1120 && document.body.classList.contains("rail-open")) setRail(false);
    });
  }

  /* ---------- rail quick-find ---------- */
  var railFind = document.getElementById("railFind");
  var railList = document.getElementById("railList");
  var railEmpty = document.getElementById("railEmpty");
  if (railFind && railList) {
    var railItems = $$("li", railList);
    railFind.addEventListener("input", function () {
      var raw = railFind.value.trim();
      var q = raw.toLowerCase();
      var shown = 0;
      railItems.forEach(function (li) {
        var hay = (li.getAttribute("data-find") || li.textContent || "").toLowerCase();
        var hit = !q || hay.indexOf(q) !== -1;
        li.hidden = !hit;
        if (hit) shown++;
      });
      if (railEmpty) {
        railEmpty.hidden = shown !== 0;
        if (!shown) railEmpty.textContent = "No folios match \u201C" + raw + "\u201D. Try \u201CMRZ\u201D, \u201CNansen\u201D or \u201C1920\u201D.";
      }
    });
  }

  /* ---------- scroll progress hairline ---------- */
  var progressBar = document.getElementById("scrollProgress");
  if (progressBar) {
    var ticking = false;
    var updateProgress = function () {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var y = window.pageYOffset || doc.scrollTop || 0;
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(updateProgress); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    updateProgress();
  }

  /* ---------- hairline-draw reveals ---------- */
  var revealEls = $$(".rule-draw, .rise");
  var revealIO = null;
  function revealAll() {
    revealEls.forEach(function (el) { el.classList.add("in"); });
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
  }
  if (!("IntersectionObserver" in window) || reduce) {
    revealAll();
  } else {
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); revealIO.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -5% 0px", threshold: 0.04 });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  }

  /* ============================================================
     CONTACT FORM → prefilled WhatsApp message
     ============================================================ */
  (function initContact() {
    var form = document.getElementById("waForm");
    if (!form) return;
    var WA_NUMBER = "919871222693";
    var HELLO = "Hi txiaiw \u2014 I\u2019ve been reading Booklet and wanted to say hello.";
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

    function setErr(field, errEl, show) {
      if (errEl) errEl.hidden = !show;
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
        preview.textContent = "Hi txiaiw \u2014 " + (s.n || "your name") + ".\n\n" + (s.m || "Your message will appear here.");
      }
      if (s.ok) {
        var full = "Hi txiaiw \u2014 " + s.n + ".\n\n" + s.m;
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

  /* ============================================================
     THE MACHINE — ICAO 9303 TD3 MRZ builder + check digits
     All specimen data is fictitious.
     ============================================================ */
  (function initMrzLab() {
    var lab = document.getElementById("mrzLab");
    if (!lab) return;

    var F = {
      docType: document.getElementById("mrzDocType"),
      issuing: document.getElementById("mrzIssuing"),
      surname: document.getElementById("mrzSurname"),
      given: document.getElementById("mrzGiven"),
      passportNo: document.getElementById("mrzPassport"),
      nationality: document.getElementById("mrzNationality"),
      dob: document.getElementById("mrzDob"),
      sex: document.getElementById("mrzSex"),
      expiry: document.getElementById("mrzExpiry"),
      personal: document.getElementById("mrzPersonal")
    };
    var out1 = document.getElementById("mrzLine1");
    var out2 = document.getElementById("mrzLine2");
    var auditBody = document.getElementById("mrzAudit");
    var stateEl = document.getElementById("mrzState");
    var countEl = document.getElementById("mrzCount");
    var statusEl = document.getElementById("mrzStatus");
    var tamperBtn = document.getElementById("mrzTamper");
    var resetBtn = document.getElementById("mrzReset");
    if (!out1 || !out2 || !auditBody) return;

    var PRESET = {
      docType: "P", issuing: "UTO", surname: "SPECIMEN", given: "ANNA MARIE",
      passportNo: "UT0482916", nationality: "UTO", dob: "740812", sex: "F",
      expiry: "300415", personal: "BOOKLET26"
    };
    var tamper = false;

    function stripDiacritics(s) {
      try { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) { return s; }
    }
    function pad(s, n, ch) {
      s = s || "";
      while (s.length < n) s += (ch || "<");
      return s.slice(0, n);
    }
    function mrzName(s) {
      s = stripDiacritics(s || "").toUpperCase();
      s = s.replace(/['\u2019]/g, "").replace(/[^A-Z]+/g, "<").replace(/^<+|<+$/g, "");
      return s;
    }
    function charVal(c) {
      if (c >= "0" && c <= "9") return c.charCodeAt(0) - 48;
      if (c >= "A" && c <= "Z") return c.charCodeAt(0) - 55;
      return 0;
    }
    function checkDigit(str) {
      var w = [7, 3, 1], sum = 0;
      for (var i = 0; i < str.length; i++) sum += charVal(str.charAt(i)) * w[i % 3];
      return { sum: sum, digit: String(sum % 10) };
    }
    function tamperChar(s) {
      var i = s.search(/[A-Z0-9]/);
      if (i < 0) return s;
      var c = s.charAt(i), r;
      if (c >= "0" && c <= "9") r = String((c.charCodeAt(0) - 48 + 1) % 10);
      else r = c === "Z" ? "A" : String.fromCharCode(c.charCodeAt(0) + 1);
      return s.slice(0, i) + r + s.slice(i + 1);
    }

    function read() {
      var v = {};
      Object.keys(F).forEach(function (k) { v[k] = F[k] ? F[k].value : ""; });
      v.issuing = stripDiacritics(v.issuing).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
      v.nationality = stripDiacritics(v.nationality).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
      v.passportNo = stripDiacritics(v.passportNo).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 9);
      v.personal = stripDiacritics(v.personal).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 14);
      v.dob = v.dob.replace(/[^0-9]/g, "").slice(0, 6);
      v.expiry = v.expiry.replace(/[^0-9]/g, "").slice(0, 6);
      v.surname = mrzName(v.surname);
      v.given = mrzName(v.given);
      if (["P", "PD", "PO", "PS"].indexOf(v.docType) === -1) v.docType = "P";
      if (["M", "F", "<"].indexOf(v.sex) === -1) v.sex = "<";
      return v;
    }

    function compute(v, isTampered) {
      var typeChar = v.docType === "P" ? "<" : v.docType.charAt(1);
      var issuing = pad(v.issuing, 3);
      var nameZone = pad((v.surname + (v.given ? "<<" + v.given : "")).slice(0, 39), 39);
      var line1 = ("P" + typeChar + issuing + nameZone).slice(0, 44);

      var pn = pad(v.passportNo, 9);
      var nat = pad(v.nationality, 3);
      var dob = pad(v.dob, 6);
      var exp = pad(v.expiry, 6);
      var pers = pad(v.personal, 14);
      var pnCd = checkDigit(pn);
      var dobCd = checkDigit(dob);
      var expCd = checkDigit(exp);
      var persFiller = /^<+$/.test(pers);
      var persCd = persFiller ? { sum: 0, digit: "<" } : checkDigit(pers);

      var pnPrinted = isTampered ? tamperChar(pn) : pn;
      var head = pnPrinted + pnCd.digit + nat + dob + dobCd.digit + v.sex + exp + expCd.digit + pers + persCd.digit;
      /* The printed composite digit is calculated from the untampered line, while
         the audit recomputes it from the characters actually printed in the zone. */
      var cleanHead = pn + pnCd.digit + nat + dob + dobCd.digit + v.sex + exp + expCd.digit + pers + persCd.digit;
      var cleanCompStr = cleanHead.slice(0, 10) + cleanHead.slice(13, 20) + cleanHead.slice(21, 43);
      var compStr = head.slice(0, 10) + head.slice(13, 20) + head.slice(21, 43);
      var compCd = checkDigit(cleanCompStr);
      var line2 = head + compCd.digit;

      var rows = [
        { name: "Passport number", pos: "1\u20139 \u00B7 cd 10", field: pnPrinted },
        { name: "Date of birth", pos: "14\u201319 \u00B7 cd 20", field: dob },
        { name: "Date of expiry", pos: "22\u201327 \u00B7 cd 28", field: exp },
        { name: "Personal number", pos: "29\u201342 \u00B7 cd 43", field: pers },
        { name: "Composite", pos: "1\u201310 \u00B7 14\u201320 \u00B7 22\u201343", field: compStr }
      ];
      var printed = [line2.charAt(9), line2.charAt(19), line2.charAt(27), line2.charAt(42), line2.charAt(43)];
      var audit = rows.map(function (r, i) {
        var res = (i === 3 && persFiller) ? { sum: 0, digit: "<" } : checkDigit(r.field);
        return { name: r.name, pos: r.pos, sum: res.sum, printed: printed[i], computed: res.digit, pass: res.digit === printed[i] };
      });
      return { line1: line1, line2: line2, audit: audit };
    }

    function cell(text, cls) {
      var td = document.createElement("td");
      if (cls) td.className = cls;
      td.textContent = text;
      return td;
    }

    function render() {
      var v = read();
      var res = compute(v, tamper);
      out1.textContent = res.line1;
      out2.textContent = res.line2;

      while (auditBody.firstChild) auditBody.removeChild(auditBody.firstChild);
      var fails = [];
      res.audit.forEach(function (row) {
        var tr = document.createElement("tr");
        if (!row.pass) { tr.className = "is-bad"; fails.push(row.name.toLowerCase()); }
        var th = document.createElement("th");
        th.scope = "row";
        th.textContent = row.name;
        var small = document.createElement("span");
        small.className = "audit-pos";
        small.textContent = row.pos;
        th.appendChild(small);
        tr.appendChild(th);
        tr.appendChild(cell(String(row.sum), "a-sum"));
        tr.appendChild(cell(row.printed, "a-print"));
        tr.appendChild(cell(row.computed, "a-comp"));
        var td = document.createElement("td");
        var badge = document.createElement("span");
        badge.className = "badge " + (row.pass ? "badge--ok" : "badge--bad");
        badge.textContent = row.pass ? "Pass" : "Fail";
        td.appendChild(badge);
        tr.appendChild(td);
        auditBody.appendChild(tr);
      });

      var passCount = 5 - fails.length;
      if (stateEl) stateEl.textContent = passCount + " / 5 pass";
      if (countEl) countEl.textContent = fails.length === 0 ? "All five check digits match" : fails.length + (fails.length === 1 ? " check fails" : " checks fail");
      if (statusEl) {
        if (fails.length === 0) {
          statusEl.classList.remove("is-bad");
          statusEl.textContent = "Valid TD3 layout. All five check digits match the characters printed beside them.";
        } else {
          statusEl.classList.add("is-bad");
          statusEl.textContent = "Mismatch: " + fails.join(", ") + (fails.length === 1 ? " fails." : " fail.") + " A border reader would reject this line \u2014 toggle the tamper test off or correct the field.";
        }
      }
    }

    function sanitizeInput(el, kind) {
      if (!el) return;
      var v = el.value, out;
      if (kind === "letters") out = stripDiacritics(v).toUpperCase().replace(/[^A-Z]/g, "");
      else if (kind === "alnum") out = stripDiacritics(v).toUpperCase().replace(/[^A-Z0-9]/g, "");
      else if (kind === "digits") out = v.replace(/[^0-9]/g, "");
      else if (kind === "name") out = v.replace(/[^A-Za-z\u00C0-\u024F'\u2019 \-]/g, "");
      else out = v;
      var max = el.getAttribute("maxlength");
      if (max) out = out.slice(0, parseInt(max, 10));
      if (out !== v) el.value = out;
    }

    var KINDS = {
      issuing: "letters", nationality: "letters", passportNo: "alnum", personal: "alnum",
      dob: "digits", expiry: "digits", surname: "name", given: "name"
    };
    Object.keys(F).forEach(function (k) {
      var el = F[k];
      if (!el) return;
      var evt = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(evt, function () {
        if (KINDS[k]) sanitizeInput(el, KINDS[k]);
        render();
      });
    });

    if (tamperBtn) {
      tamperBtn.addEventListener("click", function () {
        tamper = !tamper;
        tamperBtn.setAttribute("aria-pressed", tamper ? "true" : "false");
        tamperBtn.textContent = tamper ? "Tamper test: on" : "Tamper test";
        render();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        Object.keys(PRESET).forEach(function (k) { if (F[k]) F[k].value = PRESET[k]; });
        tamper = false;
        if (tamperBtn) { tamperBtn.setAttribute("aria-pressed", "false"); tamperBtn.textContent = "Tamper test"; }
        render();
      });
    }

    render();
  })();
})();
