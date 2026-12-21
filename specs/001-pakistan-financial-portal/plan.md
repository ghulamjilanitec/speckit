# Implementation Plan: Pakistan Financial Assistance Portal

**Branch**: `001-pakistan-financial-portal` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/001-pakistan-financial-portal/spec.md`

## Summary

Build a frontend-only, multi-page "Pakistan Financial Assistance Portal" that lets
citizens discover five demo loan schemes, check indicative eligibility, estimate
repayments, review a non-functional application form, look up sample tracking
statuses, and read demo policy/department/contact information. The delivery is
static HTML5, CSS3, and Vanilla JavaScript only (no frameworks, no backend, no
data transmission/storage), with a consistent government-style visual identity,
accessible responsive layouts, and explicit fictional-demo disclaimers wherever
content could be mistaken for a real government service.

## Technical Context

**Language/Version**: HTML5, CSS3, JavaScript (ES6+, browser-native; no TypeScript)  
**Primary Dependencies**: None (no frameworks/libraries; system fonts with web-safe
fallback stack; inline SVG/icons authored as part of the project assets)  
**Storage**: N/A (no persistence; no LocalStorage/SessionStorage for personal data;
demo tracking/scheme data is static in-page/JS constants)  
**Testing**: Manual browser acceptance testing per `quickstart.md`; DOM/behavior
verification via browser DevTools and keyboard/screen-size checks. (Automated test
frameworks are out of scope by constraint; test-first is satisfied in tasks by
defining acceptance checks before implementation tasks.)  
**Target Platform**: Current evergreen desktop and mobile browsers (Chrome, Edge,
Firefox, Safari); responsive viewports 320px–1440px+  
**Project Type**: Static multi-page web site (frontend-only)  
**Performance Goals**: Pages usable on first load without build step; interactive
actions (filter, calculate, validate, accordion, tracking lookup) update the UI
within 200 ms on a typical modern device; no layout shift that hides primary content  
**Constraints**: No React/Next/Vue/Angular/TypeScript/Bootstrap/Tailwind; no backend/
DB/API/server-side code; no personal-data transmission or storage; no real government
seals/impersonation; all amounts/rates/statuses/contacts labelled illustrative/demo;
accessible contrast and keyboard operability required  
**Scale/Scope**: 9 user-facing pages, 5 loan schemes, 6 demo department roles, ~10
FAQ items, 3-5 sample tracking records, 1 shared stylesheet, 1-3 small JS modules

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle / Gate | Status | Notes |
|---|---|---|
| I. Specification-First | PASS | `specs/001-pakistan-financial-portal/spec.md` exists with scope, acceptance criteria, and testable requirements before planning/implementation. |
| II. Test-First (NON-NEGOTIABLE) | PASS (with adaptation) | No automated test framework is used (constraint). The plan defines executable acceptance checks in `quickstart.md` and requires tasks to order verification steps before implementation for each story. Each story has independent manual test criteria in spec. |
| III. Integration Testing | PASS (adapted) | No backend/services. "Integration" for this static site means cross-page navigation, shared header/footer/JS behavior, and end-to-end form/calculator/tracking flows across components; these are covered by quickstart end-to-end scenarios. |
| IV. Simplicity and YAGNI | PASS | Multi-page static site, no build tooling, no dependencies, no persistence, no speculative features. Only spec-required pages/interactions. |
| V. Observability and Versioning | PASS (adapted) | No runtime service/log pipeline. Observability is satisfied by clear user-visible validation/status messages and a small console-error-free requirement (DevTools smoke check). Public-facing "interface" is the site pages; changes follow spec versioning via Spec Kit artifacts. No secrets/PII logged. |
| Additional Constraints (Spec Kit) | PASS | Spec/plan/tasks use `.specify/` templates and PowerShell scripts; no application source files created during specify/plan. |
| Workflow (specify→plan→tasks→implement) | PASS | Currently in plan phase; tasks/implementation follow after plan. |

**Gate result (pre-Phase 0)**: PASS — no violations requiring Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/001-pakistan-financial-portal/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── pages.md         # Page/section UI contract
│   └── client-data.md   # Demo data and interaction contract
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit.tasks - NOT created here)
```

### Source Code (repository root)

```text
index.html                 # Home
schemes.html               # Loan Schemes
eligibility.html           # Eligibility Checker
calculator.html            # Loan Calculator
apply.html                 # Application Information
tracking.html              # Application Tracking
policy.html                # Loan Policy
departments.html           # Administration and Departments
contact.html               # Contact and FAQ

assets/
├── icons/                 # Inline-SVG-friendly icon assets (if needed)
└── images/                # Decorative/demo images (optional, non-essential)

css/
├── styles.css             # Global tokens, layout, components, utilities
└── responsive.css         # Breakpoint/layout adjustments (or merged into styles.css)

js/
├── data.js                # Static demo data (schemes, tracking records, FAQs, depts)
├── main.js                # Shared behavior (mobile nav, accordion, smooth scroll, helpers)
├── schemes.js             # Scheme filter/details interactions
├── eligibility.js         # Eligibility form validation + indicative result
├── calculator.js          # Loan estimate calculation + validation
├── application.js         # Application/inquiry form validation + demo confirmation
└── tracking.js            # Demo tracking lookup
```

**Structure Decision**: Static multi-page site at repository root (HTML pages at
root for simple direct-open/file-hosting). Shared presentation in `css/` and
shared behavior in `js/` with small page-focused scripts to avoid duplication
while keeping Vanilla JS modular. No build step, no backend, no generated runtime.

## Phase 0: Research (complete)

See [research.md](./research.md). All technical/context unknowns resolved; no
NEEDS CLARIFICATION items remain.

## Phase 1: Design & Contracts (complete)

- Data model: [data-model.md](./data-model.md)
- Contracts: [contracts/pages.md](./contracts/pages.md),
  [contracts/client-data.md](./contracts/client-data.md)
- Validation guide: [quickstart.md](./quickstart.md)

## Constitution Check (post-design)

| Principle / Gate | Status | Notes |
|---|---|---|
| I. Specification-First | PASS | Design artifacts derive directly from spec FR/NFR/SC. |
| II. Test-First (NON-NEGOTIABLE) | PASS (adapted) | Quickstart defines acceptance checks to run before/alongside implementation; tasks phase will make checks explicit pre-implementation items. |
| III. Integration Testing | PASS (adapted) | Quickstart includes cross-page/end-to-end flows (nav, scheme->eligibility/calculator/apply, tracking, forms). |
| IV. Simplicity and YAGNI | PASS | No extra pages, no framework, no storage, no backend. JS split only by page responsibility. |
| V. Observability and Versioning | PASS (adapted) | User-visible status/validation messages specified; console-error-free smoke check included; no PII persistence/logging. |
| Additional Constraints (Spec Kit) | PASS | No application source files created; only planning artifacts generated. |

**Gate result (post-Phase 1)**: PASS.

## Complexity Tracking

> No constitution violations. Table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| (none) | — | — |
