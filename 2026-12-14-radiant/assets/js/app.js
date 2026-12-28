/* RADIANT — Geminid Field Guide 2026
   Theme, UTC clock, canvas sky model, checklist, contact builder. */

(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- theme ---------- */

  const root = document.documentElement;
  const themeBtn = $("#themeToggle");
  if (themeBtn) {
    const sync = () => {
      themeBtn.setAttribute("aria-pressed", root.dataset.theme === "light");
      themeBtn.setAttribute("aria-label", `Switch to ${root.dataset.theme === "light" ? "night" : "day"} chart`);
    };
    themeBtn.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
      try { localStorage.setItem("radiant-theme", root.dataset.theme); } catch (e) {}
      sync();
      document.dispatchEvent(new CustomEvent("radiant:theme"));
    });
    sync();
  }

  /* ---------- UTC clock + peak status ---------- */

  const utcEl = $("#utcClock");
  const peakEl = $("#peakStatus");
  const peak = Date.parse("2026-12-14T14:00:00Z");

  function two(n) { return String(n).padStart(2, "0"); }

  function tickClock() {
    const now = new Date();
    if (utcEl) {
      utcEl.textContent = `${two(now.getUTCHours())}:${two(now.getUTCMinutes())}:${two(now.getUTCSeconds())} UTC`;
    }
    if (peakEl) {
      const diff = peak - now.getTime();
      if (diff > 0) {
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        peakEl.textContent = `PEAK IN ${h}H ${two(m)}M`;
      } else if (now.getTime() < peak + 8 * 3600000) {
        peakEl.textContent = "PEAK HOUR · 14:00 UTC";
      } else if (now.getTime() < Date.parse("2026-12-20T00:00:00Z")) {
        peakEl.textContent = "SHOWER ACTIVE TO 20 DEC";
      } else {
        peakEl.textContent = "2026 CAMPAIGN COMPLETE";
      }
    }
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ---------- reveal ---------- */

  const revealEls = $$(".rise, .draw, .bars");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- canvas sky ---------- */

  const canvas = $("#skyCanvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const hero = canvas.parentElement;
    const scrub = $("#timeScrub");
    const timeOut = $("#skyTime");
    const rateOut = $("#skyRate");
    const altOut = $("#skyAlt");
    const stateOut = $("#skyState");
    let W = 0;
    let H = 0;
    let dpr = 1;
    let stars = [];
    let meteors = [];
    let value = 8; // 18:00 + 8h = 02:00
    let palette = {};
    let last = 0;
    let raf = 0;
    let visible = true;
    let pointerX = 0;
    let pointerY = 0;
    let pointerTargetX = 0;
    let pointerTargetY = 0;

    const lerp = (a, b, t) => a + (b - a) * t;

    function readPalette() {
      const s = getComputedStyle(root);
      palette = {
        star: s.getPropertyValue("--star").trim() || "rgba(233,223,206,.9)",
        copper: s.getPropertyValue("--copper").trim() || "#b8734a",
        warm: s.getPropertyValue("--warm").trim() || "#d4a574",
        line: s.getPropertyValue("--line").trim() || "rgba(196,181,160,.22)",
        ink: s.getPropertyValue("--ink").trim() || "#c4b5a0",
        light: root.dataset.theme === "light"
      };
    }

    function makeStars() {
      stars = [];
      const count = Math.max(90, Math.min(260, Math.round((W * H) / 8000)));
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 1.55 + 0.45,
          a: Math.random() * 0.5 + 0.35,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.5 + 0.15
        });
      }
    }

    function size() {
      const r = hero.getBoundingClientRect();
      W = Math.max(320, r.width);
      H = Math.max(420, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      makeStars();
    }

    function altitude(t) {
      // Radiant altitude across 18:00 -> 06:00, peaking around 02:00.
      const table = [ [0, 4], [1, 10], [2, 19], [3, 30], [4, 42], [5, 53], [6, 62], [7, 68], [8, 70], [9, 64], [10, 52], [11, 32], [12, 9] ];
      const i = Math.min(table.length - 2, Math.floor(t));
      const f = t - i;
      return lerp(table[i][1], table[i + 1][1], f);
    }

    function rateAt(t, alt) {
      const base = 5 + 122 * Math.pow(Math.max(0, alt) / 70, 1.55);
      const peakBoost = 1 + 0.18 * Math.exp(-Math.pow((t - 8) / 2.1, 2));
      return Math.round(base * peakBoost);
    }

    function radiantPoint() {
      const alt = altitude(value);
      const rx = W * 0.76 + pointerX * 12;
      const ry = H * (0.86 - (alt / 70) * 0.55) + pointerY * 8;
      return { x: rx, y: ry, alt };
    }

    function newMeteor() {
      const rad = radiantPoint();
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * 30;
      const speed = 320 + Math.random() * 420;
      const life = 0.35 + Math.random() * 0.85;
      return {
        x: rad.x + Math.cos(angle) * distance,
        y: rad.y + Math.sin(angle) * distance,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        max: life,
        width: 0.7 + Math.random() * 1.1
      };
    }

    function drawStars(now) {
      ctx.clearRect(0, 0, W, H);
      stars.forEach((s) => {
        const flicker = reduceMotion ? 1 : 0.72 + Math.sin(now * 0.0012 * s.speed + s.phase) * 0.28;
        ctx.globalAlpha = s.a * flicker;
        ctx.fillStyle = palette.star;
        ctx.fillRect(s.x, s.y, s.r, s.r);
      });
      ctx.globalAlpha = 1;
    }

    function drawRadiant() {
      const rad = radiantPoint();
      ctx.save();
      ctx.strokeStyle = palette.line;
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rad.x, rad.y, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rad.x, rad.y, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = palette.copper;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(rad.x - 8, rad.y);
      ctx.lineTo(rad.x + 8, rad.y);
      ctx.moveTo(rad.x, rad.y - 8);
      ctx.lineTo(rad.x, rad.y + 8);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.copper;
      ctx.fillRect(rad.x - 1.5, rad.y - 1.5, 3, 3);
      ctx.restore();
    }

    function drawMeteors(dt) {
      const rad = radiantPoint();
      const rate = rateAt(value, rad.alt);
      // The model is read in real seconds; the sky is accelerated 10× so a
      // 150/hour radiant reads as roughly one meteor every couple of seconds.
      const spawnChance = reduceMotion ? 0 : (rate / 3600) * (Math.min(dt, 100) / 1000) * 10;
      if (Math.random() < spawnChance && meteors.length < 34) meteors.push(newMeteor());

      ctx.save();
      ctx.globalCompositeOperation = palette.light ? "source-over" : "lighter";
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        const step = Math.min(dt, 40) / 1000;
        m.x += m.vx * step;
        m.y += m.vy * step;
        m.life -= step;
        if (m.life <= 0 || m.x < -200 || m.x > W + 200 || m.y < -200 || m.y > H + 200) {
          meteors.splice(i, 1);
          continue;
        }
        const fade = Math.max(0, m.life / m.max);
        const tail = 0.045 + (1 - fade) * 0.02;
        const tx = m.x - m.vx * tail;
        const ty = m.y - m.vy * tail;
        const grad = ctx.createLinearGradient(tx, ty, m.x, m.y);
        grad.addColorStop(0, "transparent");
        grad.addColorStop(0.6, palette.copper);
        grad.addColorStop(1, palette.warm);
        ctx.globalAlpha = Math.min(1, fade * 1.6);
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.width;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
        ctx.globalAlpha = fade * 0.9;
        ctx.fillStyle = palette.warm;
        ctx.fillRect(m.x - 1, m.y - 1, 2, 2);
      }
      ctx.restore();
    }

    function frame(now) {
      if (!visible) return;
      const dt = last ? now - last : 16;
      last = now;
      pointerX += (pointerTargetX - pointerX) * 0.05;
      pointerY += (pointerTargetY - pointerY) * 0.05;
      drawStars(now);
      drawRadiant();
      drawMeteors(dt);
      raf = requestAnimationFrame(frame);
    }

    function drawStatic() {
      readPalette();
      drawStars(performance.now());
      drawRadiant();
      ctx.save();
      // A few still streaks so the sky reads as a shower even with motion off.
      const rad = radiantPoint();
      const rate = rateAt(value, rad.alt);
      const count = Math.max(3, Math.round(rate / 14));
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const len = 40 + Math.random() * 90;
        const dist = 40 + Math.random() * Math.max(W, H) * 0.55;
        const x = rad.x + Math.cos(a) * dist;
        const y = rad.y + Math.sin(a) * dist;
        ctx.globalAlpha = 0.35 + Math.random() * 0.4;
        ctx.strokeStyle = palette.copper;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - Math.cos(a) * len, y - Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.restore();
    }

    function labelTime(v) {
      const total = (18 * 60 + v * 60) % (24 * 60);
      return `${two(Math.floor(total / 60))}:${two(Math.round(total % 60))}`;
    }

    function updateReadouts() {
      const alt = altitude(value);
      const rate = rateAt(value, alt);
      if (timeOut) timeOut.textContent = labelTime(value);
      if (rateOut) rateOut.textContent = String(rate);
      if (altOut) altOut.textContent = `${Math.round(alt)}°`;
      if (stateOut) {
        stateOut.textContent =
          value < 2 ? "MOON UP" :
          value < 4 ? "MOON SETTING" :
          value < 8 ? "RATES CLIMBING" :
          value < 9.5 ? "RADIANT HIGH" : "DAWN NEAR";
      }
      if (scrub) {
        scrub.setAttribute("aria-valuetext", `${labelTime(value)}, radiant ${Math.round(alt)} degrees, modelled rate ${rate} per hour`);
      }
    }

    function onScrub() {
      value = Number(scrub.value);
      updateReadouts();
      if (reduceMotion) drawStatic();
    }

    readPalette();
    size();
    updateReadouts();
    if (scrub) {
      scrub.value = String(value);
      scrub.addEventListener("input", onScrub);
    }
    if (reduceMotion) {
      drawStatic();
    } else {
      raf = requestAnimationFrame(frame);
    }

    const resizeObserver = new ResizeObserver(() => {
      size();
      if (reduceMotion) drawStatic();
    });
    resizeObserver.observe(hero);

    if (!reduceMotion) {
      hero.addEventListener("pointermove", (e) => {
        const r = hero.getBoundingClientRect();
        pointerTargetX = ((e.clientX - r.left) / r.width - 0.5) * 2;
        pointerTargetY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      });
      hero.addEventListener("pointerleave", () => {
        pointerTargetX = 0;
        pointerTargetY = 0;
      });
    }

    document.addEventListener("visibilitychange", () => {
      visible = !document.hidden;
      if (visible && !reduceMotion) {
        last = 0;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      }
    });

    document.addEventListener("radiant:theme", () => {
      readPalette();
      if (reduceMotion) drawStatic();
      meteors = [];
    });
  }

  /* ---------- checklist ---------- */

  const checkWrap = $("#checkWrap");
  if (checkWrap) {
    const boxes = $$('input[type="checkbox"]', checkWrap);
    const countEl = $("#checkCount");
    const fillEl = $("#checkFill");
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem("radiant-checklist") || "[]"); } catch (e) {}
    if (Array.isArray(saved)) {
      boxes.forEach((box, i) => { box.checked = Boolean(saved[i]); });
    }
    const sync = () => {
      const done = boxes.filter((b) => b.checked).length;
      if (countEl) countEl.textContent = `${done} / ${boxes.length} packed`;
      if (fillEl) fillEl.style.width = `${(done / boxes.length) * 100}%`;
      try { localStorage.setItem("radiant-checklist", JSON.stringify(boxes.map((b) => b.checked))); } catch (e) {}
    };
    boxes.forEach((box) => box.addEventListener("change", sync));
    sync();
    const reset = $("#checkReset");
    if (reset) {
      reset.addEventListener("click", () => {
        boxes.forEach((box) => { box.checked = false; });
        sync();
      });
    }
  }

  /* ---------- contact form ---------- */

  const form = $("#signalForm");
  if (form) {
    const name = $("#cf-name");
    const email = $("#cf-email");
    const message = $("#cf-message");
    const preview = $("#waPreview");
    const wa = $("#waSend");
    const mail = $("#mailSend");
    const phone = "919871222693";
    let waHref = "";

    const build = () => {
      const n = (name.value || "there").trim();
      const m = message.value.trim();
      const e = email.value.trim();
      let text = `Hi txiaiw — I'm ${n}.\n\n${m || "(Add a message)"}`;
      if (e) text += `\n\nReply: ${e}`;
      text += "\n\nSent from Radiant.";
      return text;
    };

    const sync = () => {
      const text = build();
      if (preview) preview.textContent = text;
      waHref = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
      if (wa && wa.tagName === "A") wa.href = waHref;
      if (mail) {
        const subject = encodeURIComponent(`Signal from ${(name.value || "Radiant").trim()}`);
        const body = encodeURIComponent(text);
        mail.href = `mailto:txiaiw@gmail.com?subject=${subject}&body=${body}`;
      }
    };

    [name, email, message].forEach((el) => el.addEventListener("input", sync));
    sync();

    if (wa) {
      wa.addEventListener("click", (e) => {
        if (!message.value.trim()) {
          e.preventDefault();
          message.focus();
          message.setAttribute("aria-invalid", "true");
          return;
        }
        message.removeAttribute("aria-invalid");
        if (wa.tagName === "A") return;
        e.preventDefault();
        form.requestSubmit();
      });
    }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!message.value.trim()) {
        message.focus();
        message.setAttribute("aria-invalid", "true");
        return;
      }
      message.removeAttribute("aria-invalid");
      window.open(waHref, "_blank", "noopener");
    });
  }
})();
