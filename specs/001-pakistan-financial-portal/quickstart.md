# Quickstart / Validation Guide: Pakistan Financial Assistance Portal

**Date**: 2026-12-21  
**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

This guide validates the planned frontend-only portal. It contains no implementation
code. Run these checks during/after implementation (tasks phase).

## Prerequisites

- A modern desktop browser (Chrome, Edge, Firefox, or Safari).
- A way to open static HTML files locally (double-click/open file, or a simple static
  file server if preferred). No build step, package install, backend, or database.
- Browser DevTools for responsive/console checks.
- Optional: keyboard-only navigation and a screen reader smoke check.

## Setup

1. Ensure you are on feature context `001-pakistan-financial-portal` and the spec/plan
   artifacts exist under `specs/001-pakistan-financial-portal/`.
2. After implementation exists, open `index.html` in a browser (or serve the repo root
   as static files).
3. Keep DevTools Console open to confirm no runtime errors during interactions.

## Validation Scenarios

### VS-001 — Home / Discovery (US1, SC-001, SC-006, SC-008)

1. Open `index.html`.
2. **Expect**: header with portal name/logo and nav links; hero headline + primary CTA;
   featured loan schemes; illustrative statistics clearly labelled demo/illustrative;
   "How It Works"; eligibility overview; FAQ area; footer.
3. Click primary CTA and each "Learn More" control.
4. **Expect**: every control navigates to an existing page/section (no 404/dead end).
5. Confirm fictional-demo notice is visible.

### VS-002 — Loan Schemes (US1, SC-002)

1. Open `schemes.html`.
2. **Expect**: exactly 5 cards: Small Business (PKR 100,000-2,000,000), Youth Startup
   (PKR 100,000-1,500,000), Agriculture (PKR 200,000-3,000,000), Education Support
   (PKR 50,000-500,000), Housing Assistance (PKR 500,000-5,000,000).
3. Use the filter control to narrow schemes, then reset/show all.
4. **Expect**: visible cards match filter; reset restores all 5; amounts remain
   labelled illustrative/demo.

### VS-003 — Eligibility Checker (US2, SC-003, SC-005)

1. Open `eligibility.html`.
2. Submit empty form. **Expect**: field-specific errors; no result shown.
3. Enter invalid age/income (e.g., age 10, income -1). **Expect**: clear errors.
4. Enter valid demo values (e.g., age 30, employed, income 50000, Small Business,
   Punjab) and submit. **Expect**: indicative result + reason + "official verification
   required" disclaimer.
5. Change loan category and re-submit. **Expect**: result updates.
6. Confirm no network request is made and no personal data is stored (DevTools Network
   / Application storage).

### VS-004 — Loan Calculator (US3, SC-004)

1. Open `calculator.html`.
2. Enter amount `500000`, period `24` months. **Expect**: monthly installment, total
   repayment, and estimated markup displayed; illustrative rate and disclaimer visible.
3. Enter invalid values (empty, 0, negative, non-numeric, out of range). **Expect**:
   field-specific errors; no incorrect/stale result displayed as valid.
4. Change inputs and recalculate. **Expect**: values update consistently.

Manual math spot-check (example): amount 500,000 PKR, 24 months, 10% annual markup:
total markup = 500,000 * 0.10 * (24/12) = 100,000; total repayment = 600,000;
monthly = 25,000.

### VS-005 — Application Information (US4, SC-005, SC-006)

1. Open `apply.html`.
2. **Expect**: applicant info, CNIC field labelled demonstration only, contact info,
   loan scheme, requested amount, required documents checklist; demo notice visible.
3. Submit with missing/invalid fields (bad email/phone/CNIC format). **Expect**:
   field-specific errors; no confirmation.
4. Enter valid demo values and submit. **Expect**: confirmation states submission is a
   non-functional demonstration and no data transmitted/stored/submitted to a
   government authority.
5. Confirm DevTools Network shows no form submission request; Application storage
   shows no personal data saved.

### VS-006 — Application Tracking (US5, SC-005, SC-006)

1. Open `tracking.html`.
2. Search empty/unknown ID (e.g., `ABC123`). **Expect**: friendly not-found demo
   message with sample ID hint.
3. Search a known sample ID (e.g., `PFAP-2026-0001`). **Expect**: sample status card
   with demo label.
4. Confirm page states tracking is demo-only and not connected to a real system.

### VS-007 — Policy, Departments, Contact/FAQ (US5, SC-006, SC-008)

1. Open `policy.html`. **Expect**: all required policy sections present and labelled
   illustrative/demo.
2. Open `departments.html`. **Expect**: exactly 6 fictional designations with
   role-appropriate descriptions; no real names/seals/official claims.
3. Open `contact.html`. **Expect**: demo-labelled contact info; inquiry form; FAQ
   accordion.
4. Submit invalid inquiry, then valid inquiry. **Expect**: errors then demo confirmation.
5. Toggle FAQ items by mouse and keyboard (Enter/Space). **Expect**: expand/collapse
   works; `aria-expanded` updates.

### VS-008 — Responsive & Accessibility Smoke (SC-007, SC-009)

1. Test viewports 320px, 768px, 1280px. **Expect**: no horizontal page scroll; no
   overlapping/hidden primary content; nav remains usable.
2. On mobile width, open/close nav menu. **Expect**: toggles reliably; links reachable.
3. Keyboard-only pass: Tab through header, forms, filters, accordions, buttons.
   **Expect**: visible focus, logical order, all controls operable.
4. Check form labels/errors are visible and associated with inputs.
5. Spot-check contrast for text/buttons against the specified palette.
6. Check DevTools Console for errors during page load and interactions.

## Exit Criteria

- All VS-001 through VS-008 pass.
- No broken links across the 9 pages.
- No network requests or storage writes for personal data.
- All demo/illustrative disclaimers visible in required contexts.