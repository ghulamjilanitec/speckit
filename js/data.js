/* Pakistan Financial Assistance Portal - Demo Data (static, no persistence) */
(function () {
  "use strict";

  window.PFAP_DATA = {
    loanSchemes: [
      {
        id: "small-business",
        name: "Small Business Loan",
        category: "Business",
        minAmountPKR: 100000,
        maxAmountPKR: 2000000,
        amountRangeLabel: "PKR 100,000 - 2,000,000",
        eligibilitySummary: "For Pakistani residents aged 21-60 running or planning a small business with a basic income source.",
        eligibilityCriteria: { minAge: 21, maxAge: 60, minIncome: 15000, employment: ["self-employed", "employed", "farmer", "other"] },
        requiredDocuments: ["Copy of CNIC (demo only)", "Business proof or plan", "Recent bank statement", "One passport-size photograph"],
        illustrativeMarkupRateAnnual: 10,
        disclaimer: "Illustrative demonstration data only. Not a government-approved financial term."
      },
      {
        id: "youth-startup",
        name: "Youth Startup Loan",
        category: "Youth",
        minAmountPKR: 100000,
        maxAmountPKR: 1500000,
        amountRangeLabel: "PKR 100,000 - 1,500,000",
        eligibilitySummary: "For young Pakistani residents aged 18-35 seeking to launch or grow a startup idea.",
        eligibilityCriteria: { minAge: 18, maxAge: 35, minIncome: 0, employment: ["self-employed", "employed", "unemployed", "student", "other"] },
        requiredDocuments: ["Copy of CNIC (demo only)", "Startup/business plan summary", "Educational certificate (if available)", "One passport-size photograph"],
        illustrativeMarkupRateAnnual: 8,
        disclaimer: "Illustrative demonstration data only. Not a government-approved financial term."
      },
      {
        id: "agriculture",
        name: "Agriculture Loan",
        category: "Agriculture",
        minAmountPKR: 200000,
        maxAmountPKR: 3000000,
        amountRangeLabel: "PKR 200,000 - 3,000,000",
        eligibilitySummary: "For farmers and agri-workers aged 18-60 needing support for crops, equipment, or livestock.",
        eligibilityCriteria: { minAge: 18, maxAge: 60, minIncome: 10000, employment: ["farmer", "self-employed", "employed", "other"] },
        requiredDocuments: ["Copy of CNIC (demo only)", "Land/tenancy or farming proof", "Recent bank statement", "One passport-size photograph"],
        illustrativeMarkupRateAnnual: 7,
        disclaimer: "Illustrative demonstration data only. Not a government-approved financial term."
      },
      {
        id: "education-support",
        name: "Education Support Loan",
        category: "Education",
        minAmountPKR: 50000,
        maxAmountPKR: 500000,
        amountRangeLabel: "PKR 50,000 - 500,000",
        eligibilitySummary: "For students and learners aged 18-45 needing support for education-related expenses.",
        eligibilityCriteria: { minAge: 18, maxAge: 45, minIncome: 0, employment: ["student", "employed", "self-employed", "unemployed", "other"] },
        requiredDocuments: ["Copy of CNIC/B-Form (demo only)", "Admission or enrollment proof", "Fee schedule", "One passport-size photograph"],
        illustrativeMarkupRateAnnual: 5,
        disclaimer: "Illustrative demonstration data only. Not a government-approved financial term."
      },
      {
        id: "housing-assistance",
        name: "Housing Assistance",
        category: "Housing",
        minAmountPKR: 500000,
        maxAmountPKR: 5000000,
        amountRangeLabel: "PKR 500,000 - 5,000,000",
        eligibilitySummary: "For Pakistani residents aged 25-60 with stable income seeking support for home purchase or improvement.",
        eligibilityCriteria: { minAge: 25, maxAge: 60, minIncome: 30000, employment: ["employed", "self-employed"] },
        requiredDocuments: ["Copy of CNIC (demo only)", "Income proof/salary slip", "Property documents (if available)", "Recent bank statement"],
        illustrativeMarkupRateAnnual: 9,
        disclaimer: "Illustrative demonstration data only. Not a government-approved financial term."
      }
    ],

    trackingRecords: [
      { trackingNumber: "PFAP-2026-0001", applicantLabel: "Demo Applicant A", schemeName: "Small Business Loan", status: "Received", statusDescription: "Your demo application has been received and is awaiting initial review.", lastUpdated: "2026-12-01", isDemo: true },
      { trackingNumber: "PFAP-2026-0002", applicantLabel: "Demo Applicant B", schemeName: "Youth Startup Loan", status: "Under Verification", statusDescription: "Demo documents are being reviewed for illustrative verification.", lastUpdated: "2026-12-05", isDemo: true },
      { trackingNumber: "PFAP-2026-0003", applicantLabel: "Demo Applicant C", schemeName: "Agriculture Loan", status: "Conditionally Approved", statusDescription: "Indicative demo approval subject to official verification of documents.", lastUpdated: "2026-12-10", isDemo: true },
      { trackingNumber: "PFAP-2026-0004", applicantLabel: "Demo Applicant D", schemeName: "Education Support Loan", status: "Action Required", statusDescription: "Demo record indicates missing information. This is a sample status only.", lastUpdated: "2026-12-12", isDemo: true },
      { trackingNumber: "PFAP-2026-0005", applicantLabel: "Demo Applicant E", schemeName: "Housing Assistance", status: "Decision Issued (Demo)", statusDescription: "A sample decision has been recorded for demonstration purposes.", lastUpdated: "2026-12-15", isDemo: true }
    ],

    departments: [
      { title: "Director General – Financial Assistance", responsibilities: "Provides overall strategic direction for the fictional assistance program, oversees policy alignment, and ensures public-facing services remain transparent and citizen-focused (demo role).", demoLabel: "Fictional designation for demonstration only." },
      { title: "Director Finance", responsibilities: "Oversees illustrative budgeting, disbursement planning, and financial reporting frameworks for demo loan schemes (demo role).", demoLabel: "Fictional designation for demonstration only." },
      { title: "Deputy Director – Loan Operations", responsibilities: "Coordinates day-to-day demo loan processing workflows, scheme operations, and service standards (demo role).", demoLabel: "Fictional designation for demonstration only." },
      { title: "Assistant Director – Public Facilitation", responsibilities: "Supports citizen guidance, inquiry handling, and accessibility of public information across demo channels (demo role).", demoLabel: "Fictional designation for demonstration only." },
      { title: "Director – Eligibility and Verification", responsibilities: "Defines illustrative eligibility checks and document verification procedures for demonstration purposes (demo role).", demoLabel: "Fictional designation for demonstration only." },
      { title: "Application Processing Officer", responsibilities: "Handles sample application intake, status updates, and applicant communication in this fictional demonstration (demo role).", demoLabel: "Fictional designation for demonstration only." }
    ],

    faqs: [
      { id: "faq-1", question: "Is this a real government portal?", answer: "No. This is a fictional demonstration portal created for showcase purposes. It is not affiliated with any real government department and does not accept or process real applications.", category: "general" },
      { id: "faq-2", question: "What loan schemes are available in this demo?", answer: "The demo includes five illustrative schemes: Small Business Loan (PKR 100,000-2,000,000), Youth Startup Loan (PKR 100,000-1,500,000), Agriculture Loan (PKR 200,000-3,000,000), Education Support Loan (PKR 50,000-500,000), and Housing Assistance (PKR 500,000-5,000,000). All amounts are illustrative.", category: "schemes" },
      { id: "faq-3", question: "How does the eligibility checker work?", answer: "The eligibility checker provides an indicative result based on the information you enter and illustrative scheme criteria. It does not perform official verification. Actual approval would require official verification by the relevant authority in a real process.", category: "eligibility" },
      { id: "faq-4", question: "Are the calculator results accurate loan offers?", answer: "No. The calculator uses an illustrative markup rate and a simple estimation formula to show estimated monthly installment, total repayment, and estimated markup. Results are for demonstration only and are not loan offers.", category: "calculator" },
      { id: "faq-5", question: "Can I submit a real application through this website?", answer: "No. The application form is a non-functional demonstration. Information entered is not transmitted, stored, or submitted to any authority. Do not enter real sensitive personal information.", category: "application" },
      { id: "faq-6", question: "How does application tracking work?", answer: "Tracking is a demo feature. You can enter a sample tracking number (for example PFAP-2026-0001) to see a sample status. It is not connected to any real government application system.", category: "tracking" },
      { id: "faq-7", question: "Is my personal data stored or shared?", answer: "No. This demo does not transmit, store, or share personal data. Form inputs are used only for on-page validation and demonstration messages during your current visit.", category: "privacy" },
      { id: "faq-8", question: "What documents are typically required?", answer: "Document requirements vary by scheme. Common demo examples include a CNIC copy (demonstration only), income or business proof, bank statement, and a photograph. See the Loan Policy page for illustrative details.", category: "schemes" }
    ],

    provinces: [
      "Punjab",
      "Sindh",
      "Khyber Pakhtunkhwa",
      "Balochistan",
      "Islamabad Capital Territory",
      "Gilgit-Baltistan",
      "Azad Jammu and Kashmir"
    ]
  };
})();
