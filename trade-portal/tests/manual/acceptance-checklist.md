# Manual Acceptance Checklist — TradePort

Execute against `specs/002-digital-trade-customs/quickstart.md` scenarios.

## Authentication & RBAC (US1)
- [ ] Register a new user with a new organization; sign in with demo password
- [ ] Sign out, request password reset, sign in again
- [ ] Importer from Organization A cannot view Organization B declarations/challans or direct-link to `admin.html`
- [ ] Denied access attempt appears in audit log (admin view)
- [ ] Demo Mode banner visible on every screen

## Goods Declaration (US2)
- [ ] Create import draft with multiple line items; totals recalculate automatically
- [ ] Edit draft, save, reload — changes persist
- [ ] Submit GD: unique `GD-YYYY-XXXXXX` assigned, status `submitted`, notification emitted
- [ ] Invalid required fields block submission with inline errors
- [ ] Search, filter, sort, paginate declarations; print/download Goods Declaration

## Challans & Simulated Payments (US3)
- [ ] Generate challan for submitted GD; unique `CH-YYYY-XXXXXX`, charge breakdown, total payable
- [ ] Simulated failure recorded and retry possible
- [ ] Simulated success: status `paid`, receipt generated, GD status `payment_received`, notification
- [ ] Duplicate settlement blocked for paid challan
- [ ] Overdue challan distinguished and reminder notification shown

## Tracking (US4)
- [ ] Track by GD number and challan number; timeline reflects only recorded events
- [ ] Approved/Released not auto-marked without authorized action
- [ ] Unauthorized/nonexistent reference shows safe not-found message

## Documents & LPCO (US5)
- [ ] Upload valid PDF/PNG/JPG/DOCX ≤10 MB and attach to GD
- [ ] Reject disallowed type and oversized file with clear message
- [ ] Document submission receipt prints; access limited to authorized org/roles (file preview/download requires live Firebase Storage mode)
- [ ] Submit LPCO application; reviewer approves or rejects with recorded reason
- [ ] Printable License Application and Document Submission Receipt

## Assessment & Admin (US6)
- [ ] Assessor adds notes, requests documents, flags/approves declaration
- [ ] Admin changes user role/status; change takes effect immediately and is audit-logged
- [ ] Non-admin action via service layer is denied
- [ ] Support ticket submission and admin resolution

## Dashboard & Reports (US7)
- [ ] All KPI counts match stored records (zero hardcoded stats)
- [ ] Status chart and monthly import/export statistics match stored data
- [ ] Report filters update rows and totals; CSV export and print/PDF reflect filtered data
- [ ] Empty state shown for filters with no matches

## Responsive & Security
- [ ] Desktop (1440px), tablet (768px), mobile (360px): collapsible sidebar usable, no blocking overflow
- [ ] No secret credentials in frontend files
- [ ] Zero unhandled console errors in demo mode
