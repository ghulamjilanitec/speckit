# Feature Specification: Digital Trade & Customs Management System

**Feature Branch**: `002-digital-trade-customs`  
**Created**: 2026-12-23  
**Status**: Draft  
**Input**: User description: "Build a complete, professional, responsive and fully functional web-based Digital Trade Management System inspired by the official Pakistan Single Window (PSW) portal (reference: https://psw.gov.pk/). Independent product identity (no official branding/logo/affiliation). Covers authentication and role-based access, dashboard, Goods Declaration (GD), Single Declaration, challan generation and payment management (simulated), LPCO management, document management, customs assessment/audit, tracking, reports/analytics, user/company management, notifications/support, admin panel, audit logging, printable documents, and Firebase-backed persistence with a documented local demo mode fallback."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Secure Access and Role-Based Workspace (Priority: P1)

An authorized trade user (importer, exporter, clearing agent, finance officer, or document officer) signs in and reaches a workspace that shows only the navigation, records, and actions permitted for their role and organization.

**Why this priority**: No other workflow is safe or usable without authenticated, role-scoped access. This is the foundation for every module.

**Independent Test**: Can be fully tested by registering/verifying a user, signing in, and confirming the user sees only permitted pages and records for their role and organization.

**Acceptance Scenarios**:

1. **Given** a registered user with a verified email, **When** they sign in with valid credentials, **Then** they reach the dashboard and see navigation limited to their role.
2. **Given** a user who forgot their password, **When** they request a reset and complete the reset flow, **Then** they can sign in with the new password.
3. **Given** an importer from Organization A, **When** they view declarations, **Then** they see only Organization A records and cannot open Organization B records by direct link or search.
4. **Given** an unauthenticated visitor, **When** they attempt to open a protected page, **Then** they are redirected to sign-in and no protected data is shown.

---

### User Story 2 - Create and Submit a Goods Declaration (Priority: P1)

An importer, exporter, or clearing agent creates a Goods Declaration (import or export), enters shipment and goods details, saves a draft, and submits it for review.

**Why this priority**: Goods Declaration is the core trade transaction; challans, documents, assessment, and tracking all depend on it.

**Independent Test**: Can be fully tested by creating a draft GD with line-level goods data, confirming totals calculate correctly, submitting it, and verifying a unique GD reference and "Submitted" status are recorded.

**Acceptance Scenarios**:

1. **Given** an authorized user on the new declaration form, **When** they enter required shipment and goods details and save, **Then** the system stores a draft with a unique system-generated GD reference number.
2. **Given** a draft GD, **When** the user edits fields and saves again, **Then** the latest values persist and an update record is kept.
3. **Given** a completed draft, **When** the user submits it, **Then** required-field validation runs, the GD status becomes "Submitted", and the submission appears in recent activity.
4. **Given** quantity, unit price, freight, and insurance values, **When** the user changes any value, **Then** line totals and customs value totals recalculate automatically before submission.

---

### User Story 3 - Generate and Settle a Challan (Priority: P1)

A finance officer or authorized administrator generates a payment challan for a submitted declaration, and an authorized user records a simulated payment and receives a receipt.

**Why this priority**: Duty/payment settlement is a critical business outcome and a required demonstrable workflow.

**Independent Test**: Can be fully tested by generating a challan for a submitted GD, recording a simulated payment, and confirming challan status, receipt, and payment history update.

**Acceptance Scenarios**:

1. **Given** a submitted declaration, **When** an authorized officer generates a challan, **Then** the system creates a unique challan number with duty/tax line items, due date, total payable amount, and "Unpaid" status.
2. **Given** an unpaid challan, **When** an authorized user completes a simulated payment, **Then** the challan status becomes "Paid", a payment record is stored, and a receipt is available to view/print/download.
3. **Given** a challan past its due date with no successful payment, **When** the system evaluates its status, **Then** it is shown as "Overdue" and a payment reminder notification is produced.
4. **Given** a failed simulated payment attempt, **When** the user returns to the challan, **Then** the challan remains unpaid, the failure is recorded in payment history, and the user can retry.

---

### User Story 4 - Track Declaration Progress (Priority: P2)

An authorized user tracks a declaration or challan by reference number and sees an accurate, timeline-based view of its current status and history.

**Why this priority**: Transparency reduces support load and is a primary user expectation for trade portals.

**Independent Test**: Can be fully tested by searching a known GD/challan number and verifying the timeline reflects only actions that actually occurred.

