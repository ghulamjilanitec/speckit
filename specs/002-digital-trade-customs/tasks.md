---
description: "Task list for Digital Trade & Customs Management System implementation"
---

# Tasks: Digital Trade & Customs Management System

**Input**: Design documents from `/specs/002-digital-trade-customs/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Included per spec Section 14 (Quality Assurance) and Constitution Principle II (Test-First). Write test tasks first and confirm they FAIL before implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1â€“US7)
- Include exact file paths in descriptions

## Path Conventions

- Static multi-page web app at repository root (`index.html`, `css/`, `js/`, `firebase/`, `tests/`) per `plan.md`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 [P] Create project directory structure per plan.md (assets/images, assets/fonts, css, js/config, js/services, js/modules, js/components, js/utils, firebase/seed, tests/manual, tests/smoke, auth, admin, documents, pages)
- [X] T002 [P] Create js/config/app.config.js (original product identity, demo-mode switch, enums and status transition maps) and js/config/firebase.config.example.js (placeholder keys only)
- [X] T003 [P] Create firebase/firestore.rules, firebase/storage.rules, and firebase/firestore.indexes.json per contracts/security-rules-contract.md and data-model.md indexes
- [X] T004 [P] Create firebase/seed/demo-seed.json with clearly labeled fictional sample organizations, users, declarations, challans, payments, documents, LPCO applications, assessments, notifications, tickets, and audit logs
- [X] T005 [P] Create .gitignore (ignore js/config/firebase.config.js and local secrets) and README.md with Firebase setup and local demo-mode instructions
- [X] T006 Create js/config/roles.js with the 7-role permission matrix from contracts/module-contracts.md

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

âš ï¸ CRITICAL: No user story work can begin until this phase is complete

- [X] T007 [P] Implement enterprise design system in css/base.css, css/layout.css, css/components.css, css/pages.css, css/responsive.css (dark navy sidebar, light workspace, blue primary, green success, red error, responsive down to 360px)
- [X] T008 [P] Implement js/utils/dom.js, js/utils/formatters.js, and js/utils/validators.js (common input, NTN/CNIC, numeric, date and file validation helpers)
- [X] T009 [P] Implement js/utils/id.js, js/utils/csv.js, and js/utils/pdf.js per contracts/module-contracts.md (unique reference generators, CSV Blob download, styled print-to-PDF helpers)
- [X] T010 [P] Implement shared UI components in js/components/sidebar.js, topbar.js, toast.js, modal.js, badge.js, table.js, timeline.js (responsive collapsible sidebar, search, notification panel, profile dropdown, breadcrumbs, loading/empty states, confirmations, toasts)
- [X] T011 [P] Implement Firestore adapter in js/services/db-service.js per contracts/module-contracts.md DataService (create/get/update/list/soft-delete/transaction, org-scoped queries) and common entity fields from data-model.md (`id`, `createdAt`, `createdBy`, `updatedAt`, `updatedBy` on all entities)
- [X] T012 [P] Implement Firebase Auth adapter in js/services/auth-service.js per contracts/module-contracts.md AuthService
- [X] T013 [P] Implement Firebase Storage adapter in js/services/storage-service.js with contract file-type/size checks (data-model.md `Document.fileType`, `Document.fileSize`; 10 MB limit and MIME allowlist in contracts/security-rules-contract.md)
- [X] T014 [P] Implement local demo adapter in js/services/demo-data-service.js implementing DataService against localStorage with seeded shapes matching contracts/firestore-schema.md and data-model.md
- [X] T015 [P] Implement append-only audit logger in js/services/audit-service.js (data-model.md `AuditLog.id`, `AuditLog.actorUserId`, `AuditLog.actorRole`, `AuditLog.organizationId`, `AuditLog.action`, `AuditLog.entityType`, `AuditLog.entityId`, `AuditLog.summary`, `AuditLog.before`, `AuditLog.after`, `AuditLog.outcome`, `AuditLog.ipContext`, `AuditLog.timestamp`)
- [X] T016 [P] Implement notification dispatch service in js/modules/notifications.js and topbar notification panel (data-model.md `Notification.id`, `Notification.userId`, `Notification.organizationId`, `Notification.roleTarget`, `Notification.type`, `Notification.title`, `Notification.message`, `Notification.entityType`, `Notification.entityId`, `Notification.isRead`)
- [X] T017 Implement js/app.js bootstrap: Firebase/demo mode detection, persistent "Demo Mode â€” Sample Data Only" banner, auth gate, shell rendering, breadcrumb and page-module dispatch
- [X] T018 [P] Create base HTML page shells with shared shell markup (index.html, dashboard.html, declarations.html, declaration-new.html, declaration-detail.html, challans.html, challan-detail.html, payments.html, lpco.html, documents.html, tracking.html, reports.html, admin.html, support.html, profile.html, settings.html)
- [X] T019 [P] Create accessible auth HTML forms in login.html, register.html, and forgot-password.html
- [X] T020 [P] Create tests/manual/acceptance-checklist.md and tests/smoke/smoke.js demo-mode test harness (tests written before feature implementation per Constitution II)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Secure Access and Role-Based Workspace (Priority: P1) ðŸŽ¯ MVP

**Goal**: Authenticated users sign in, verify identity, and access only their role- and organization-permitted workspace.

**Independent Test**: Register/verify/sign in as an importer, confirm role-scoped navigation and own-organization records only, then confirm direct access to `admin.html` and another organization's records is denied.

### Tests for User Story 1 (Write FIRST, ensure FAIL before implementation)

- [X] T021 [P] [US1] Write failing smoke tests in tests/smoke/smoke.js for register, login, password reset, logout, profile update, and email-verification gate (quickstart scenarios 1)
- [X] T022 [P] [US1] Write failing negative-permission smoke tests in tests/smoke/smoke.js for admin route denial and Organization A accessing Organization B records (quickstart scenarios 1â€“2)

### Implementation for User Story 1

- [X] T023 [P] [US1] Implement User and Organization validation rules in js/utils/validators.js (data-model.md `User.id`, `User.email`, `User.displayName`, `User.cnic`, `User.phone`, `User.role`, `User.organizationId`, `User.accountStatus`, `User.emailVerified`, `User.lastLoginAt`; `Organization.id`, `Organization.name`, `Organization.ntn`, `Organization.type`, `Organization.address`, `Organization.city`, `Organization.contactEmail`, `Organization.contactPhone`, `Organization.authorizedRepresentatives`, `Organization.status`)
- [X] T024 [US1] Implement js/modules/auth.js for register, login, email verification state, password reset, profile update, and secure logout per contracts/module-contracts.md AuthService
- [X] T025 [US1] Wire login.html, register.html, forgot-password.html, and profile.html to js/modules/auth.js with inline form validation and clearly labeled demo role switching
- [X] T026 [US1] Enforce protected route guards and organization scoping in js/app.js and js/utils/permissions.js using contracts/module-contracts.md permission matrix and contracts/security-rules-contract.md; log denied attempts via `data-model.md` `AuditLog.action`, `AuditLog.outcome`
- [X] T027 [US1] Render data-backed zero-state dashboard shell in dashboard.html and js/modules/dashboard.js using real empty collection counts (no hardcoded values) with Demo Mode labeling

**Checkpoint**: User Story 1 is fully functional and testable independently

---

## Phase 4: User Story 2 - Create and Submit a Goods Declaration (Priority: P1) ðŸŽ¯ MVP

**Goal**: Authorized traders create, edit, calculate, submit, view, search, and print Goods Declarations with line items.

**Independent Test**: Create a draft GD with goods lines, confirm automatic totals, submit with unique GD reference, search/filter it, and print/download the declaration.

### Tests for User Story 2 (Write FIRST, ensure FAIL before implementation)

- [X] T028 [P] [US2] Write failing smoke tests in tests/smoke/smoke.js for GD draft creation, edit persistence, automatic totals, unique GD reference, required-field validation, and submission status (quickstart scenario 3)

### Implementation for User Story 2

- [X] T029 [P] [US2] Implement GD calculation and unique reference helpers in js/modules/declarations.js and js/utils/id.js (data-model.md `Declaration.gdNumber`, `Declaration.totalGoodsValue`, `Declaration.customsValue`, `Declaration.currency`, `Declaration.exchangeRate`, `Declaration.freightCharges`, `Declaration.insuranceCharges`, `Declaration.additionalCharges`, `DeclarationItem.quantity`, `DeclarationItem.unitPrice`, `DeclarationItem.totalValue`)
- [X] T030 [US2] Implement GD CRUD, multiple line items, draft/submit workflow and status transitions in js/modules/declarations.js (data-model.md `Declaration.id`, `Declaration.declarationType`, `Declaration.status`, `Declaration.organizationId`, `Declaration.importerExporterName`, `Declaration.ntn`, `Declaration.cnic`, `Declaration.companyName`, `Declaration.address`, `Declaration.countryOfOrigin`, `Declaration.countryOfDestination`, `Declaration.portOfLoading`, `Declaration.portOfDischarge`, `Declaration.shipmentDate`, `Declaration.blAwbNumber`, `Declaration.additionalInformation`, `Declaration.submittedAt`, `Declaration.approvedAt`, `Declaration.rejectionReason`; `DeclarationItem.id`, `DeclarationItem.declarationId`, `DeclarationItem.organizationId`, `DeclarationItem.hsCode`, `DeclarationItem.goodsDescription`, `DeclarationItem.unit`)
- [X] T031 [US2] Build declaration list with search, filter, sort, pagination and status badges in declarations.html and js/modules/declarations.js
- [X] T032 [US2] Build declaration form with dynamic goods line items and live recalculation with validation in declaration-new.html and js/modules/declarations.js
- [X] T033 [US2] Build declaration detail view and printable/downloadable Goods Declaration template in declaration-detail.html, js/modules/declarations.js, and js/utils/pdf.js (original demo-system identity, authorized signature placeholder)
- [X] T034 [US2] Emit submission notifications and audit log entries from js/modules/declarations.js (data-model.md `Notification.entityType`, `Notification.entityId`; `AuditLog.entityType`, `AuditLog.entityId`)
- [X] T035 [US2] Enforce org-scoped declaration reads/writes and role permissions in js/modules/declarations.js per contracts/security-rules-contract.md

**Checkpoint**: User Stories 1 AND 2 work independently

---

## Phase 5: User Story 3 - Generate and Settle a Challan (Priority: P1) ðŸŽ¯ MVP

**Goal**: Authorized finance/admin users generate challans against submitted declarations; authorized users record simulated payments and obtain receipts.

**Independent Test**: Generate a unique challan for a submitted GD, record a failed then successful simulated payment, confirm status/receipt/history, and verify overdue detection.

### Tests for User Story 3 (Write FIRST, ensure FAIL before implementation)

- [X] T036 [P] [US3] Write failing smoke tests in tests/smoke/smoke.js for challan generation, charge totals, duplicate settlement prevention, simulated payment success/failure, receipt, and overdue status (quickstart scenarios 4â€“5)

### Implementation for User Story 3

- [X] T037 [P] [US3] Implement challan generation, charge calculation and status logic in js/modules/challans.js (data-model.md `Challan.id`, `Challan.challanNumber`, `Challan.declarationId`, `Challan.gdNumber`, `Challan.organizationId`, `Challan.importerName`, `Challan.ntn`, `Challan.issueDate`, `Challan.dueDate`, `Challan.dutyAmount`, `Challan.salesTax`, `Challan.additionalCustomsDuty`, `Challan.regulatoryDuty`, `Challan.otherCharges`, `Challan.totalPayable`, `Challan.status`, `Challan.paidAt`, `Challan.paymentId`)
- [X] T038 [US3] Implement simulated payment flow and receipt generation in js/modules/payments.js with explicit "Simulated Payment (Demo)" labeling (data-model.md `Payment.id`, `Payment.challanId`, `Payment.declarationId`, `Payment.organizationId`, `Payment.amount`, `Payment.method`, `Payment.status`, `Payment.referenceNumber`, `Payment.isSimulated`, `Payment.failureReason`, `Payment.paidAt`)
- [X] T039 [US3] Build challan list/detail views and printable/downloadable Customs Challan template in challans.html, challan-detail.html, js/modules/challans.js, and js/utils/pdf.js
- [X] T040 [US3] Build payment history and printable Payment Receipt view in payments.html, js/modules/payments.js, and js/utils/pdf.js
- [X] T041 [US3] Implement overdue evaluation and payment reminder notifications in js/modules/challans.js and js/modules/notifications.js
- [X] T042 [US3] Synchronize declaration status to `payment_received` only after a confirmed simulated payment, following state transitions in data-model.md

**Checkpoint**: All P1 user stories are independently functional

---

## Phase 6: User Story 4 - Track Declaration Progress (Priority: P2)

**Goal**: Authorized users track declarations/challans by reference and see an accurate, data-backed timeline.

**Independent Test**: Search a known GD and challan number and confirm the timeline displays only recorded events, with later stages not auto-marked.

### Tests for User Story 4 (Write FIRST, ensure FAIL before implementation)

- [X] T043 [P] [US4] Write failing smoke tests in tests/smoke/smoke.js for tracking by GD/declaration/challan reference, timeline accuracy, unauthorized reference denial, and no auto-approval (quickstart scenarios 9)

### Implementation for User Story 4

- [X] T044 [P] [US4] Implement event/timeline construction from persisted declaration, assessment, challan, payment and audit records in js/modules/tracking.js (data-model.md `Declaration.status`, `Challan.status`, `AuditLog.timestamp`; state transitions in data-model.md)
- [X] T045 [US4] Build tracking.html search UI and js/modules/tracking.js integration with js/components/timeline.js and org-scoped not-found handling
- [X] T046 [US4] Add smoke assertion in tests/smoke/smoke.js that Approved/Released never appear as completed without an authorized action

**Checkpoint**: User Stories 1â€“4 are independently functional

---

## Phase 7: User Story 5 - Manage Supporting Documents and LPCO Applications (Priority: P2)

**Goal**: Users upload/attach validated documents and submit LPCO applications; reviewers approve or reject with reasons.

**Independent Test**: Upload a valid document to a GD, reject an oversized/unsupported file, submit an LPCO application, and verify a rejection reason is visible to the applicant.

### Tests for User Story 5 (Write FIRST, ensure FAIL before implementation)

- [X] T047 [P] [US5] Write failing smoke tests in tests/smoke/smoke.js for valid/invalid document upload, attachment, LPCO submission, approval/rejection with reason, and access restriction (quickstart scenarios 6â€“7)

### Implementation for User Story 5

- [X] T048 [P] [US5] Implement document upload, attachment, listing, preview and status logic in js/modules/documents.js (data-model.md `Document.id`, `Document.organizationId`, `Document.ownerUserId`, `Document.linkedType`, `Document.linkedId`, `Document.documentType`, `Document.fileName`, `Document.fileType`, `Document.fileSize`, `Document.storagePath`, `Document.demoDataRef`, `Document.status`, `Document.reviewNote`)
- [X] T049 [US5] Build documents.html UI and printable Document Submission Receipt in js/modules/documents.js and js/utils/pdf.js
- [X] T050 [P] [US5] Implement LPCO application CRUD and approve/reject review workflow in js/modules/lpco.js (data-model.md `LPCOApplication.id`, `LPCOApplication.applicationNumber`, `LPCOApplication.organizationId`, `LPCOApplication.declarationId`, `LPCOApplication.type`, `LPCOApplication.commodity`, `LPCOApplication.hsCode`, `LPCOApplication.quantity`, `LPCOApplication.unit`, `LPCOApplication.purpose`, `LPCOApplication.status`, `LPCOApplication.submittedAt`, `LPCOApplication.decisionBy`, `LPCOApplication.decisionAt`, `LPCOApplication.rejectionReason`)
- [X] T051 [US5] Build lpco.html UI and printable License Application template in js/modules/lpco.js and js/utils/pdf.js
- [X] T052 [US5] Enforce Storage path, MIME and 10 MB upload constraints from contracts/security-rules-contract.md in js/services/storage-service.js and js/modules/documents.js
- [X] T053 [US5] Emit document/LPCO status notifications and audit entries in js/modules/documents.js and js/modules/lpco.js

**Checkpoint**: User Stories 1â€“5 are independently functional

---

## Phase 8: User Story 6 - Assess, Audit, and Administer Operations (Priority: P2)

**Goal**: Authorized assessors review/flag/approve declarations; admins manage users, companies, roles, tickets, and audit logs.

**Independent Test**: An assessor reviews a submitted GD with notes and a document request; an admin changes a user's role/status and the action appears in the audit log while non-admin attempts are denied.

### Tests for User Story 6 (Write FIRST, ensure FAIL before implementation)

- [X] T054 [P] [US6] Write failing smoke tests in tests/smoke/smoke.js for assessment decision, document request notification, admin role/status change audit log, denied non-admin action, and support ticket lifecycle (quickstart scenarios 8, 11)

### Implementation for User Story 6

- [X] T055 [P] [US6] Implement assessment review, notes, document requests and decision workflow in js/modules/admin.js (data-model.md `Assessment.id`, `Assessment.declarationId`, `Assessment.organizationId`, `Assessment.assessorId`, `Assessment.status`, `Assessment.notes`, `Assessment.requestedDocuments`, `Assessment.hsCodeVerified`, `Assessment.valueVerified`, `Assessment.decisionReason`)
- [X] T056 [US6] Implement user/company/role management in js/modules/admin.js with validation from data-model.md (`User.role`, `User.accountStatus`, `User.organizationId`; `Organization.ntn`, `Organization.status`) and immutable audit logging (`AuditLog.action`, `AuditLog.summary`, `AuditLog.outcome`)
- [X] T057 [US6] Build admin.html with user, company, declaration review, challan/payment verification, LPCO, document, support ticket and audit-log management panels
- [X] T058 [US6] Implement support ticket submission and tracking in js/modules/support.js and support.html (data-model.md `SupportTicket.id`, `SupportTicket.ticketNumber`, `SupportTicket.organizationId`, `SupportTicket.createdByUserId`, `SupportTicket.category`, `SupportTicket.subject`, `SupportTicket.description`, `SupportTicket.status`, `SupportTicket.priority`, `SupportTicket.assignedTo`, `SupportTicket.resolutionNote`)
- [X] T059 [US6] Wire settings.html and profile.html to company profile, authorized representatives and notification preferences (data-model.md `Organization.authorizedRepresentatives`, `Organization.contactEmail`, `Organization.contactPhone`)
- [X] T060 [US6] Verify all admin-only actions enforce contracts/module-contracts.md permission matrix and append `AuditLog` entries before/after state changes

**Checkpoint**: User Stories 1â€“6 are independently functional

---

## Phase 9: User Story 7 - Monitor Performance and Produce Reports (Priority: P3)

**Goal**: Dashboard and reports summarize real stored data with filters, CSV export and print/PDF output.

**Independent Test**: Create records, verify every dashboard KPI and report total matches stored data, apply date filters, export CSV/print, and confirm empty state for no matches.

### Tests for User Story 7 (Write FIRST, ensure FAIL before implementation)

- [X] T061 [P] [US7] Write failing smoke tests in tests/smoke/smoke.js for dashboard KPI parity with stored records, report filtering, CSV export, print view and empty state (quickstart scenario 10; SC-003)

### Implementation for User Story 7

- [X] T062 [P] [US7] Implement full data-backed dashboard KPIs, recent activity, status chart and monthly import/export statistics in js/modules/dashboard.js and dashboard.html (zero hardcoded numbers)
- [X] T063 [US7] Implement report types (imports, exports, duties, challans, payments, pending/approved applications, monthly trade summary) with date filters, search, sort and pagination in js/modules/reports.js and reports.html
- [X] T064 [US7] Implement CSV export and printable/PDF report output in js/modules/reports.js, js/utils/csv.js, and js/utils/pdf.js
- [X] T065 [US7] Add printable Import/Export Summary template in js/utils/pdf.js with original demo-system identity and signature placeholder
- [X] T066 [US7] Verify filtered totals and empty states in js/modules/reports.js against quickstart.md scenario 10

**Checkpoint**: All 7 user stories are independently functional

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T067 [P] Verify firebase/firestore.rules and firebase/storage.rules against contracts/security-rules-contract.md with negative RBAC/org-isolation checks
- [X] T068 [P] Run responsive and accessibility pass across all HTML pages against quickstart.md scenario 12 and FR-007/FR-008
- [X] T069 [P] Finalize README.md with Firebase setup, demo-mode instructions, simulated-payment/integration disclaimers and role walkthroughs
- [X] T070 [P] Complete tests/manual/acceptance-checklist.md and execute all quickstart.md scenarios end-to-end
- [X] T071 Resolve failing smoke/manual checks and verify zero unhandled console errors in demo mode
- [X] T072 Verify no secret credentials exist in client-delivered files and "Demo Mode" labeling appears consistently when demo data is shown
- [X] T073 Conduct final security/compliance review and prepare handoff summary

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3â€“9)**: All depend on Foundational phase completion
  - Can proceed in parallel if staffed, or sequentially in priority order (P1 â†’ P2 â†’ P3)
- **Polish (Phase 10)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: After Foundational - no dependencies on other stories
- **User Story 2 (P1)**: After Foundational; uses US1 auth/org context but independently testable
- **User Story 3 (P1)**: After Foundational and US2 (needs a submitted GD to generate a challan)
- **User Story 4 (P2)**: After Foundational; reads records produced by US2/US3, independently testable with demo seed
- **User Story 5 (P2)**: After Foundational and US2 (documents attach to GDs/LPCO applications)
- **User Story 6 (P2)**: After Foundational; reviews records from US2/US3/US5, independently testable with demo seed
- **User Story 7 (P3)**: After Foundational; aggregates records from all stories, independently testable with demo seed

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Validators/models before services
- Services before UI pages
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All [P] tasks in Phase 1 and Phase 2 can run in parallel within their phase
- All story-level test tasks marked [P] can run in parallel within their story phase
- US4, US5, US6, and US7 can proceed in parallel once Foundational + P1 stories are complete
- CSS and HTML shells (T007, T018, T019) touch distinct files and can run together

---

## Parallel Example: User Story 1

```text
# Launch failing tests together:
T021 [P] [US1] Write failing auth smoke tests in tests/smoke/smoke.js
T022 [P] [US1] Write failing negative-permission smoke tests in tests/smoke/smoke.js

