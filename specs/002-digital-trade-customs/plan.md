# Implementation Plan: Digital Trade & Customs Management System

**Branch**: `002-digital-trade-customs` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/002-digital-trade-customs/spec.md`

## Summary

Deliver a professional, responsive, demo-capable Digital Trade & Customs Management System inspired by Pakistan Single Window, with original branding ("TradePort" working name) and no government affiliation. The system covers role-based access, Goods Declarations, challans/simulated payments, LPCO, documents, assessment/audit, tracking, reporting, notifications/support, and an admin panel. Technical approach: a modular HTML5/CSS3/vanilla-JS (ES6+) single-page-style multi-page app backed by Firebase Auth, Firestore, Storage, and Security Rules, with a clearly labeled local demo mode (seeded in-browser data + mock auth/session) when Firebase credentials are not configured.

## Technical Context

**Language/Version**: HTML5, CSS3, JavaScript (ES6 modules)  
**Primary Dependencies**: Firebase JS SDK (Auth, Firestore, Storage) via CDN/modules; no frontend frameworks; browser-native APIs (Fetch not required for core); optional lightweight client-side PDF/CSV generation using browser print/PDF and Blob download (no server dependency)  
**Storage**: Firebase Firestore (records), Firebase Storage (documents/uploads); local demo mode uses seeded in-memory data persisted to browser localStorage under a `demo:` namespace (explicitly labeled)  
**Testing**: Manual acceptance testing per quickstart + browser-based smoke checks; ESLint/Prettier optional if added later (not required for MVP); no CI assumed  
**Target Platform**: Modern desktop/tablet/mobile browsers (Chrome/Edge/Firefox current); static hosting compatible (Firebase Hosting or any static server)  
**Project Type**: Web application (static frontend + Firebase BaaS; no custom server)  
**Performance Goals**: Dashboard and list views render first meaningful content within 2 seconds on broadband for typical demo datasets (<5k records); search/filter updates within 1 second for <1k visible rows; file upload feedback within 1 second of selection  
**Constraints**: No React/Angular/Vue/PHP/Python; no secret keys in frontend; RBAC enforced in UI and Firestore/Storage rules; demo mode must be visibly labeled and never claim real government/bank integration; payments simulated; accessible keyboard-operable controls; responsive down to 360px width  
**Scale/Scope**: ~15-20 screens/views, 12 data entities, 7 roles, single-organization-per-user model (plus admin cross-org); demo dataset sized for walkthrough (dozens of records, not millions)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Source | Status | Notes |
|------|--------|--------|-------|
| Specification-first | Constitution I | PASS | Approved spec exists at `specs/002-digital-trade-customs/spec.md` before planning. |
| Test-first / Red-Green-Refactor | Constitution II | PASS (planned) | Quickstart defines executable acceptance checks; implementation phase will write/execute failing checks before feature completion. Browser/manual test scripts will be recorded per story. |
| Integration testing | Constitution III | PASS (planned) | Quickstart includes end-to-end workflow checks covering auth↔RBAC↔declarations↔challans↔documents↔tracking boundaries. |
| Simplicity / YAGNI | Constitution IV | PASS | No backend server/framework; Firebase BaaS + static frontend; simulated payments only as required. |
| Observability & versioning | Constitution V | PASS (planned) | Structured audit logs for sensitive actions; app versioned in config; status/timeline events recorded. No public API versioning beyond document/app version label. |
| PowerShell scripts / templates | Additional Constraints | PASS | Planning uses `.specify/scripts/powershell/` and `.specify/templates/`. |
| No app source before approved spec | Additional Constraints | PASS | This phase produces planning artifacts only. |
| Phase order | Workflow | PASS | specify (done) → plan (this) → tasks → implement. |

**Post-design re-check**: PASS. Data model, contracts, and quickstart introduce no constitution violations. Demo-mode localStorage adapter is justified as a required fallback (spec FR-032) and is isolated behind a service interface so it does not leak into business rules.

## Project Structure

### Documentation (this feature)

```text
specs/002-digital-trade-customs/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── module-contracts.md
│   ├── firestore-schema.md
│   └── security-rules-contract.md
└── tasks.md             # created by /speckit.tasks (not this command)
```

### Source Code (repository root)

```text
index.html                     # landing/redirect to login or dashboard
login.html
register.html
forgot-password.html
dashboard.html
declarations.html
declaration-new.html
declaration-detail.html
challans.html
challan-detail.html
payments.html
lpco.html
documents.html
tracking.html
reports.html
admin.html
support.html
profile.html
settings.html