**Acceptance Scenarios**:

1. **Given** a valid GD reference, **When** a user searches for it, **Then** the system shows declaration summary, current status, and a chronological timeline of recorded events.
2. **Given** a declaration that has been submitted but not yet assessed, **When** the user views tracking, **Then** later stages (e.g., Approved, Released) are shown as not completed and are not auto-marked.
3. **Given** an invalid or unauthorized reference number, **When** a user searches, **Then** the system shows a clear "not found or not authorized" message without exposing other organizations' data.

---

### User Story 5 - Manage Supporting Documents and LPCO Applications (Priority: P2)

A trader or document officer uploads required trade documents and applies for licenses/permits/certificates, while authorized reviewers approve or reject with recorded reasons.

**Why this priority**: Declarations cannot be assessed without supporting documents and regulatory approvals.

**Independent Test**: Can be fully tested by uploading a document attached to a GD, submitting an LPCO application, and verifying a reviewer can approve/reject with a visible status and reason.

**Acceptance Scenarios**:

1. **Given** an authorized user and a GD, **When** they upload a supported document (invoice, packing list, bill of lading, certificate of origin, or supporting certificate), **Then** the document is stored, linked to the GD, and visible with status and metadata.
2. **Given** an uploaded document, **When** an authorized user previews or downloads it, **Then** the correct file is retrieved and access is limited to authorized roles/organizations.
3. **Given** a submitted LPCO application, **When** an authorized reviewer rejects it with a reason, **Then** the applicant sees "Rejected" status and the recorded reason.
4. **Given** a submitted LPCO application, **When** an authorized reviewer approves it, **Then** the status becomes "Approved" and an approval record is available for download/reference.

---

### User Story 6 - Assess, Audit, and Administer Operations (Priority: P2)

A customs/assessment officer reviews declarations, records assessment notes, requests documents, flags or approves items, and administrators manage users, companies, roles, and system activity.

**Why this priority**: Operational oversight and controlled approvals are required for a realistic, governable trade workflow.

**Independent Test**: Can be fully tested by an admin reviewing a submitted GD, adding assessment notes, approving/flagging it, and confirming the action is permission-checked and audit-logged.

**Acceptance Scenarios**:

1. **Given** a submitted declaration, **When** an authorized assessor reviews HS codes/values and records notes, **Then** the assessment record, status, and timestamp are saved and visible to authorized users.
2. **Given** a declaration missing evidence, **When** an assessor requests additional documents, **Then** the declaration status reflects the request and the owner receives a notification.
3. **Given** an administrator, **When** they change a user's role or account status, **Then** the change takes effect for future access checks and is recorded in the audit log.
4. **Given** a non-admin user, **When** they attempt an admin-only action, **Then** the action is denied and no data change occurs.

---

### User Story 7 - Monitor Performance and Produce Reports (Priority: P3)

A manager or administrator views a dashboard and reports that summarize declarations, challans, payments, and LPCO outcomes using real recorded data and exports them for offline use.

**Why this priority**: Reporting provides operational visibility but depends on the transactional workflows above.

**Independent Test**: Can be fully tested by creating sample records, loading the dashboard/reports, and confirming counts, charts, filters, and CSV/PDF exports match stored records.

**Acceptance Scenarios**:

1. **Given** existing declaration, challan, and payment records, **When** a user opens the dashboard, **Then** all KPI cards, charts, and recent-activity lists reflect those records (no hardcoded figures).
2. **Given** report filters (date range, type, status), **When** a user applies them, **Then** the table and totals update to match the filter and can be exported to CSV or printed/PDF.
3. **Given** no records match a filter, **When** the report renders, **Then** a clear empty state is shown and export reflects the empty result.

---

### Edge Cases

- What happens when a user submits a GD with missing required fields, invalid numeric values, or negative amounts? The system blocks submission, highlights each invalid field, and preserves entered data.
- What happens when two users attempt to act on the same draft or approval at the same time? The system accepts only a valid state transition and shows a conflict/refresh message for the stale action.
- What happens when an uploaded file exceeds size limits or is an unsupported type? The upload is rejected with a clear message and no broken document record is created.
- What happens when a payment is attempted for an already-paid or cancelled challan? The system prevents duplicate settlement and shows the current challan status.
- What happens when a user searches/tracks a reference that exists but belongs to another organization? The system returns a not-found/not-authorized response without leaking existence details.
- What happens when external live integrations (bank/payment/government verification) are not configured? The system runs in an explicitly labeled simulated/demo mode and never claims a real external transaction occurred.
- What happens when the data store is unavailable or a save fails? The user sees an error state, the UI remains usable, and no partial/duplicate record is presented as committed.
- What happens when a session expires during form completion? The user is prompted to re-authenticate and unsaved-input loss is minimized with a clear recovery path (e.g., draft save before submit where applicable).

