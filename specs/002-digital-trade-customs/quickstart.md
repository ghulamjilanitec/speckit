# Quickstart & Validation Guide

**Feature**: Digital Trade & Customs Management System  
**Branch**: `002-digital-trade-customs`  
**Spec**: [spec.md](./spec.md) | **Data Model**: [data-model.md](./data-model.md) | **Contracts**: [contracts/](./contracts/)

## Prerequisites
- Modern browser (Chrome/Edge/Firefox) and a local static server (e.g., `npx serve .` or `python -m http.server` — only for local dev, not part of the app stack).
- For live mode: Firebase project with Auth (Email/Password), Firestore, Storage, and `firebase/firestore.rules` + `firebase/storage.rules` deployed.
- For demo mode: no credentials required. Leave `trade-portal/js/config/firebase.config.js` absent (or with placeholder values / `FIREBASE_READY = false`) to use seeded fictional sample data.

## Setup
1. All paths below are relative to `trade-portal/` (the application root). Copy `js/config/firebase.config.example.js` to `js/config/firebase.config.js` and fill in project config plus `FIREBASE_READY = true` only if using live Firebase. Never commit real keys to public demo deployments; `firebase.config.js` is gitignored.
2. Deploy rules and indexes (live mode only): `firebase deploy --only firestore:rules,firestore:indexes,storage` (uses `trade-portal/firebase.json`).
3. Serve `trade-portal/` over HTTP (ES modules require HTTP, not `file://`): `npx serve .` or `python -m http.server 8080`.
4. Open `http://localhost:8080/index.html` (redirects to `login.html`).
   - Demo mode shows a persistent "DEMO MODE — Fictional sample data only" banner and offers one-click demo role switching for walkthroughs.
   - Live mode starts at `login.html` with registration, email verification, and password reset flows.

## Validation Scenarios (End-to-End)

Run these in order for acceptance. All numbers/counts must reflect stored records (no hardcoded stats).

| # | Scenario | Steps | Expected Outcome |
|---|---|---|---|
| 1 | Auth & RBAC | Register/sign in as importer; attempt to open `admin.html` directly | Redirected/denied; sees only own organization data |
| 2 | Org isolation | Sign in as Organization A user; search Organization B GD number | "Not found or not authorized"; no B data shown |
| 3 | Create & submit GD | New declaration → enter trader/shipment/goods line items → save draft → edit → submit | Unique `GD-YYYY-XXXXXX`, totals recalculated, status `submitted`, audit entry created |
| 4 | Challan generation | Sign in as finance officer/admin → generate challan for submitted GD | Unique `CH-YYYY-XXXXXX`, charge breakdown, total payable, status `unpaid` |
| 5 | Simulated payment | Initiate simulated payment with success and with failure | Success -> `paid`, receipt generated, GD advances to `payment_received`; failure -> `failed`, retry possible; labeled "Simulated" |
| 6 | Documents | Upload allowed file to GD; attempt disallowed/oversized file | Valid file stored/listed; invalid rejected with clear message |
| 7 | LPCO | Submit LPCO application → reviewer rejects with reason → applicant views status | Status and reason visible; approval download available when approved |
| 8 | Assessment | Assessor reviews GD, adds notes, requests documents, flags or approves | Assessment saved, notifications generated, status follows transition map |
| 9 | Tracking | Track by GD number and by challan number | Timeline shows only recorded events; later stages not auto-marked |
| 10 | Dashboard & reports | Compare KPI cards and report rows to stored records; filter by date; export CSV/print | Exact match; CSV/print reflect filtered subset; empty state for no matches |
| 11 | Admin | Change a user's role/status; view audit log | Role takes effect immediately; action logged |
| 12 | Responsive | Test on desktop (1440px), tablet (768px), mobile (360px) | Collapsible sidebar usable; no blocking horizontal overflow |

## Negative / Security Checks
- Unauthenticated access to any protected page redirects to sign-in.
- Non-admin calling admin action via console/service layer is denied (and denied attempt logged where applicable).
- No real bank/government integration is claimed in UI or documents; all demo data labeled.
- No secret keys appear in bundled JS.

## References
- Detailed field/state rules: [data-model.md](./data-model.md)
- Service boundaries & permission matrix: [contracts/module-contracts.md](./contracts/module-contracts.md)
- Backend rules: [contracts/security-rules-contract.md](./contracts/security-rules-contract.md)
