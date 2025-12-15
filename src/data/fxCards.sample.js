// src/data/fxCards.sample.js
export const fxCardsSample = [
  {
    id: "FX-0001",
    code: "FX-0001",
    status: "SETTLED",
    base: "USD",
    projectCode: "PRJ-1403-001", // اگر نداری می‌تونی null بذاری
    totalIn: 1020000,
    totalOut: 1000000,
    fee: 2000,
    settledAt: "2025-12-15",
    notes: "نمونه تست",
  },
  {
    id: "FX-0002",
    code: "FX-0002",
    status: "SETTLED",
    base: "USD",
    projectCode: null,
    totalIn: 505000,
    totalOut: 500000,
    fee: 1500,
    settledAt: "2025-12-10",
    notes: "",
  },
];