## Requirements *(mandatory)*

### Functional Requirements

#### Access & Identity
- **FR-001**: System MUST allow users to register, sign in, verify email, reset password, view/update profile, and sign out securely.
- **FR-002**: System MUST support the roles: Super Administrator, Administrator, Importer, Exporter, Customs Clearing Agent, Finance Officer, and Document Officer.
- **FR-003**: System MUST enforce role-based and organization-based authorization for every protected page, record, and action.
- **FR-004**: System MUST prevent users from accessing or mutating records outside their authorized organization except where an administrator role explicitly permits cross-organization access.
- **FR-005**: System MUST record an audit entry for sensitive actions (role changes, approvals/rejections, payment verification, assessment decisions, document status changes).

#### Workspace & Usability
- **FR-006**: System MUST provide a responsive enterprise workspace with collapsible sidebar, top navigation, search, notifications, profile menu, and breadcrumb navigation.
- **FR-007**: System MUST provide loading, empty, success, and error states; confirmation dialogs for destructive/irreversible actions; and inline form validation.
- **FR-008**: System MUST provide accessible controls (keyboard-operable navigation/dialogs, visible focus, labels for inputs, and readable contrast).

#### Goods Declaration & Single Declaration
- **FR-009**: System MUST allow authorized users to create, save draft, edit draft, submit, view, search, filter, print, and download Goods Declarations for import and export.
- **FR-010**: System MUST generate a unique GD reference number for each declaration and prevent duplicate references.
- **FR-011**: System MUST capture GD fields including declaration type, trader identity (name, NTN, CNIC, company, address), countries/ports, shipment details, goods line items (HS code, description, quantity, unit, currency, unit price), freight, insurance, customs value, and additional information.
- **FR-012**: System MUST automatically calculate line totals and declaration totals (including customs value components) and recalculate when source values change.
- **FR-013**: System MUST support multiple goods line items within a single declaration.
- **FR-014**: System MUST enforce a declaration status workflow (at minimum: Draft, Submitted, Documents Under Review, Assessment in Progress, Challan Generated, Payment Received, Customs Review, Approved, Released, Rejected/Flagged as applicable) and only allow valid transitions by authorized roles.

#### Challans & Payments
- **FR-015**: System MUST allow authorized users to generate a challan for an eligible declaration with a unique challan number, date, due date, trader/GD references, duty/tax/charge line items, and total payable amount.
- **FR-016**: System MUST support challan statuses Unpaid, Pending, Paid, Failed, and Overdue, and prevent duplicate payment settlement for a settled challan.
- **FR-017**: System MUST provide a simulated payment flow for demonstration, record payment attempts/results, produce a payment receipt, and clearly label payments as simulated/demo (no real bank integration claim).
- **FR-018**: System MUST allow users to view, print, and download challans and receipts and view payment history.

#### LPCO & Documents
- **FR-019**: System MUST allow authorized users to submit LPCO applications (license/permit/certificate), attach supporting documents, track status, and receive approval/rejection outcomes with reasons.
- **FR-020**: System MUST allow authorized users to upload, store, preview, download, and attach documents (invoice, packing list, bill of lading, certificate of origin, supporting certificates) to declarations/LPCO applications.
- **FR-021**: System MUST validate uploaded files by allowed type and maximum size and restrict document access to authorized users.

#### Assessment, Tracking, Notifications, Support
- **FR-022**: System MUST allow authorized assessors to review declarations, record assessment notes, request additional documents, flag issues, and approve/reject in accordance with permissions.
- **FR-023**: System MUST provide tracking by GD number, declaration number, and challan number showing a chronological, data-backed timeline of actual events.
- **FR-024**: System MUST generate in-app notifications for key events (submission, document request, assessment action, challan generation, payment due/received, LPCO status change, support updates).
- **FR-025**: System MUST provide support ticket submission and status tracking for authorized users and ticket management for administrators.

