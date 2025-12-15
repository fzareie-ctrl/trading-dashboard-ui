import React from "react";
import { useFxMetrics } from "../../../modules/fx/fxMetrics";
import { formatFloat, formatNumber } from "../../../utils/formatters";

export default function FXTable({ metrics }) {
  const data = metrics || useFxMetrics();
  const { settlements = [] } = data;

  if (!settlements || settlements.length === 0) {
    return (
      <div className="table-section">
        <div className="table-header">
          <h2>تسویه‌های FX</h2>
          <span>هیچ تسویه‌ای ثبت نشده است</span>
        </div>
        <p style={{ margin: "12px 0" }}>برای مشاهده جدول، کارت‌های FX را ثبت کنید.</p>
      </div>
    );
  }

  return (
    <div className="table-section">
      <div className="table-header">
        <h2>تسویه‌های FX</h2>
        <span>سود/زیان تحقق‌یافته بر اساس currency</span>
      </div>
      <table className="projects-table" aria-label="FX settlements by currency">
        <thead>
          <tr>
            <th>ارز تسویه</th>
            <th>ورودی</th>
            <th>خروجی</th>
            <th>کارمزد</th>
            <th>سود/زیان (USD)</th>
            <th>تعداد کارت</th>
          </tr>
        </thead>
        <tbody>
          {settlements.map((item) => (
            <tr key={item.currency}>
              <td>{item.currency}</td>
              <td className="number-cell">
                {formatNumber(Math.round(item.totalIn))} {item.currency}
              </td>
              <td className="number-cell">
                {formatNumber(Math.round(item.totalOut))} {item.currency}
              </td>
              <td className="number-cell">
                {formatNumber(Math.round(item.fee))} {item.currency}
              </td>
              <td className="number-cell">{formatFloat(item.profitUsd)} USD</td>
              <td className="number-cell">{item.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
