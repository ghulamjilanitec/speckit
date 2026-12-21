/* tracking.js - Demo tracking lookup (local static data only) */
(function () {
  "use strict";
  var PFAP = window.PFAP;
  if (!PFAP) return;
  var form = PFAP.qs("#tracking-form");
  if (!form) return;
  var input = PFAP.qs("#tracking-number");
  var result = PFAP.qs("#tracking-result");
  var resetBtn = PFAP.qs("#tracking-reset");

  function normalize(v) { return (v || "").trim().toUpperCase(); }
  function statusClass(status) {
    var s = (status || "").toLowerCase();
    if (s.indexOf("approved") !== -1 || s.indexOf("decision") !== -1) return "badge-success";
    if (s.indexOf("action") !== -1) return "badge-danger";
    return "badge-warn";
  }

  function renderNotFound(value) {
    result.innerHTML = '<div class="form-message error" style="display:block;">' +
      '<strong>No demo record found</strong>' +
      '<p>We could not find a sample application for "<span>' + PFAP.escapeHtml(value) + '</span>". This is a demonstration lookup only. Try a sample ID such as <strong>PFAP-2026-0001</strong>.</p>' +
      '</div>';
  }

  function renderRecord(rec) {
    var steps = ["Received", "Under Verification", "Decision / Action"];
    var activeIndex = 0;
    var st = rec.status.toLowerCase();
    if (st.indexOf("verification") !== -1) activeIndex = 1;
    if (st.indexOf("approved") !== -1 || st.indexOf("decision") !== -1 || st.indexOf("action") !== -1) activeIndex = 2;
    result.innerHTML =
      '<div class="card" style="box-shadow:none;">' +
        '<div class="card-top"><span class="badge ' + statusClass(rec.status) + '">' + PFAP.escapeHtml(rec.status) + '</span><span class="badge badge-demo">Demo record</span></div>' +
        '<p><strong>Tracking number:</strong> ' + PFAP.escapeHtml(rec.trackingNumber) + '</p>' +
        '<p><strong>Applicant (demo):</strong> ' + PFAP.escapeHtml(rec.applicantLabel) + '</p>' +
        '<p><strong>Scheme:</strong> ' + PFAP.escapeHtml(rec.schemeName) + '</p>' +
        '<p><strong>Last updated:</strong> ' + PFAP.escapeHtml(rec.lastUpdated) + ' (illustrative)</p>' +
        '<p><strong>Status details:</strong> ' + PFAP.escapeHtml(rec.statusDescription) + '</p>' +
        '<div class="status-track" aria-label="Demo progress indicator">' +
          steps.map(function (step, i) { return '<span class="status-step' + (i <= activeIndex ? ' active' : '') + '">' + PFAP.escapeHtml(step) + '</span>'; }).join('') +
        '</div>' +
      '</div>';
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    PFAP.clearError(input);
    var value = (input.value || "").trim();
    if (!value) { PFAP.showError(input, "Please enter a demo tracking number."); input.focus(); return; }
    var rec = (PFAP.data.trackingRecords || []).find(function (r) { return normalize(r.trackingNumber) === normalize(value); });
    if (rec) renderRecord(rec); else renderNotFound(value);
  });

  if (resetBtn) resetBtn.addEventListener("click", function () {
    PFAP.clearError(input);
    result.innerHTML = '<p class="small">No search performed yet. Enter a demo tracking number to view a sample status.</p>';
  });
})();
