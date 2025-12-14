import { useMemo } from "react";
import { useAppEngine } from "../../core/appEngine";
import { useDataQualityEngine } from "../dataQuality/dataQualityEngine";

// Date helpers stay inside the hook to avoid leaking to other modules
export function useFiltersEngine() {
  const { state, dispatch } = useAppEngine();
  const { projects, filters } = state;
  const { projectsWithIssues } = useDataQualityEngine();

  function setStatusFilter(value) {
    const current = state.filters?.status || "ALL";
    const next = current === value ? "ALL" : value;
    dispatch({ type: "SET_FILTERS", payload: { status: next } });
  }

  function setHasIssues(value) {
    dispatch({ type: "SET_FILTERS", payload: { hasIssues: value } });
  }

  function setShowUpcoming(value) {
    const current = state.filters?.showUpcoming || null;
    const next = current === value ? null : value;
    dispatch({ type: "SET_FILTERS", payload: { showUpcoming: next } });
  }

  function setRiskFilter(value) {
    dispatch({ type: "SET_FILTERS", payload: { risk: value } });
  }

  function setSearchQuery(value) {
    dispatch({ type: "SET_FILTERS", payload: { search: value } });
  }

  function setDateRange(fromDate, toDate) {
    dispatch({ type: "SET_FILTERS", payload: { fromDate, toDate } });
  }

  function setContractTerm(term) {
    dispatch({ type: "SET_FILTERS", payload: { contractTerm: term } });
  }

  function setSalesRange(minSales, maxSales) {
    dispatch({ type: "SET_FILTERS", payload: { minSales, maxSales } });
  }

  const filteredProjects = useMemo(() => {
    const { status, risk, search, showUpcoming, fromDate, toDate, contractTerm, minSales, maxSales } = filters;
    const q = search.trim().toLowerCase();
    const hasIssuesFlag = !!filters.hasIssues;
    const badIds = new Set((projectsWithIssues || []).map((p) => p.id));

    const normalizeDigits = (input = "") =>
      String(input).replace(/[\u06F0-\u06F9\u0660-\u0669]/g, (d) => {
        const code = d.charCodeAt(0);
        if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
        if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
        return d;
      });

    const parseFlexibleDate = (value) => {
      if (!value) return null;
      if (value instanceof Date) return isNaN(value) ? null : value;
      const str = normalizeDigits(String(value).trim());
      if (!str) return null;

      // yyyy-mm-dd or yyyy/mm/dd
      let m = /^(\d{4})[-/](\d{2})[-/](\d{2})/.exec(str);
      if (m) {
        const [, y, mm, d] = m;
        return new Date(Number(y), Number(mm) - 1, Number(d));
      }

      // dd/mm/yyyy or dd-mm-yyyy or dd.mm.yyyy
      m = /^(\d{2})[-/.](\d{2})[-/.](\d{4})/.exec(str);
      if (m) {
        const [, d, mm, y] = m;
        return new Date(Number(y), Number(mm) - 1, Number(d));
      }

      const parsed = new Date(str);
      return isNaN(parsed) ? null : parsed;
    };

    const toDayKey = (d) =>
      d ? d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() : null;

    const fromKey = toDayKey(parseFlexibleDate(fromDate));
    const toKey = toDayKey(parseFlexibleDate(toDate));
    const hasRange = fromKey !== null || toKey !== null;

    const hasDateInRange = (p) => {
      // Align with ProjectCard: contract.startDate -> project.startDate -> dates.start -> earliest cashflow -> plannedDelivery -> actualDelivery
      const earliestCashflow = (() => {
        if (!Array.isArray(p.cashflows)) return null;
        const parsed = p.cashflows
          .map((cf) => parseFlexibleDate(cf?.date))
          .filter(Boolean)
          .sort((a, b) => a.getTime() - b.getTime());
        return parsed.length ? parsed[0] : null;
      })();

      const mainDate =
        parseFlexibleDate(p.contract?.startDate) ||
        parseFlexibleDate(p.startDate) ||
        parseFlexibleDate(p.dates?.start) ||
        earliestCashflow ||
        parseFlexibleDate(p.dates?.plannedDelivery) ||
        parseFlexibleDate(p.dates?.actualDelivery) ||
        null;

      if (!mainDate) return false;

      const key = toDayKey(mainDate);
      if (key === null) return false;
      if (fromKey !== null && key < fromKey) return false;
      if (toKey !== null && key > toKey) return false;
      return true;
    };

    return projects.filter((p) => {
      if (hasIssuesFlag && !badIds.has(p.id)) return false;
      if (status !== "ALL" && p.status !== status) return false;
      if (risk !== "ALL" && (p.risk?.level || "UNKNOWN") !== risk) return false;

      if (showUpcoming) {
        const includeUpcoming =
          p.status === "IN_PROGRESS" || p.status === "DELIVERED_UNSETTLED";
        if (!includeUpcoming) return false;
        const now = new Date();
        const hasFuture = (projects.find((pr) => pr.id === p.id) || p).cashflows?.some((cf) => {
          try {
            const d = new Date(cf.date);
            if (isNaN(d)) return false;
            if (d <= now) return false;
            if (showUpcoming === "in") return cf.type === "IN";
            if (showUpcoming === "out") return cf.type === "OUT";
            return false;
          } catch (e) {
            return false;
          }
        });
        if (!hasFuture) return false;
      }

      if (q) {
        const code = String(p.code || "").toLowerCase();
        const customer = (p.customer?.name || "").toLowerCase();
        const group = (p.productGroup || "").toLowerCase();

        if (!code.includes(q) && !customer.includes(q) && !group.includes(q)) {
          return false;
        }
      }

      if (hasRange && !hasDateInRange(p)) {
        return false;
      }

      if (contractTerm && contractTerm !== "ALL") {
        const termVal = (p.contract?.term || "").toLowerCase();
        if (termVal !== contractTerm.toLowerCase()) return false;
      }

      // Avoid mixing ?? with || without parentheses (runtime SyntaxError in some environments)
      const sales = Number(
        p.contract?.salesAmount ?? (p.financials?.totalInflow || 0)
      );
      if (minSales != null && minSales !== "" && sales < Number(minSales)) return false;
      if (maxSales != null && maxSales !== "" && sales > Number(maxSales)) return false;

      return true;
    });
  }, [projects, filters]);

  return {
    filters,
    filteredProjects,
    setStatusFilter,
    setRiskFilter,
    setSearchQuery,
    setHasIssues,
    setShowUpcoming,
    setDateRange,
    setContractTerm,
    setSalesRange,
  };
}
