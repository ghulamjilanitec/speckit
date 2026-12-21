/* Main shared JS - Pakistan Financial Assistance Portal (demo only) */
(function () {
  "use strict";

  var data = window.PFAP_DATA || {};

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function formatPKR(amount) {
    var n = Number(amount);
    if (!isFinite(n)) return "PKR 0";
    return "PKR " + n.toLocaleString("en-PK", { maximumFractionDigits: 0 });
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getSchemeById(id) {
    return (data.loanSchemes || []).find(function (s) { return s.id === id; }) || null;
  }

  function setText(el, text) { if (el) el.textContent = text; }

  // Mobile nav
  function initNav() {
    var toggle = qs(".nav-toggle");
    var nav = qs("#primary-nav");
    if (!toggle || !nav) return;
    function close() {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    }
    function open() {
      nav.classList.add("open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close menu");
    }
    toggle.addEventListener("click", function () {
      var expanded = toggle.getAttribute("aria-expanded") === "true";
      if (expanded) close(); else open();
    });
    qsa("a", nav).forEach(function (a) {
      a.addEventListener("click", function () { if (window.innerWidth <= 900) close(); });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    window.addEventListener("resize", function () { if (window.innerWidth > 900) { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); } });
  }

  // Active nav link
  function initActiveNav() {
    var path = window.location.pathname.split("/").pop() || "index.html";
    qsa(".main-nav a").forEach(function (a) {
      var href = a.getAttribute("href");
      if (href === path || (path === "" && href === "index.html")) {
        a.classList.add("active");
        a.setAttribute("aria-current", "page");
      }
    });
  }

  // Accordion
  function initAccordions(root) {
    qsa(".accordion-trigger", root || document).forEach(function (btn) {
      if (btn.dataset.bound === "true") return;
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      if (!panel) return;
      btn.dataset.bound = "true";
      btn.addEventListener("click", function () {
        var expanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!expanded));
        panel.hidden = expanded;
        panel.classList.toggle("open", !expanded);
        var icon = btn.querySelector(".acc-icon");
        if (icon) icon.textContent = expanded ? "+" : "\u2212";
      });
    });
  }

  // Smooth scroll for in-page anchors
  function initSmoothScroll() {
    qsa('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (!id || id === "#") return;
        var target = qs(id);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: "smooth", block: "start" });
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        }
      });
    });
  }

  // Form helpers
  function showError(input, message) {
    var field = input.closest(".field") || input.parentElement;
    var err = field ? qs(".error-msg", field) : null;
    if (err) err.textContent = message;
    input.setAttribute("aria-invalid", "true");
    if (err) { input.setAttribute("aria-describedby", err.id); }
  }
  function clearError(input) {
    var field = input.closest(".field") || input.parentElement;
    var err = field ? qs(".error-msg", field) : null;
    if (err) err.textContent = "";
    input.removeAttribute("aria-invalid");
  }
  function clearFormErrors(form) { qsa("input, select, textarea", form).forEach(clearError); }

  function validateRequired(input, label) {
    var val = (input.value || "").trim();
    if (!val) { showError(input, label + " is required."); return false; }
    clearError(input); return true;
  }
  function validateEmail(input) {
    var val = (input.value || "").trim();
    var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    if (!ok) { showError(input, "Enter a valid email address (e.g., name@example.com)."); return false; }
    clearError(input); return true;
  }
  function validatePhone(input) {
    var val = (input.value || "").trim();
    var ok = /^(\+92|0)?3\d{2}[- ]?\d{7}$/.test(val) || /^(\+92|0)?\d{10,11}$/.test(val.replace(/[\s-]/g, ""));
    if (!ok) { showError(input, "Enter a valid phone number (e.g., 0300-1234567)."); return false; }
    clearError(input); return true;
  }
  function validateCNIC(input) {
    var val = (input.value || "").trim();
    var ok = /^\d{5}-\d{7}-\d{1}$/.test(val);
    if (!ok) { showError(input, "Enter CNIC in demo format 12345-1234567-1."); return false; }
    clearError(input); return true;
  }
  function validateNumber(input, label, opts) {
    var raw = (input.value || "").trim();
    var n = Number(raw);
    if (raw === "" || !isFinite(n)) { showError(input, label + " must be a valid number."); return false; }
    if (opts.min !== undefined && n < opts.min) { showError(input, label + " must be at least " + opts.min + "."); return false; }
    if (opts.max !== undefined && n > opts.max) { showError(input, label + " must be no more than " + opts.max + "."); return false; }
    if (opts.integer && !Number.isInteger(n)) { showError(input, label + " must be a whole number."); return false; }
    clearError(input); return true;
  }
  function focusFirstInvalid(form) {
    var first = qs('[aria-invalid="true"]', form);
    if (first) first.focus();
  }

  // Render helpers for shared data
  function renderSchemeCards(container, schemes, options) {
    if (!container) return;
    options = options || {};
    container.innerHTML = schemes.map(function (s) {
      var detailLink = options.detailLink || ("schemes.html?scheme=" + encodeURIComponent(s.id));
      return '<article class="card scheme-card" data-category="' + escapeHtml(s.category) + '" data-scheme-id="' + escapeHtml(s.id) + '">' +
        '<div class="card-top"><span class="badge">' + escapeHtml(s.category) + '</span>' +
        '<span class="badge badge-demo">Illustrative demo</span></div>' +
        '<h3>' + escapeHtml(s.name) + '</h3>' +
        '<p class="amount-range">' + escapeHtml(s.amountRangeLabel) + '</p>' +
        '<p>' + escapeHtml(s.eligibilitySummary) + '</p>' +
        '<div class="card-actions">' +
          '<a class="btn btn-secondary btn-sm" href="' + escapeHtml(detailLink) + '" data-scheme-link="' + escapeHtml(s.id) + '">Learn More</a>' +
        '</div>' +
      '</article>';
    }).join("");
  }

  function renderFAQ(container, items, limit) {
    if (!container) return;
    var list = typeof limit === "number" ? items.slice(0, limit) : items;
    container.innerHTML = list.map(function (item, idx) {
      var panelId = "faq-panel-" + item.id;
      var btnId = "faq-btn-" + item.id;
      return '<div class="accordion-item">' +
        '<h3 class="accordion-heading">' +
          '<button class="accordion-trigger" id="' + escapeHtml(btnId) + '" aria-expanded="false" aria-controls="' + escapeHtml(panelId) + '">' +
            '<span>' + escapeHtml(item.question) + '</span>' +
            '<span class="acc-icon" aria-hidden="true">+</span>' +
          '</button>' +
        '</h3>' +
        '<div class="accordion-panel" id="' + escapeHtml(panelId) + '" role="region" aria-labelledby="' + escapeHtml(btnId) + '" hidden>' +
          '<p>' + escapeHtml(item.answer) + '</p>' +
        '</div>' +
      '</div>';
    }).join("");
    initAccordions();
  }

  function populateSchemeSelect(select, includePlaceholder) {
    if (!select) return;
    var opts = (includePlaceholder ? '<option value="">Select a loan scheme</option>' : '');
    opts += (data.loanSchemes || []).map(function (s) {
      return '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>';
    }).join("");
    select.innerHTML = opts;
  }

  function populateProvinceSelect(select) {
    if (!select) return;
    var opts = '<option value="">Select province/territory</option>';
    opts += (data.provinces || []).map(function (p) { return '<option value="' + escapeHtml(p) + '">' + escapeHtml(p) + '</option>'; }).join("");
    select.innerHTML = opts;
  }

  function showFormMessage(el, type, title, message) {
    if (!el) return;
    el.className = "form-message " + type;
    el.innerHTML = "<strong>" + escapeHtml(title) + "</strong><p>" + escapeHtml(message) + "</p>";
    el.hidden = false;
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function hideFormMessage(el) { if (el) { el.hidden = true; el.innerHTML = ""; el.className = "form-message"; } }

  // Expose minimal shared API (no PII logging functions)
  window.PFAP = {
    data: data,
    qs: qs,
    qsa: qsa,
    formatPKR: formatPKR,
    escapeHtml: escapeHtml,
    getSchemeById: getSchemeById,
    setText: setText,
    showError: showError,
    clearError: clearError,
    clearFormErrors: clearFormErrors,
    validateRequired: validateRequired,
    validateEmail: validateEmail,
    validatePhone: validatePhone,
    validateCNIC: validateCNIC,
    validateNumber: validateNumber,
    focusFirstInvalid: focusFirstInvalid,
    renderSchemeCards: renderSchemeCards,
    renderFAQ: renderFAQ,
    populateSchemeSelect: populateSchemeSelect,
    populateProvinceSelect: populateProvinceSelect,
    showFormMessage: showFormMessage,
    hideFormMessage: hideFormMessage,
    initAccordions: initAccordions
  };

  function initContactForm() {
    var form = qs("#contact-form");
    if (!form) return;
    var name = qs("#contact-name");
    var email = qs("#contact-email");
    var subject = qs("#contact-subject");
    var msg = qs("#contact-message");
    var out = qs("#contact-form-message");
    var resetBtn = qs("#contact-reset");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      hideFormMessage(out);
      clearFormErrors(form);
      var ok = true;
      if (!validateRequired(name, "Full name")) ok = false;
      else if (name.value.trim().length < 2) { showError(name, "Full name must be at least 2 characters."); ok = false; }
      if (!validateRequired(email, "Email address")) ok = false;
      else if (!validateEmail(email)) ok = false;
      if (!validateRequired(subject, "Subject")) ok = false;
      if (!validateRequired(msg, "Message")) ok = false;
      else if (msg.value.trim().length < 10) { showError(msg, "Please enter a message of at least 10 characters."); ok = false; }
      if (!ok) { focusFirstInvalid(form); return; }
      showFormMessage(out, "success", "Demo inquiry received (non-functional)", "Thank you. This is a demonstration confirmation only. Your message was not transmitted or stored, and no real support request was created.");
      form.reset();
    });
    if (resetBtn) resetBtn.addEventListener("click", function () { clearFormErrors(form); hideFormMessage(out); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    initActiveNav();
    initAccordions();
    initSmoothScroll();
    initContactForm();
    // Render home featured schemes
    var homeSchemes = qs("#home-schemes");
    if (homeSchemes && data.loanSchemes) {
      renderSchemeCards(homeSchemes, data.loanSchemes.slice(0, 3));
    }
    // Render home FAQ preview
    var homeFaq = qs("#home-faq");
    if (homeFaq && data.faqs) {
      renderFAQ(homeFaq, data.faqs, 4);
    }
    // Render contact FAQ full
    var contactFaq = qs("#contact-faq");
    if (contactFaq && data.faqs) {
      renderFAQ(contactFaq, data.faqs);
    }
    // Render departments
    var deptGrid = qs("#departments-grid");
    if (deptGrid && data.departments) {
      deptGrid.innerHTML = data.departments.map(function (d) {
        return '<article class="card dept-card">' +
          '<div class="dept-icon" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 21h18M4 18h16M6 18V10m4 8V10m4 8V10m4 8V10M2 10l10-7 10 7H2z"/></svg></div>' +
          '<h3>' + escapeHtml(d.title) + '</h3>' +
          '<p>' + escapeHtml(d.responsibilities) + '</p>' +
          '<p class="demo-inline-note"><span class="badge badge-demo">Fictional</span> ' + escapeHtml(d.demoLabel) + '</p>' +
        '</article>';
      }).join("");
    }
  });
})();



