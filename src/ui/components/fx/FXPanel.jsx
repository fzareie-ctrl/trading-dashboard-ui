import React from "react";
import { useFxMetrics } from "../../../modules/fx/fxMetrics";
import { formatNumber } from "../../../utils/formatters";
import FXCard from "./FXCard";
import FXTable from "./FXTable";

export default function FXPanel() {
  const metrics = useFxMetrics();
  const { totals, bestSettlement } = metrics;

  const topSubtitle = bestSettlement
    ? `بیشترین سود تسویه در ${bestSettlement.currency}: ${formatNumber(Math.round(bestSettlement.profitUsd))} USD`
    : "تسویه شاخصی یافت نشد";

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "16px",
          marginBottom: "12px",
        }}
      >
        <div>
          <h2 className="dashboard-section-title" style={{ marginBottom: "4px" }}>
            تسویه‌های FX
          </h2>
          <p style={{ margin: 0, color: "#4b5563", fontSize: "13px" }}>
            فقط سود/زیان تحقق‌یافته بر پایه تسویه و ارقام ثبت‌شده (بدون نرخ زنده یا محاسبه‌ی
            اکسپوژر).
          </p>
        </div>
      </div>

      <div className="dashboard-kpi-grid">
        <FXCard
          title="سود/زیان تحقق‌یافته"
          value={formatNumber(Math.round(totals.profitUsd || 0))}
          currency="USD"
          subtitle="profit = totalIn - totalOut - fee"
        />
        <FXCard
          title="ورودی تسویه شده"
          value={formatNumber(Math.round(totals.totalIn || 0))}
          currency="USD"
        />
        <FXCard
          title="خروجی تسویه شده"
          value={formatNumber(Math.round(totals.totalOut || 0))}
          currency="USD"
        />
        <FXCard
          title="کارمزدها"
          value={formatNumber(Math.round(totals.fee || 0))}
          currency="USD"
        />
        <FXCard
          title="برجسته‌ترین تسویه"
          value={bestSettlement ? bestSettlement.currency : "—"}
          currency=""
          subtitle={topSubtitle}
        />
      </div>

      <FXTable metrics={metrics} />
    </div>
  );
}
