// src/ui/pages/DashboardPage.jsx
import React, { useRef, useState } from "react";

import { usePortfolioEngine } from "../../modules/portfolio/portfolioEngine";
import { useMetricsEngine } from "../../modules/metrics/metricsEngine";

import KPI from "../components/KPI";
import TopCustomers from "../components/TopCustomers";
import HealthCheck from "../components/HealthCheck";
import ProjectTable from "../components/ProjectTable";
import ProjectPanel from "../components/ProjectPanel";
import DataQualityPanel from "../components/DataQualityPanel";
import DiscountControls from "../components/DiscountControls";
import CashflowTimeline from "../components/CashflowTimeline";
import ReceivablesPanel from "../components/ReceivablesPanel";

import { formatDate, formatNumber } from "../../utils/formatters";
import { useFiltersEngine } from "../../modules/filters/filtersEngine";
import "./DashboardPage.css";

export default function DashboardPage() {
  const { generatedAt, projects } = usePortfolioEngine();
  const {
    currency,
    totalSales,
    totalPurchase,
    totalNPV,
    totalIn,
    totalOut,
    active,
    deliveredSettled,
    deliveredUnsettled,
    totalReceivables,
    upcomingIn,
    upcomingOut,
  } = useMetricsEngine();

  const { setStatusFilter, setShowUpcoming, filters } = useFiltersEngine();

  // Track which KPI is active and whether to show timeline
  const [activeKPI, setActiveKPI] = useState(null);
  const [showTimelineType, setShowTimelineType] = useState(null); // 'in' | 'out' | null

  const projectsSectionRef = useRef(null);
  const receivablesSectionRef = useRef(null);

  const handleKPIClick = (kpiId, options = {}) => {
    const { callback, timeline, scrollToProjects, scrollToReceivables } = options;
    const newActive = activeKPI === kpiId ? null : kpiId;
    setActiveKPI(newActive);

    if (typeof callback === "function") callback();

    if (scrollToProjects && projectsSectionRef.current) {
      projectsSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (scrollToReceivables && receivablesSectionRef.current) {
      receivablesSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (timeline) {
      // toggle timeline
      setShowTimelineType(showTimelineType === timeline ? null : timeline);
    } else {
      setShowTimelineType(null);
    }
  };

  return (
    <div className="page">
      {/* Header */}
      <header className="dashboard-header">
        <div className="dashboard-header-left">
          <h1>Trading Portfolio Dashboard</h1>
          <p>Last Updated: {formatDate(generatedAt)}</p>
          <HealthCheck />
        </div>
        <div className="dashboard-controls">
          <DiscountControls />
        </div>
      </header>

      {/* KPI Section */}
      <section className="dashboard-section">
        <h2 className="dashboard-section-title">Portfolio Overview</h2>
        <div className="dashboard-kpi-grid">
          <div
            className={`dashboard-kpi-card ${activeKPI === 'delivered' ? 'active' : ''}`}
            onClick={() => handleKPIClick('delivered', { callback: () => setStatusFilter('DELIVERED_SETTLED'), scrollToProjects: true })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleKPIClick('delivered', { callback: () => setStatusFilter('DELIVERED_SETTLED'), scrollToProjects: true })}
          >
            <div className="dashboard-kpi-label">Delivered & Settled</div>
            <div className="dashboard-kpi-value">{deliveredSettled}</div>
          </div>

          <div
            className={`dashboard-kpi-card ${activeKPI === 'delivered_unsettled' ? 'active' : ''}`}
            onClick={() => handleKPIClick('delivered_unsettled', { callback: () => setStatusFilter('DELIVERED_UNSETTLED'), scrollToProjects: true })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleKPIClick('delivered_unsettled', { callback: () => setStatusFilter('DELIVERED_UNSETTLED'), scrollToProjects: true })}
          >
            <div className="dashboard-kpi-label">Delivered & Unsettled</div>
            <div className="dashboard-kpi-value">{deliveredUnsettled}</div>
          </div>

          <div
            className={`dashboard-kpi-card ${activeKPI === 'active' ? 'active' : ''}`}
            onClick={() => handleKPIClick('active', { callback: () => setStatusFilter('IN_PROGRESS'), scrollToProjects: true })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleKPIClick('active', { callback: () => setStatusFilter('IN_PROGRESS'), scrollToProjects: true })}
          >
            <div className="dashboard-kpi-label">Active Projects</div>
            <div className="dashboard-kpi-value">{active}</div>
          </div>

          <div
            className={`dashboard-kpi-card ${activeKPI === 'all' ? 'active' : ''}`}
            onClick={() => handleKPIClick('all', { callback: () => setStatusFilter('ALL'), scrollToProjects: true })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleKPIClick('all', { callback: () => setStatusFilter('ALL'), scrollToProjects: true })}
          >
            <div className="dashboard-kpi-label">Total Projects</div>
            <div className="dashboard-kpi-value">{projects.length}</div>
          </div>

          {/* High Risk Projects hidden */}
        </div>
      </section>

      {/* Financial Metrics */}
      <section className="dashboard-section">
        <h2 className="dashboard-section-title">Financial Metrics</h2>
        <div className="dashboard-kpi-grid">
          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-label">Total Sales</div>
            <div className="dashboard-kpi-value">{formatNumber(Math.round(totalSales))} {currency}</div>
          </div>

          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-label">Total Purchase</div>
            <div className="dashboard-kpi-value">{formatNumber(Math.round(totalPurchase))} {currency}</div>
          </div>

          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-label">Portfolio NPV</div>
            <div className="dashboard-kpi-value">{formatNumber(Math.round(totalNPV))} {currency}</div>
          </div>

          {/* High Risk NPV hidden */}

          <div
            className="dashboard-kpi-card"
            role="button"
            tabIndex={0}
            onClick={() => handleKPIClick('receivables', { scrollToReceivables: true })}
            onKeyDown={(e) => e.key === 'Enter' && handleKPIClick('receivables', { scrollToReceivables: true })}
          >
            <div className="dashboard-kpi-label">Total Receivables</div>
            <div className="dashboard-kpi-value">{formatNumber(Math.round(totalReceivables))} {currency}</div>
          </div>

          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-label">Net Cash</div>
            <div className="dashboard-kpi-value">{formatNumber(Math.round(totalIn - totalOut))} {currency}</div>
          </div>
        </div>
      </section>

      {/* Upcoming Cashflows */}
      <section className="dashboard-section">
        <h2 className="dashboard-section-title">Upcoming Cashflows</h2>
        <div className="dashboard-kpi-grid">
          <div
            className={`dashboard-kpi-card ${activeKPI === 'inflow' ? 'active' : ''}`}
            onClick={() => handleKPIClick('inflow', { callback: () => setShowUpcoming(null), timeline: 'in' })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleKPIClick('inflow', { callback: () => setShowUpcoming(null), timeline: 'in' })}
          >
            <div className="dashboard-kpi-label">Future Inflows</div>
            <div className="dashboard-kpi-value">{formatNumber(Math.round(upcomingIn || 0))} {currency}</div>
          </div>

          <div
            className={`dashboard-kpi-card ${activeKPI === 'outflow' ? 'active' : ''}`}
            onClick={() => handleKPIClick('outflow', { callback: () => setShowUpcoming(null), timeline: 'out' })}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleKPIClick('outflow', { callback: () => setShowUpcoming(null), timeline: 'out' })}
          >
            <div className="dashboard-kpi-label">Future Outflows</div>
            <div className="dashboard-kpi-value">{formatNumber(Math.round(upcomingOut || 0))} {currency}</div>
          </div>
        </div>
      </section>

      {/* Receivables & Top Customers */}
      <section className="dashboard-section" ref={receivablesSectionRef}>
        <h2 className="dashboard-section-title">Receivables & Top Customers</h2>
        <div className="dashboard-section-content">
          <ReceivablesPanel />
          <TopCustomers />
        </div>
      </section>

      {/* Risk Summary hidden */}

      {/* Data Quality */}
      <section className="dashboard-section">
        <h2 className="dashboard-section-title">Data Quality</h2>
        <div className="dashboard-section-content">
          <DataQualityPanel />
        </div>
      </section>

      {/* Projects full width */}
      <section className="dashboard-section">
        <h2 className="dashboard-section-title">Projects</h2>
        <div className="dashboard-section-content" ref={projectsSectionRef}>
          <ProjectTable />
        </div>
      </section>

      {/* Optional secondary views stacked below */}
      {showTimelineType ? (
        <section className="dashboard-section">
          <h2 className="dashboard-section-title">Cashflow Timeline</h2>
          <div className="dashboard-section-content">
            <CashflowTimeline type={showTimelineType} />
          </div>
        </section>
      ) : (
        <section className="dashboard-section">
          <h2 className="dashboard-section-title">Project Details</h2>
          <div className="dashboard-section-content">
            <ProjectPanel />
          </div>
        </section>
      )}
    </div>
  );
}
