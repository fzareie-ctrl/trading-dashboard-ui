import React from "react";
import PropTypes from "prop-types";
import { usePortfolioEngine } from "../../modules/portfolio/portfolioEngine";
import ProjectCard from "../components/ProjectCard";

export default function ProjectDetailPage({ project, onBack }) {
  const { currency } = usePortfolioEngine();

  const code = project?.code || project?.id || "-";
  const title = project?.contract?.title || project?.title;

  return (
    <div className="project-detail-page" dir="rtl">
      <div className="project-detail-header">
        <div className="project-detail-left">
          <button type="button" className="btn-back" onClick={onBack}>
            بازگشت به داشبورد
          </button>
          <div className="project-detail-meta">
            <h1>جزئیات کامل پروژه</h1>
            <p>
              کد: {code}
              {title ? ` – ${title}` : ""}
            </p>
          </div>
        </div>

        <div className="project-detail-actions">
          <button type="button" onClick={() => window.print()}>
            چاپ / خروجی PDF
          </button>
        </div>
      </div>

      <div className="no-print">
        <ProjectCard project={project} currency={currency} isSelected />
      </div>

      {/* نسخه مخصوص چاپ */}
      <div className="project-detail-printonly">
        <ProjectCard project={project} currency={currency} isSelected />
      </div>
    </div>
  );
}

ProjectDetailPage.propTypes = {
  project: PropTypes.object.isRequired,
  onBack: PropTypes.func,
};

ProjectDetailPage.defaultProps = {
  onBack: () => {},
};
