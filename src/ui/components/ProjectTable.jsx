// src/ui/components/ProjectTable.jsx
import React, { useEffect, useMemo, useState } from "react";
import { usePortfolioEngine } from "../../modules/portfolio/portfolioEngine";
import { useFiltersEngine } from "../../modules/filters/filtersEngine";
import { useProjectEngine } from "../../modules/projects/projectEngine";
import Filter from "./Filter";
import { formatFloat } from "../../utils/formatters";
import "./ProjectTable.css";

const statusOptions = {
  ALL: "همه",
  IN_PROGRESS: "در حال انجام",
  DELIVERED_UNSETTLED: "تحویل‌شده / تسویه‌نشده",
  DELIVERED_SETTLED: "تحویل و تسویه‌شده",
  CANCELLED: "لغو شده",
};

const statusLabels = {
  IN_PROGRESS: "در حال انجام",
  DELIVERED_UNSETTLED: "تحویل‌شده / تسویه‌نشده",
  DELIVERED_SETTLED: "تحویل و تسویه‌شده",
  CANCELLED: "لغو شده",
};

const statusClasses = {
  IN_PROGRESS: "status-in-progress",
  DELIVERED_UNSETTLED: "status-delivered-unsettled",
  DELIVERED_SETTLED: "status-delivered-settled",
  CANCELLED: "status-cancelled",
};

