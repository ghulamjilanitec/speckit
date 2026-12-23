# Data Model: Digital Trade & Customs Management System

**Date**: 2026-12-23  
**Spec**: [spec.md](./spec.md)  
**Research**: [research.md](./research.md)

All entities include (unless noted): `id`, `createdAt`, `createdBy`, `updatedAt`, `updatedBy`. Records that are organization-owned include `organizationId`. Status fields use the enums defined below.

## Entities

### 1. User (`users/{userId}`)
Represents an authenticated person.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | Matches auth UID |
| email | string | yes | Unique, verified state tracked by auth |
| displayName | string | yes | Full name |
| cnic | string | no | Format-validated; optional by role |
| phone | string | no | |
| role | enum(Role) | yes | One primary role |
| organizationId | string | conditional | Required for non-super-admin roles |
| accountStatus | enum(AccountStatus) | yes | `active`, `suspended`, `pending` |
| emailVerified | boolean | yes | Mirrored for UI convenience |
| lastLoginAt | timestamp | no | |

**Validation**: email valid format; role in allowed set; non-admin users must have organizationId; suspended users cannot sign in to protected workspace.

### 2. Organization (`organizations/{orgId}`, aka Company)
Trade business owning declarations and related records.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| name | string | yes | Legal/trade name |
| ntn | string | yes | Unique per organization |
| type | enum(OrgType) | yes | `importer`, `exporter`, `clearing_agent`, `both` |
| address | string | yes | |
| city | string | yes | |
| contactEmail | string | yes | |
| contactPhone | string | yes | |
| authorizedRepresentatives | array<object> | no | `{name, cnic, role, phone}` |
| status | enum(RecordStatus) | yes | `active`, `inactive` |

**Relationships**: 1 organization has many users, declarations, documents, challans, LPCO applications.

### 3. Declaration (`declarations/{declarationId}`, aka Goods Declaration / GD)
Core trade declaration (import/export).

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| gdNumber | string | yes | Unique, format `GD-YYYY-XXXXXX` |
| declarationType | enum(DeclarationType) | yes | `import`, `export` |
| status | enum(DeclarationStatus) | yes | See state transitions |
| organizationId | string | yes | Owner org |
| importerExporterName | string | yes | |
| ntn | string | yes | |
| cnic | string | yes | |
| companyName | string | yes | |
| address | string | yes | |
| countryOfOrigin | string | conditional | Required for import |
| countryOfDestination | string | conditional | Required for export |
| portOfLoading | string | yes | |
| portOfDischarge | string | yes | |
| shipmentDate | date | no | |
| blAwbNumber | string | no | Bill of lading / AWB |
| currency | string | yes | ISO-like code, default PKR |
| exchangeRate | number | yes | >= 0; default 1 for PKR |
| freightCharges | number | yes | >= 0 |
| insuranceCharges | number | yes | >= 0 |
| additionalCharges | number | yes | >= 0, default 0 |
| totalGoodsValue | number | yes | Calculated |
| customsValue | number | yes | Calculated |
| additionalInformation | string | no | |
| submittedAt | timestamp | no | Set on submit |
| approvedAt | timestamp | no | |
| rejectionReason | string | no | |

**Calculated fields**:
- Line total = `quantity * unitPrice`
- `totalGoodsValue` = sum(line totals)
- `customsValue` = `totalGoodsValue + freightCharges + insuranceCharges + additionalCharges` (demo formula; configurable)

### 4. DeclarationItem (`declarations/{declarationId}/items/{itemId}` or `declarationItems/{itemId}`)
Goods line item.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| declarationId | string | yes | Parent GD |
| organizationId | string | yes | Denormalized for rules |
| hsCode | string | yes | Format-validated |
| goodsDescription | string | yes | |
| quantity | number | yes | > 0 |
| unit | string | yes | e.g., KG, PCS, CTN |
| unitPrice | number | yes | >= 0 |
| totalValue | number | yes | Calculated `quantity * unitPrice` |

