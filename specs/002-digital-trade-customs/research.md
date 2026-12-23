# Phase 0 Research: Digital Trade & Customs Management System

**Date**: 2026-12-23  
**Branch**: `002-digital-trade-customs`  
**Spec**: [spec.md](./spec.md)

All technical-context unknowns were resolved using the user-provided constraints and the feature spec. No unresolved NEEDS CLARIFICATION items remain.

## Decisions

### 1. Frontend architecture
- **Decision**: Multi-page static site (HTML pages) with ES6 modules and a shared service/component layer.
- **Rationale**: Meets the no-framework constraint, keeps routing/debugging simple, and supports incremental delivery page-by-page. Shared JS modules avoid duplication.
- **Alternatives considered**: Single-page hash router (more complex state management for little gain); framework SPA (forbidden by constraints).

### 2. Backend/persistence
- **Decision**: Firebase Auth + Firestore + Storage as primary backend; Firebase Security Rules for authorization.
- **Rationale**: Directly satisfies constraints; provides managed auth, document DB, file storage, and client-accessible rule enforcement without a custom server.
- **Alternatives considered**: Custom REST API (forbidden by stack); local-only app (would not satisfy Firebase requirement).

### 3. Demo mode fallback (no Firebase credentials)
- **Decision**: Config-driven demo mode. When Firebase config is missing/placeholder, app uses a local demo adapter implementing the same service interface, seeded with fictional data and persisted to `localStorage` under a `demo:` namespace. UI shows a persistent "Demo Mode — sample data only" banner.
- **Rationale**: Satisfies "working local demo mode with realistic sample data" and "never pretend demo data is live government data" while keeping business logic shared.
- **Alternatives considered**: Hardcoded page content (would violate "no hardcoded dashboard statistics" / not functional); disabling app without credentials (poor demo).

### 4. Authentication and roles
- **Decision**: Firebase Auth email/password for live mode; role and organization membership stored in Firestore `users`/`organizations` records. Demo mode uses local mock auth with the same role model.
- **Rationale**: Matches required flows (register/login/reset/verify/profile/logout). Role data in Firestore enables rule-based authorization.
- **Alternatives considered**: Client-only role selection (insecure); Firebase custom claims only (harder to manage without admin SDK; can be added later).

### 5. Authorization enforcement
- **Decision**: Defense in depth: UI hides unauthorized actions; service layer checks permissions; Firestore/Storage rules enforce organization ownership and role permissions as the source of truth.
- **Rationale**: Spec requires permissions not be enforced by hiding buttons alone and requires security rules.
- **Alternatives considered**: UI-only checks (insecure, rejected).

### 6. Data modeling
- **Decision**: Firestore collections for users, organizations, declarations, declarationItems (subcollection or top-level with declarationId), challans, payments, documents, lpcoApplications, assessments, notifications, supportTickets, auditLogs. All records carry `organizationId`, `createdBy`, `updatedBy`, timestamps, and `status` where applicable.
- **Rationale**: Matches required entities, supports org scoping and auditability, and maps cleanly to Firestore queries.
- **Alternatives considered**: Single monolithic document per declaration (hard to query/audit line items and payments).

### 7. GD/challan reference numbers
- **Decision**: System-generated human-readable unique references: `GD-YYYY-XXXXXX` and `CH-YYYY-XXXXXX` using timestamp + random/sequence segment; uniqueness enforced by checking existing records before commit (and deterministic in demo mode).
- **Rationale**: Readable for tracking/printing; satisfies uniqueness requirement.
- **Alternatives considered**: Raw Firestore IDs only (not user-friendly for trade references).

### 8. Payment simulation
- **Decision**: Simulated payment gateway module with explicit "Simulated Payment (Demo)" labeling, selectable mock outcomes (success/failure/pending), receipt generation, and immutable payment attempt records. No real bank API calls.
- **Rationale**: Required by spec; avoids false claim of real integration.
- **Alternatives considered**: Hiding payments (fails spec); real gateway integration (out of scope/unconfigured).

### 9. Document handling
- **Decision**: Firebase Storage for live mode; demo mode stores file metadata and a small preview-safe data reference only where feasible, otherwise stores metadata and simulates download for seeded samples. Allowed types (PDF, JPG, PNG, DOCX) and size limit (e.g., 10 MB) validated client-side and by Storage rules.
- **Rationale**: Meets upload/preview/download requirement with safe limits.
- **Alternatives considered**: Storing binaries in Firestore (size/cost/anti-pattern).

### 10. Calculations and workflow states
- **Decision**: Client-side calculation for line totals/customs value with deterministic formulas; status transitions enforced by a central state-transition map per entity and role.
- **Rationale**: Immediate user feedback; consistent validation. Rules mirrored in Firestore rules where practical.
- **Alternatives considered**: Ad-hoc status updates per page (error-prone).

### 11. Reports/exports/PDF
- **Decision**: CSV via Blob download; printable documents/PDF via styled print views and browser print-to-PDF. No external PDF service.
- **Rationale**: No backend dependency; works offline/demo; satisfies "download/print/PDF".
- **Alternatives considered**: Server-side PDF generation (no server).

### 12. Observability/audit
- **Decision**: Append-only `auditLogs` records for sensitive actions (actor, role, org, action, target type/id, before/after summary, timestamp, outcome). In-app notifications stored as records. Console errors limited to actionable diagnostics; no secrets logged.
- **Rationale**: Satisfies constitution observability and spec audit requirements.
- **Alternatives considered**: No audit trail (rejected).

### 13. Testing approach
- **Decision**: Manual acceptance checklist mapped to spec stories + smoke script for demo-mode critical flows; negative permission checks documented. Automated browser tests can be added later but are not required to deliver the MVP.
- **Rationale**: No existing test harness; static app can be validated reliably with scripted manual acceptance and smoke checks.
- **Alternatives considered**: Full E2E framework setup now (adds tooling overhead not requested).

## Resolved Unknowns

| Unknown | Resolution |
|---|---|
| Language/version | HTML5/CSS3/ES6+ (per constraint) |
| Dependencies | Firebase JS SDK only; no frameworks |
| Storage | Firestore + Storage; localStorage demo fallback |
| Testing | Manual acceptance + demo smoke checks |
| Target platform | Modern browsers, responsive |
| Performance goals | Defined in plan (2s initial render, 1s filter) |
| Constraints | No secrets, RBAC in rules, demo labeled, simulated payments |
| Scale/scope | ~20 screens, 12 entities, 7 roles, demo-scale data |
