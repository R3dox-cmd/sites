/* ============================================================
   BRICKWALL — interactions
   Theme · mobile menu · contact form · Listening Room A/B lab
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

  /* ---------- theme ---------- */
  var THEME_KEY = "brickwall-theme";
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
    if (metaTheme) metaTheme.setAttribute("content", root.dataset.theme === "dark" ? "#131313" : "#F4F2EC");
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
    $$("a", mobileNav).forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1220 && !mobileNav.hidden) setMenu(false);
    });
  }

  /* ============================================================
     CONTACT FORM → prefilled WhatsApp message
     ============================================================ */
  (function initContact() {
    var form = document.getElementById("waForm");
    if (!form) return;
    var WA_NUMBER = "919871222693";
    var HELLO = "Hi txiaiw — I’ve been reading Brickwall and wanted to say hello.";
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

    function setErr(field, errEl, show, fallback) {
      if (errEl) {
        if (show && fallback) errEl.textContent = fallback;
        errEl.hidden = !show;
      }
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
        preview.textContent = "Hi txiaiw — " + (s.n || "your name") + ".\n\n" + (s.m || "Your message will appear here.");
      }
      if (s.ok) {
        var full = "Hi txiaiw — " + s.n + ".\n\n" + s.m;
        send.setAttribute("href", "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(full));
        send.classList.remove("is-disabled");
        send.setAttribute("aria-disabled", "false");
      } else {
        send.classList.add("is-disabled");
        send.setAttribute("aria-disabled", "true");
        send.setAttribute("href", "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(HELLO));
      }
      setErr(nameField, nameErr, !s.n && (touchedName || attempted), "Add your name so txiaiw knows who’s writing.");
      setErr(msgField, msgErr, !s.m && (touchedMsg || attempted), "Add a short message before opening WhatsApp.");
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
     THE LISTENING ROOM — Web Audio A/B loudness comparator
     One synthesised 8-bar loop, rendered in the browser.
     A = open bus compression + headroom.
     B = fast heavy compression + makeup + tanh soft clip.
     ============================================================ */
  (function initListeningRoom() {
    var lab = document.getElementById("listeningLab");
    if (!lab) return;

    var btnA = document.getElementById("abA");
    var btnB = document.getElementById("abB");
    var statA = document.getElementById("abAStat");
    var statB = document.getElementById("abBStat");
    var rawA = document.getElementById("abARaw");
    var rawB = document.getElementById("abBRaw");
    var playBtn = document.getElementById("labPlay");
    var stopBtn = document.getElementById("labStop");
    var matchEl = document.getElementById("matchToggle");
    var statusEl = document.getElementById("labStatus");
    var fallbackEl = document.getElementById("labFallback");
    var whoEl = document.getElementById("scopeWho");
    var stateEl = document.getElementById("scopeState");
    var canvas = document.getElementById("scopeCanvas");
    var mPeak = document.getElementById("mPeak");
    var mRms = document.getElementById("mRms");
    var mCrest = document.getElementById("mCrest");
    var mGain = document.getElementById("mGain");
    if (!btnA || !btnB || !playBtn || !stopBtn) return;

    var AC = window.AudioContext || window.webkitAudioContext;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;

    function setFallback(message) {
      if (statusEl) statusEl.textContent = message;
      if (fallbackEl) { fallbackEl.hidden = false; fallbackEl.textContent = message; }
      lab.classList.add("is-fallback");
      playBtn.disabled = true;
      stopBtn.disabled = true;
      if (matchEl) matchEl.disabled = true;
      if (stateEl) stateEl.textContent = "Audio unavailable in this browser";
    }

    /* ---- constants (kept in step with the copy on listening-room.html) ---- */
    var BPM = 112;
    var BARS = 8;
    var BEATS = BARS * 4;
    var BEAT = 60 / BPM;
    var DUR = BEATS * BEAT; /* 17.142857 s */
    var MASTER_A = { threshold: -18, knee: 18, ratio: 2.2, attack: 0.025, release: 0.3, peakDb: -3 };
    var MASTER_B = { threshold: -30, knee: 2, ratio: 20, attack: 0.002, release: 0.07, driveDb: 20, curve: 2.6, peakDb: -0.1 };

    var ctx = null, analyser = null, gainA = null, gainB = null;
    var dataArr = null;
    var buffers = null, bufferPromise = null;
    var srcA = null, srcB = null;
    var playing = false, current = "A";
    var raf = 0, lastMeter = 0, lastDraw = 0;
    var c2d = null;

    function fmtDb(v, digits) {
      var d = digits === undefined ? 1 : digits;
      return (v < 0 ? "−" : "") + Math.abs(v).toFixed(d);
    }
    function dbfs(v) { return fmtDb(v, 1) + " dBFS"; }

    /* ---------- canvas scope ---------- */
    function fitCanvas() {
      if (!canvas) return null;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (!c2d) {
        try { c2d = canvas.getContext("2d"); } catch (e) { c2d = null; }
      }
      if (!c2d) return null;
      c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: canvas.clientWidth, h: canvas.clientHeight };
    }

    function drawScope(data) {
      if (!canvas) return;
      var size = fitCanvas();
      if (!size || !c2d) return;
      var w = size.w, h = size.h, mid = h / 2, amp = h / 2 - 12;
      var color = current === "A" ? "#3cffd0" : "#ffe600";

      c2d.fillStyle = "#0b0b0b";
      c2d.fillRect(0, 0, w, h);
      c2d.lineWidth = 1;
      c2d.strokeStyle = "rgba(255,255,255,0.07)";
      for (var gx = 1; gx < 12; gx++) {
        var x = (w - 1) * gx / 12 + 0.5;
        c2d.beginPath(); c2d.moveTo(x, 0); c2d.lineTo(x, h); c2d.stroke();
      }
      for (var gy = 1; gy < 4; gy++) {
        var y = (h - 1) * gy / 4 + 0.5;
        c2d.beginPath(); c2d.moveTo(0, y); c2d.lineTo(w, y); c2d.stroke();
      }
      c2d.strokeStyle = "rgba(255,255,255,0.22)";
      c2d.beginPath(); c2d.moveTo(0, Math.round(mid) + 0.5); c2d.lineTo(w, Math.round(mid) + 0.5); c2d.stroke();

      c2d.lineJoin = "round";
      c2d.lineCap = "round";
      c2d.lineWidth = 2;
      c2d.strokeStyle = color;
      c2d.beginPath();

      if (playing && data && data.length) {
        var n = data.length;
        var pts = Math.max(2, Math.round(w));
        for (var i = 0; i < pts; i++) {
          var idx = Math.floor(i * n / pts);
          var v = data[idx];
          /* light vertical zoom so the open master's shape stays readable */
          var yy = mid - clamp(v * 1.25, -1, 1) * amp;
          var xx = i / (pts - 1) * (w - 1);
          if (i === 0) c2d.moveTo(xx, yy); else c2d.lineTo(xx, yy);
        }
        c2d.stroke();
      } else {
        c2d.globalAlpha = 0.55;
        var count = Math.max(60, Math.round(w / 4));
        for (var px = 0; px <= count; px++) {
          var t = px / count;
          var tx = t * (w - 1);
          var ty = mid - Math.sin(t * Math.PI * 2 * 3) * amp * 0.16 * Math.sin(t * Math.PI);
          if (px === 0) c2d.moveTo(tx, ty); else c2d.lineTo(tx, ty);
        }
        c2d.stroke();
        c2d.globalAlpha = 1;
      }
    }

    /* ---------- synth voices ---------- */
    function lcg(seed) {
      var s = seed >>> 0;
      return function () {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    }

    function kick(oc, out, t, vel) {
      var o = oc.createOscillator(), g = oc.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(46, t + 0.105);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + 0.34);

      var c = oc.createOscillator(), cg = oc.createGain();
      c.type = "triangle";
      c.frequency.setValueAtTime(880, t);
      c.frequency.exponentialRampToValueAtTime(190, t + 0.018);
      cg.gain.setValueAtTime(vel * 0.32, t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
      c.connect(cg); cg.connect(out);
      c.start(t); c.stop(t + 0.04);
    }

    function snare(oc, out, t, vel, noiseBuf) {
      var n = oc.createBufferSource();
      n.buffer = noiseBuf; n.loop = true;
      var hp = oc.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1400;
      var pk = oc.createBiquadFilter(); pk.type = "peaking"; pk.frequency.value = 2400; pk.Q.value = 0.8; pk.gain.value = 6;
      var g = oc.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      n.connect(hp); hp.connect(pk); pk.connect(g); g.connect(out);
      n.start(t); n.stop(t + 0.22);

      var o = oc.createOscillator(), og = oc.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(210, t);
      o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
      og.gain.setValueAtTime(vel * 0.6, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(og); og.connect(out);
      o.start(t); o.stop(t + 0.14);
    }

    function hat(oc, out, t, vel, noiseBuf) {
      var n = oc.createBufferSource();
      n.buffer = noiseBuf; n.loop = true;
      var hp = oc.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 7500;
      var g = oc.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.001);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.045);
      n.connect(hp); hp.connect(g); g.connect(out);
      n.start(t); n.stop(t + 0.06);
    }

    function bass(oc, out, t, freq, dur, vel) {
      var o1 = oc.createOscillator(), o2 = oc.createOscillator();
      o1.type = "sawtooth"; o2.type = "square";
      o1.frequency.value = freq; o2.frequency.value = freq * 0.5;
      var lp = oc.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 3.2;
      lp.frequency.setValueAtTime(1100, t);
      lp.frequency.exponentialRampToValueAtTime(220, t + dur * 0.9);
      var g = oc.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.012);
      g.gain.setValueAtTime(vel, t + dur * 0.55);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
    }

    function chord(oc, out, t, freqs, dur, vel) {
      for (var i = 0; i < freqs.length; i++) {
        var f = freqs[i];
        var o1 = oc.createOscillator(), o2 = oc.createOscillator();
        o1.type = i === 0 ? "triangle" : "sawtooth";
        o2.type = "triangle";
        o1.frequency.value = f;
        o2.frequency.value = f * 1.004;
        var lp = oc.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.9;
        lp.frequency.setValueAtTime(2600, t);
        lp.frequency.exponentialRampToValueAtTime(900, t + dur);
        var g = oc.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vel / freqs.length, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
        o1.start(t); o2.start(t);
        o1.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
      }
    }

    function pluck(oc, out, t, freq, vel) {
      var o1 = oc.createOscillator(), o2 = oc.createOscillator();
      o1.type = "square"; o2.type = "triangle";
      o1.frequency.value = freq; o2.frequency.value = freq;
      var mix = oc.createGain(); mix.gain.value = 0.55;
      var lp = oc.createBiquadFilter(); lp.type = "lowpass";
      lp.frequency.setValueAtTime(4200, t);
      lp.frequency.exponentialRampToValueAtTime(700, t + 0.35);
      var g = oc.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      o1.connect(mix); o2.connect(mix); mix.connect(lp); lp.connect(g); g.connect(out);
      o1.start(t); o2.start(t);
      o1.stop(t + 0.46); o2.stop(t + 0.46);
    }

    /* ---------- 8-bar arrangement (verse bars 1–4, chorus bars 5–8) ---------- */
    function renderRaw(sampleRate) {
      var len = Math.ceil(DUR * sampleRate);
      var oc = new OAC(2, len, sampleRate);
      var bus = oc.createGain();
      bus.connect(oc.destination);
      bus.gain.setValueAtTime(0, 0);
      bus.gain.linearRampToValueAtTime(0.7, 0.005);
      bus.gain.setValueAtTime(0.7, Math.max(0.006, DUR - 0.012));
      bus.gain.linearRampToValueAtTime(0, DUR);

      var rnd = lcg(20261220);
      var noiseBuf = oc.createBuffer(1, Math.floor(sampleRate * 0.5), sampleRate);
      var nd = noiseBuf.getChannelData(0);
      for (var i = 0; i < nd.length; i++) nd[i] = rnd() * 2 - 1;

      /* Am – F – C – G, twice */
      var CH = [
        [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [261.63, 329.63, 392.0], [196.0, 246.94, 293.66],
        [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [261.63, 329.63, 392.0], [196.0, 246.94, 293.66]
      ];
      var BS = [110.0, 87.31, 130.81, 98.0, 110.0, 87.31, 130.81, 98.0];
      var LEAD = [659.25, 587.33, 523.25, 440.0, 523.25, 587.33, 659.25, 783.99];

      for (var bar = 0; bar < BARS; bar++) {
        var t0 = bar * 4 * BEAT;
        var chorus = bar >= 4;
        var lift = chorus ? 1 : 0.58;

        for (var b = 0; b < 4; b++) {
          kick(oc, bus, t0 + b * BEAT, (b === 0 ? 0.92 : 0.8) * lift);
        }
        if (chorus) kick(oc, bus, t0 + 3.5 * BEAT, 0.5);

        snare(oc, bus, t0 + 1 * BEAT, 0.5 * lift, noiseBuf);
        snare(oc, bus, t0 + 3 * BEAT, 0.52 * lift, noiseBuf);

        for (var h = 0; h < 8; h++) hat(oc, bus, t0 + (h * 0.5 + 0.5) * BEAT, 0.16 * lift, noiseBuf);
        if (chorus) {
          for (var h2 = 0; h2 < 4; h2++) hat(oc, bus, t0 + (h2 + 0.25) * BEAT, 0.07, noiseBuf);
        }

        bass(oc, bus, t0 + 0 * BEAT, BS[bar], BEAT * 0.7, 0.5 * lift);
        bass(oc, bus, t0 + 1.5 * BEAT, BS[bar], BEAT * 0.4, 0.42 * lift);
        bass(oc, bus, t0 + 2 * BEAT, BS[bar], BEAT * 0.5, 0.48 * lift);
        bass(oc, bus, t0 + 3 * BEAT, BS[bar] * 1.5, BEAT * 0.35, 0.42 * lift);
        bass(oc, bus, t0 + 3.5 * BEAT, BS[bar], BEAT * 0.28, 0.36 * lift);

        chord(oc, bus, t0 + 0, CH[bar], 0.55, 0.22 * lift);
        chord(oc, bus, t0 + 2.5 * BEAT, CH[bar], 0.9, 0.22 * lift);
        if (chorus) chord(oc, bus, t0 + 0, CH[bar], 4 * BEAT * 0.96, 0.1);

        if (chorus) {
          for (var n = 0; n < 8; n++) {
            pluck(oc, bus, t0 + n * 0.5 * BEAT, LEAD[(n + bar) % 8], 0.15);
          }
        } else if (bar === 3) {
          pluck(oc, bus, t0 + 2 * BEAT, LEAD[4], 0.1);
          pluck(oc, bus, t0 + 3 * BEAT, LEAD[5], 0.1);
          pluck(oc, bus, t0 + 3.5 * BEAT, LEAD[6], 0.11);
        }
      }
      return oc.startRendering();
    }

    function tanhCurve(k) {
      var n = 2048, curve = new Float32Array(n), norm = Math.tanh(k);
      for (var i = 0; i < n; i++) {
        var x = (i / (n - 1)) * 2 - 1;
        curve[i] = Math.tanh(k * x) / norm;
      }
      return curve;
    }

    function scanStats(buf) {
      var peak = 0, sum = 0, count = 0;
      for (var c = 0; c < buf.numberOfChannels; c++) {
        var d = buf.getChannelData(c);
        for (var i = 0; i < d.length; i++) {
          var v = d[i], a = v < 0 ? -v : v;
          if (a > peak) peak = a;
          sum += v * v;
        }
        count += d.length;
      }
      var rms = Math.sqrt(sum / Math.max(1, count));
      var peakDb = 20 * Math.log10(Math.max(peak, 1e-7));
      var rmsDb = 20 * Math.log10(Math.max(rms, 1e-7));
      return { peak: peak, rms: rms, peakDb: peakDb, rmsDb: rmsDb, crestDb: peakDb - rmsDb };
    }

    function renderMaster(raw, opts) {
      var len = raw.length;
      var oc = new OAC(2, len, raw.sampleRate);
      var src = oc.createBufferSource();
      src.buffer = raw;
      var comp = oc.createDynamicsCompressor();
      comp.threshold.value = opts.threshold;
      comp.knee.value = opts.knee;
      comp.ratio.value = opts.ratio;
      comp.attack.value = opts.attack;
      comp.release.value = opts.release;
      src.connect(comp);
      var tail = comp;
      if (opts.driveDb) {
        var makeup = oc.createGain();
        makeup.gain.value = Math.pow(10, opts.driveDb / 20);
        var shaper = oc.createWaveShaper();
        shaper.curve = tanhCurve(opts.curve || 2.6);
        shaper.oversample = "2x";
        comp.connect(makeup);
        makeup.connect(shaper);
        tail = shaper;
      }
      tail.connect(oc.destination);
      src.start(0);
      return oc.startRendering().then(function (buf) {
        var st = scanStats(buf);
        var target = Math.pow(10, opts.peakDb / 20);
        var g = target / Math.max(st.peak, 1e-7);
        for (var c = 0; c < buf.numberOfChannels; c++) {
          var d = buf.getChannelData(c);
          for (var i = 0; i < d.length; i++) {
            var v = d[i] * g;
            d[i] = v > 0.999 ? 0.999 : (v < -0.999 ? -0.999 : v);
          }
        }
        return buf;
      });
    }

    function buildBuffers() {
      setStatus("Rendering the loop and mastering it twice — open master and brick-walled master…");
      if (stateEl) stateEl.textContent = "Rendering…";
      var sr = (ctx && ctx.sampleRate) || 44100;
      return renderRaw(sr).then(function (raw) {
        return Promise.all([renderMaster(raw, MASTER_A), renderMaster(raw, MASTER_B)]).then(function (pair) {
          var sA = scanStats(pair[0]), sB = scanStats(pair[1]);
          var matchGain = Math.min(1, sA.rms / Math.max(sB.rms, 1e-7));
          buffers = {
            raw: raw, A: pair[0], B: pair[1], statsA: sA, statsB: sB,
            matchGain: matchGain, matchDb: 20 * Math.log10(Math.max(matchGain, 1e-6))
          };
          paintStaticStats();
          if (stateEl) stateEl.textContent = "Idle — press Play to start the 8-bar loop";
          return buffers;
        });
      });
    }

    function ensureBuffers() {
      if (buffers) return Promise.resolve(buffers);
      if (!bufferPromise) {
        bufferPromise = buildBuffers().catch(function (err) {
          bufferPromise = null;
          setFallback("The audio lab couldn’t render in this browser" + (err && err.message ? " (" + err.message + ")" : "") + ". The measured numbers and case files still tell the story.");
          throw err;
        });
      }
      return bufferPromise;
    }

    function getCtx() {
      if (ctx) return ctx;
      ctx = new AC();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.4;
      gainA = ctx.createGain(); gainA.gain.value = 0;
      gainB = ctx.createGain(); gainB.gain.value = 0;
      gainA.connect(analyser);
      gainB.connect(analyser);
      analyser.connect(ctx.destination);
      dataArr = new Float32Array(analyser.fftSize);
      return ctx;
    }

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }

    function paintStaticStats() {
      if (!buffers) return;
      var sA = buffers.statsA, sB = buffers.statsB;
      if (statA) statA.textContent = fmtDb(sA.rmsDb, 1);
      if (statB) statB.textContent = fmtDb(sB.rmsDb, 1);
      if (rawA) rawA.textContent = "Peak " + dbfs(sA.peakDb) + " · crest " + sA.crestDb.toFixed(1) + " dB";
      if (rawB) rawB.textContent = "Peak " + dbfs(sB.peakDb) + " · crest " + sB.crestDb.toFixed(1) + " dB";
      paintIdleMeters();
      paintGain();
    }

    function paintIdleMeters() {
      if (!buffers) return;
      var s = current === "A" ? buffers.statsA : buffers.statsB;
      if (mPeak) mPeak.textContent = dbfs(s.peakDb);
      if (mRms) mRms.textContent = dbfs(s.rmsDb);
      if (mCrest) mCrest.textContent = fmtDb(s.crestDb, 1) + " dB";
    }

    function targetGain(id) {
      if (!buffers) return 0;
      if (id === "B") return (matchEl && matchEl.checked) ? buffers.matchGain : 1;
      return 1;
    }

    function paintGain() {
      if (!mGain) return;
      if (!buffers) { mGain.textContent = "—"; return; }
      var g = targetGain(current);
      if (g > 0.9995) mGain.textContent = "0.0 dB";
      else mGain.textContent = fmtDb(20 * Math.log10(Math.max(g, 1e-4)), 1) + " dB";
    }

    function applyGains(immediate) {
      if (!ctx || !gainA || !gainB) return;
      var now = ctx.currentTime;
      var gA = current === "A" ? targetGain("A") : 0;
      var gB = current === "B" ? targetGain("B") : 0;
      [gainA, gainB].forEach(function (node) { node.gain.cancelScheduledValues(now); });
      if (immediate) {
        gainA.gain.setValueAtTime(gA, now);
        gainB.gain.setValueAtTime(gB, now);
      } else {
        gainA.gain.setValueAtTime(gainA.gain.value, now);
        gainB.gain.setValueAtTime(gainB.gain.value, now);
        gainA.gain.linearRampToValueAtTime(gA, now + 0.025);
        gainB.gain.linearRampToValueAtTime(gB, now + 0.025);
      }
      paintGain();
    }

    function updatePlayingCopy() {
      if (!buffers) return;
      var matched = current === "B" && matchEl && matchEl.checked;
      var msg;
      if (current === "A") {
        msg = "Playing Master A · open — " + dbfs(buffers.statsA.rmsDb) + " RMS, crest " + buffers.statsA.crestDb.toFixed(1) + " dB. Switch to B mid-loop to hear the ceiling.";
      } else if (matched) {
        msg = "Playing Master B · crushed and matched — turned down " + fmtDb(Math.abs(buffers.matchDb), 1) + " dB to A’s RMS (" + dbfs(buffers.statsA.rmsDb) + "). Same loudness; listen for punch, depth and crunch.";
      } else {
        msg = "Playing Master B · crushed — " + dbfs(buffers.statsB.rmsDb) + " RMS, crest " + buffers.statsB.crestDb.toFixed(1) + " dB. That jump is level, not better dynamics.";
      }
      setStatus(msg);
      if (stateEl) stateEl.textContent = "Playing · " + (current === "A" ? "Master A" : "Master B") + (matched ? " · matched" : "") + " · 8-bar loop";
    }

    function startLoop() {
      if (raf) window.cancelAnimationFrame(raf);
      lastDraw = 0; lastMeter = 0;
      function frame(now) {
        if (!playing) return;
        raf = window.requestAnimationFrame(frame);
        var drawEvery = reduce ? 140 : 0;
        if (now - lastDraw >= drawEvery) {
          lastDraw = now;
          if (analyser && dataArr) analyser.getFloatTimeDomainData(dataArr);
          drawScope(dataArr);
        }
        if (now - lastMeter >= 110) {
          lastMeter = now;
          measureLive();
        }
      }
      raf = window.requestAnimationFrame(frame);
    }

    function measureLive() {
      if (!analyser || !dataArr) return;
      analyser.getFloatTimeDomainData(dataArr);
      var peak = 0, sum = 0, n = dataArr.length;
      for (var i = 0; i < n; i++) {
        var v = dataArr[i], a = v < 0 ? -v : v;
        if (a > peak) peak = a;
        sum += v * v;
      }
      var rms = Math.sqrt(sum / n);
      var pdb = 20 * Math.log10(Math.max(peak, 1e-5));
      var rdb = 20 * Math.log10(Math.max(rms, 1e-5));
      if (mPeak) mPeak.textContent = fmtDb(pdb, 1) + " dBFS";
      if (mRms) mRms.textContent = fmtDb(rdb, 1) + " dBFS";
      if (mCrest) mCrest.textContent = fmtDb(pdb - rdb, 1) + " dB";
    }

    function killSources() {
      [srcA, srcB].forEach(function (s) {
        if (!s) return;
        try { s.onended = null; } catch (e) {}
        try { s.stop(); } catch (e) {}
        try { s.disconnect(); } catch (e) {}
      });
      srcA = null; srcB = null;
      if (ctx && gainA && gainB) {
        gainA.gain.cancelScheduledValues(ctx.currentTime);
        gainB.gain.cancelScheduledValues(ctx.currentTime);
        gainA.gain.setValueAtTime(0, ctx.currentTime);
        gainB.gain.setValueAtTime(0, ctx.currentTime);
      }
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      playing = false;
    }

    function startPlayback() {
      if (playBtn.disabled) return;
      var c;
      try { c = getCtx(); } catch (e) {
        setFallback("The audio lab couldn’t open an AudioContext in this browser. The measured numbers and case files still tell the story.");
        return;
      }
      if (c.state === "suspended" && c.resume) {
        try {
          var p = c.resume();
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
      }
      playBtn.disabled = true;
      ensureBuffers().then(function (b) {
        killSources();
        srcA = c.createBufferSource(); srcA.buffer = b.A; srcA.loop = true;
        srcB = c.createBufferSource(); srcB.buffer = b.B; srcB.loop = true;
        srcA.connect(gainA);
        srcB.connect(gainB);
        playing = true;
        paintCanvasLabel();
        applyGains(true);
        var t = c.currentTime + 0.05;
        srcA.start(t);
        srcB.start(t);
        playBtn.disabled = false;
        playBtn.setAttribute("aria-pressed", "true");
        stopBtn.disabled = false;
        updatePlayingCopy();
        startLoop();
      }).catch(function () {
        playBtn.disabled = false;
      });
    }

    function stopPlayback(quiet) {
      killSources();
      paintCanvasLabel();
      playBtn.setAttribute("aria-pressed", "false");
      stopBtn.disabled = true;
      paintIdleMeters();
      paintGain();
      drawScope(null);
      if (!quiet) {
        setStatus("Stopped. Press Play to start the loop again — A and B always start together, so switching stays instant.");
        if (stateEl) stateEl.textContent = "Stopped · press Play to restart";
      }
    }

    function paintCanvasLabel() {
      if (!canvas) return;
      if (!playing) {
        canvas.setAttribute("aria-label", "Idle waveform display for the Listening Room loop; a live trace appears while the loop plays");
      } else {
        canvas.setAttribute("aria-label", current === "A"
          ? "Live waveform of Master A, the open master, while the loop plays"
          : "Live waveform of Master B, the crushed master, while the loop plays");
      }
    }

    function setMaster(id) {
      if (id !== "A" && id !== "B") return;
      current = id;
      var isA = id === "A";
      btnA.classList.toggle("is-active", isA);
      btnB.classList.toggle("is-active", !isA);
      btnA.setAttribute("aria-pressed", isA ? "true" : "false");
      btnB.setAttribute("aria-pressed", isA ? "false" : "true");
      if (whoEl) {
        whoEl.textContent = isA ? "Master A · Open" : "Master B · Crushed";
        whoEl.classList.toggle("is-b", !isA);
      }
      if (playing) {
        paintCanvasLabel();
        applyGains(false);
        updatePlayingCopy();
        drawScope(dataArr);
      } else {
        paintCanvasLabel();
        paintIdleMeters();
        paintGain();
        drawScope(null);
        if (buffers) {
          setStatus(isA
            ? "Master A selected — the open master, peaks at −3 dBFS with the chorus left room to lift. Press Play."
            : "Master B selected — the crushed master, peaks at −0.1 dBFS. Press Play, then switch to A mid-loop.");
        }
      }
    }

    btnA.addEventListener("click", function () { setMaster("A"); });
    btnB.addEventListener("click", function () { setMaster("B"); });
    playBtn.addEventListener("click", function () { startPlayback(); });
    stopBtn.addEventListener("click", function () { stopPlayback(false); });

    if (matchEl) {
      matchEl.addEventListener("change", function () {
        if (playing) {
          applyGains(false);
          updatePlayingCopy();
        } else if (buffers) {
          paintIdleMeters();
          paintGain();
          setStatus(matchEl.checked
            ? "Match loudness on: B will play " + fmtDb(Math.abs(buffers.matchDb), 1) + " dB quieter, at A’s RMS. Press Play."
            : "Match loudness off: each master plays at its own level. Press Play.");
        }
      });
    }

    window.addEventListener("resize", function () {
      if (canvas) drawScope(playing ? dataArr : null);
    }, { passive: true });

    stopBtn.disabled = true;
    paintGain();
    paintIdleMeters();
    drawScope(null);
  })();
})();
