/* application.js - Demo application form (no transmission/storage) */
(function () {
  "use strict";
  var PFAP = window.PFAP;
  if (!PFAP) return;
  var form = PFAP.qs("#application-form");
  if (!form) return;
  var fullName = PFAP.qs("#full-name");
  var cnic = PFAP.qs("#cnic");
  var phone = PFAP.qs("#phone");
  var email = PFAP.qs("#email");
  var province = PFAP.qs("#province");
  var scheme = PFAP.qs("#loan-scheme");
  var amount = PFAP.qs("#requested-amount");
  var notes = PFAP.qs("#notes");
  var ack = PFAP.qs("#acknowledge");
  var message = PFAP.qs("#app-message");
  var resetBtn = PFAP.qs("#app-reset");
  var docList = PFAP.qs("#doc-checklist");

  PFAP.populateProvinceSelect(province);
  PFAP.populateSchemeSelect(scheme, true);

  var params = new URLSearchParams(window.location.search);
  var schemeParam = params.get("scheme");
  if (schemeParam && PFAP.getSchemeById(schemeParam)) {
    scheme.value = schemeParam;
    updateSchemeUI();
  }

  function updateSchemeUI() {
    var s = PFAP.getSchemeById(scheme.value);
    var hint = PFAP.qs("#hint-amount");
    if (s) {
      amount.min = String(s.minAmountPKR);
      amount.max = String(s.maxAmountPKR);
      if (hint) hint.textContent = "Requested amount must be within " + s.amountRangeLabel + " (illustrative).";
      if (docList) {
        docList.innerHTML = s.requiredDocuments.map(function (d) { return "<li>" + PFAP.escapeHtml(d) + "</li>"; }).join("");
      }
    } else {
      amount.min = "1";
      amount.removeAttribute("max");
      if (hint) hint.textContent = "Amount must be within the selected scheme's demo range.";
      if (docList) {
        docList.innerHTML = "<li>Copy of CNIC (demonstration only)</li><li>Proof of income or business activity</li><li>Recent bank statement</li><li>One passport-size photograph</li>";
      }
    }
  }

  function validate() {
    var ok = true;
    if (!PFAP.validateRequired(fullName, "Full name")) ok = false;
    else if (fullName.value.trim().length < 2) { PFAP.showError(fullName, "Full name must be at least 2 characters."); ok = false; }
    else { PFAP.clearError(fullName); }

    if (!PFAP.validateRequired(cnic, "CNIC number")) ok = false;
    else if (!PFAP.validateCNIC(cnic)) ok = false;

    if (!PFAP.validateRequired(phone, "Phone number")) ok = false;
    else if (!PFAP.validatePhone(phone)) ok = false;

    if (!PFAP.validateRequired(email, "Email address")) ok = false;
    else if (!PFAP.validateEmail(email)) ok = false;

    if (!PFAP.validateRequired(province, "Province/territory")) ok = false;
    if (!PFAP.validateRequired(scheme, "Loan scheme")) ok = false;

    var s = PFAP.getSchemeById(scheme.value);
    var minAmt = s ? s.minAmountPKR : 1;
    var maxAmt = s ? s.maxAmountPKR : 10000000;
    if (!PFAP.validateRequired(amount, "Requested amount")) ok = false;
    else if (!PFAP.validateNumber(amount, "Requested amount", { min: minAmt, max: maxAmt })) ok = false;

    if (notes && notes.value.length > 500) { PFAP.showError(notes, "Notes must be 500 characters or fewer."); ok = false; }
    else if (notes) { PFAP.clearError(notes); }

    if (!ack.checked) {
      var err = PFAP.qs("#err-ack");
      if (err) err.textContent = "You must confirm the demo notice before continuing.";
      ok = false;
    } else {
      var err2 = PFAP.qs("#err-ack");
      if (err2) err2.textContent = "";
    }
    return ok;
  }

  scheme.addEventListener("change", function () { updateSchemeUI(); PFAP.clearError(scheme); PFAP.clearError(amount); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    PFAP.hideFormMessage(message);
    PFAP.clearFormErrors(form);
    var ackErr = PFAP.qs("#err-ack"); if (ackErr) ackErr.textContent = "";
    if (!validate()) { PFAP.focusFirstInvalid(form); return; }
    // Do NOT store or transmit any personal data. Show demo confirmation only.
    var selected = PFAP.getSchemeById(scheme.value);
    var schemeName = selected ? selected.name : "Selected scheme";
    PFAP.showFormMessage(message, "success", "Demo submission received (non-functional)", "Thank you. This is a demonstration confirmation only. Your application for " + schemeName + " was NOT transmitted, stored, or submitted to any government authority. No personal data was collected.");
    form.reset();
    updateSchemeUI();
  });

  if (resetBtn) resetBtn.addEventListener("click", function () {
    PFAP.clearFormErrors(form);
    PFAP.hideFormMessage(message);
    var ackErr = PFAP.qs("#err-ack"); if (ackErr) ackErr.textContent = "";
    setTimeout(updateSchemeUI, 0);
  });
})();