#### Reporting & Administration
- **FR-026**: System MUST provide dashboards and reports for imports, exports, duties, challans, payments, pending/approved applications, and monthly trade summary derived from stored records.
- **FR-027**: System MUST support report filtering (including date range), search/sort/pagination for tabular data, CSV export, and printable/PDF report output.
- **FR-028**: System MUST provide an admin panel to manage users, companies, roles/permissions, declarations, challans, LPCO applications, documents, support tickets, and view audit logs.
- **FR-029**: System MUST provide company/organization registration and management including NTN, business profile, authorized representatives, and account status.

#### Data, Integrity & Document Output
- **FR-030**: System MUST persist all business records with unique identifiers, timestamps, creator/updater identity, organization ownership, and status.
- **FR-031**: System MUST generate printable/downloadable document outputs for Goods Declaration, Customs Challan, Payment Receipt, Import/Export Summary, License Application, and Document Submission Receipt using an original demo-system identity.
- **FR-032**: System MUST operate in a clearly labeled local demo mode with realistic sample data when live backend credentials are unavailable; demo data MUST be visually distinguished from live records and MUST NOT be presented as real government data.
- **FR-033**: System MUST NOT expose secret credentials in client-delivered code and MUST NOT store passwords as plain records.

### Key Entities *(include if feature involves data)*

- **User**: An authenticated person with profile, role(s), account status, and organization membership.
- **Organization/Company**: A trade business (importer/exporter/agent firm) with NTN, profile, representatives, and owned records.
- **Goods Declaration (GD)**: A draft or submitted import/export declaration with reference number, trader/shipment details, status, and totals.
- **Declaration Item**: A goods line within a GD (HS code, description, quantity, unit, value, duties basis).
- **Challan**: A payable assessment document linked to a GD with charge breakdown, due date, and payment status.
- **Payment**: A payment attempt/record for a challan (amount, method label, result, timestamp, receipt reference).
- **Document**: An uploaded file linked to a GD/LPCO with type, owner, status, and storage metadata.
- **LPCO Application**: A license/permit/certificate request with applicant, type, attachments, status, and decision reason.
- **Assessment**: A review record for a declaration with notes, findings, requested actions, and decision.
- **Notification**: An in-app message for a user/role about a record event or required action.
- **Support Ticket**: A user-submitted issue/complaint with category, status, messages, and resolution.
- **Audit Log**: An immutable record of sensitive actions (who, what, when, target, outcome).

### Assumptions

- The product is an independent demo/enterprise-style system inspired by PSW; it uses original naming/branding and makes no government affiliation claim.
- Target users have modern browsers and stable internet; mobile support is required but native mobile apps are out of scope.
- External bank/government integrations are out of scope for this release; payments and any external verifications are simulated and clearly labeled.
- Demo mode uses realistic but fictional seed data and a visible "Demo Data" indicator; no real personal/government data is included.
- A single user belongs to one primary organization for data-ownership purposes unless assigned an administrative cross-organization role.
- Currency handling uses PKR as the default display currency unless a declaration specifies another currency for goods value; tax/duty calculation rules are configurable demo rates, not official tariff law.
- Email delivery for verification/reset depends on configured authentication service; in demo mode the flow remains testable through documented local/demo steps.
- Data retention follows standard business practice for trade records (records retained until an authorized admin removes them per policy); no regulatory retention certification is claimed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An authorized user can complete sign-in and reach a role-appropriate dashboard in under 30 seconds.
- **SC-002**: An authorized user can create, save, and submit a valid Goods Declaration (including at least one goods line item) in under 10 minutes on first attempt.
- **SC-003**: 100% of dashboard KPI values and report totals match the underlying stored records for the selected filter scope (zero hardcoded business figures).
- **SC-004**: An authorized officer can generate a challan for a submitted declaration and produce a downloadable/printable challan in under 2 minutes.
- **SC-005**: A user can locate a declaration or challan by reference number and view its current status timeline in under 15 seconds.
- **SC-006**: 95% of first-time users can complete the primary flow (sign in → create GD → submit → view generated challan) without external assistance in a usability test.
- **SC-007**: 100% of unauthorized access attempts to protected pages or other-organization records are blocked and recorded as denied/unauthorized outcomes.
- **SC-008**: All critical workflows (auth, GD submit, challan generation, simulated payment, document upload, LPCO decision, tracking, admin role change) complete successfully end-to-end in acceptance testing with persisted records.
- **SC-009**: The system remains fully usable on desktop, tablet, and mobile viewport sizes with no blocking layout overflow on primary workflows.