# Then implement validators and UI in parallel where files differ:
T023 [P] [US1] Implement User/Organization validation in js/utils/validators.js
T025 [US1] Wire auth pages (depends on T024 js/modules/auth.js)
```

---

## Implementation Strategy

### MVP First (User Stories 1â€“3, all P1)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (auth + RBAC + org isolation)
4. Complete Phase 4: User Story 2 (Goods Declaration)
5. Complete Phase 5: User Story 3 (Challan + simulated payment)
6. **STOP and VALIDATE**: Run quickstart scenarios 1â€“5 independently; demo the primary end-to-end trade flow

### Incremental Delivery

1. Setup + Foundational â†’ Foundation ready
2. Add US1 â†’ Validate â†’ Demo (secure workspace MVP)
3. Add US2 â†’ Validate â†’ Demo (GD workflow)
4. Add US3 â†’ Validate â†’ Demo (full P1 MVP)
5. Add US4â€“US6 â†’ Validate â†’ Demo (P2 operational workflows)
6. Add US7 â†’ Validate â†’ Demo (reporting/analytics)
7. Polish â†’ Full acceptance run

### Parallel Team Strategy

1. Team completes Setup + Foundational together
2. Once Foundational + P1 complete:
   - Developer A: US4 (Tracking) + US7 (Reports)
   - Developer B: US5 (Documents/LPCO)
   - Developer C: US6 (Assessment/Admin)
3. Stories complete and integrate independently; Polish phase resolves cross-cutting issues

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence









