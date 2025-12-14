import React from "react";
import { usePortfolioEngine } from "../../modules/portfolio/portfolioEngine";
import "./SectionStyles.css";

export default function HealthCheck() {
  const { projects, generatedAt } = usePortfolioEngine();
  const { portfolioMeta } = usePortfolioEngine();
  const loadError = portfolioMeta?.loadError || null;

  const loaded = Array.isArray(projects) && projects.length > 0;

  return (
    <div className="health-check" style={{ fontSize: 13, color: '#6b7280' }}>
      {loadError ? (
        <div style={{ color: '#b91c1c' }}>Error loading portfolio: {loadError}</div>
      ) : loaded ? (
        <div>Data loaded — {projects.length} projects (updated {generatedAt ? generatedAt.slice(0,10) : '—'})</div>
      ) : (
        <div>Waiting for data… (If this persists, start the dev server with <code>npm run dev</code>)</div>
      )}
    </div>
  );
}
