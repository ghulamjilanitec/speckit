/* calculator.js - Loan repayment estimator (demo only) */
(function () {
  "use strict";
  var PFAP = window.PFAP;
  if (!PFAP) return;
  var form = PFAP.qs("#calculator-form");
  if (!form) return;
  var schemeEl = PFAP.qs("#calc-scheme");
  var amountEl = PFAP.qs("#loan-amount");
  var monthsEl = PFAP.qs("#repayment-months");
  var rateEl = PFAP.qs("#markup-rate");
  var placeholder = PFAP.qs("#calc-placeholder");
  var content = PFAP.qs("#calc-result-content");
  var outMonthly = PFAP.qs("#out-monthly");
  var outTotal = PFAP.qs("#out-total");
  var outMarkup = PFAP.qs("#out-markup");
  var summary = PFAP.qs("#calc-summary");
  var resetBtn = PFAP.qs("#calc-reset");

  PFAP.populateSchemeSelect(schemeEl, true);
  var params = new URLSearchParams(window.location.search);
  var schemeParam = params.get("scheme");
  if (schemeParam && PFAP.getSchemeById(schemeParam)) {
    schemeEl.value = schemeParam;
    applySchemeDefaults();
  }

  function applySchemeDefaults() {
    var s = PFAP.getSchemeById(schemeEl.value);
    var hint = PFAP.qs("#hint-amount");
    if (s) {
      rateEl.value = String(s.illustrativeMarkupRateAnnual);
      amountEl.min = String(s.minAmountPKR);
      amountEl.max = String(s.maxAmountPKR);
      if (hint) hint.textContent = "Allowed range for " + s.name + ": " + s.amountRangeLabel + " (illustrative).";
      if (!amountEl.value) amountEl.placeholder = "e.g., " + Math.round((s.minAmountPKR + s.maxAmountPKR) / 4);
    } else {
      rateEl.value = rateEl.value || "10";
      amountEl.min = "1000";
      amountEl.max = "10000000";
      if (hint) hint.textContent = "Enter an amount within the selected scheme range.";
    }
  }

  function validate() {
    var ok = true;
    var s = PFAP.getSchemeById(schemeEl.value);
    var minAmt = s ? s.minAmountPKR : 1000;
    var maxAmt = s ? s.maxAmountPKR : 10000000;
    if (!PFAP.validateRequired(amountEl, "Loan amount")) ok = false;
    else if (!PFAP.validateNumber(amountEl, "Loan amount", { min: minAmt, max: maxAmt })) ok = false;
    if (!PFAP.validateRequired(monthsEl, "Repayment period")) ok = false;
    else if (!PFAP.validateNumber(monthsEl, "Repayment period", { min: 6, max: 120, integer: true })) ok = false;
    if (!PFAP.validateRequired(rateEl, "Markup rate")) ok = false;
    else if (!PFAP.validateNumber(rateEl, "Markup rate", { min: 1, max: 30 })) ok = false;
    return ok;
  }

  function calculate() {
    var amount = Number(amountEl.value);
    var months = Number(monthsEl.value);
    var rate = Number(rateEl.value);
    var totalMarkup = amount * (rate / 100) * (months / 12);
    var totalRepayment = amount + totalMarkup;
    var monthly = totalRepayment / months;
    outMonthly.textContent = PFAP.formatPKR(Math.round(monthly));
    outTotal.textContent = PFAP.formatPKR(Math.round(totalRepayment));
    outMarkup.textContent = PFAP.formatPKR(Math.round(totalMarkup));
    var scheme = PFAP.getSchemeById(schemeEl.value);
    var schemeText = scheme ? (" for " + scheme.name) : "";
    summary.textContent = "Estimate" + schemeText + ": borrowing " + PFAP.formatPKR(amount) + " over " + months + " months at an illustrative " + rate + "% annual markup results in an estimated monthly installment of " + PFAP.formatPKR(Math.round(monthly)) + ". This is a demo estimate only.";
    placeholder.hidden = true;
    content.hidden = false;
  }

  schemeEl.addEventListener("change", function () { applySchemeDefaults(); PFAP.clearError(amountEl); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    PFAP.clearFormErrors(form);
    if (!validate()) { PFAP.focusFirstInvalid(form); return; }
    calculate();
  });
  if (resetBtn) resetBtn.addEventListener("click", function () {
    PFAP.clearFormErrors(form);
    content.hidden = true;
    placeholder.hidden = false;
    summary.textContent = "";
    setTimeout(applySchemeDefaults, 0);
  });
})();
