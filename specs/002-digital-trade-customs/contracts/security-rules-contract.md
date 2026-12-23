# Security Rules Contract

**Feature**: Digital Trade & Customs Management System  
**Files**: `firebase/firestore.rules`, `firebase/storage.rules`

## Goals
- Enforce authentication, role authorization, and organization scoping at the backend, not just in UI.
- Prevent cross-organization reads/writes except by `super_admin` or `admin`.
- Protect audit logs from tampering.
- Restrict Storage uploads by type, size, and path prefix.

## Role Rules

```text
isSignedIn()          -> request.auth != null
isSuperAdmin()        -> isSignedIn() && get(/databases/$(db)/documents/users/$(request.auth.uid)).data.role == 'super_admin'
isAdmin()             -> isSuperAdmin() || role == 'admin'
userOrgId()           -> get user doc .organizationId
sameOrg(resource)     -> resource.data.organizationId == userOrgId()
isActiveUser()        -> user doc .accountStatus == 'active'
```

## Collection Matrix

| Collection | Read | Create | Update | Delete |
|---|---|---|---|---|
| users | owner or admin | register (own doc, role restricted to non-admin roles) | owner limited fields or admin | admin only |
| organizations | same org or admin | admin | admin | super_admin |
| declarations | same org or admin | authorized trader roles in own org | owner (draft only) or admin/assessor (status flow) | admin (soft) |
| declarationItems | parent declaration readable | parent draft owner/admin | parent draft owner/admin | admin |
| challans | same org or admin | finance_officer/admin | finance_officer/admin (status/payment) | admin |
| payments | same org or admin | finance_officer/admin | no client update (append-only after creation) | admin |
| documents | same org or admin | org uploader roles | uploader/admin/document reviewer | admin |
| lpcoApplications | same org or admin | org trader roles | admin/document officer (review), applicant (draft/submit) | admin |
| assessments | same org or admin | assessor/admin | assessor/admin | admin |
| notifications | target user/org only | system/admin | target user (isRead) | admin |
| supportTickets | same org or admin | org members | admin + owner (limited) | admin |
| auditLogs | admin only | any signed-in active user (append-only) | none | none |

## Storage Rules
- Path: `organizations/{orgId}/{entityType}/{entityId}/{fileName}`
- Read: authenticated same-org user or admin.
- Write: authenticated same-org uploader role (`importer`, `exporter`, `clearing_agent`, `document_officer`, `admin`, `super_admin`).
- Validate `request.resource.size <= 10 * 1024 * 1024`.
- Validate MIME type in `['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']`.

## Validation Helpers (rules functions)
- `validRole(role)` checks the 7 allowed role strings.
- `validStatus(collection, status)` checks allowed enum values.
- `hasRequiredAuditFields(data)` requires `action`, `entityType`, `entityId`, `summary`, `outcome`, `timestamp`.
- `organizationMatchesOrganizationDoc(orgId)` verifies user's org doc exists and matches.

## Notes
- Demo mode does not rely on these rules, but it MUST enforce the equivalent permission matrix in `js/utils/permissions.js` and service layer.
- Firebase Admin credentials are never included in frontend code. Any privileged maintenance tasks are documented as out-of-band/manual admin operations.
