/* ============================================================
   txiaiw — interactions
   Theme · menu · scroll reveals · filters · WhatsApp form
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- theme ---------- */
  var toggle = document.getElementById("themeToggle");
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function paintMeta() {
    if (!themeMeta) return;
    themeMeta.setAttribute("content", root.dataset.theme === "dark" ? "#0c0c0c" : "#f5f5f0");
  }
  paintMeta();

  if (toggle) {
    toggle.setAttribute("aria-pressed", root.dataset.theme === "dark" ? "true" : "false");
    toggle.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    toggle.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("tx-theme", next); } catch (e) {}
      toggle.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
      toggle.setAttribute("aria-label", next === "dark" ? "Switch to light theme" : "Switch to dark theme");
      paintMeta();
    });
  }

  var systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  systemTheme.addEventListener("change", function (e) {
    var stored = null;
    try { stored = localStorage.getItem("tx-theme"); } catch (err) {}
    if (!stored) {
      root.dataset.theme = e.matches ? "dark" : "light";
      paintMeta();
    }
  });

  /* ---------- header + progress ---------- */
  var header = document.querySelector(".site-header");
  var progress = document.querySelector(".progress");
  var robot = document.querySelector(".hero-robot");
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 18);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
    }
    if (robot && !reduce && window.innerWidth > 860) {
      robot.style.transform = "translate3d(0," + Math.min(y * 0.055, 36) + "px,0)";
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var burger = document.querySelector(".burger");
  var mobileMenu = document.getElementById("mobileMenu");

  function setMenu(open) {
    body.classList.toggle("menu-open", open);
    if (burger) burger.setAttribute("aria-expanded", open ? "true" : "false");
    if (mobileMenu) mobileMenu.setAttribute("aria-hidden", open ? "false" : "true");
    if (open && mobileMenu) {
      var first = mobileMenu.querySelector("a");
      if (first) first.focus({ preventScroll: true });
    } else if (burger) {
      burger.focus({ preventScroll: true });
    }
  }

  if (burger && mobileMenu) {
    burger.addEventListener("click", function () {
      setMenu(!body.classList.contains("menu-open"));
    });
    mobileMenu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && body.classList.contains("menu-open")) setMenu(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 860 && body.classList.contains("menu-open")) setMenu(false);
    });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal, .reveal-mask");
  revealEls.forEach(function (el) {
    if (el.dataset.delay) el.style.setProperty("--d", el.dataset.delay + "s");
  });

  if (reduce || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- archive filters ---------- */
  var filterButtons = document.querySelectorAll("[data-filter]");
  var archiveCards = document.querySelectorAll("[data-cat]");
  var archiveCount = document.querySelector("[data-archive-count]");

  if (filterButtons.length && archiveCards.length) {
    var applyFilter = function (filter) {
      var shown = 0;
      archiveCards.forEach(function (card) {
        var cats = (card.getAttribute("data-cat") || "").split(" ");
        var match = filter === "all" || cats.indexOf(filter) !== -1;
        card.hidden = !match;
        if (match) {
          shown += 1;
          card.classList.add("is-in");
        }
      });
      if (archiveCount) {
        document.querySelectorAll("[data-archive-count]").forEach(function (el) {
          el.textContent = String(shown).padStart(2, "0");
        });
      }
      filterButtons.forEach(function (btn) {
        var active = btn.getAttribute("data-filter") === filter;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
    };

    filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyFilter(btn.getAttribute("data-filter"));
      });
    });
  }

  /* ---------- years ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- contact form ---------- */
  var form = document.getElementById("contactForm");
  if (form) {
    var name = form.querySelector("#cf-name");
    var type = form.querySelector("#cf-type");
    var budget = form.querySelector("#cf-budget");
    var timeline = form.querySelector("#cf-timeline");
    var message = form.querySelector("#cf-message");
    var preview = document.getElementById("waPreviewText");
    var status = document.getElementById("formStatus");
    var emailLink = document.getElementById("emailInstead");
    var WA_NUMBER = "919871222693";

    function buildMessage() {
      var n = (name && name.value.trim()) || "there";
      var t = (type && type.value) || "A new project";
      var b = (budget && budget.value) || "Not decided yet";
      var t2 = (timeline && timeline.value) || "Flexible";
      var m = (message && message.value.trim()) || "Tell me what you have in mind and I'll reply with next steps.";
      return "Hi txiaiw — I'm " + n + ".\n\nProject: " + t + "\nBudget: " + b + "\nTimeline: " + t2 + "\n\n" + m + "\n\nSent from your portfolio.";
    }

    function refreshPreview() {
      if (preview) preview.textContent = buildMessage();
      if (emailLink) {
        emailLink.href = "mailto:txiaiw@gmail.com?subject=" + encodeURIComponent("Project enquiry — " + ((name && name.value.trim()) || "Website")) + "&body=" + encodeURIComponent(buildMessage());
      }
    }

    [name, type, budget, timeline, message].forEach(function (field) {
      if (field) field.addEventListener("input", refreshPreview);
    });
    if (type) type.addEventListener("change", refreshPreview);
    if (budget) budget.addEventListener("change", refreshPreview);
    if (timeline) timeline.addEventListener("change", refreshPreview);
    refreshPreview();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(buildMessage());
      if (status) status.textContent = "Opening WhatsApp with your message…";
      window.open(url, "_blank", "noopener");
      window.setTimeout(function () {
        if (status) status.textContent = "If WhatsApp did not open, use the email link below.";
      }, 1600);
    });
  }
})();
