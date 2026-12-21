# Client Data Contract: Pakistan Financial Assistance Portal

**Date**: 2026-12-21  
**Source**: [../spec.md](../spec.md), [../data-model.md](../data-model.md)

Defines the static demo data shapes and client-side interaction contracts.
No network/API calls are made. No personal data is stored or transmitted.

## Static Data (`js/data.js`)

### `loanSchemes` (array, exactly 5 items)

```js
{
  id: "small-business",
  name: "Small Business Loan",
  category: "Business",
  minAmountPKR: 100000,
  maxAmountPKR: 2000000,
  amountRangeLabel: "PKR 100,000 - 2,000,000",
  eligibilitySummary: "For Pakistani residents aged 21-60 running or starting a small business.",
  illustrativeMarkupRateAnnual: 10,
  requiredDocuments: ["CNIC copy (demo)", "Business proof", "Bank statement", "Passport photo"],
  demo: true
}
```

Required records (amounts must match exactly):

| id | name | range (PKR) |
|---|---|---:|
| small-business | Small Business Loan | 100,000-2,000,000 |
| youth-startup | Youth Startup Loan | 100,000-1,500,000 |
| agriculture | Agriculture Loan | 200,000-3,000,000 |
| education-support | Education Support Loan | 50,000-500,000 |
| housing-assistance | Housing Assistance | 500,000-5,000,000 |

### `trackingRecords` (array, 3-5 sample items)

```js
{
  trackingNumber: "PFAP-2026-0001",
  schemeName: "Small Business Loan",
  status: "Under Verification",
  statusDescription: "Your demo application is being reviewed for illustrative purposes.",
  lastUpdated: "2026-12-10",
  isDemo: true
}
```

Required behaviors:
- Known ID => render status card.
- Unknown/empty => render not-found demo message; suggest a sample ID.
- No real lookup, no network.

### `departments` (array, exactly 6 items)

```js
{ title: "Director General – Financial Assistance", description: "...", demo: true }
```

Required titles (exact set): Director General – Financial Assistance; Director
Finance; Deputy Director – Loan Operations; Assistant Director – Public
Facilitation; Director – Eligibility and Verification; Application Processing
Officer.

### `faqs` (array)

Each item: `{ id, question, answer, category }`. Must cover schemes, eligibility,
calculator, application demo, tracking demo, and fictional/demo nature.

## Interaction Contracts

### Scheme Filter (`schemes.js`)
- **Input**: filter control value (`all` or scheme category/id).
- **Output**: only matching scheme cards visible; result count announced/visible.
- **Reset**: restores all 5 cards.
- **No-match state**: visible message (should not occur for provided filters, but handled).

### Eligibility Checker (`eligibility.js`)
- **Inputs**: age, employmentStatus, monthlyIncomePKR, loanCategory, province.
- **Validation**: required fields; age integer 18-70; income numeric >= 0.
- **Output**: indicative result + reasons + disclaimer.
- **Rules (illustrative, transparent on page)**:
  - Small Business: age 21-60, self-employed/employed/business-owner acceptable, income >= 15,000.
  - Youth Startup: age 18-35, Pakistani resident province selected, income >= 0.
  - Agriculture: age 18-60, farmer/self-employed preferred, income >= 10,000.
  - Education Support: age 18-45, student/employed/self-employed acceptable.
  - Housing Assistance: age 25-60, employed/self-employed, income >= 30,000.
- **No persistence / no network**.

### Loan Calculator (`calculator.js`)
- **Inputs**: amountPKR, repaymentMonths, scheme (optional), illustrative annual markup rate.
- **Validation**: amount > 0 and within bounds; months integer within 6-120 (or scheme-specific bound shown).
- **Formula**:
  - `totalMarkup = amountPKR * (annualRatePercent/100) * (repaymentMonths/12)`
  - `totalRepayment = amountPKR + totalMarkup`
  - `monthlyInstallment = totalRepayment / repaymentMonths`
- **Output**: monthly installment, total repayment, total markup; formatted PKR.
- **Disclaimer**: estimate only; illustrative rate/terms.

### Application / Inquiry Forms (`application.js`, `contact` handled by shared/page JS)
- **Validation**: required fields, email format, phone format, CNIC demo pattern
  `^\d{5}-\d{7}-\d{1}$`, amount within scheme range, acknowledgement checked.
- **On valid submit**: prevent default; show demo confirmation; do not transmit/store.
- **On invalid submit**: show field-specific errors; focus first invalid field.

### Tracking Lookup (`tracking.js`)
- **Input**: tracking number string (trimmed, case-insensitive normalization).
- **Output**: matching demo record or not-found message.
- **No network**.

## Privacy Contract

- No `fetch`, `XMLHttpRequest`, `navigator.sendBeacon`, or external form action.
- No `localStorage`, `sessionStorage`, `IndexedDB`, or cookies used for personal data.
- No personal field values written to console logs.
- CNIC field labeled "Demonstration only - do not enter a real CNIC". (The form still
  accepts demo-pattern input for realism; the notice is explicit.)