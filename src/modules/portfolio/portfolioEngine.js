import { useEffect } from "react";
import { useAppEngine } from "../../core/appEngine";
import { deriveMilestoneState } from "../projects/projectSpec";

export function usePortfolioEngine() {
  const { state, dispatch } = useAppEngine();
  const { projects, portfolioMeta } = state;

  useEffect(() => {
    if (projects.length > 0) return;

    async function loadPortfolio() {
      // Load portfolio data generated from the ZIP source
      const res = await fetch("/data/portfolio-from-zip.json");
      if (!res.ok) throw new Error("Failed to load portfolio.json");
      const data = await res.json();

      const normalizedProjects = (data.projects || []).map((p) => {
        const milestoneState = deriveMilestoneState(p);
        const progressPercent = milestoneState.progressPercent ?? null;
        return {
          ...p,
          milestoneState,
          milestoneDoneIds: milestoneState.doneIds,
          progressPercent,
          progress: progressPercent,
        };
      });

      dispatch({
        type: "SET_PORTFOLIO",
        payload: {
          projects: normalizedProjects,
          currency: data.currency || "USD",
          generatedAt: data.generatedAt || null,
        },
      });
    }

    loadPortfolio().catch((err) => {
      console.error("Portfolio load error", err);
      dispatch({
        type: "SET_PORTFOLIO_ERROR",
        payload: { error: String(err && err.message ? err.message : err) },
      });
    });
  }, [projects.length, dispatch]);

  return {
    projects,
    currency: portfolioMeta.currency,
    generatedAt: portfolioMeta.generatedAt,
    fx: state.fx,
    dispatch,
  };
}
