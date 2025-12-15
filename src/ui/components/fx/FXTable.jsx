import React from "react";
import { useNavigate } from "react-router-dom";
import { usePortfolioEngine } from "../../../modules/portfolio/portfolioEngine";
import { formatNumber } from "../../../utils/formatters";

export default function FXTable() {
  const { fx } = usePortfolioEngine();
  const navigate = useNavigate();
  const cards = fx?.cards || [];

  if (!cards || cards.length === 0) {
    return (
      <div className="card">
        <div className="card-title">لیست Dealها</div>
        <div style={{ padding: 8, color: "#6b7280" }}>موردی ثبت نشده است.</div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-title">لیست Dealها</div>

      <table className="table" dir="rtl">
        <thead>
          <tr>
            <th>کد</th>
            <th>پروژه</th>
            <th>ورودی</th>
            <th>خروجی</th>
            <th>کارمزد</th>
            <th>سود</th>
          </tr>
        </thead>
        <tbody>
          {cards.map((c) => (
            <tr
              key={c.id}
              style={{ cursor: "pointer" }}
              onClick={() => navigate(`/fx/deals/${c.id}`)}
            >
              <td>{c.dealCode || c.code || c.id}</td>
              <td>{c.projectCode || "-"}</td>
              <td>{c.totalIn != null ? formatNumber(Math.round(c.totalIn)) : "-"}</td>
              <td>{c.totalOut != null ? formatNumber(Math.round(c.totalOut)) : "-"}</td>
              <td>{c.fee != null ? formatNumber(Math.round(c.fee)) : "-"}</td>
              <td>{c.profit != null ? formatNumber(Math.round(c.profit)) : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
