// src/modules/dataQuality/dataQualityEngine.js
import { useMemo } from "react";
import { usePortfolioEngine } from "../portfolio/portfolioEngine";

// Safe getter for nested paths
function get(obj, path) {
  return path.split(".").reduce((acc, key) => (acc ? acc[key] : undefined), obj);
}

// Minimal required fields (ignore contract sales/purchase; rely on cashflow totals only)
const REQUIRED_FIELDS = [
  { path: "id", label: "ب?ג?ב?ב?ג? ג?ב?ג?ד?ג? (id)" },
  { path: "code", label: "ד?ב? ג?ב?ג?ד?ג?" },
  { path: "status", label: "ג?ב?ב?ה?ב? گ?ב?ג?ד?ג?" },
  { path: "customer.name", label: "گ?ب?گ? ג?ب?ب?ב?ה?" },
  { path: "productGroup", label: "د?ب?ג?ג? ג?ب?بזג?ג?" },
  { path: "risk.level", label: "ب?בתב? ب?ה?ב?ד?" },
  { path: "financials.npv", label: "NPV گ?ב?ג?د?ג?" },
  { path: "financials.totalInflow", label: "ד?گ? Inflow" },
  { path: "financials.totalOutflow", label: "ד?گ? Outflow" },
  { path: "financials.netCash", label: "Net Cash" },
];

function validateProject(project) {
  const missingFields = [];
  const logicIssues = [];

  for (const { path, label } of REQUIRED_FIELDS) {
    const value = get(project, path);
    if (value === null || value === undefined || value === "") {
      missingFields.push(label);
    }
  }

  const tin = get(project, "financials.totalInflow") || 0;
  const tout = get(project, "financials.totalOutflow") || 0;
  const net = get(project, "financials.netCash");

  if (net !== null && net !== undefined) {
    const diff = Math.abs(net - (tin - tout));
    if (diff > 1e-2) {
      logicIssues.push(
        `ב?ب?ג? ב?בתب?ב?ג? Net Cash ب?ב? In-Out (Net = ${net} ب? In-Out = ${tin - tout})`
      );
    }
  }

  const cashflows = project.cashflows || [];
  if (cashflows.length === 0 && (tin !== 0 || tout !== 0)) {
    logicIssues.push(
      "ب?ב?ה?ب?ג? گ?ג?ב?ה? ب®ب?ب? ג?ב?ב?ג? ب?ب?ب? ب?ב? ب?ב?ג?ה? د?گ? In/Out ב?ה?ب? בזگ?ب? ب?ב?ב?"
    );
  }

  const status = project.status;
  const receivable =
    get(project, "financials.receivables") ||
    get(project, "financials.receivable") ||
    0;
  if (status === "DELIVERED_SETTLED" && Math.abs(receivable) > 1e-2) {
    logicIssues.push(
      `گ?ב?ב?ה?ب? ™®ב?ב?ג?ה?ג? ג? ب?ב?ג?ה?ג? ب?ב?ג?™¯ ب?ב?ب? ג?ג?ה? گ?בתב?ג?ב?ב?ב? (receivable) ב?ב?ב?ב?ב? ب?ב? ${receivable} ב?ב?ب?`
    );
  }

  return { missingFields, logicIssues };
}

export function useDataQualityEngine() {
  const { projects } = usePortfolioEngine();

  const result = useMemo(() => {
    const all = [];
    const badProjects = [];

    projects.forEach((p, idx) => {
      const { missingFields, logicIssues } = validateProject(p);

      if (missingFields.length > 0 || logicIssues.length > 0) {
        badProjects.push(p);
        all.push({
          index: idx,
          id: p.id,
          code: p.code,
          customerName: p.customer?.name || "-",
          missingFields,
          logicIssues,
        });
      }
    });

    return {
      issues: all,
      projectsWithIssues: badProjects,
      stats: {
        totalProjects: projects.length,
        badProjects: badProjects.length,
      },
    };
  }, [projects]);

  return result;
}
