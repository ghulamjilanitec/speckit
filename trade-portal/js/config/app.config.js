/**
 * TradePort application configuration.
 * Original demo-system identity; no official government branding or affiliation.
 */
export const APP_CONFIG = {
  name: 'TradePort',
  tagline: 'Digital Trade & Customs Management',
  version: '1.0.0-demo',
  environment: 'demo',
  currency: 'PKR',
  maxUploadBytes: 10 * 1024 * 1024,
  allowedFileTypes: [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ],
  demoPassword: 'Demo@12345',
  demoStorageKey: 'tradeport:demo:v1',
  demoSessionKey: 'tradeport:demo:session',
  firestoreCollections: [
    'users', 'organizations', 'declarations', 'declarationItems', 'challans',
    'payments', 'documents', 'lpcoApplications', 'assessments', 'notifications',
    'supportTickets', 'auditLogs'
  ]
};

export const ENUMS = {
  Role: {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    IMPORTER: 'importer',
    EXPORTER: 'exporter',
    CLEARING_AGENT: 'clearing_agent',
    FINANCE_OFFICER: 'finance_officer',
    DOCUMENT_OFFICER: 'document_officer'
  },
  AccountStatus: ['active', 'suspended', 'pending'],
  OrgType: ['importer', 'exporter', 'clearing_agent', 'both'],
  DeclarationType: ['import', 'export'],
  DeclarationStatus: [
    'draft', 'submitted', 'documents_under_review', 'assessment_in_progress',
    'challan_generated', 'payment_received', 'customs_review', 'approved',
    'released', 'rejected', 'flagged'
  ],
  ChallanStatus: ['unpaid', 'pending', 'paid', 'failed', 'overdue'],
  PaymentStatus: ['pending', 'paid', 'failed'],
  DocumentType: [
    'invoice', 'packing_list', 'bill_of_lading', 'certificate_of_origin',
    'supporting_certificate', 'other'
  ],
  DocumentStatus: ['uploaded', 'under_review', 'accepted', 'rejected'],
  LinkedType: ['declaration', 'lpco', 'support'],
  LPCOType: ['license', 'permit', 'certificate'],
  LPCOStatus: ['draft', 'submitted', 'under_review', 'approved', 'rejected'],
  AssessmentStatus: ['pending', 'in_review', 'docs_requested', 'approved', 'flagged', 'rejected'],
  TicketStatus: ['open', 'in_progress', 'resolved', 'closed'],
  Priority: ['low', 'medium', 'high'],
  Outcome: ['success', 'denied', 'failure']
};

export const STATUS_LABELS = {
  draft: 'Draft',
  submitted: 'Submitted',
  documents_under_review: 'Documents Under Review',
  assessment_in_progress: 'Assessment in Progress',
  challan_generated: 'Challan Generated',
  payment_received: 'Payment Received',
  customs_review: 'Customs Review',
  approved: 'Approved',
  released: 'Released',
  rejected: 'Rejected',
  flagged: 'Flagged',
  unpaid: 'Unpaid',
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  overdue: 'Overdue',
  uploaded: 'Uploaded',
  under_review: 'Under Review',
  accepted: 'Accepted',
  active: 'Active',
  inactive: 'Inactive',
  suspended: 'Suspended',
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed'
};

/** Valid declaration status transitions (canonical source: data-model.md) */
export const DECLARATION_TRANSITIONS = {
  draft: ['submitted'],
  submitted: ['documents_under_review', 'assessment_in_progress', 'challan_generated', 'rejected'],
  documents_under_review: ['assessment_in_progress', 'rejected', 'flagged'],
  assessment_in_progress: ['challan_generated', 'flagged', 'rejected'],
  challan_generated: ['payment_received', 'rejected', 'flagged'],
  payment_received: ['customs_review', 'rejected'],
  customs_review: ['approved', 'rejected', 'flagged'],
  flagged: ['assessment_in_progress', 'rejected', 'approved'],
  approved: ['released'],
  released: [],
  rejected: []
};

export const CHALLAN_TRANSITIONS = {
  unpaid: ['pending', 'overdue'],
  pending: ['paid', 'failed'],
  failed: ['pending', 'overdue'],
  overdue: ['pending'],
  paid: []
};

export const LPCO_TRANSITIONS = {
  draft: ['submitted'],
  submitted: ['under_review', 'rejected'],
  under_review: ['approved', 'rejected'],
  approved: [],
  rejected: []
};

export const TRACKING_STAGES = [
  'Draft Created',
  'Declaration Submitted',
  'Documents Under Review',
  'Assessment in Progress',
  'Challan Generated',
  'Payment Received',
  'Customs Review',
  'Approved',
  'Released'
];
