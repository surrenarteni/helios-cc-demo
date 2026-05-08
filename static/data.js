/* data.js — initial state, populated by live API events */

const RFP = { id: "RFP-2025", title: "Helios Security · RFP", client: "", vendor: "Helios Security", questions: 0 };
const CATEGORIES = [
  { id: "technical",    label: "Technical",    n: 0 },
  { id: "compliance",   label: "Compliance",   n: 0 },
  { id: "pricing",      label: "Pricing",      n: 0 },
  { id: "company-info", label: "Company info", n: 0 },
];
const KB = [];
const QUESTIONS = [];
const REVIEW = { status: "clean", overall: "", issues: [] };
const EVALS = [];
const TIMING = [];

window.QData = { RFP, CATEGORIES, KB, QUESTIONS, REVIEW, EVALS, TIMING };
window.QDataVersion = 0;  // incremented to trigger re-renders
