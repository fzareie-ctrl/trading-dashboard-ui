// src/ui/pages/FXDashboardPage.jsx
import React from "react";
import { useFxMetrics } from "../../modules/fx/fxMetrics";
import { formatNumber } from "../../utils/formatters";
import FXPanel from "../components/fx/FXPanel";
import FXCard from "../components/fx/FXCard";

export default function FXDashboardPage() {
  const { totals } = useFxMetrics();

  return (
    <div className="page">
      <header className="dashboard-header">
        <div className="dashboard-header-left">
          <h1>FX Dashboard</h1>
          <p style={{ marginBottom: 0 }}>
            تمرکز روی تسویه و سود/زیان تحقق‌یافته؛ هیچ محاسبه‌ای بر مبنای نرخ لحظه‌ای یا اکسپوژر
            انجام نمی‌شود.
          </p>
        </div>
      </header>

      <section className="dashboard-section">
        <h2 className="dashboard-section-title">تصویر لحظه‌ای تسویه</h2>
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
        </div>
      </section>

      <section className="dashboard-section">
        <FXPanel />
      </section>
    </div>
  );
}
