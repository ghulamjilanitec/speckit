/* schemes.js - Loan Schemes page (demo) */
(function () {
  "use strict";
  var PFAP = window.PFAP;
  if (!PFAP) return;
  var data = PFAP.data;
  var grid = PFAP.qs("#schemes-grid");
  var filter = PFAP.qs("#scheme-filter");
  var applyBtn = PFAP.qs("#apply-filter");
  var resetBtn = PFAP.qs("#reset-filter");
  var countEl = PFAP.qs("#results-count");
  var detailsEl = PFAP.qs("#scheme-details");
  if (!grid) return;

  function getFiltered() {
    var val = filter ? filter.value : "all";
    if (!val || val === "all") return data.loanSchemes.slice();
    return data.loanSchemes.filter(function (s) { return s.category === val; });
  }

  function render(list) {
    PFAP.renderSchemeCards(grid, list, { detailLink: "#" });
    PFAP.setText(countEl, "Showing " + list.length + " of " + data.loanSchemes.length + " schemes.");
    // wire learn more buttons
    PFAP.qsa("[data-scheme-link]", grid).forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        showDetails(btn.getAttribute("data-scheme-link"));
      });
    });
  }

  function showDetails(id) {
    var s = PFAP.getSchemeById(id);
    if (!s || !detailsEl) return;
    detailsEl.hidden = false;
    detailsEl.innerHTML =
      '<div class="card-top"><span class="badge">' + PFAP.escapeHtml(s.category) + '</span><span class="badge badge-demo">Illustrative demo</span></div>' +
      '<h3>' + PFAP.escapeHtml(s.name) + '</h3>' +
      '<p class="amount-range">' + PFAP.escapeHtml(s.amountRangeLabel) + '</p>' +
      '<p>' + PFAP.escapeHtml(s.eligibilitySummary) + '</p>' +
      '<p><strong>Illustrative markup rate (demo):</strong> ' + PFAP.escapeHtml(String(s.illustrativeMarkupRateAnnual)) + '% per annum (simple estimate)</p>' +
      '<p><strong>Required documents (demo checklist):</strong></p>' +
      '<ul>' + s.requiredDocuments.map(function (d) { return '<li>' + PFAP.escapeHtml(d) + '</li>'; }).join('') + '</ul>' +
      '<div class="form-actions mt-2">' +
        '<a class="btn btn-primary btn-sm" href="eligibility.html?scheme=' + encodeURIComponent(s.id) + '">Check Eligibility</a>' +
        '<a class="btn btn-outline-dark btn-sm" href="calculator.html?scheme=' + encodeURIComponent(s.id) + '">Estimate Repayment</a>' +
        '<a class="btn btn-secondary btn-sm" href="apply.html?scheme=' + encodeURIComponent(s.id) + '">View Application Info</a>' +
      '</div>' +
      '<p class="disclaimer-box mb-0"><strong>Disclaimer:</strong> ' + PFAP.escapeHtml(s.disclaimer) + '</p>';
    detailsEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    detailsEl.setAttribute("tabindex", "-1");
    detailsEl.focus({ preventScroll: true });
  }

  function applyFilter() { render(getFiltered()); if (detailsEl) { detailsEl.hidden = true; detailsEl.innerHTML = ""; } }
  function resetFilter() { if (filter) filter.value = "all"; render(data.loanSchemes.slice()); if (detailsEl) { detailsEl.hidden = true; detailsEl.innerHTML = ""; } }

  if (applyBtn) applyBtn.addEventListener("click", applyFilter);
  if (resetBtn) resetBtn.addEventListener("click", resetFilter);
  if (filter) filter.addEventListener("change", applyFilter);

  render(data.loanSchemes.slice());

  // Deep link support
  var params = new URLSearchParams(window.location.search);
  var schemeParam = params.get("scheme");
  if (schemeParam && PFAP.getSchemeById(schemeParam)) {
    if (filter) { filter.value = PFAP.getSchemeById(schemeParam).category; }
    render(getFiltered());
    showDetails(schemeParam);
  }
})();
