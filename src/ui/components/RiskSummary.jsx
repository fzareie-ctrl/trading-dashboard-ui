// src/ui/components/RiskSummary.jsx
import React from "react";
import { useMetricsEngine } from "../../modules/metrics/metricsEngine";
import { formatFloat } from "../../utils/formatters";
import "./SectionStyles.css";

const riskLabels = {
  HIGH: "زیاد",
  MEDIUM: "متوسط",
  LOW: "کم",
  UNKNOWN: "نامشخص",
};

export default function RiskSummary() {
  const {
    currency,
    riskSummary = {},
    highRiskNPV,
    topHighRiskProjects = [],
  } = useMetricsEngine();

  const levels = ["HIGH", "MEDIUM", "LOW", "UNKNOWN"];

  return (
    <section className="risk-summary">
      <h2>تحلیل ریسک و NPV</h2>

      <div className="risk-summary-grid">
        {/* جدول خلاصه ریسک */}
        <div className="risk-summary-card">
          <h3>خلاصه بر اساس سطح ریسک</h3>
          <table className="risk-summary-table">
            <thead>
              <tr>
                <th>سطح ریسک</th>
                <th>تعداد پروژه</th>
                <th>جمع NPV</th>
              </tr>
            </thead>
            <tbody>
              {levels.map((level) => {
                const s = riskSummary[level] || { count: 0, totalNPV: 0 };
                return (
                  <tr key={level}>
                    <td>{riskLabels[level]}</td>
                    <td>{s.count}</td>
                    <td>
                      {formatFloat(s.totalNPV)} {currency}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <p style={{ marginTop: "8px", fontSize: "0.85rem" }}>
            NPV پروژه‌های پرریسک (HIGH):{" "}
            <strong>
              {formatFloat(highRiskNPV)} {currency}
            </strong>
          </p>
        </div>

        {/* جدول پروژه‌های پرریسک */}
        <div className="risk-summary-card">
          <h3>پروژه‌های پرریسک (۱۰ مورد با بدترین NPV)</h3>
          {topHighRiskProjects.length === 0 ? (
            <p>پروژهٔ پرریسک ثبت نشده است.</p>
          ) : (
            <table className="risk-summary-table">
              <thead>
                <tr>
                  <th>کد</th>
                  <th>مشتری</th>
                  <th>وضعیت</th>
                  <th>NPV</th>
                </tr>
              </thead>
              <tbody>
                {topHighRiskProjects.map((p) => (
                  <tr key={p.id || p.code}>
                    <td>{p.code}</td>
                    <td>{p.customerName}</td>
                    <td>{p.status}</td>
                    <td>
                      {formatFloat(p.npv)} {currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
