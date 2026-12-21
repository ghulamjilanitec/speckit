# Tasks: Pakistan Financial Assistance Portal

**Input**: Design documents from `/specs/001-pakistan-financial-portal/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/, quickstart.md

**Tests**: No automated test framework requested (frontend-only HTML/CSS/Vanilla JS constraint). Test-first is satisfied by explicit manual acceptance checks (from `quickstart.md`) placed before implementation tasks in each user story.

**Organization**: Tasks are grouped by user story so each story is independently implementable and testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label (`[US1]`..`[US5]`) for story-phase tasks only
- Every task includes an exact file path

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the static site structure and shared asset locations.

- [x] T001 Create project directories and placeholder files per plan in `index.html`, `schemes.html`, `eligibility.html`, `calculator.html`, `apply.html`, `tracking.html`, `policy.html`, `departments.html`, `contact.html`, `css/styles.css`, `css/responsive.css`, `js/data.js`, `js/main.js`, `js/schemes.js`, `js/eligibility.js`, `js/calculator.js`, `js/application.js`, `js/tracking.js`, `assets/icons/.gitkeep`, and `assets/images/.gitkeep`
- [x] T002 [P] Create shared HTML base scaffold (doctype, head meta/viewport, title placeholder, stylesheet/script links, header/nav/footer landmarks, skip link, demo-notice container) in `index.html`
- [x] T003 [P] Define global design tokens and base reset (palette, typography, spacing, focus-visible, buttons, cards, forms, utility classes) in `css/styles.css`
- [x] T004 [P] Define responsive breakpoint rules and mobile navigation layout shell in `css/responsive.css`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared data, components, and behaviors that MUST be complete before user story work.

**âš ï¸ CRITICAL**: No user story implementation begins until this phase is complete.

- [x] T005 Create canonical static demo data for `LoanScheme` (constrained fields: `LoanScheme.id`, `LoanScheme.name`, `LoanScheme.category`, `LoanScheme.minAmountPKR`, `LoanScheme.maxAmountPKR`, `LoanScheme.amountRangeLabel`, `LoanScheme.eligibilitySummary`, `LoanScheme.eligibilityCriteria`, `LoanScheme.requiredDocuments`, `LoanScheme.illustrativeMarkupRateAnnual`, `LoanScheme.disclaimer` per `data-model.md`) in `js/data.js`
- [x] T006 [P] Create canonical static demo data for `TrackingRecordDemo` (`TrackingRecordDemo.trackingNumber`, `TrackingRecordDemo.applicantLabel`, `TrackingRecordDemo.schemeName`, `TrackingRecordDemo.status`, `TrackingRecordDemo.statusDescription`, `TrackingRecordDemo.lastUpdated`, `TrackingRecordDemo.isDemo` per `data-model.md`), `DepartmentRole` (`DepartmentRole.title`, `DepartmentRole.responsibilities`, `DepartmentRole.demoLabel` per `data-model.md`), and `FAQItem` (`FAQItem.id`, `FAQItem.question`, `FAQItem.answer`, `FAQItem.category` per `data-model.md`) in `js/data.js`
- [x] T007 [P] Implement shared UI utilities and no-data-leak guardrails (DOM helpers, PKR/date formatting, safe text rendering, no network/storage/console-PII helpers) in `js/main.js`
- [x] T008 Implement shared interaction behaviors (mobile nav toggle with aria state, smooth-scroll handling, FAQ accordion behavior, common form error/focus helper) in `js/main.js`
- [x] T009 [P] Build reusable header/nav/footer/demo-notice component markup pattern and apply consistent page shell across `index.html`, `schemes.html`, `eligibility.html`, `calculator.html`, `apply.html`, `tracking.html`, `policy.html`, `departments.html`, and `contact.html`
- [x] T010 [P] Implement shared component styling (header, nav, hero, cards, stats, forms, notices, footer, accordion, badges) in `css/styles.css`
- [x] T011 Implement shared responsive/accessibility refinements (320px/768px/1280px layout, nav collapse, focus-visible, contrast-safe states) in `css/responsive.css`
- [x] T012 Run foundational smoke check from `specs/001-pakistan-financial-portal/quickstart.md` (VS-008 nav/responsive/console baseline) and record fixes needed in `specs/001-pakistan-financial-portal/checklists/requirements.md`

**Checkpoint**: Foundation ready - user story phases can begin (US2-US5 can proceed after US1 page structure is stable; see dependencies).

---

## Phase 3: User Story 1 - Discover Schemes and Understand the Portal (Priority: P1) ðŸŽ¯ MVP

**Goal**: A visitor can understand the portal, see featured/demo-labelled information, browse all five schemes, and navigate without dead ends.

**Independent Test**: Open `index.html` and `schemes.html`, verify hero/stats/how-it-works/FAQ/footer, all 5 scheme cards with exact ranges and disclaimers, filter/reset behavior, mobile nav, and working links (quickstart VS-001, VS-002, VS-008 nav/link checks).

### Verification for User Story 1 (write/run before implementation)

- [x] T013 [US1] Execute pre-implementation acceptance checks for discovery flow in `specs/001-pakistan-financial-portal/quickstart.md` (VS-001, VS-002) and log expected failures/gaps in `specs/001-pakistan-financial-portal/checklists/requirements.md`

### Implementation for User Story 1

- [x] T014 [P] [US1] Build Home page content sections (hero CTA, featured schemes, illustrative stats, How It Works, eligibility overview, FAQ preview, demo notices) in `index.html`
- [x] T015 [P] [US1] Build Loan Schemes page content (filter controls, scheme card container, details area, demo notice) in `schemes.html`
- [x] T016 [US1] Implement scheme rendering, category filter, reset, and Learn More/details behavior using `LoanScheme` data (`LoanScheme.id`, `LoanScheme.name`, `LoanScheme.category`, `LoanScheme.amountRangeLabel`, `LoanScheme.eligibilitySummary`, `LoanScheme.disclaimer` per `data-model.md`) in `js/schemes.js`
- [x] T017 [US1] Wire Home featured schemes/CTA links and FAQ preview interactions to shared data/components in `index.html` and `js/main.js`
- [x] T018 [US1] Add US1-specific responsive and visual polish (hero, scheme cards, stats grid, CTA/focus states) in `css/styles.css` and `css/responsive.css`
- [x] T019 [US1] Run and pass quickstart VS-001 and VS-002 acceptance checks; update notes in `specs/001-pakistan-financial-portal/checklists/requirements.md`

**Checkpoint**: User Story 1 is independently functional and demo-ready (MVP).

---

## Phase 4: User Story 2 - Check Indicative Eligibility (Priority: P2)

**Goal**: A visitor can submit eligibility inputs and receive an indicative, clearly disclaimed result with field-specific validation.

**Independent Test**: Complete `eligibility.html` with invalid/valid inputs; confirm errors, result reasons, disclaimer, category change updates, and no network/storage of personal data (quickstart VS-003).

### Verification for User Story 2 (write/run before implementation)

- [x] T020 [US2] Execute pre-implementation acceptance checks for eligibility flow in `specs/001-pakistan-financial-portal/quickstart.md` (VS-003) and log expected failures/gaps in `specs/001-pakistan-financial-portal/checklists/requirements.md`

### Implementation for User Story 2

- [x] T021 [P] [US2] Build Eligibility Checker page form, result panel, and disclaimer content in `eligibility.html`
- [x] T022 [US2] Implement eligibility input validation and indicative evaluation for `EligibilityCheck` fields (`EligibilityCheck.age`, `EligibilityCheck.employmentStatus`, `EligibilityCheck.monthlyIncomePKR`, `EligibilityCheck.loanCategory`, `EligibilityCheck.province`, `EligibilityCheck.result`, `EligibilityCheck.reasons`, `EligibilityCheck.disclaimer` per `data-model.md`) in `js/eligibility.js`
- [x] T023 [US2] Apply scheme-specific illustrative criteria from `LoanScheme.eligibilityCriteria` and `LoanScheme.id` (per `data-model.md`) and render transparent reasons in `js/eligibility.js`
- [x] T024 [US2] Add eligibility form/result styling and responsive layout refinements in `css/styles.css` and `css/responsive.css`
- [x] T025 [US2] Run and pass quickstart VS-003 acceptance checks; update notes in `specs/001-pakistan-financial-portal/checklists/requirements.md`

**Checkpoint**: User Story 2 works independently; US1 remains unaffected.

---

## Phase 5: User Story 3 - Estimate Repayment with the Loan Calculator (Priority: P3)

**Goal**: A visitor can calculate an illustrative monthly installment, total repayment, and markup with clear assumptions.

**Independent Test**: Use `calculator.html` for valid/invalid/boundary values; confirm calculations, disclaimers, and recalculation behavior (quickstart VS-004).

### Verification for User Story 3 (write/run before implementation)

- [x] T026 [US3] Execute pre-implementation acceptance checks for calculator flow in `specs/001-pakistan-financial-portal/quickstart.md` (VS-004) and log expected failures/gaps in `specs/001-pakistan-financial-portal/checklists/requirements.md`

### Implementation for User Story 3

- [x] T027 [P] [US3] Build Loan Calculator page form, result panel, assumptions, and disclaimer content in `calculator.html`
- [x] T028 [US3] Implement calculator validation and estimate computation for `LoanEstimate` fields (`LoanEstimate.schemeId`, `LoanEstimate.amountPKR`, `LoanEstimate.repaymentMonths`, `LoanEstimate.annualMarkupRatePercent`, `LoanEstimate.monthlyInstallmentPKR`, `LoanEstimate.totalMarkupPKR`, `LoanEstimate.totalRepaymentPKR`, `LoanEstimate.assumptions` per `data-model.md`) in `js/calculator.js`
- [x] T029 [US3] Integrate scheme-based defaults/bounds using `LoanScheme.minAmountPKR`, `LoanScheme.maxAmountPKR`, and `LoanScheme.illustrativeMarkupRateAnnual` (per `data-model.md`) in `js/calculator.js`
- [x] T030 [US3] Add calculator form/result styling and responsive layout refinements in `css/styles.css` and `css/responsive.css`
- [x] T031 [US3] Run and pass quickstart VS-004 acceptance checks (including manual math spot-check) and update notes in `specs/001-pakistan-financial-portal/checklists/requirements.md`

**Checkpoint**: User Story 3 works independently; US1-US2 remain unaffected.

---

## Phase 6: User Story 4 - Review Application Information and Required Documents (Priority: P4)

**Goal**: A visitor can review required documents and complete a demo-only application form with validation and a non-functional confirmation.

**Independent Test**: Complete `apply.html` with invalid then valid demo inputs; confirm field errors, CNIC demo-only labeling, required-documents checklist, demo confirmation, and no network/storage of personal data (quickstart VS-005).

### Verification for User Story 4 (write/run before implementation)

- [x] T032 [US4] Execute pre-implementation acceptance checks for application demo flow in `specs/001-pakistan-financial-portal/quickstart.md` (VS-005) and log expected failures/gaps in `specs/001-pakistan-financial-portal/checklists/requirements.md`

### Implementation for User Story 4

- [x] T033 [P] [US4] Build Application Information page form, required-documents checklist, and demo/privacy notices in `apply.html`
- [x] T034 [US4] Implement application form validation and demo-only submission handling for `ApplicationInquiryDemo` fields (`ApplicationInquiryDemo.fullName`, `ApplicationInquiryDemo.cnic`, `ApplicationInquiryDemo.phone`, `ApplicationInquiryDemo.email`, `ApplicationInquiryDemo.province`, `ApplicationInquiryDemo.loanSchemeId`, `ApplicationInquiryDemo.requestedAmountPKR`, `ApplicationInquiryDemo.documentAcknowledgement`, `ApplicationInquiryDemo.message/notes` per `data-model.md`) in `js/application.js`
- [x] T035 [US4] Enforce no-transmission/no-storage behavior for demo personal input (prevent default submit, no network calls, no browser storage, no PII console logging) in `js/application.js` and `js/main.js`
- [x] T036 [US4] Add application form/checklist/confirmation styling and responsive layout refinements in `css/styles.css` and `css/responsive.css`
- [x] T037 [US4] Run and pass quickstart VS-005 acceptance checks; update notes in `specs/001-pakistan-financial-portal/checklists/requirements.md`

**Checkpoint**: User Story 4 works independently as a non-functional demo; no personal data is persisted or transmitted.

---

## Phase 7: User Story 5 - Track a Demo Application and Find Support Information (Priority: P5)

**Goal**: A visitor can check sample tracking statuses and access demo policy, department, contact, and FAQ information.

**Independent Test**: Use `tracking.html` known/unknown IDs, review `policy.html` and `departments.html`, and submit/validate `contact.html` inquiry plus FAQ toggles (quickstart VS-006, VS-007).

### Verification for User Story 5 (write/run before implementation)

- [x] T038 [US5] Execute pre-implementation acceptance checks for tracking/support flows in `specs/001-pakistan-financial-portal/quickstart.md` (VS-006, VS-007) and log expected failures/gaps in `specs/001-pakistan-financial-portal/checklists/requirements.md`

### Implementation for User Story 5

- [x] T039 [P] [US5] Build Application Tracking page search UI, sample-ID hint, result/not-found containers, and demo disclaimer in `tracking.html`
- [x] T040 [P] [US5] Build Loan Policy page sections (eligibility conditions, required documents, verification, repayment, late payment, rejection, privacy/data protection, disclaimer) in `policy.html`
- [x] T041 [P] [US5] Build Administration and Departments page with fictional role cards and demo notice in `departments.html`
- [x] T042 [P] [US5] Build Contact and FAQ page with demo contact info, inquiry form, and FAQ accordion container in `contact.html`
- [x] T043 [US5] Implement demo tracking lookup/rendering for `TrackingRecordDemo` fields (`TrackingRecordDemo.trackingNumber`, `TrackingRecordDemo.schemeName`, `TrackingRecordDemo.status`, `TrackingRecordDemo.statusDescription`, `TrackingRecordDemo.lastUpdated`, `TrackingRecordDemo.isDemo` per `data-model.md`) in `js/tracking.js`
- [x] T044 [US5] Render department roles from `DepartmentRole` data (`DepartmentRole.title`, `DepartmentRole.responsibilities`, `DepartmentRole.demoLabel` per `data-model.md`) in `js/main.js` and `departments.html`
- [x] T045 [US5] Render FAQ items and inquiry-form demo validation/confirmation using `FAQItem` fields (`FAQItem.id`, `FAQItem.question`, `FAQItem.answer`, `FAQItem.category`, and transient `FAQItem.isOpen` UI state per `data-model.md`) in `js/main.js` and `contact.html`
- [x] T046 [US5] Add tracking/policy/departments/contact responsive styling and status-message states in `css/styles.css` and `css/responsive.css`
- [x] T047 [US5] Run and pass quickstart VS-006 and VS-007 acceptance checks; update notes in `specs/001-pakistan-financial-portal/checklists/requirements.md`

**Checkpoint**: All user stories are independently functional.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final consistency, accessibility, and demo-safety checks across all pages.

- [x] T048 [P] Audit all pages for consistent demo disclaimers, exact scheme amount ranges, and no impersonation/seal/real-authority claims in `index.html`, `schemes.html`, `eligibility.html`, `calculator.html`, `apply.html`, `tracking.html`, `policy.html`, `departments.html`, and `contact.html`
- [x] T049 [P] Audit semantic/accessibility quality (headings, labels, aria states, focus, contrast, keyboard operation) across `index.html`, `schemes.html`, `eligibility.html`, `calculator.html`, `apply.html`, `tracking.html`, `policy.html`, `departments.html`, `contact.html`, `css/styles.css`, and `css/responsive.css`
- [x] T050 Run full quickstart validation (VS-001 through VS-008) and confirm no broken links/console errors/no personal-data network or storage writes; record final results in `specs/001-pakistan-financial-portal/checklists/requirements.md`
- [x] T051 [P] Perform final code cleanup and remove duplication across `js/main.js`, `js/schemes.js`, `js/eligibility.js`, `js/calculator.js`, `js/application.js`, and `js/tracking.js`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2; MVP baseline.
- **Phase 4 (US2)**: Depends on Phase 2 and US1 navigation/page shell patterns.
- **Phase 5 (US3)**: Depends on Phase 2 and US1 scheme/data patterns.
- **Phase 6 (US4)**: Depends on Phase 2 and US1 scheme/data patterns.
- **Phase 7 (US5)**: Depends on Phase 2 and shared FAQ/nav patterns from US1.
- **Phase 8 (Polish)**: Depends on completion of desired user stories (all for full delivery).

### User Story Dependencies

- **US1 (P1)**: First deliverable (MVP); no dependency on other stories.
- **US2 (P2)**: Independent after foundation; reuses shared scheme data.
- **US3 (P3)**: Independent after foundation; reuses shared scheme data.
- **US4 (P4)**: Independent after foundation; reuses shared scheme data and form helpers.
- **US5 (P5)**: Independent after foundation; reuses shared FAQ/nav helpers and static demo data.

### Within Each User Story

- Run the story's quickstart verification task first (expected to expose gaps before implementation).
- Build page markup before/alongside page-specific JS.
- Complete JS behavior before final story validation.
- Pass the story's quickstart checks before moving to next priority.

### Parallel Opportunities

- Setup: T002, T003, T004 can run in parallel after T001.
- Foundational: T006, T007, T009, T010 can run in parallel after T005 starts/defines data shape; T011 follows T010/T004.
- US1: T014 and T015 in parallel; T016 after T015; T018 after T014/T015.
- US2: T021 parallel with early analysis; T024 can follow markup while T022/T023 finalize.
- US3: T027 parallel with T026 check logging; T030 after markup.
- US4: T033 parallel with T032 check logging; T036 after markup.
- US5: T039-T042 can run in parallel; T043-T045 in parallel after corresponding page/data readiness; T046 after page markup.
- Polish: T048, T049, T051 can run in parallel; T050 runs last.

## Parallel Example: User Story 1

```text
Task: "T014 [US1] Build Home page content sections in index.html"
Task: "T015 [US1] Build Loan Schemes page content in schemes.html"

