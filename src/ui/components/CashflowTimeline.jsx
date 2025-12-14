import React, { useMemo, useState, useCallback } from "react";
import { usePortfolioEngine } from "../../modules/portfolio/portfolioEngine";
import { useMetricsEngine } from "../../modules/metrics/metricsEngine";
import { useProjectEngine } from "../../modules/projects/projectEngine";
import { noteIsPending } from "../../utils/formatters";
import "./CashflowTimeline.css";

function monthKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function monthLabel(key) {
  const [y, m] = key.split("-").map(Number);
  const date = new Date(y, m - 1, 1);
  return date.toLocaleString(undefined, { month: "short", year: "numeric" });
}

function formatDateSafe(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d)) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
}

export default function CashflowTimeline({ type = null, monthsAhead: initialMonths = 12 }) {
  const { projects } = usePortfolioEngine();
  const { currency } = useMetricsEngine();
  const { openProjectDetail, openProjectDetailById } = useProjectEngine(projects);

  const [monthsAhead, setMonthsAhead] = useState(initialMonths);
  const [expandedMonth, setExpandedMonth] = useState(null);
  const [category, setCategory] = useState("all"); // all | current | delayed
  const categoryLabel = {
    all: "Cashflows from current + delayed projects",
    current: "Cashflows from current projects",
    delayed: "Cashflows from delayed (delivered & unsettled) projects",
  };

  const now = new Date();
  const currentMonthKey = monthKey(new Date(now.getFullYear(), now.getMonth(), 1));

  const rangeKeys = useMemo(() => {
    const keys = [];
    const d = new Date(now.getFullYear(), now.getMonth(), 1);
    for (let i = 0; i < monthsAhead; i++) {
      keys.push(monthKey(d));
      d.setMonth(d.getMonth() + 1);
    }
    return keys;
  }, [now, monthsAhead]);

  const byMonth = useMemo(() => {
    const map = new Map();
    rangeKeys.forEach((k) => map.set(k, { in: 0, out: 0, contributions: {} }));

    const filtered = projects.filter((p) => {
      const isCurrent = p.status === "IN_PROGRESS";
      const isDelayed = p.status === "DELIVERED_UNSETTLED";
      if (category === "current") return isCurrent;
      if (category === "delayed") return isDelayed;
      return isCurrent || isDelayed;
    });

    filtered.forEach((p) => {
      const cfs = Array.isArray(p.cashflows) ? p.cashflows : [];
      cfs.forEach((cf) => {
        try {
          const d = new Date(cf.date);
          if (isNaN(d)) return;
          let k;
          if (d <= now && noteIsPending(cf.note || "")) {
            k = currentMonthKey;
          } else {
            if (d <= now) return;
            k = monthKey(d);
          }
          if (!map.has(k)) return;
          const amt = Number(cf.amount) || 0;
          if (cf.type === "IN") {
            map.get(k).in += amt;
            map.get(k).contributions[p.id] = (map.get(k).contributions[p.id] || 0) + amt;
          } else {
            map.get(k).out += Math.abs(amt);
            map.get(k).contributions[p.id] = (map.get(k).contributions[p.id] || 0) - Math.abs(amt);
          }
        } catch (e) {
          // ignore malformed
        }
      });
    });

    return Array.from(map.entries()).map(([key, v]) => ({ key, ...v }));
  }, [projects, rangeKeys, now, category, currentMonthKey]);

  const projectById = useMemo(() => {
    const map = new Map();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const totalIn = byMonth.reduce((s, r) => s + r.in, 0);
  const totalOut = byMonth.reduce((s, r) => s + r.out, 0);

  const buildProjectUrl = useCallback((idOrCode) => {
    const id = idOrCode || "";
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    if (!id) return baseUrl;
    return `${baseUrl}?detail=1&project=${encodeURIComponent(id)}`;
  }, []);

  const toggleExpand = useCallback((key) => {
    setExpandedMonth((cur) => (cur === key ? null : key));
  }, []);

  const handleOpenProject = useCallback(
    (projectOrId, options = {}) => {
      const { newTab = false } = options;
      if (!projectOrId) return;

      const id = typeof projectOrId === "string" ? projectOrId : projectOrId.id || projectOrId.code;
      const url = id ? buildProjectUrl(id) : null;

      if (newTab && url) {
        window.open(url, "_blank");
        return;
      }

      if (typeof projectOrId === "string") {
        openProjectDetailById(projectOrId);
      } else {
        openProjectDetail(projectOrId);
      }
    },
    [buildProjectUrl, openProjectDetail, openProjectDetailById]
  );

  const buildRowsForMonth = useCallback(
    (monthKeyValue) => {
      const month = byMonth.find((m) => m.key === monthKeyValue);
      if (!month) return { rows: [], totals: { in: 0, out: 0, net: 0 } };
      const rows = (Object.entries(month.contributions || {}) || [])
        .map(([pid, amt]) => {
          const p = projectById.get(pid) || { code: pid, customer: {}, cashflows: [] };
          const cfList = Array.isArray(p.cashflows) ? p.cashflows : [];
          const datesInBucket = cfList
            .filter((cf) => {
              const d = new Date(cf.date);
              if (isNaN(d)) return false;
              if (d <= now && !noteIsPending(cf.note || "")) return false;
              return monthKey(d) === monthKeyValue;
            })
            .map((cf) => new Date(cf.date))
            .sort((a, b) => a.getTime() - b.getTime());
          const dateValue = datesInBucket.length ? datesInBucket[0] : null;
          const inflow = amt > 0 ? Math.round(amt) : null;
          const outflow = amt < 0 ? Math.abs(Math.round(amt)) : null;
          return {
            pid,
            code: p.code || pid,
            customer: p.customer?.name || "Unknown customer",
            date: dateValue,
            inflow,
            outflow,
            net: Math.round(amt),
          };
        })
        .sort((a, b) => b.inflow - a.inflow || a.net - b.net);
      return { rows, totals: { in: month.in, out: month.out, net: month.in - month.out } };
    },
    [byMonth, projectById, now]
  );

  const handlePrintMonth = useCallback(
    (monthKeyValue) => {
      const { rows, totals } = buildRowsForMonth(monthKeyValue);
      const win = window.open("", "print-month");
      if (!win) return;
      const monthTitle = monthLabel(monthKeyValue);
      const rowsHtml =
        rows.length === 0
          ? `<tr><td colspan="4" style="text-align:center;padding:10px;">No data</td></tr>`
          : rows
              .map(
                (r) => `
              <tr>
                <td>${formatDateSafe(r.date)}</td>
                <td style="color:${r.inflow ? "#059669" : "#9ca3af"};text-align:right;">
                  ${r.inflow ? `${r.inflow.toLocaleString()} ${currency}` : "—"}
                </td>
                <td style="color:${r.outflow ? "#dc2626" : "#9ca3af"};text-align:right;">
                  ${r.outflow ? `${r.outflow.toLocaleString()} ${currency}` : "—"}
                </td>
                <td>
                  <div style="font-weight:600;">${r.code}</div>
                  <div style="color:#6b7280;font-size:12px;">${r.customer}</div>
                </td>
              </tr>`
              )
              .join("");
      win.document.write(`
        <html>
          <head>
            <title>Cashflows - ${monthTitle}</title>
            <style>
              body { font-family: "Vazirmatn","IRANSansWeb","Tahoma","Segoe UI","Arial",sans-serif; direction:ltr; }
              h1 { margin: 0 0 4px; }
              p { margin: 2px 0 10px; color:#4b5563; }
              table { width: 100%; border-collapse: collapse; font-size: 12px; }
              th, td { border-bottom: 1px solid #e5e7eb; padding: 8px; }
              th { background: #f3f4f6; text-align: center; }
              td:nth-child(1) { text-align: center; }
              td:nth-child(4) { text-align: left; }
            </style>
          </head>
          <body>
            <h1>Cashflows – ${monthTitle}</h1>
            <p>Inflows: ${Math.round(totals.in).toLocaleString()} ${currency} | Outflows: ${Math.round(totals.out).toLocaleString()} ${currency}</p>
            <table>
              <thead>
                <tr>
                  <th style="width:20%;">Date</th>
                  <th style="width:25%;">Inflows</th>
                  <th style="width:25%;">Outflows</th>
                  <th style="width:30%;">Project</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </body>
        </html>
      `);
      win.document.close();
      win.focus();
      win.print();
      win.close();
    },
    [buildRowsForMonth, currency]
  );

  return (
    <div className="cashflow-timeline">
      <div className="cf-header">
        <div>
          <div className="cf-title">Upcoming Cashflow Timeline</div>
          <div className="cf-subtitle">{categoryLabel[category]}</div>
          <div className="cf-controls">
            <div className="cf-range-label">Range:</div>
            <div className="cf-range-buttons">
              {[3, 6, 12].map((m) => (
                <button
                  key={m}
                  className={`cf-range-btn ${monthsAhead === m ? "active" : ""}`}
                  onClick={() => {
                    setMonthsAhead(m);
                    setExpandedMonth(null);
                  }}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="cf-summary">
          <div>In: {Math.round(totalIn).toLocaleString()} {currency}</div>
          <div>Out: {Math.round(totalOut).toLocaleString()} {currency}</div>
        </div>
      </div>

      <div className="cf-controls" style={{ marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
        <div className="cf-range-label">Source:</div>
        <div className="cf-range-buttons">
          {[
            { key: "all", label: "Current + Delayed" },
            { key: "current", label: "Cashflows from current projects" },
            { key: "delayed", label: "Cashflows from delayed projects" },
          ].map((opt) => (
            <button
              key={opt.key}
              className={`cf-range-btn ${category === opt.key ? "active" : ""}`}
              onClick={() => {
                setCategory(opt.key);
                setExpandedMonth(null);
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="cf-table-wrap">
        <table className="cf-table">
          <colgroup>
            <col style={{ width: "25%" }} />
            <col style={{ width: "25%" }} />
            <col style={{ width: "25%" }} />
            <col style={{ width: "25%" }} />
          </colgroup>
          <thead>
            <tr>
              <th>Month</th>
              <th className="num">Inflows</th>
              <th className="num">Outflows</th>
              <th className="num">Net</th>
            </tr>
          </thead>
          <tbody>
            {byMonth.map((r) => (
              <React.Fragment key={r.key}>
                <tr
                  className={`cf-row ${expandedMonth === r.key ? "expanded" : ""}`}
                  onClick={() => toggleExpand(r.key)}
                >
                  <td>{monthLabel(r.key)}</td>
                  <td className="num">{Math.round(r.in).toLocaleString()}</td>
                  <td className="num">{Math.round(r.out).toLocaleString()}</td>
                  <td className={`num ${r.in - r.out >= 0 ? "positive" : "negative"}`}>
                    {Math.round(r.in - r.out).toLocaleString()}
                  </td>
                </tr>

                {expandedMonth === r.key && (
                  <tr className="cf-details-row">
                    <td colSpan={4}>
                      <div className="cf-details">
                        <div className="cf-details-header">
                          Contributing Projects
                          <button
                            type="button"
                            className="cf-print-btn"
                            onClick={() => handlePrintMonth(r.key)}
                          >
                            Print / PDF
                          </button>
                        </div>
                        <table className="cf-details-table">
                          <colgroup>
                            <col style={{ width: "20%" }} />
                            <col style={{ width: "25%" }} />
                            <col style={{ width: "25%" }} />
                            <col style={{ width: "30%" }} />
                          </colgroup>
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Inflows</th>
                              <th>Outflows</th>
                              <th>Project</th>
                            </tr>
                          </thead>
                          <tbody>
                            {Object.entries(r.contributions || {})
                              .map(([pid, amt]) => ({ pid, amt }))
                              .sort((a, b) => Math.abs(b.amt) - Math.abs(a.amt))
                              .map(({ pid, amt }) => {
                                const p = projectById.get(pid) || { code: pid, customer: {}, dates: {}, cashflows: [] };
                                const inflow = amt > 0 ? Math.round(amt) : null;
                                const outflow = amt < 0 ? Math.abs(Math.round(amt)) : null;
                                // pick the earliest cashflow date that belongs to this month bucket
                                const cfList = Array.isArray(p.cashflows) ? p.cashflows : [];
                                const datesInBucket = cfList
                                  .filter((cf) => {
                                    const d = new Date(cf.date);
                                    if (isNaN(d)) return false;
                                    if (d <= now && !noteIsPending(cf.note || "")) return false;
                                    return monthKey(d) === r.key;
                                  })
                                  .map((cf) => new Date(cf.date))
                                  .sort((a, b) => a.getTime() - b.getTime());
                                const dateValue = datesInBucket.length ? datesInBucket[0] : null;
                                return (
                                  <tr
                                    key={pid}
                                    onDoubleClick={() => handleOpenProject(p, { newTab: true })}
                                    style={{ cursor: "pointer" }}
                                    title="Double click to open project in new tab"
                                  >
                                    <td className="cf-detail-date">
                                      {formatDateSafe(dateValue)}
                                    </td>
                                    <td className={`cf-detail-amt ${inflow ? "positive" : ""}`}>
                                      {inflow ? `${inflow.toLocaleString()} ${currency}` : "—"}
                                    </td>
                                    <td className={`cf-detail-amt ${outflow ? "negative" : ""}`}>
                                      {outflow ? `${outflow.toLocaleString()} ${currency}` : "—"}
                                    </td>
                                    <td className="cf-detail-name">
                                      <div style={{ fontWeight: 600 }}>
                                        <a
                                          href={buildProjectUrl(p.id || p.code || pid)}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="cf-detail-link"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          {p.code || pid}
                                        </a>
                                      </div>
                                      <div style={{ color: "#6b7280", fontSize: 12 }}>
                                        {p.customer?.name || "Unknown customer"}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
