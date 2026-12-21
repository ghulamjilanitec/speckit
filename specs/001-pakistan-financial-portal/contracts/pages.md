# UI Page Contract: Pakistan Financial Assistance Portal

**Date**: 2026-12-21  
**Source**: [../spec.md](../spec.md)

This contract defines the required pages, shared layout, and page-level content
obligations. It is a frontend UI contract (no API endpoints).

## Global Contract (all pages)

| Area | Requirement |
|---|---|
| Header | Portal name/logo "Pakistan Financial Assistance Portal", primary nav links to all 9 pages, mobile menu toggle, active-page indication. |
| Footer | Portal name, short fictional-demo notice, quick links, demo contact summary, copyright/demo note. |
| Accessibility | One `h1` per page, semantic landmarks, labelled controls, visible `:focus-visible`, keyboard-operable interactive components, skip-to-content link. |
| Responsiveness | No horizontal scroll at 320px/768px/1280px; content reflows cleanly. |
| Demo notice | Visible fictional demonstration notice on home and on pages collecting input, showing status, or presenting financial/policy terms (all pages in this portal). |
| Navigation integrity | No broken links/dead-end controls. "Learn More" resolves to scheme details. |

## Page Contracts

### 1. Home (`index.html`)
- **Purpose**: Introduce portal and route users to key tasks.
- **Required sections**: hero (headline, supporting text, primary CTA), featured loan
  schemes, illustrative demo statistics (labelled), "How It Works", eligibility
  overview, FAQ preview/section, footer.
- **Primary actions**: CTA to schemes/eligibility/apply path; scheme "Learn More".
- **Acceptance**: FR-001–FR-006, FR-012–FR-014, FR-046, SC-001, SC-008.

### 2. Loan Schemes (`schemes.html`)
- **Purpose**: Compare all demo schemes.
- **Required content**: 5 scheme cards (Small Business, Youth Startup, Agriculture,
  Education Support, Housing Assistance) with amount range, eligibility summary,
  Learn More/details control; filter control; clear-all/reset.
- **Primary actions**: filter schemes; expand/view details; navigate to eligibility/calculator/apply.
- **Acceptance**: FR-015–FR-019, SC-002.

### 3. Eligibility Checker (`eligibility.html`)
- **Purpose**: Provide indicative eligibility guidance.
- **Required fields**: age, employment status, monthly income, loan category, province.
- **Primary actions**: submit/check eligibility; reset.
- **Result states**: indicatively eligible / conditionally eligible / not indicatively
  eligible + reasons + "official verification required" disclaimer.
- **Errors**: missing/invalid field messages inline.
- **Acceptance**: FR-020–FR-023, SC-003.

### 4. Loan Calculator (`calculator.html`)
- **Purpose**: Estimate repayment.
- **Required fields**: loan amount, repayment period; illustrative markup rate shown.
- **Outputs**: estimated monthly installment, total repayment, estimated markup.
- **Primary actions**: calculate; reset.
- **Required notes**: assumptions + illustrative-estimate disclaimer.
- **Acceptance**: FR-024–FR-027, SC-004.

### 5. Application Information (`apply.html`)
- **Purpose**: Demonstrate application form and required documents (non-functional).
- **Required fields**: applicant info (name), CNIC (demo only, labelled), contact
  info (phone/email/address or equivalent), province, selected loan scheme, requested
  amount, required-documents checklist/acknowledgement.
- **Primary actions**: submit demo application; reset.
- **Result states**: field validation errors; demo confirmation stating no data
  transmitted/stored/submitted to government authority.
- **Acceptance**: FR-028–FR-032, FR-046, SC-005, SC-006.

### 6. Application Tracking (`tracking.html`)
- **Purpose**: Demonstrate tracking lookup.
- **Required fields/controls**: tracking number input, search action.
- **Result states**: sample status record (known ID); friendly not-found demo message
  with sample ID hint (unknown/empty).
- **Required note**: demo only; no connection to actual government system.
- **Acceptance**: FR-033–FR-035, SC-005, SC-006.

### 7. Loan Policy (`policy.html`)
- **Purpose**: Explain illustrative rules and protections.
- **Required sections**: eligibility conditions, required documents, verification
  procedure, repayment terms, late payment conditions, application rejection
  conditions, privacy and data protection, disclaimer.
- **Acceptance**: FR-036–FR-037, FR-046.

### 8. Administration and Departments (`departments.html`)
- **Purpose**: Show fictional administrative structure.
- **Required content**: exactly 6 designations with role descriptions:
  Director General – Financial Assistance; Director Finance; Deputy Director – Loan
  Operations; Assistant Director – Public Facilitation; Director – Eligibility and
  Verification; Application Processing Officer.
- **Required note**: fictional/demo context; no real persons/seals/official contacts.
- **Acceptance**: FR-038–FR-039, FR-046.

### 9. Contact and FAQ (`contact.html`)
- **Purpose**: Provide demo contact info and self-service answers.
- **Required content**: demo-labelled contact information, inquiry form (name,
  contact, subject/category, message), FAQ accordion.
- **Primary actions**: submit inquiry (demo confirmation); expand/collapse FAQ.
- **Errors**: field-specific validation.
- **Acceptance**: FR-040–FR-043, SC-005.

## Shared Interaction Contracts

| Interaction | Contract |
|---|---|
| Mobile nav toggle | Button toggles menu visibility; `aria-expanded` reflects state; Esc/clicking a link closes menu on mobile. |
| FAQ accordion | Button controls answer region; `aria-expanded`/`aria-controls` synchronized; keyboard Enter/Space toggles. |
| Smooth scroll | In-page anchor links scroll smoothly; content remains accessible when smooth scroll unavailable. |
| Form validation | On submit, invalid fields show inline message and focus moves to first invalid field; valid demo submit shows confirmation without network request. |
| Demo disclaimers | Financial figures, eligibility outcomes, calculator results, tracking results, policy, and contact details include visible "illustrative/demo" wording. |