export default function ProjectTable() {
  const { projects: allProjects } = usePortfolioEngine();
  const {
    filters,
    filteredProjects,
    setStatusFilter,
    setSearchQuery,
    setDateRange,
    setContractTerm,
    setSalesRange,
  } = useFiltersEngine();
  const {
    selectedProjectIds,
    setSelectedProject,
    toggleProjectSelection,
  } = useProjectEngine(filteredProjects);

  const [page, setPage] = useState(1);
  const pageSize = 50;

  useEffect(() => {
    setPage(1);
  }, [
    filters.status,
    filters.search,
    filters.showUpcoming,
    filters.hasIssues,
    filters.fromDate,
    filters.toDate,
    filters.contractTerm,
    filters.minSales,
    filters.maxSales,
  ]);

  const totalFiltered = filteredProjects.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = startIndex + pageSize;

  const tableProjects = filteredProjects.slice(startIndex, endIndex);
  const totals = useMemo(() => {
    let sales = 0;
    let inflow = 0;
    let outflow = 0;
    let net = 0;
    let npv = 0;

    filteredProjects.forEach((p) => {
      const fin = p.financials || {};
      const inflowVal = Number(fin.totalInflow ?? 0) || 0;
      const outflowVal = Number(fin.totalOutflow ?? 0) || 0;
      const netVal =
        fin.netCash !== undefined && fin.netCash !== null
          ? fin.netCash
          : inflowVal - outflowVal;

      const salesVal = Number(p.contract?.salesAmount ?? inflowVal) || 0;

      sales += salesVal;
      inflow += inflowVal;
      outflow += outflowVal;
      net += Number(netVal) || 0;
      npv += Number(fin.npv ?? 0) || 0;
    });

    return { sales, inflow, outflow, net, npv };
  }, [filteredProjects]);

  const isSelected = (id) => {
    if (!selectedProjectIds) return false;
    if (selectedProjectIds instanceof Set) return selectedProjectIds.has(id);
    if (Array.isArray(selectedProjectIds)) return selectedProjectIds.includes(id);
    return false;
  };

  const contractTerms = useMemo(() => {
    const set = new Set();
    allProjects.forEach((p) => {
      const t = (p.contract?.term || "").trim();
      if (t) set.add(t);
    });
    return ["ALL", ...Array.from(set)];
  }, [allProjects]);

  const buildProjectUrl = (proj) => {
    const idOrCode = proj?.id || proj?.code || "";
    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}?detail=1&project=${encodeURIComponent(idOrCode)}`;
  };

  const goToPage = (next) => {
    setPage(Math.min(Math.max(next, 1), totalPages));
  };

  return (
    <div className="table-section" dir="rtl">
      <div className="table-header">
        <h2>گزارش پروژه‌ها</h2>
        <span>
          {totalFiltered} پروژه (از {allProjects.length})
        </span>
      </div>

      <div className="filters-bar">
        <Filter
          label="وضعیت"
          value={filters.status}
          onChange={setStatusFilter}
          options={statusOptions}
        />

        <div className="filter-group filter-search">
          <label htmlFor="project-search">جست‌وجو:</label>
          <input
            id="project-search"
            type="text"
            value={filters.search}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="کد، مشتری یا گروه"
          />
        </div>

        <div className="filter-group">
          <label>ترم قرارداد:</label>
          <select
            value={filters.contractTerm || "ALL"}
            onChange={(e) => setContractTerm(e.target.value)}
          >
            {contractTerms.map((t) => (
              <option key={t} value={t}>
                {t === "ALL" ? "همه" : t}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>تاریخ (از):</label>
          <input
            type="date"
            value={filters.fromDate || ""}
            onChange={(e) => setDateRange(e.target.value || null, filters.toDate)}
          />
        </div>
        <div className="filter-group">
          <label>تاریخ (تا):</label>
          <input
            type="date"
            value={filters.toDate || ""}
            onChange={(e) => setDateRange(filters.fromDate, e.target.value || null)}
          />
        </div>

        <div className="filter-group">
          <label>فروش از:</label>
          <input
            type="number"
            min="0"
            value={filters.minSales ?? ""}
            onChange={(e) =>
              setSalesRange(
                e.target.value === "" ? null : Number(e.target.value),
                filters.maxSales
              )
            }
            placeholder="مثلاً 50000"
          />
        </div>
        <div className="filter-group">
          <label>فروش تا:</label>
          <input
            type="number"
            min="0"
            value={filters.maxSales ?? ""}
            onChange={(e) =>
              setSalesRange(
                filters.minSales,
                e.target.value === "" ? null : Number(e.target.value)
              )
            }
            placeholder="مثلاً 50000"
          />
        </div>
      </div>

      <table className="projects-table" aria-label="جدول پروژه‌ها">
        <thead>
          <tr>
            <th>انتخاب</th>
            <th>کد</th>
            <th>مشتری</th>
            <th>گروه</th>
            <th>وضعیت</th>
            <th>پیشرفت (%)</th>
            <th>فروش</th>
            <th>In</th>
            <th>Out</th>
            <th>Net</th>
            <th>NPV</th>
          </tr>
          <tr className="totals-header">
            <th></th>
            <th></th>
            <th></th>
            <th></th>
            <th></th>
            <th style={{ textAlign: "left", fontWeight: "bold" }}>جمع:</th>
            <th className="number-cell">{formatFloat(totals.sales)}</th>
            <th className="number-cell">{formatFloat(totals.inflow)}</th>
            <th className="number-cell">{formatFloat(totals.outflow)}</th>
            <th className="number-cell">{formatFloat(totals.net)}</th>
            <th className="number-cell">{formatFloat(totals.npv)}</th>
          </tr>
        </thead>
        <tbody>
          {tableProjects.length === 0 ? (
            <tr>
              <td colSpan={11} style={{ textAlign: "center", padding: "16px" }}>
                پروژه‌ای یافت نشد.
              </td>
            </tr>
          ) : (
            <>
              {tableProjects.map((p) => {
                const fin = p.financials || {};

                const inflow = fin.totalInflow ?? 0;
                const outflow = fin.totalOutflow ?? 0;
                const sales = Number(p.contract?.salesAmount ?? inflow) || 0;
                const netCash =
                  fin.netCash !== undefined && fin.netCash !== null
                    ? fin.netCash
                    : inflow - outflow;
                const npv = fin.npv ?? 0;

                const statusLabel = statusLabels[p.status] || "نامشخص";
                const statusClass = statusClasses[p.status] || "status-in-progress";
                const progress = p.progress ?? p.progressPercent ?? null;

                return (
                  <tr
                    key={p.id || p.code}
                    className={isSelected(p.id) ? "selected" : ""}
                    onClick={() => setSelectedProject(p)}
                    onDoubleClick={() => {
                      window.open(buildProjectUrl(p), "_blank");
                    }}
                  >
                    <td className="checkbox-cell">
                      <input
                        type="checkbox"
                        checked={isSelected(p.id)}
                        onChange={(e) => {
                          e.stopPropagation();
                          toggleProjectSelection(p);
                        }}
                      />
                    </td>
                    <td className="code-cell">
                      <a
                        href={buildProjectUrl(p)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {p.code || p.id}
                      </a>
                    </td>
                    <td className="wrap-cell">{p.customer?.name || "—"}</td>
                    <td className="wrap-cell">{p.productGroup || "—"}</td>
                    <td>
                      <span className={`status-badge ${statusClass}`}>
                        {statusLabel}
                      </span>
                    </td>
                    <td className="number-cell">
                      {progress !== null ? `${formatFloat(progress)}%` : "—"}
                    </td>
                    <td className="number-cell">{formatFloat(sales)}</td>
                    <td className="number-cell">{formatFloat(inflow)}</td>
                    <td className="number-cell">{formatFloat(outflow)}</td>
                    <td className="number-cell">{formatFloat(netCash)}</td>
                    <td className="number-cell">{formatFloat(npv)}</td>
                  </tr>
                );
              })}
              <tr
                className="totals-row"
                style={{ fontWeight: "bold", backgroundColor: "#f6f6f6" }}
              >
                <td colSpan={6}>جمع کل (پروژه‌های فیلترشده)</td>
                <td className="number-cell">{formatFloat(totals.sales)}</td>
                <td className="number-cell">{formatFloat(totals.inflow)}</td>
                <td className="number-cell">{formatFloat(totals.outflow)}</td>
                <td className="number-cell">{formatFloat(totals.net)}</td>
                <td className="number-cell">{formatFloat(totals.npv)}</td>
              </tr>
            </>
          )}
        </tbody>
      </table>

      <div className="pagination">
        <button onClick={() => goToPage(safePage - 1)} disabled={safePage === 1}>
          قبلی
        </button>
        <span>
          صفحه {safePage} از {totalPages}
        </span>
        <button
          onClick={() => goToPage(safePage + 1)}
          disabled={safePage === totalPages}
        >
          بعدی
        </button>
      </div>
    </div>
  );
}
