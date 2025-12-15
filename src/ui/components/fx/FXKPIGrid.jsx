import React from "react";
import { usePortfolioEngine } from "../../../modules/portfolio/portfolioEngine";
import { computeFxKpis } from "../../../modules/fx/fxMetrics";
import { formatNumber, formatFloat } from "../../../utils/formatters";

function Money({ v }) {
  if (v == null) return "-";
  return formatNumber ? formatNumber(v) : formatFloat(v);
}

export default function FXKPIGrid() {
  const { fx } = usePortfolioEngine();
  const cards = fx?.cards || [];

  const k = computeFxKpis(cards);

  return (
    <section className="fx-kpi-grid">
      <div className="fx-kpi-card">
        <div className="fx-kpi-label">جمع ورودی (USD)</div>
        <div className="fx-kpi-value">
          <Money v={k.totalIn} />
        </div>
      </div>

      <div className="fx-kpi-card">
        <div className="fx-kpi-label">جمع خروجی (USD)</div>
        <div className="fx-kpi-value">
          <Money v={k.totalOut} />
        </div>
      </div>

      <div className="fx-kpi-card">
        <div className="fx-kpi-label">جمع کارمزد (USD)</div>
        <div className="fx-kpi-value">
          <Money v={k.totalFee} />
        </div>
      </div>

      <div className={`fx-kpi-card ${k.profit < 0 ? "fx-kpi-danger" : "fx-kpi-safe"}`}>
        <div className="fx-kpi-label">سود تحقق‌یافته (USD)</div>
        <div className="fx-kpi-value">
          <Money v={k.profit} />
        </div>
      </div>

      <div className="fx-kpi-card">
        <div className="fx-kpi-label">تعداد کل Deal</div>
        <div className="fx-kpi-value">{k.countAll}</div>
      </div>

      <div className="fx-kpi-card">
        <div className="fx-kpi-label">Settled / Partial / Open</div>
        <div className="fx-kpi-value">
          {k.countSettled} / {k.countPartial} / {k.countOpen}
        </div>
      </div>
    </section>
  );
}