### 5. Challan (`challans/{challanId}`)
Payable duty/tax document for a declaration.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| challanNumber | string | yes | Unique, `CH-YYYY-XXXXXX` |
| declarationId | string | yes | |
| gdNumber | string | yes | Denormalized |
| organizationId | string | yes | |
| importerName | string | yes | |
| ntn | string | yes | |
| issueDate | timestamp | yes | |
| dueDate | timestamp | yes | |
| dutyAmount | number | yes | >= 0 |
| salesTax | number | yes | >= 0 |
| additionalCustomsDuty | number | yes | >= 0 |
| regulatoryDuty | number | yes | >= 0 |
| otherCharges | number | yes | >= 0 |
| totalPayable | number | yes | Sum of charges |
| status | enum(ChallanStatus) | yes | `unpaid`, `pending`, `paid`, `failed`, `overdue` |
| paidAt | timestamp | no | |
| paymentId | string | no | Latest successful payment |

**Validation**: one active unpaid/pending challan flow per declaration unless prior is failed/cancelled by admin policy; totals must equal sum of components.

### 6. Payment (`payments/{paymentId}`)
Payment attempt/record.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| challanId | string | yes | |
| declarationId | string | yes | |
| organizationId | string | yes | |
| amount | number | yes | > 0, matches challan total for settlement |
| method | string | yes | `simulated_bank`, `simulated_wallet` (labeled demo) |
| status | enum(PaymentStatus) | yes | `pending`, `paid`, `failed` |
| referenceNumber | string | yes | Unique receipt/payment ref |
| isSimulated | boolean | yes | Must be `true` in this release |
| failureReason | string | no | |
| paidAt | timestamp | no | |

### 7. Document (`documents/{documentId}`)
Uploaded/attached file metadata.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| organizationId | string | yes | |
| ownerUserId | string | yes | |
| linkedType | enum(LinkedType) | yes | `declaration`, `lpco`, `support` |
| linkedId | string | yes | |
| documentType | enum(DocumentType) | yes | `invoice`, `packing_list`, `bill_of_lading`, `certificate_of_origin`, `supporting_certificate`, `other` |
| fileName | string | yes | |
| fileType | string | yes | MIME/type |
| fileSize | number | yes | <= configured max |
| storagePath | string | conditional | Required in live mode |
| demoDataRef | string | no | Demo-mode reference label |
| status | enum(DocumentStatus) | yes | `uploaded`, `under_review`, `accepted`, `rejected` |
| reviewNote | string | no | |

**Validation**: allowed types/sizes only; access scoped by organization/role.

### 8. LPCOApplication (`lpcoApplications/{applicationId}`)
License/permit/certificate application.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| applicationNumber | string | yes | Unique, `LPCO-YYYY-XXXXXX` |
| organizationId | string | yes | |
| declarationId | string | no | Optional link |
| type | enum(LPCOType) | yes | `license`, `permit`, `certificate` |
| commodity | string | yes | |
| hsCode | string | no | |
| quantity | number | no | |
| unit | string | no | |
| purpose | string | yes | |
| status | enum(LPCOStatus) | yes | `draft`, `submitted`, `under_review`, `approved`, `rejected` |
| submittedAt | timestamp | no | |
| decisionBy | string | no | |
| decisionAt | timestamp | no | |
| rejectionReason | string | no | |

### 9. Assessment (`assessments/{assessmentId}`)
Customs/assessment review record.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| declarationId | string | yes | |
| organizationId | string | yes | |
| assessorId | string | yes | |
| status | enum(AssessmentStatus) | yes | `pending`, `in_review`, `docs_requested`, `approved`, `flagged`, `rejected` |
| notes | string | no | |
| requestedDocuments | array<string> | no | |
| hsCodeVerified | boolean | no | |
| valueVerified | boolean | no | |
| decisionReason | string | no | |

### 10. Notification (`notifications/{notificationId}`)

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| userId | string | no | Target user; null for role/org-wide |
| organizationId | string | no | |
| roleTarget | enum(Role) | no | |
| type | string | yes | e.g., `declaration_submitted` |
| title | string | yes | |
| message | string | yes | |
| entityType | string | no | |
| entityId | string | no | |
| isRead | boolean | yes | default false |

