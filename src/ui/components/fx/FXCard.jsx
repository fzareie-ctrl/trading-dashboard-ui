import React from "react";

export default function FXCard({ title, value, currency, subtitle }) {
  return (
    <div className="dashboard-kpi-card">
      <div className="dashboard-kpi-label">{title}</div>
      <div className="dashboard-kpi-value">
        {value} {currency || ""}
      </div>
      {subtitle ? (
        <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}
