// src/modules/metrics/metricsEngine.js
import { useMemo } from "react";
import { usePortfolioEngine } from "../portfolio/portfolioEngine";
import { useDiscountEngine } from "../discount/discountEngine";
import { useAppEngine } from "../../core/appEngine";

export function useMetricsEngine() {
  const { projects, currency } = usePortfolioEngine();
  const { discountRate, xnpv } = useDiscountEngine();
  const { state } = useAppEngine();
  const enableRisk = false; // risk model disabled for now

  const metrics = useMemo(() => {
    let totalSales = 0;
    let totalPurchase = 0;
    let totalIn = 0;
    let totalOut = 0;

    let totalNPV = 0;
    let highRiskNPV = 0;

    let upcomingIn = 0;
    let upcomingOut = 0;

    let active = 0;
    let deliveredSettled = 0;
    let deliveredUnsettled = 0;
    let totalReceivables = 0;
    let highRisk = 0;

    // Risk summary (disabled)
    const riskSummary = {
      HIGH: { count: 0, totalNPV: 0 },
      MEDIUM: { count: 0, totalNPV: 0 },
      LOW: { count: 0, totalNPV: 0 },
      UNKNOWN: { count: 0, totalNPV: 0 },
    };

    // Receivables per customer (simple explicit values)
    const customerReceivables = {};

    // placeholders (risk disabled)
    const highRiskProjects = [];

    projects.forEach((p) => {
      const fin = p.financials || {};
      const cf = Array.isArray(p.cashflows) ? p.cashflows : [];

      const inflow = Number(fin.totalInflow ?? 0) || 0;
      const outflow = Number(fin.totalOutflow ?? 0) || 0;
      const sales = Number(p.contract?.salesAmount ?? inflow) || 0;
      const purchase = Number(p.contract?.purchaseAmount ?? outflow) || 0;

      totalSales += sales;
      totalPurchase += purchase;
      totalIn += inflow;
      totalOut += outflow;

      if (p.status === "IN_PROGRESS") active++;
      if (p.status === "DELIVERED_SETTLED") deliveredSettled++;
      if (p.status === "DELIVERED_UNSETTLED") deliveredUnsettled++;

      // NPV per project
      const projectNPV = cf.length > 0 ? xnpv(discountRate, cf) : fin.npv || 0;
      totalNPV += projectNPV;

      // Risk disabled: treat all as UNKNOWN
      const level = "UNKNOWN";
      riskSummary[level].count += 1;
      riskSummary[level].totalNPV += projectNPV;

      // upcoming cashflows (only for in-progress or delivered & unsettled)
      const includeUpcoming =
        p.status === "IN_PROGRESS" || p.status === "DELIVERED_UNSETTLED";
      if (includeUpcoming) {
        const today = new Date();
        cf.forEach((c) => {
          try {
            const d = new Date(c.date);
            if (isNaN(d)) return;
            if (d > today) {
              if (c.type === "IN") upcomingIn += Number(c.amount) || 0;
              else if (c.type === "OUT") upcomingOut += Math.abs(Number(c.amount) || 0);
            }
          } catch (e) {
            // ignore malformed dates
          }
        });
      }

      // Receivables (explicit)
      const receivable = fin.receivables ?? fin.receivable ?? 0;
      if (receivable > 0) {
        totalReceivables += receivable;
        const customerName = p.customer?.name || "Unknown Customer";
        customerReceivables[customerName] =
          (customerReceivables[customerName] || 0) + receivable;
      }
    });

    // Receivables ranking (legacy usage)
    const topReceivables = Object.entries(customerReceivables)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    const topHighRiskProjects = highRiskProjects
      .sort((a, b) => a.npv - b.npv)
      .slice(0, 10);

    return {
      currency,
      totalSales,
      totalPurchase,
      totalIn,
      totalOut,
      totalNPV,
      highRiskNPV,
      active,
      deliveredSettled,
      deliveredUnsettled,
      highRisk,
      totalReceivables,
      topReceivables,
      riskSummary,
      topHighRiskProjects,
      upcomingIn,
      upcomingOut,
    };
  }, [projects, currency, discountRate, xnpv]);

  return metrics;
}