### 11. SupportTicket (`supportTickets/{ticketId}`)

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| ticketNumber | string | yes | Unique |
| organizationId | string | yes | |
| createdByUserId | string | yes | |
| category | string | yes | |
| subject | string | yes | |
| description | string | yes | |
| status | enum(TicketStatus) | yes | `open`, `in_progress`, `resolved`, `closed` |
| priority | enum(Priority) | yes | `low`, `medium`, `high` |
| assignedTo | string | no | Admin user id |
| resolutionNote | string | no | |

### 12. AuditLog (`auditLogs/{logId}`)
Immutable sensitive-action record.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | |
| actorUserId | string | yes | |
| actorRole | enum(Role) | yes | |
| organizationId | string | no | |
| action | string | yes | e.g., `DECLARATION_SUBMITTED` |
| entityType | string | yes | |
| entityId | string | yes | |
| summary | string | yes | Human-readable |
| before | object | no | Minimal changed fields |
| after | object | no | Minimal changed fields |
| outcome | enum(Outcome) | yes | `success`, `denied`, `failure` |
| ipContext | string | no | "client" / unavailable (no sensitive IP storage required) |
| timestamp | timestamp | yes | |

## Enums

- **Role**: `super_admin`, `admin`, `importer`, `exporter`, `clearing_agent`, `finance_officer`, `document_officer`
- **AccountStatus**: `active`, `suspended`, `pending`
- **OrgType**: `importer`, `exporter`, `clearing_agent`, `both`
- **DeclarationStatus**: `draft`, `submitted`, `documents_under_review`, `assessment_in_progress`, `challan_generated`, `payment_received`, `customs_review`, `approved`, `released`, `rejected`, `flagged`
- **ChallanStatus**: `unpaid`, `pending`, `paid`, `failed`, `overdue`
- **PaymentStatus**: `pending`, `paid`, `failed`
- **LPCOStatus**: `draft`, `submitted`, `under_review`, `approved`, `rejected`
- **AssessmentStatus**: `pending`, `in_review`, `docs_requested`, `approved`, `flagged`, `rejected`
- **DocumentStatus**: `uploaded`, `under_review`, `accepted`, `rejected`
- **TicketStatus**: `open`, `in_progress`, `resolved`, `closed`

## State Transitions (valid)

### Declaration
- `draft` -> `submitted` (owner roles)
- `submitted` -> `documents_under_review` (admin/assessor/document officer)
- `documents_under_review` -> `assessment_in_progress` (assessor/admin)
- `assessment_in_progress` -> `challan_generated` (finance/admin after challan)
- `assessment_in_progress` -> `flagged` (assessor/admin)
- `challan_generated` -> `payment_received` (finance/admin/system on confirmed payment)
- `payment_received` -> `customs_review` (admin/assessor)
- `customs_review` -> `approved` (admin/assessor)
- `approved` -> `released` (admin)
- `submitted|documents_under_review|assessment_in_progress|customs_review|flagged` -> `rejected` (admin/assessor with reason)

### Challan
- `unpaid` -> `pending` (payment initiated)
- `pending` -> `paid` (simulated success confirmed)
- `pending` -> `failed` (simulated failure)
- `failed` -> `pending` (retry)
- `unpaid|failed` -> `overdue` (due date passed, no successful payment)

### LPCO
- `draft` -> `submitted` -> `under_review` -> `approved|rejected`

## Indexes (minimum)
- declarations: `organizationId + createdAt desc`, `organizationId + status`, `gdNumber` unique lookup
- challans: `organizationId + status`, `declarationId`, `challanNumber` unique lookup
- payments: `challanId + createdAt desc`
- documents: `organizationId + linkedType + linkedId`
- lpcoApplications: `organizationId + status`
- notifications: `userId + isRead + createdAt desc`
- auditLogs: `organizationId + timestamp desc`, `entityType + entityId`
- supportTickets: `organizationId + status + createdAt desc`
