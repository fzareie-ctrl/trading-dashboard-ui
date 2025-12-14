import { useMemo } from "react";
import { usePortfolioEngine } from "../portfolio/portfolioEngine";

/**
 * Top customers بر اساس مجموع مبلغ فروش قراردادها.
 */
export function useTopSalesEngine(limit = 5) {
  const { projects, currency } = usePortfolioEngine();

  const data = useMemo(() => {
    const salesByCustomer = {};
    let totalSales = 0;

    projects.forEach((p) => {
      const sales = Number(p.contract?.salesAmount ?? p.financials?.totalInflow) || 0;
      if (sales <= 0) return;
      const name = p.customer?.name || "Unknown Customer";
      salesByCustomer[name] = (salesByCustomer[name] || 0) + sales;
      totalSales += sales;
    });

    const topCustomers = Object.entries(salesByCustomer)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, limit);

    return { currency, totalSales, topCustomers };
  }, [projects, currency, limit]);

  return data;
}
