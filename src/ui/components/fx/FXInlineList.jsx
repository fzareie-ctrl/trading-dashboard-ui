// src/ui/components/fx/FXInlineList.jsx
import React from "react";
import { formatNumber, formatDate } from "../../../utils/formatters";

export default function FXInlineList({ cards = [], currency = "USD" }) {
  if (!cards || cards.length === 0) {
    return (
      <div className="fx-inline">
        <div className="fx-inline-title">تسویه‌های ارزی مرتبط (FX)</div>
        <div className="fx-inline-empty">موردی ثبت نشده است.</div>
      </div>
    );
  }

  return (
    <div className="fx-inline">
      <div className="fx-inline-title">تسویه‌های ارزی مرتبط (FX)</div>

      <div className="fx-inline-table-wrap">
        <table className="fx-inline-table">
          <thead>
            <tr>
              <th>کد</th>
              <th>تاریخ تسویه</th>
              <th>In</th>
              <th>Out</th>
              <th>کارمزد</th>
              <th>سود دلاری</th>
              <th>وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {cards.map((c) => (
              <tr key={c.id}>
                <td>{c.code || "-"}</td>
                <td>{c.settledAt ? formatDate(c.settledAt) : "-"}</td>
                <td>{c.totalIn != null ? formatNumber(c.totalIn) : "-"}</td>
                <td>{c.totalOut != null ? formatNumber(c.totalOut) : "-"}</td>
                <td>{c.fee != null ? formatNumber(c.fee) : "-"}</td>
                <td className={c.profit < 0 ? "neg" : "pos"}>
                  {c.profit != null ? `${formatNumber(c.profit)} ${currency}` : "-"}
                </td>
                <td>{c.status || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
