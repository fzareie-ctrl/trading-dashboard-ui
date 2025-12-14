import React from "react";
import "./KPI.css";

export default function KPI({ label, value, warning, onClick }) {
  return (
    <div
      className={`kpi-card ${warning ? "kpi-warning" : ""} ${onClick ? "kpi-clickable" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
    >
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
    </div>
  );
}
