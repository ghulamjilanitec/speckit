# Module Contracts

**Feature**: Digital Trade & Customs Management System  
**Purpose**: Define the internal service/module boundaries for the static frontend + Firebase/demo adapters. These are application contracts (not a public REST API).

## Service Adapter Contract

All data access goes through services. UI modules MUST NOT call Firebase/demo storage directly.

### AuthService
- `register({ name, email, password, role, organization }) -> { userId }`
- `login(email, password) -> { user }`
- `logout() -> void`
- `requestPasswordReset(email) -> void`
- `getCurrentUser() -> User|null`
- `onAuthStateChanged(callback) -> unsubscribe`
- `updateProfile(userId, patch) -> User`
- **Errors**: `AUTH_INVALID_CREDENTIALS`, `AUTH_EMAIL_IN_USE`, `AUTH_UNVERIFIED`, `AUTH_SUSPENDED`, `AUTH_REQUIRED`.

### DataService (Firestore/Demo adapter)
- `create(collection, data) -> record`
- `getById(collection, id) -> record|null`
- `update(collection, id, patch) -> record`
- `list(collection, query) -> { items, nextCursor? }`
- `deleteSoft(collection, id) -> record` (only where policy allows; prefer status changes)
- `runTransaction(fn) -> result`
- **Query shape**: `{ filters: [{field, op, value}], sort: [{field, dir}], limit, cursor, organizationId }`
- **Errors**: `NOT_FOUND`, `PERMISSION_DENIED`, `VALIDATION_FAILED`, `CONFLICT`, `STORAGE_UNAVAILABLE`.

### StorageService
- `uploadDocument(file, { organizationId, linkedType, linkedId, documentType }) -> DocumentRecord`
- `getDocumentUrl(documentId) -> url|string`
- `deleteDocument(documentId) -> void`
- **Validation**: allowed MIME/types (pdf/jpg/png/docx), max size 10 MB.
- **Errors**: `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`, `UPLOAD_FAILED`, `PERMISSION_DENIED`.

### AuditService
- `log({ action, entityType, entityId, summary, before?, after?, outcome }) -> AuditLog`
- Must be called for: role/account changes, declaration submit/decision, challan generation, payment confirmation/verification, LPCO decision, document acceptance/rejection, support ticket admin actions.

## Domain Module Contracts

### DeclarationsModule
- `createDraft(payload) -> Declaration`
- `updateDraft(id, patch) -> Declaration`
- `submitDeclaration(id) -> Declaration` (validates required fields, sets status `submitted`, logs audit, emits notification)
- `getDeclaration(id) -> DeclarationWithItems`
- `listDeclarations(filters) -> paged result`
- `calculateTotals(items, charges) -> { totalGoodsValue, customsValue }`
- `generateGdNumber() -> string` (unique)

### ChallansModule
- `generateChallan(declarationId, charges) -> Challan` (authorized; unique challan number)
- `getChallan(id) -> Challan`
- `listChallans(filters) -> paged result`
- `markOverdueIfNeeded(challan) -> Challan`
- `recordPaymentResult(challanId, result) -> { challan, payment, receipt }`

### PaymentsModule (Simulated)
- `initiateSimulatedPayment(challanId, { method, outcome }) -> Payment` (`isSimulated=true`)
- `getReceipt(paymentId) -> ReceiptViewModel`
- Must never label outcome as real bank confirmation.

### LPCOModule
- `createApplication(payload) -> Application`
- `submitApplication(id) -> Application`
- `reviewApplication(id, { status, reason }) -> Application` (admin/authorized reviewer)
- `listApplications(filters) -> paged result`

### DocumentsModule
- `attachDocument(file, link) -> Document`
- `listDocuments(filters) -> paged result`
- `updateDocumentStatus(id, status, note?) -> Document`

### AssessmentModule
- `createOrUpdateAssessment(declarationId, patch) -> Assessment`
- `requestDocuments(declarationId, requestedDocuments, note) -> Assessment + Notification`
- `decideDeclaration(declarationId, decision, reason?) -> Declaration + Assessment + AuditLog`

### TrackingModule
- `trackByReference({ type, number }) -> { entity, timeline[] }`
- Timeline built only from persisted events/status history; no inferred future steps marked complete.

### ReportsModule
- `getDashboardStats(filters) -> stats` (source: stored records)
- `getReport(reportType, filters) -> { rows, totals }`
- `exportCsv(reportType, filters) -> Blob/download`
- `printReport(reportType, filters) -> print view`

### AdminModule
- `listUsers(filters)`, `updateUserRole(id, role)`, `setUserStatus(id, status)`
- `listOrganizations()`, `updateOrganization(id, patch)`
- `listAuditLogs(filters)`
- All actions permission-checked and audit-logged.

### Notifications/Support
- `listNotifications(user) -> []`, `markRead(id)`, `markAllRead()`
- `createTicket(payload)`, `updateTicket(id, patch)`, `listTickets(filters)`

## Permission Matrix (summary)

| Action | super_admin | admin | importer/exporter | clearing_agent | finance_officer | document_officer |
|---|---:|---:|---:|---:|---:|---:|
| Manage users/roles | yes | yes | no | no | no | no |
| View all orgs | yes | yes | no | no | no | no |
| Create/edit own GD | yes | yes | yes | yes | no | no |
| Submit own GD | yes | yes | yes | yes | no | no |
| Review/assess GD | yes | yes | no | no | no | limited |
| Generate challan | yes | yes | no | no | yes | no |
| Record/verify payment | yes | yes | no | no | yes | no |
| Upload org docs | yes | yes | yes | yes | no | yes |
| Review LPCO | yes | yes | no | no | no | yes |
| View audit logs | yes | yes | no | no | no | no |
| Manage tickets | yes | yes | own only | own only | own only | own only |

(Exact rule set implemented in `js/config/roles.js` and mirrored in Firestore/Storage rules.)