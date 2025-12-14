// Utility: simple sum helper
const sum = (arr, get) => arr.reduce((s, x) => s + (get(x) || 0), 0);

// KPIs (sales/purchase intentionally zeroed; keep inflow/outflow for cash view)
export function buildKpiMetrics(projects) {
  const totalSales = sum(projects, (p) => p.contract?.salesAmount);
  const totalPurchase = sum(projects, (p) => p.contract?.purchaseAmount);
  const totalNPV = sum(projects, (p) => p.financials?.npv);
  const totalIn = sum(projects, (p) => p.financials?.totalInflow);
  const totalOut = sum(projects, (p) => p.financials?.totalOutflow);

  const active = projects.filter(
    (p) => p.status === "IN_PROGRESS" || p.status === "DELIVERED_UNSETTLED"
  ).length;

  const deliveredSettled = projects.filter(
    (p) => p.status === "DELIVERED_SETTLED"
  ).length;

  const highRisk = projects.filter((p) => p.risk?.level === "HIGH").length;

  return {
    totalSales,
    totalPurchase,
    totalNPV,
    totalIn,
    totalOut,
    active,
    deliveredSettled,
    highRisk,
  };
}

// Receivables intentionally zeroed/ignored for now
export function buildReceivables(projects) {
  const totalReceivables = projects.reduce(
    (sum, p) => sum + (p.financials?.receivables || 0),
    0,
  );
  const customerTotals = {};
  projects.forEach((p) => {
    const amt = p.financials?.receivables || 0;
    if (amt <= 0) return;
    const name = p.customer?.name || "Unknown Customer";
    customerTotals[name] = (customerTotals[name] || 0) + amt;
  });
  const topCustomers = Object.entries(customerTotals)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 10);
  return { totalReceivables, topCustomers };
}

// Risk summary (kept as-is)
export function buildRiskSummary(projects) {
  const riskSummary = {
    HIGH: { count: 0, totalNPV: 0 },
    MEDIUM: { count: 0, totalNPV: 0 },
    LOW: { count: 0, totalNPV: 0 },
    UNKNOWN: { count: 0, totalNPV: 0 },
  };

  let highRiskNPV = 0;
  const highRiskProjects = [];

  for (const p of projects) {
    const level = p.risk?.level || "UNKNOWN";
    const npv = p.financials?.npv || 0;

    if (!riskSummary[level]) {
      riskSummary[level] = { count: 0, totalNPV: 0 };
    }

    riskSummary[level].count += 1;
    riskSummary[level].totalNPV += npv;

    if (level === "HIGH") {
      highRiskNPV += npv;
      highRiskProjects.push(p);
    }
  }

  highRiskProjects.sort(
    (a, b) => (a.financials?.npv || 0) - (b.financials?.npv || 0)
  );
  const topHighRiskProjects = highRiskProjects.slice(0, 10);

  return { riskSummary, highRiskNPV, topHighRiskProjects };
}