Then:
Task: "T016 [US1] Implement scheme rendering/filter/details in js/schemes.js"
Task: "T017 [US1] Wire Home featured schemes/CTA links and FAQ preview in index.html and js/main.js"
```

## Parallel Example: User Story 5

```text
Task: "T039 [US5] Build tracking page in tracking.html"
Task: "T040 [US5] Build policy page in policy.html"
Task: "T041 [US5] Build departments page in departments.html"
Task: "T042 [US5] Build contact/FAQ page in contact.html"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: User Story 1.
4. **STOP and VALIDATE**: run VS-001, VS-002, and relevant VS-008 checks.
5. Demo the static portal MVP (home + schemes discovery).

### Incremental Delivery

1. Setup + Foundational â†’ shared shell, data, styles, core behaviors ready.
2. Add US1 â†’ validate independently â†’ demo MVP.
3. Add US2 â†’ validate independently â†’ demo eligibility.
4. Add US3 â†’ validate independently â†’ demo calculator.
5. Add US4 â†’ validate independently â†’ demo application (non-functional).
6. Add US5 â†’ validate independently â†’ demo tracking/support pages.
7. Finish with Polish cross-page audits.

### Parallel Team Strategy

With multiple developers (after Phase 2):

- Developer A: US1 / then US2
- Developer B: US3 / then US4
- Developer C: US5
- Rejoin for Phase 8 cross-page audit and final quickstart run

## Notes

- [P] tasks touch different files and have no incomplete dependency.
- Story labels map directly to spec.md user stories for traceability.
- No backend, no network submission, no personal-data persistence.
- All scheme amounts/rates/statuses/contacts must remain explicitly illustrative/demo.
- Do not create automated test infrastructure unless the spec/constraints change.
