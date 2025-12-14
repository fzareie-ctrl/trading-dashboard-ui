import { useMemo } from "react";
import { usePortfolioEngine } from "../portfolio/portfolioEngine";
import { useDiscountEngine } from "../discount/discountEngine";

export function useReceivablesEngine() {
  const { projects, currency } = usePortfolioEngine();
  const { discountRate } = useDiscountEngine();

  const data = useMemo(() => {
    const items = [];
    const customerTotals = {};
    let totalReceivables = 0;
    let totalDelayCost = 0;

    projects.forEach((p) => {
      const amount = Number(p.financials?.receivables ?? 0) || 0;
      if (amount <= 0) return;

      const customerName = p.customer?.name || "Unknown Customer";
      const projectCode = p.code || p.id || "-";
      const delivery =
        p.dates?.actualDelivery || p.dates?.plannedDelivery || p.dates?.start || null;

      // Only count overdue for delivered but unsettled projects
      const isDeliveredUnsettled = p.status === "DELIVERED_UNSETTLED";
      const daysOverdue =
        isDeliveredUnsettled && delivery
          ? Math.max(
              0,
              Math.floor((Date.now() - new Date(delivery).getTime()) / (1000 * 60 * 60 * 24))
            )
          : 0;
      const delayCost =
        isDeliveredUnsettled && daysOverdue > 0
          ? amount * discountRate * (daysOverdue / 365)
          : 0;

      items.push({
        projectId: p.id,
        projectCode,
        customerName,
        amount,
        deliveryDate: delivery,
        daysOverdue,
        delayCost,
      });

      customerTotals[customerName] = (customerTotals[customerName] || 0) + amount;
      totalReceivables += amount;
      totalDelayCost += delayCost;
    });

    const topReceivableCustomers = Object.entries(customerTotals)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    // مرتب‌سازی بر اساس بیشترین مبلغ
    items.sort((a, b) => b.amount - a.amount);

    return {
      overdueItems: items,
      totalOverdue: totalReceivables,
      totalDelayCost,
      topReceivableCustomers,
      currency,
    };
  }, [projects, currency, discountRate]);

  return data;
}
