import React, { useMemo } from "react";
import { Link } from "react-router-dom";

const fmt = (n) =>
  (n ?? null) === null
    ? "-"
    : Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });

export default function FXProjectCard({ project }) {
  const rows = project?.cards || [];
  const projectCode = project?.projectCode || "NO_PROJECT";

  const title = useMemo(() => {
    const code = project?.projectCode || "-";
    return `پروژه صرافی: ${code}`;
  }, [project?.projectCode]);

  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 14,
        padding: 16,
        marginBottom: 12,
        background: "white",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>
          <Link
            to={`/fx/${projectCode}`}
            style={{ color: "inherit", textDecoration: "none" }}
          >
            {title}
          </Link>
        </div>
        <div style={{ opacity: 0.7, fontSize: 12 }}>
          تعداد تسویه‌ها: {rows.length}
        </div>
      </div>

      <div
        style={{
          marginTop: 12,
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 10,
        }}
      >
        <Kpi title="ورودی تجمیعی" value={`USD ${fmt(project?.totalIn)}`} />
        <Kpi title="خروجی تجمیعی" value={`USD ${fmt(project?.totalOut)}`} />
        <Kpi title="کارمزد" value={`USD ${fmt(project?.fee)}`} />
        <Kpi
          title="سود/زیان تحقق‌یافته"
          value={`USD ${fmt(project?.profitUsd)}`}
        />
      </div>

      <div style={{ marginTop: 14, opacity: 0.7, fontSize: 12 }}>
        تسویه‌ها (جزئیات):
      </div>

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
            {rows.map((c) => (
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

function Kpi({ title, value }) {
  return (
    <div
      style={{
        border: "1px solid #f0f0f0",
        borderRadius: 12,
        padding: 10,
        background: "#fafafa",
      }}
    >
      <div style={{ fontSize: 12, opacity: 0.7 }}>{title}</div>
      <div style={{ marginTop: 6, fontWeight: 800 }}>{value}</div>
    </div>
  );
}

const th = { padding: "8px 6px", fontSize: 12, opacity: 0.7, whiteSpace: "nowrap" };
const td = { padding: "8px 6px", fontSize: 13, whiteSpace: "nowrap" };
