# Phase 0 Research: Pakistan Financial Assistance Portal

**Date**: 2026-12-21  
**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

All Technical Context items were resolvable from the spec and user constraints.
No NEEDS CLARIFICATION markers remain.

## Decisions

### 1. Site structure: multi-page static HTML
- **Decision**: Use 9 separate HTML pages at repo root (`index.html`, `schemes.html`,
  `eligibility.html`, `calculator.html`, `apply.html`, `tracking.html`, `policy.html`,
  `departments.html`, `contact.html`) with shared `css/` and `js/` assets.
- **Rationale**: Matches the spec's 9 required pages/sections, keeps navigation
  understandable, works by opening files or any static host, and avoids framework
  routing. Clear separation supports maintainability and accessibility landmarks.
- **Alternatives considered**: Single-page with JS section switching (simpler asset
  count but weaker deep-linking/page semantics and more JS state); template generator
  (rejected: adds tooling/build complexity not required).

### 2. Technology and dependency policy
- **Decision**: HTML5 semantic elements, CSS3 (custom properties, Flexbox/Grid,
  media queries), Vanilla JavaScript ES6+. No external libraries, fonts CDN required
  to function, frameworks, build tools, or package runtime.
- **Rationale**: Explicit user constraint (NFR-001). System font stack ensures the
  site works offline and avoids third-party dependency.
- **Alternatives considered**: Icon/font CDN (rejected: external dependency; icons
  will be inline SVG or Unicode/text labels); Tailwind/Bootstrap (forbidden).

### 3. Visual system
- **Decision**: Implement the specified palette as CSS custom properties:
  `--primary:#102B46`, `--secondary:#16865B`, `--bg:#F3F6F9`, `--card:#FFFFFF`,
  `--text:#1B2733`, plus derived neutral/border/danger/success tones for states
  with accessible contrast. Use consistent 8px spacing scale, 8-12px radii,
  subtle shadows, and restrained transitions (150-250ms).
- **Rationale**: Meets FR-007/FR-008 and accessibility contrast needs while keeping
  a professional public-sector look.
- **Alternatives considered**: Heavy animation/parallax (rejected: harms readability
  and professionalism).

### 4. Demo data model (static)
- **Decision**: Keep all demo data in `js/data.js` as plain objects/arrays:
  schemes (5), tracking records (sample set), departments (6), FAQs, and province
  list. Pages read data for rendering/filtering where needed; no mutation persisted.
- **Rationale**: Single source of truth prevents conflicting amounts/terms (FR-045),
  avoids duplication, and keeps content easy to audit.
- **Alternatives considered**: Hardcode every card independently per page (rejected:
  duplication/drift risk).

### 5. Eligibility checker rules (illustrative, transparent)
- **Decision**: Use simple, published-on-page indicative rules:
  - age 18-60 (general), with scheme-specific notes (e.g., Youth Startup 18-35,
    Education 18-45) shown as demo criteria.
  - monthly income > 0 and within a generous illustrative ceiling.
  - employment status must match scheme-appropriate options (e.g., unemployed/student
    acceptable for some schemes; business owner for business loan) as indicative rules.
  - province must be selected (any Pakistan province/territory accepted).
  Result states: "Indicatively Eligible", "Conditionally Eligible" (meets some but
  not all criteria), or "Not Indicatively Eligible", with a reason list and mandatory
  official-verification disclaimer.
- **Rationale**: Satisfies FR-020–FR-023 with transparent, testable behavior and no
  false claim of real verification.
- **Alternatives considered**: Opaque/pass-fail only (rejected: less helpful; reason
  required by spec).

### 6. Loan calculator formula (illustrative)
- **Decision**: Use a simple flat markup estimate, displayed with assumptions:
  - Inputs: loan amount (PKR), repayment period (months), illustrative annual markup
    rate shown as a fixed demo value (e.g., 10% p.a., labelled illustrative).
  - `totalMarkup = principal * (annualRate / 100) * (months / 12)`
  - `totalRepayment = principal + totalMarkup`
  - `monthlyInstallment = totalRepayment / months`
  Values formatted as PKR with two-decimal precision. Bounds validated against scheme
  ranges where a scheme is selected (or general min/max when not scheme-bound).
- **Rationale**: Easy for citizens to understand, deterministic for testing, and
  clearly labelled as an estimate (FR-024–FR-027).
- **Alternatives considered**: Amortized compound-interest formula (rejected: more
  complex to explain; not requested; could imply real banking terms).

### 7. Forms, validation, and no-data-handling
- **Decision**: All forms use native HTML constraints plus JS validation for clear
  field-specific messages. On submit: `preventDefault()`, validate, show inline
  errors or a demo confirmation panel. No network requests, no form action to a
  server, no LocalStorage/sessionStorage/cookies for personal data, no console
  logging of personal field values.
- **Rationale**: Directly satisfies FR-030–FR-032, FR-041, NFR-002, NFR-006.
- **Alternatives considered**: Native-only validation (rejected: inconsistent messages
  and weaker control over demo-confirmation flow).

### 8. Application tracking demo behavior
- **Decision**: Provide 3-5 sample tracking IDs in `data.js` (e.g., `PFAP-2026-0001`)
  with statuses such as Received, Under Verification, Conditionally Approved,
  Action Required, Decision Issued. Unknown/empty input shows a friendly not-found
  demo message and suggests a sample ID.
- **Rationale**: Meets FR-033–FR-035 with deterministic manual test cases.
- **Alternatives considered**: Random/generated statuses (rejected: not testable and
  could confuse users).

### 9. Accessibility and responsiveness
- **Decision**: Semantic landmarks (`header`, `nav`, `main`, `footer`, `section`),
  one `h1` per page, labelled inputs, `aria-expanded`/`aria-controls` for
  mobile nav and accordions, visible `:focus-visible` styles, skip-to-content link,
  responsive layouts via CSS Grid/Flexbox, and mobile menu button keyboard-operable.
- **Rationale**: Meets FR-009–FR-011, FR-044, SC-007, SC-009.
- **Alternatives considered**: Div-based layout (rejected: fails semantics/a11y).

### 10. Testing approach (constraint-compatible)
- **Decision**: Use manual acceptance testing documented in `quickstart.md` as the
  executable verification baseline (viewport checks, keyboard checks, form
  validation, calculator math, tracking lookup, link audit, console-error check).
  During implementation, tasks will define checks before code changes per story.
- **Rationale**: No automated test framework is permitted/installed; constitution's
  test-first intent is preserved by making acceptance checks explicit and required
  before implementation work in task ordering.
- **Alternatives considered**: Adding a JS test runner (rejected: external dependency/
  tooling beyond constraints and current project scope).
