// بالای return فعلی چیزی عوض نکن؛ فقط داخل JSX اصلاح کن
import React from "react";
import { useDataQualityEngine } from "../../modules/dataQuality/dataQualityEngine";
import { useAppEngine } from "../../core/appEngine";

export default function DataQualityPanel() {
  const { projectsWithIssues, stats } = useDataQualityEngine();
  const { state, dispatch } = useAppEngine();

  const count = (projectsWithIssues || []).length;

  function openIssuesList() {
    const currently = !!state.filters.hasIssues;
    // toggle the hasIssues filter
    dispatch({ type: "SET_FILTERS", payload: { hasIssues: !currently, status: "ALL", search: "" } });
    // clear selection so table shows fresh list
    dispatch({ type: "CLEAR_SELECTIONS" });
  }

  return (
    <section className="data-quality no-print" aria-label="کیفیت داده">
      <h2>کیفیت داده و مدارک</h2>
      <div className="dq-summary">
        <span>پروژه‌ها: {stats.totalProjects}</span>
        <button
          className="dq-issues-button"
          title={count > 0 ? `${count} پروژه دارای نقص مدارک` : "هیچ نقصی گزارش نشده"}
          onClick={openIssuesList}
          aria-pressed={state.filters.hasIssues === true}
        >
          <span className="dq-icon" aria-hidden="true">⚠️</span>
          <span className="dq-count">{count}</span>
        </button>
      </div>
    </section>
  );
}
