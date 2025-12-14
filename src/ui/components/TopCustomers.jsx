// src/ui/components/TopCustomers.jsx
import React from "react";
import { useTopSalesEngine } from "../../modules/metrics/topSalesEngine";
import { formatNumber } from "../../utils/formatters";
import "./SectionStyles.css";

export default function TopCustomers() {
  const { currency, totalSales, topCustomers = [] } = useTopSalesEngine(5);

  if (!topCustomers.length) {
    return (
      <section className="top-customers">
        <h2>بیشترین مشتریان بر اساس فروش</h2>
        <p>موردی برای نمایش نیست.</p>
      </section>
    );
  }

  return (
    <section className="top-customers">
      <h2>بیشترین مشتریان بر اساس فروش</h2>

      <table className="top-customers-table">
        <thead>
          <tr>
            <th>مشتری</th>
            <th>میزان فروش</th>
            <th>سهم از کل فروش</th>
          </tr>
        </thead>
        <tbody>
          {topCustomers.map((c) => (
            <tr key={c.name}>
              <td>{c.name}</td>
              <td>
                {formatNumber(c.amount)} {currency}
              </td>
              <td>
                {totalSales > 0
                  ? ((c.amount / totalSales) * 100).toFixed(1) + "%"
                  : "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
