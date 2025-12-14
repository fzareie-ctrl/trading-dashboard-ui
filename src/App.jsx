import React, { useEffect } from "react";
import { AppEngineProvider } from "./core/appEngine";
import { useProjectEngine } from "./modules/projects/projectEngine";
import { usePortfolioEngine } from "./modules/portfolio/portfolioEngine";
import DashboardPage from "./ui/pages/DashboardPage";
import ProjectDetailPage from "./ui/pages/ProjectDetailPage";
import "./App.css";

function AppContent() {
  const {
    detailProjectId,
    detailProject,
    closeProjectDetail,
    openProjectDetailById,
  } = useProjectEngine();
  const { projects } = usePortfolioEngine();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldOpenDetail = params.get("detail") === "1";
    const requestedId =
      params.get("project") || params.get("id") || params.get("code") || null;

    if (
      shouldOpenDetail &&
      requestedId &&
      !detailProjectId &&
      projects.length > 0
    ) {
      openProjectDetailById(requestedId);
    }
  }, [detailProjectId, openProjectDetailById, projects.length]);

  if (detailProjectId && detailProject) {
    return (
      <ProjectDetailPage
        project={detailProject}
        onBack={closeProjectDetail}
      />
    );
  }

  return <DashboardPage />;
}

export default function App() {
  return (
    <AppEngineProvider>
      <AppContent />
    </AppEngineProvider>
  );
}
