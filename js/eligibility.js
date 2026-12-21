/* eligibility.js - Indicative eligibility checker (demo only) */
(function () {
  "use strict";
  var PFAP = window.PFAP;
  if (!PFAP) return;
  var form = PFAP.qs("#eligibility-form");
  if (!form) return;
  var ageEl = PFAP.qs("#age");
  var empEl = PFAP.qs("#employment-status");
  var incomeEl = PFAP.qs("#monthly-income");
  var catEl = PFAP.qs("#loan-category");
  var provEl = PFAP.qs("#province");
  var resultContent = PFAP.qs("#result-content");
  var resultPlaceholder = PFAP.qs("#result-placeholder");
  var resultBadge = PFAP.qs("#result-badge");
  var resultSummary = PFAP.qs("#result-summary");
  var resultReasons = PFAP.qs("#result-reasons");
  var resetBtn = PFAP.qs("#eligibility-reset");

  PFAP.populateSchemeSelect(catEl, true);
  PFAP.populateProvinceSelect(provEl);

  // Preselect from query
  var params = new URLSearchParams(window.location.search);
  var schemeParam = params.get("scheme");
  if (schemeParam && PFAP.getSchemeById(schemeParam)) catEl.value = schemeParam;

  function validate() {
    var ok = true;
    if (!PFAP.validateRequired(ageEl, "Age")) ok = false;
    else if (!PFAP.validateNumber(ageEl, "Age", { min: 18, max: 70, integer: true })) ok = false;
    if (!PFAP.validateRequired(empEl, "Employment status")) ok = false;
    if (!PFAP.validateRequired(incomeEl, "Monthly income")) ok = false;
    else if (!PFAP.validateNumber(incomeEl, "Monthly income", { min: 0, max: 5000000 })) ok = false;
    if (!PFAP.validateRequired(catEl, "Loan category")) ok = false;
    if (!PFAP.validateRequired(provEl, "Province/territory")) ok = false;
    return ok;
  }

  function evaluate() {
    var scheme = PFAP.getSchemeById(catEl.value);
    var age = Number(ageEl.value);
    var income = Number(incomeEl.value);
    var emp = empEl.value;
    var province = provEl.value;
    var criteria = scheme.eligibilityCriteria;
    var reasons = [];
    var passCount = 0;
    var totalChecks = 4;

    if (age >= criteria.minAge && age <= criteria.maxAge) {
      passCount++;
      reasons.push("Age (" + age + ") is within the illustrative range for " + scheme.name + " (" + criteria.minAge + "-" + criteria.maxAge + ").");
    } else {
      reasons.push("Age (" + age + ") is outside the illustrative range for " + scheme.name + " (" + criteria.minAge + "-" + criteria.maxAge + ").");
    }

    if (income >= criteria.minIncome) {
      passCount++;
      reasons.push("Monthly income meets the illustrative minimum guidance (PKR " + criteria.minIncome.toLocaleString("en-PK") + "+).");
    } else {
      reasons.push("Monthly income is below the illustrative minimum guidance for this scheme (PKR " + criteria.minIncome.toLocaleString("en-PK") + "+).");
    }

    if (criteria.employment.indexOf(emp) !== -1) {
      passCount++;
      reasons.push("Employment status is acceptable for this demo scheme.");
    } else {
      reasons.push("Employment status may not match the typical profile for this demo scheme (illustrative guidance).");
    }

    if (province) {
      passCount++;
      reasons.push("Province/territory selected: " + province + " (demo eligibility is available across Pakistan).");
    }

    var result, summary, badgeClass;
    if (passCount === totalChecks) {
      result = "Indicatively Eligible";
      summary = "Based on the information provided, you appear indicatively eligible for the " + scheme.name + " (demo).";
      badgeClass = "badge badge-success";
    } else if (passCount >= 2) {
      result = "Conditionally Eligible";
      summary = "You may be conditionally eligible for the " + scheme.name + ". Some illustrative criteria need review.";
      badgeClass = "badge badge-warn";
    } else {
      result = "Not Indicatively Eligible";
      summary = "Based on the information provided, you do not currently meet the illustrative criteria for the " + scheme.name + ".";
      badgeClass = "badge badge-danger";
    }

    resultPlaceholder.hidden = true;
    resultContent.hidden = false;
    resultBadge.className = badgeClass;
    resultBadge.textContent = result;
    resultSummary.textContent = summary;
    resultReasons.innerHTML = "<ul style='margin:0.5rem 0 0; padding-left:1.2rem;'>" + reasons.map(function (r) { return "<li>" + PFAP.escapeHtml(r) + "</li>"; }).join("") + "</ul>";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    PFAP.clearFormErrors(form);
    if (!validate()) { PFAP.focusFirstInvalid(form); return; }
    evaluate();
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      PFAP.clearFormErrors(form);
      resultContent.hidden = true;
      resultPlaceholder.hidden = false;
      resultBadge.textContent = "Result";
      resultBadge.className = "badge";
      resultSummary.textContent = "";
      resultReasons.innerHTML = "";
    });
  }
})();
