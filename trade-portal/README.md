# TradePort — Digital Trade & Customs Management System

An original, independent web application inspired by digital trade single-window portals.
**TradePort is a demonstration product. It is NOT affiliated with any government authority,
customs department, or bank. All demo records are fictional and all payments are simulated.**

## Quick Start (Demo Mode — no credentials needed)

Serve this `trade-portal/` directory over HTTP (ES modules require HTTP, not `file://`):

```powershell
npx serve .
# or
python -m http.server 8080
```

Open `http://localhost:8080/index.html`. Demo mode is selected automatically when
`js/config/firebase.config.js` is absent or contains placeholder values. A persistent
"DEMO MODE — Fictional sample data only" banner is displayed throughout the app.

### Demo accounts (password `Demo@12345` for all accounts)

| Email | Role | Organization |
| --- | --- | --- |
| `super@tradeport.demo` | Super Administrator | Harborline Imports |
| `admin@tradeport.demo` | Administrator | Harborline Imports |
| `importer@tradeport.demo` | Importer | Harborline Imports |
| `exporter@tradeport.demo` | Exporter | Crescent Textile Exporters |
| `agent@tradeport.demo` | Customs Clearing Agent | ClearFast Customs Brokers |
| `finance@tradeport.demo` | Finance Officer | Harborline Imports |
| `document@tradeport.demo` | Document Officer | Harborline Imports |

Demo data is seeded from `firebase/seed/demo-seed.json` and stored locally in your browser
(`localStorage`). In the demo sign-in page you can also switch roles with one click.
No password is stored in demo user records; demo authentication is a local simulation only.

## Live Firebase Mode

1. Create a Firebase project with **Authentication (Email/Password)**, **Cloud Firestore**,
   and **Storage**.
2. Copy `js/config/firebase.config.example.js` to `js/config/firebase.config.js` and fill in
   your public web config values.
3. Deploy rules and indexes from this directory (uses `firebase.json`):
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
4. Set `FIREBASE_READY = true` in `js/config/firebase.config.js` and reload.

**Security**: Never put Firebase Admin SDK credentials, service-account JSON, or private keys
in frontend files. Authorization is enforced by `firebase/firestore.rules` and
`firebase/storage.rules`, not by hiding UI controls.

## Features

- Authentication, email verification, password reset, profile, secure logout
- 7 roles with role- and organization-scoped access control and audit logging
- Data-backed dashboard (KPIs, charts, activity, alerts, quick actions)
- Goods Declarations (import/export, drafts, multiple line items, auto-calculation, submit, print)
- Challans & simulated payment gateway (duty/tax breakdown, statuses, receipts, overdue)
- LPCO applications and document upload/attach with type/size validation (files are stored in Firebase Storage in live mode; demo mode stores metadata and a printable document receipt only)
- Assessment, audit history, reference tracking timeline
- Reports (9 types) with filters, CSV export, and printable/PDF output
- Admin panel, notification center, support tickets, settings, printable document templates, append-only audit logs

## Validation

Run the automated smoke suite in Node:

```powershell
node tests/smoke/smoke.js
```

See `tests/manual/acceptance-checklist.md` and `specs/002-digital-trade-customs/quickstart.md`
for full end-to-end validation scenarios.
