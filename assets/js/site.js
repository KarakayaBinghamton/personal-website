// Site behaviour: theme, mobile menu, email options, photo colour toggle,
// active section in the menu, back-to-top button, typing effect, reveal on scroll.
// Every part checks that its elements exist, so one page can never break another.
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function on(el, type, fn, opts) { if (el) el.addEventListener(type, fn, opts || false); }

  // ---------- theme ----------
  (function () {
    var btn = document.querySelector(".theme-toggle");
    if (!btn) return;
    function current() {
      var set = root.getAttribute("data-theme");
      if (set === "light" || set === "dark") return set;
      return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    function label() {
      var next = current() === "dark" ? "light" : "dark";
      btn.setAttribute("aria-label", "Switch to " + next + " theme");
      btn.setAttribute("title", "Switch to " + next + " theme");
    }
    on(btn, "click", function () {
      var next = current() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) { /* storage unavailable */ }
      label();
    });
    label();
  })();

  // ---------- mobile menu ----------
  (function () {
    var btn = document.querySelector(".menu-toggle");
    var nav = document.getElementById("site-nav");
    var header = document.querySelector(".site-header");
    if (!btn || !nav) return;

    function isOpen() { return btn.getAttribute("aria-expanded") === "true"; }
    function setOpen(open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    on(btn, "click", function () { setOpen(!isOpen()); });
    on(nav, "click", function (e) { if (e.target.closest && e.target.closest("a")) setOpen(false); });
    on(document, "keydown", function (e) {
      if ((e.key === "Escape" || e.key === "Esc") && isOpen()) { setOpen(false); btn.focus(); }
    });
    on(document, "click", function (e) {
      if (isOpen() && header && !header.contains(e.target)) setOpen(false);
    });
    if (window.matchMedia) {
      var wide = window.matchMedia("(min-width: 52.01rem)");
      var onChange = function () { if (wide.matches) setOpen(false); };
      if (wide.addEventListener) wide.addEventListener("change", onChange);
      else if (wide.addListener) wide.addListener(onChange);
    }
  })();

  // ---------- email options ----------
  (function () {
    var trigger = document.querySelector("[data-email-trigger]");
    var menu = document.getElementById("email-menu");
    var actions = trigger && trigger.parentNode;
    if (!trigger || !menu || !actions) return;
    var address = trigger.getAttribute("data-address") || "";
    var copyBtn = menu.querySelector("[data-copy]");
    var status = menu.querySelector(".copy-status");

    trigger.setAttribute("role", "button");
    trigger.setAttribute("aria-haspopup", "true");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", "email-menu");

    function place() {
      var left = trigger.offsetLeft;
      var maxLeft = Math.max(0, actions.clientWidth - menu.offsetWidth);
      menu.style.left = Math.min(left, maxLeft) + "px";
      menu.style.top = (trigger.offsetTop + trigger.offsetHeight + 10) + "px";
    }
    function isOpen() { return !menu.hidden; }
    function open() {
      menu.hidden = false;
      if (status) status.textContent = "";
      trigger.setAttribute("aria-expanded", "true");
      place();
      var first = menu.querySelector("a, button");
      if (first) first.focus({ preventScroll: true });
    }
    function close(returnFocus) {
      if (!isOpen()) return;
      menu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (returnFocus) trigger.focus({ preventScroll: true });
    }

    on(trigger, "click", function (e) {
      e.preventDefault();
      if (isOpen()) close(false); else open();
    });
    on(trigger, "keydown", function (e) {
      if (e.key === " " || e.key === "Spacebar") { e.preventDefault(); if (isOpen()) close(false); else open(); }
    });
    on(document, "keydown", function (e) {
      if ((e.key === "Escape" || e.key === "Esc") && isOpen()) close(true);
    });
    on(document, "click", function (e) {
      if (isOpen() && !menu.contains(e.target) && !trigger.contains(e.target)) close(false);
    });
    on(menu, "focusout", function (e) {
      var to = e.relatedTarget;
      if (isOpen() && to && !menu.contains(to) && to !== trigger) close(false);
    });
    on(window, "resize", function () { if (isOpen()) place(); });
    on(menu, "click", function (e) {
      var link = e.target.closest && e.target.closest("a");
      if (link) setTimeout(function () { close(false); }, 150);
    });

    function fallbackCopy(text) {
      return new Promise(function (resolve, reject) {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "0";
        ta.style.left = "0";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) { /* older browsers */ }
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        if (ok) resolve(); else reject(new Error("copy failed"));
      });
    }
    function copy(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
      }
      return fallbackCopy(text);
    }
    on(copyBtn, "click", function () {
      copy(address).then(function () {
        if (status) status.textContent = "Copied: " + address;
      }, function () {
        if (status) status.textContent = "Could not copy. The address is shown above.";
      });
      if (copyBtn) copyBtn.focus({ preventScroll: true });
    });
  })();

  // ---------- photo: black and white until hovered or tapped ----------
  (function () {
    var btn = document.querySelector(".portrait");
    if (!btn) return;
    on(btn, "click", function () {
      var pressed = btn.getAttribute("aria-pressed") === "true";
      btn.setAttribute("aria-pressed", pressed ? "false" : "true");
      btn.setAttribute("aria-label", pressed ? "Show the photo in color" : "Show the photo in black and white");
    });
  })();

  // ---------- highlight the section in view ----------
  (function () {
    var links = Array.prototype.slice.call(document.querySelectorAll(".nav-list a[data-spy]"));
    if (!links.length || !("IntersectionObserver" in window)) return;
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("data-spy")] = a; });
    function activate(id) {
      links.forEach(function (a) {
        var hit = a.getAttribute("data-spy") === id;
        a.classList.toggle("is-active", hit);
        if (hit) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting && byId[en.target.id]) activate(en.target.id); });
    }, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  })();

  // ---------- back to top ----------
  (function () {
    var btn = document.querySelector(".to-top");
    if (!btn) return;
    var ticking = false;
    function update() {
      ticking = false;
      btn.classList.toggle("show", (window.pageYOffset || document.documentElement.scrollTop) > 600);
    }
    on(window, "scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  // ---------- typing effect for the role line ----------
  (function () {
    var el = document.querySelector(".typed");
    if (!el || reduceMotion) return;
    var phrases = (el.getAttribute("data-phrases") || "").split("|").filter(Boolean);
    if (!phrases.length) return;
    var text = el.textContent;
    var index = -1;
    var deleting = true;

    function step() {
      if (deleting) {
        text = text.slice(0, -1);
        el.textContent = text;
        if (!text.length) {
          deleting = false;
          index = (index + 1) % phrases.length;
          return setTimeout(step, 350);
        }
        return setTimeout(step, 35);
      }
      var target = phrases[index];
      text = target.slice(0, text.length + 1);
      el.textContent = text;
      if (text === target) {
        deleting = true;
        return setTimeout(step, 2400);
      }
      return setTimeout(step, 70);
    }
    setTimeout(step, 2600);
  })();

  // ---------- reveal cards as they scroll into view ----------
  (function () {
    var items = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    if (!items.length || reduceMotion || !("IntersectionObserver" in window)) return;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) el.classList.add("in");
    });
    root.classList.add("reveal-on");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    items.forEach(function (el) { if (!el.classList.contains("in")) io.observe(el); });
    on(window, "beforeprint", function () { items.forEach(function (el) { el.classList.add("in"); }); });
  })();
})();
