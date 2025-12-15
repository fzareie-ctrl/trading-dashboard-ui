// src/ui/components/ProjectPanel.jsx
import React from "react";
import { usePortfolioEngine } from "../../modules/portfolio/portfolioEngine";
import { useFiltersEngine } from "../../modules/filters/filtersEngine";
import { useProjectEngine } from "../../modules/projects/projectEngine";
import { selectFxByProjectCode } from "../../modules/fx/fxSelectors";
import FXInlineList from "./fx/FXInlineList";
import ProjectCard from "./ProjectCard";

export default function ProjectPanel() {
  const { currency, fx } = usePortfolioEngine();
  const { filteredProjects } = useFiltersEngine();
  const fxCards = fx?.cards || [];

  const {
    cardsToPrint,
    clearSelection,
    selectedProjectIds,
    toggleProjectSelection,
    setSelectedProjectIds,
  } = useProjectEngine(filteredProjects);

  const hasSelection =
    (selectedProjectIds instanceof Set && selectedProjectIds.size > 0) ||
    (Array.isArray(selectedProjectIds) && selectedProjectIds.length > 0);

  const isSelected = (id) => {
    if (!selectedProjectIds) return false;
    if (selectedProjectIds instanceof Set) return selectedProjectIds.has(id);
    if (Array.isArray(selectedProjectIds)) return selectedProjectIds.includes(id);
    return false;
  };

  const allIds = filteredProjects.map((p) => p.id).filter(Boolean);
  const allSelected =
    allIds.length > 0 &&
    selectedProjectIds &&
    ((selectedProjectIds instanceof Set &&
      allIds.every((id) => selectedProjectIds.has(id))) ||
      (Array.isArray(selectedProjectIds) &&
        allIds.every((id) => selectedProjectIds.includes(id))));

  return (
    <div className="project-panel" dir="rtl">
      <div className="project-panel-toolbar no-print">
        <button onClick={window.print} disabled={!hasSelection}>
          چاپ کارت‌های انتخاب‌شده (PDF)
        </button>
        <button
          onClick={() => {
            if (allSelected) clearSelection();
            else setSelectedProjectIds(allIds);
          }}
          disabled={allIds.length === 0}
        >
          {allSelected ? "لغو انتخاب همه" : "انتخاب همه"}
        </button>
        <button onClick={clearSelection} disabled={!hasSelection}>
          پاک‌کردن انتخاب‌ها
        </button>
      </div>

      <div className="project-panel-info no-print">
        <p>
          پیش‌نمایش کارت‌ها در داشبورد نمایش داده نمی‌شود. روی ردیف پروژه دوبار کلیک کنید
          تا در یک تب جدید باز شود.
        </p>
        <p>
          پروژه یا پروژه‌ها را انتخاب کنید و سپس دکمه چاپ بالا را بزنید تا PDF کارت‌ها آماده شود.
        </p>
      </div>

      <div className="project-panel-printonly">
        {cardsToPrint.map((p) => {
          const projectCode = p?.contract?.code || p?.code || p?.id || null;
          const relatedFx = selectFxByProjectCode(fxCards, projectCode);

          return (
            <div className="print-page" key={p.id ?? p.code}>
              <ProjectCard
                project={p}
                currency={currency}
                isSelected={isSelected(p.id)}
                onToggleSelection={() => toggleProjectSelection(p)}
              />
              <div className="no-print">
                <FXInlineList cards={relatedFx} currency="USD" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
