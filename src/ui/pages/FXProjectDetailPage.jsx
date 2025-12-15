import React from "react";
import { useParams, Link } from "react-router-dom";
import { usePortfolioEngine } from "../../modules/portfolio/portfolioEngine";
import { selectFxByProjectCode } from "../../modules/fx/fxSelectors";

const fmt = (n) =>
  (n ?? null) === null
    ? "-"
    : Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });

export default function FXProjectDetailPage() {
  const { projectCode } = useParams();
  const { fx } = usePortfolioEngine();

  const cards = selectFxByProjectCode(fx?.cards, projectCode);

  const totalIn = cards.reduce((a, c) => a + (c.totalIn || 0), 0);
  const totalOut = cards.reduce((a, c) => a + (c.totalOut || 0), 0);
  const fee = cards.reduce((a, c) => a + (c.fee || 0), 0);
  const profitUsd = totalIn - totalOut - fee;

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>جزئیات پروژهٔ صرافی: {projectCode}</h2>
        <Link to="/fx" style={{ alignSelf: "center" }}>
          بازگشت به FX
        </Link>
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Box title="ورودی" value={`USD ${fmt(totalIn)}`} />
        <Box title="خروجی" value={`USD ${fmt(totalOut)}`} />
        <Box title="کارمزد" value={`USD ${fmt(fee)}`} />
        <Box title="سود/زیان تحقق‌یافته" value={`USD ${fmt(profitUsd)}`} />
      </div>

      <div style={{ marginTop: 18, opacity: 0.7 }}>تسویه‌ها</div>

      <div style={{ overflowX: "auto", marginTop: 8 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "right", borderBottom: "1px solid #eee" }}>
              <th style={th}>تاریخ</th>
              <th style={th}>ارز</th>
              <th style={th}>ورودی</th>
              <th style={th}>خروجی</th>
              <th style={th}>کارمزد</th>
              <th style={th}>شرح</th>
            </tr>
          </thead>
          <tbody>
            {cards.map((c) => (
              <tr key={c.id} style={{ borderBottom: "1px solid #f2f2f2" }}>
                <td style={td}>{c.date || c.settledAt || "-"}</td>
                <td style={td}>{c.currency || "-"}</td>
                <td style={td}>{fmt(c.totalIn)}</td>
                <td style={td}>{fmt(c.totalOut)}</td>
                <td style={td}>{fmt(c.fee)}</td>
                <td style={td}>{c.title || c.description || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Box({ title, value }) {
  return (
    <div style={{ border: "1px solid #eee", borderRadius: 12, padding: 12, minWidth: 180 }}>
      <div style={{ fontSize: 12, opacity: 0.7 }}>{title}</div>
      <div style={{ fontWeight: 800, marginTop: 6 }}>{value}</div>
    </div>
  );
}

const th = { padding: "8px 6px", fontSize: 12, opacity: 0.7, whiteSpace: "nowrap" };
const td = { padding: "8px 6px", fontSize: 13, whiteSpace: "nowrap" };
