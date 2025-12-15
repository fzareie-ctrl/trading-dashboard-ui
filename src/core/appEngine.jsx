// src/core/appEngine.jsx
import React, { createContext, useContext, useEffect, useReducer } from "react";
import { fxCardsSample } from "../data/fxCards.sample";
import { normalizeFxCard } from "../modules/fx/fxModel";

const AppEngineContext = createContext(null);

const initialState = {
  portfolioMeta: {
    currency: "USD",
    generatedAt: null,
    loadError: null,
  },
  projects: [],
  filters: {
    status: "ALL",
    risk: "ALL",
    search: "",
    hasIssues: false,
    showUpcoming: null,
    fromDate: null,
    toDate: null,
    contractTerm: "ALL",
    minSales: null,
    maxSales: null,
  },
  selection: {
    selectedProjectId: null,
    selectedProjectIds: [], // á?á?á?ä? ã?â?á?á?á?ä?ä?
  },
  ui: {
    theme: "light",
    printMode: false,
    // feature flag: whether risk analysis is enabled
    enableRisk: false,
    // which project is currently shown in the full detail page
    detailProjectId: null,
  },
  fx: {
    cards: [],
    selectedCardId: null,
  },
  // ñ??? â?á?á? á?â?áýä?â? á?â?ƒ??á?â?â?á?â? á?á?á?ä? á?áý state á?á?á?á?á?ä?
  discountRate: 0.12, // ä?äýâ? á?ä?â?á?â?á?
};

function appReducer(state, action) {
  switch (action.type) {
    case "SET_PORTFOLIO": {
      const { projects, currency, generatedAt } = action.payload;
      return {
        ...state,
        projects,
        portfolioMeta: {
          currency: currency || "USD",
          generatedAt: generatedAt || null,
          loadError: null,
        },
      };
    }

    case "SET_PORTFOLIO_ERROR": {
      const { error } = action.payload || {};
      return {
        ...state,
        portfolioMeta: {
          ...state.portfolioMeta,
          loadError: error || "Failed to load portfolio",
        },
      };
    }

    case "SET_FILTERS":
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
      };

    case "SET_SELECTED_PROJECT":
      return {
        ...state,
        selection: {
          ...state.selection,
          selectedProjectId: action.payload,
        },
      };

    case "SET_SELECTED_PROJECT_IDS":
      return {
        ...state,
        selection: {
          ...state.selection,
          selectedProjectIds: action.payload,
        },
      };

    case "CLEAR_SELECTIONS":
      return {
        ...state,
        selection: {
          selectedProjectId: null,
          selectedProjectIds: [],
        },
      };

    case "OPEN_PROJECT_DETAIL":
      return {
        ...state,
        ui: { ...state.ui, detailProjectId: action.payload },
      };

    case "CLOSE_PROJECT_DETAIL":
      return {
        ...state,
        ui: { ...state.ui, detailProjectId: null },
      };

    case "SET_UI":
      return {
        ...state,
        ui: { ...state.ui, ...action.payload },
      };

    // ñ??? á?â?á?ä?â? â?á?á? á?â?áýä?â?
    case "SET_DISCOUNT_RATE":
      return {
        ...state,
        discountRate: action.payload,
      };

    case "SET_FX_CARDS":
      return {
        ...state,
        fx: { ...(state.fx || initialState.fx), cards: action.payload || [] },
      };

    case "SET_SELECTED_FX_CARD":
      return {
        ...state,
        fx: { ...(state.fx || initialState.fx), selectedCardId: action.payload || null },
      };
    case "SET_FX_SELECTED_CARD_ID":
      return {
        ...state,
        fx: { ...(state.fx || initialState.fx), selectedCardId: action.payload || null },
      };

    default:
      return state;
  }
}

export function AppEngineProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    const current = state.fx?.cards || [];
    if (current.length === 0) {
      dispatch({
        type: "SET_FX_CARDS",
        payload: fxCardsSample.map(normalizeFxCard),
      });
    }
  }, [state.fx?.cards?.length, dispatch]);

  return (
    <AppEngineContext.Provider value={{ state, dispatch }}>
      {children}
    </AppEngineContext.Provider>
  );
}

export function useAppEngine() {
  const ctx = useContext(AppEngineContext);
  if (!ctx) {
    throw new Error("useAppEngine must be used inside AppEngineProvider");
  }
  return ctx;
}
