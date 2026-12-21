# Data Model: Pakistan Financial Assistance Portal

**Date**: 2026-12-21  
**Source**: [spec.md](./spec.md) | [research.md](./research.md)

This is a frontend-only demo. "Entities" describe in-page data shapes and
validation rules; no database or persistent storage exists.

## Entity: LoanScheme

Represents one of the five loan products shown across the portal.

| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| id | string | yes | Stable slug: `small-business`, `youth-startup`, `agriculture`, `education-support`, `housing-assistance` |
| name | string | yes | Display name (exact names from spec) |
| category | string | yes | User-facing category used by filters (e.g., Business, Youth, Agriculture, Education, Housing) |
| minAmountPKR | number | yes | Minimum amount in PKR (integer) |
| maxAmountPKR | number | yes | Maximum amount in PKR; > minAmountPKR |
| amountRangeLabel | string | yes | Formatted display, e.g. `PKR 100,000-2,000,000` (must match spec) |
| eligibilitySummary | string | yes | Short plain-language summary shown on card |
| eligibilityCriteria | object | yes | Illustrative rules used by eligibility checker (age range, income guidance, employment notes) |
| requiredDocuments | string[] | yes | Demo checklist items |
| illustrativeMarkupRateAnnual | number | yes | Demo annual % shown in calculator (labelled illustrative) |
| disclaimer | string | yes | Illustrative/demo notice |

**Validation rules**:
- Exactly 5 scheme records; IDs/names/ranges must match FR-015/FR-017.
- Amount ranges must not conflict across pages.

## Entity: EligibilityCheck (transient)

User-entered scenario; exists only in page memory during interaction.

| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| age | number | yes | Integer; 18-70 accepted as input range; scheme-specific eligibility applied in result |
| employmentStatus | enum | yes | One of: employed, self-employed, unemployed, student, farmer, other (display labels) |
| monthlyIncomePKR | number | yes | >= 0; realistic upper bound validated (e.g., <= 5,000,000) |
| loanCategory | string (scheme id) | yes | Must match a known LoanScheme.id |
| province | enum | yes | One of Pakistan provinces/territories (Punjab, Sindh, Khyber Pakhtunkhwa, Balochistan, Islamabad Capital Territory, Gilgit-Baltistan, Azad Jammu and Kashmir) |
| result | enum | derived | `indicatively-eligible` | `conditionally-eligible` | `not-indicatively-eligible` |
| reasons | string[] | derived | Human-readable reasons for result |
| disclaimer | string | derived | Always shown: indicative only; official verification required |

**State transitions**: `empty -> invalid (errors shown) -> evaluated (result shown)`.
Re-evaluation on new submit replaces previous result; no data persisted.

## Entity: LoanEstimate (transient)

| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| schemeId | string | optional | If selected, bounds/rate can default to scheme |
| amountPKR | number | yes | > 0; within selected scheme min/max (or general bounds) |
| repaymentMonths | number | yes | Integer > 0; within allowed range (e.g., 6-120 months) |
| annualMarkupRatePercent | number | yes | Illustrative fixed/displayed rate; > 0 |
| monthlyInstallmentPKR | number | derived | `(amountPKR + totalMarkupPKR) / repaymentMonths` |
| totalMarkupPKR | number | derived | `amountPKR * (annualMarkupRatePercent/100) * (repaymentMonths/12)` |
| totalRepaymentPKR | number | derived | `amountPKR + totalMarkupPKR` |
| assumptions | string[] | derived | Includes illustrative-rate and estimate-only notes |

**Validation rules**:
- Non-numeric/empty/zero/negative/out-of-range => field-specific error; no result.
- Recalculate replaces previous result.

## Entity: ApplicationInquiryDemo (transient)

| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| fullName | string | yes | Min 2 chars; letters/spaces/basic punctuation |
| cnic | string | yes | Demo format `#####-#######-#` (or equivalent digits pattern); labelled demonstration only; never stored/transmitted |
| phone | string | yes | Valid demo phone format (Pakistan-style digits) |
| email | string | yes | Basic email format |
| province | enum | yes | Same province list |
| loanSchemeId | string | yes | Known scheme |
| requestedAmountPKR | number | yes | Within selected scheme range |
| documentAcknowledgement | boolean | yes | User confirms document checklist reviewed |
| message/notes | string | no | Optional, length-limited |

**Validation rules**:
- All required fields validated before demo confirmation.
- On valid submit: show non-functional confirmation; clear/reset only transient UI state as appropriate; do not send/store data.

## Entity: TrackingRecordDemo (static demo data)

| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| trackingNumber | string | yes | Format `PFAP-YYYY-NNNN`; sample records only |
| applicantLabel | string | yes | Generic demo label (no real person) |
| schemeName | string | yes | One of the five schemes |
| status | string | yes | e.g., Received, Under Verification, Conditionally Approved, Action Required, Decision Issued |
| statusDescription | string | yes | Plain-language demo description |
| lastUpdated | string | yes | Illustrative date label |
| isDemo | boolean | yes | Always true; displayed in UI |

**Lookup behavior**: exact/normalized match on tracking number; unknown => not-found demo message.

## Entity: DepartmentRole (static demo data)

| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| title | string | yes | One of the 6 required fictional designations |
| responsibilities | string | yes | Role-appropriate demo description |
| demoLabel | string | yes | Fictional/demo context notice |

## Entity: FAQItem (static demo data)

| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| id | string | yes | Stable id for accordion control association |
| question | string | yes | User-facing question |
| answer | string | yes | Plain-language answer |
| category | string | optional | e.g., schemes, eligibility, calculator, application, tracking, general |
| isOpen | boolean | transient UI state | Default false; toggled by user |

## Relationships

- A **LoanScheme** is referenced by EligibilityCheck, LoanEstimate (optional), and
  ApplicationInquiryDemo.
- **TrackingRecordDemo** references a scheme name for display (demo only).
- **FAQItem**s are grouped for Home preview and full Contact/FAQ page.
- **DepartmentRole** records stand alone on Administration and Departments page.

## Data Integrity Notes

- Scheme amount ranges are defined once in `js/data.js` and reused everywhere.
- No entity containing personal input is written to browser storage, cookies, or
  network requests.
- All demo records carry/are accompanied by visible demo/illustrative labeling.