assets/
├── images/                    # original logo/icons/illustrations (no PSW branding)
└── fonts/                     # optional self-hosted fonts

css/
├── base.css                   # reset, variables, typography
├── layout.css                 # shell, sidebar, topbar, grid
├── components.css             # cards, tables, forms, badges, modals, toasts
├── pages.css                  # page-specific adjustments
└── responsive.css             # breakpoints

js/
├── app.js                     # bootstrap, auth gate, route/page init
├── config/
│   ├── firebase.config.example.js
│   ├── firebase.config.js     # local, gitignored
│   ├── app.config.js          # app name, demo flag, enums, status rules
│   └── roles.js               # role/permission map
├── services/
│   ├── auth-service.js
│   ├── db-service.js          # Firestore adapter
│   ├── storage-service.js
│   ├── demo-data-service.js   # local demo adapter + seed data
│   └── audit-service.js
├── modules/
│   ├── auth.js
│   ├── dashboard.js
│   ├── declarations.js
│   ├── challans.js
│   ├── payments.js
│   ├── lpco.js
│   ├── documents.js
│   ├── tracking.js
│   ├── reports.js
│   ├── admin.js
│   ├── notifications.js
│   └── support.js
├── components/
│   ├── sidebar.js
│   ├── topbar.js
│   ├── table.js
│   ├── modal.js
│   ├── toast.js
│   ├── badge.js
│   └── timeline.js
└── utils/
    ├── validators.js
    ├── formatters.js
    ├── id.js                  # GD/challan/reference generators
    ├── csv.js
    ├── pdf.js                 # print/PDF helpers
    ├── permissions.js
    └── dom.js

firebase/
├── firestore.rules
├── storage.rules
├── firestore.indexes.json
└── seed/
    └── demo-seed.json         # fictional demo data (clearly labeled)

tests/
├── manual/
│   └── acceptance-checklist.md
└── smoke/
    └── smoke.js               # optional browser-run smoke assertions for demo mode

README.md
.gitignore
```

**Structure Decision**: Static multi-page web app (HTML pages + ES modules) with a shared shell and service layer. This matches the "no framework / no backend server" constraint while keeping modules testable and isolating Firebase/demo persistence behind services. A single-page router is intentionally avoided to keep navigation simple and debuggable.

## Phase Plan (Implementation Sequencing)

> Phases below are planning output; execution happens during `/speckit.implement` after `/speckit.tasks`.

### Phase 1 - Foundation (P1 / MVP enabler)
- Project skeleton, shared layout shell, responsive theme, component primitives.
- Firebase config bootstrap + demo-mode detection/banner.
- Auth (register/login/reset/logout/profile), role model, route guards.
- Firestore/Storage security rules baseline and audit logging.

### Phase 2 - Core Trade Flow (P1 / MVP)
- Organization/company profile + user-organization binding.
- Dashboard shell with real aggregations (empty-state safe).
- Goods Declaration CRUD, draft/submit workflow, line items, calculations, GD reference generation, list/detail/print.

### Phase 3 - Payments (P1)
- Challan generation from eligible GD, charge breakdown, statuses.
- Simulated payment flow, receipt generation, payment history, overdue handling, notifications.

### Phase 4 - Documents & LPCO (P2)
- Document upload/preview/download, attachment to GD/LPCO, validation.
- LPCO application workflow, review/approve/reject with reason, status tracking.

### Phase 5 - Assessment, Tracking, Support (P2)
- Assessment review/notes/flag/request-documents.
- Unified tracking timeline by GD/declaration/challan reference.
- Notifications center + support tickets.

### Phase 6 - Admin & Reports (P3)
- Admin panel for users/companies/roles/records/tickets/audit logs.
- Reports with filters, CSV export, print/PDF, monthly summary.

### Phase 7 - Hardening & QA
- Security rules verification, permission negative tests, responsive/accessibility pass.
- End-to-end acceptance run (quickstart), bug fixes, README/setup polish.

## Complexity Tracking

No constitution violations requiring justification.
