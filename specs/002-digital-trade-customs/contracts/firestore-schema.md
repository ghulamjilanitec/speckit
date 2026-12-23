# Firestore Schema Contract

**Feature**: Digital Trade & Customs Management System

## Collections

```text
users/{userId}
organizations/{orgId}
declarations/{declarationId}
declarations/{declarationId}/items/{itemId}
challans/{challanId}
payments/{paymentId}
documents/{documentId}
lpcoApplications/{applicationId}
assessments/{assessmentId}
notifications/{notificationId}
supportTickets/{ticketId}
auditLogs/{logId}
```

## Document Shapes (canonical)

### users/{userId}
```json
{
  "email": "user@example.com",
  "displayName": "Ayesha Khan",
  "cnic": "35201-0000000-0",
  "phone": "+92...",
  "role": "importer",
  "organizationId": "org_123",
  "accountStatus": "active",
  "emailVerified": true,
  "createdAt": "<timestamp>",
  "createdBy": "system|uid",
  "updatedAt": "<timestamp>",
  "updatedBy": "uid",
  "lastLoginAt": "<timestamp|null>"
}
```

### organizations/{orgId}
```json
{
  "name": "Example Trading Co.",
  "ntn": "1234567-8",
  "type": "importer",
  "address": "...",
  "city": "Karachi",
  "contactEmail": "...",
  "contactPhone": "...",
  "authorizedRepresentatives": [{"name":"...","cnic":"...","role":"...","phone":"..."}],
  "status": "active",
  "createdAt": "<timestamp>",
  "createdBy": "uid",
  "updatedAt": "<timestamp>",
  "updatedBy": "uid"
}
```

### declarations/{declarationId}
```json
{
  "gdNumber": "GD-2026-000123",
  "declarationType": "import",
  "status": "draft",
  "organizationId": "org_123",
  "importerExporterName": "...",
  "ntn": "...",
  "cnic": "...",
  "companyName": "...",
  "address": "...",
  "countryOfOrigin": "CN",
  "countryOfDestination": "PK",
  "portOfLoading": "...",
  "portOfDischarge": "...",
  "shipmentDate": "2026-12-23",
  "blAwbNumber": "...",
  "currency": "PKR",
  "exchangeRate": 1,
  "freightCharges": 0,
  "insuranceCharges": 0,
  "additionalCharges": 0,
  "totalGoodsValue": 0,
  "customsValue": 0,
  "additionalInformation": "",
  "submittedAt": null,
  "createdAt": "<timestamp>",
  "createdBy": "uid",
  "updatedAt": "<timestamp>",
  "updatedBy": "uid"
}
```

### declarations/{declarationId}/items/{itemId}
```json
{
  "declarationId": "decl_123",
  "organizationId": "org_123",
  "hsCode": "8471.3000",
  "goodsDescription": "...",
  "quantity": 10,
  "unit": "PCS",
  "unitPrice": 1000,
  "totalValue": 10000,
  "createdAt": "<timestamp>",
  "createdBy": "uid",
  "updatedAt": "<timestamp>",
  "updatedBy": "uid"
}
```

### challans/{challanId}
```json
{
  "challanNumber": "CH-2026-000045",
  "declarationId": "decl_123",
  "gdNumber": "GD-2026-000123",
  "organizationId": "org_123",
  "importerName": "...",
  "ntn": "...",
  "issueDate": "<timestamp>",
  "dueDate": "<timestamp>",
  "dutyAmount": 0,
  "salesTax": 0,
  "additionalCustomsDuty": 0,
  "regulatoryDuty": 0,
  "otherCharges": 0,
  "totalPayable": 0,
  "status": "unpaid",
  "paidAt": null,
  "paymentId": null,
  "createdAt": "<timestamp>",
  "createdBy": "uid",
  "updatedAt": "<timestamp>",
  "updatedBy": "uid"
}
```

### payments/{paymentId}
```json
{
  "challanId": "ch_123",
  "declarationId": "decl_123",
  "organizationId": "org_123",
  "amount": 0,
  "method": "simulated_bank",
  "status": "paid",
  "referenceNumber": "PMT-2026-000045",
  "isSimulated": true,
  "failureReason": null,
  "paidAt": "<timestamp>",
  "createdAt": "<timestamp>",
  "createdBy": "uid",
  "updatedAt": "<timestamp>",
  "updatedBy": "uid"
}
```

### documents/{documentId}
```json
{
  "organizationId": "org_123",
  "ownerUserId": "uid",
  "linkedType": "declaration",
  "linkedId": "decl_123",
  "documentType": "invoice",
  "fileName": "invoice.pdf",
  "fileType": "application/pdf",
  "fileSize": 12345,
  "storagePath": "organizations/org_123/declarations/decl_123/invoice.pdf",
  "status": "uploaded",
  "reviewNote": "",
  "createdAt": "<timestamp>",
  "createdBy": "uid",
  "updatedAt": "<timestamp>",
  "updatedBy": "uid"
}
```

### lpcoApplications/{applicationId}, assessments/{assessmentId}, notifications/{notificationId}, supportTickets/{ticketId}, auditLogs/{logId}
Follow field definitions in [../data-model.md](../data-model.md).

## Constraints / Rules
- `gdNumber`, `challanNumber`, `applicationNumber`, `ticketNumber`, payment `referenceNumber` are unique (enforced by app transaction + query check; Firestore rules validate shape/ownership).
- All organization-owned records must include `organizationId` matching the actor's organization unless actor is super_admin/admin.
- Status transitions must follow the state map in the data model.
- `auditLogs` are create-only from client paths (no update/delete by non-admin maintenance paths).
- Demo mode mirrors the same shapes in localStorage collections.
