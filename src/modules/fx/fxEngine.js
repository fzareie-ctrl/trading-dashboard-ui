// src/modules/fx/fxEngine.js
import { useMemo } from "react";
import { useAppEngine } from "../../core/appEngine";
import { normalizeFxCard } from "./fxModel";
import { summarizeSettlements } from "./fxSelectors";

export function useFxEngine(cardsSource) {
  const { state, dispatch } = useAppEngine();
  const fxState = state.fx || {};
  const rawCards = cardsSource || fxState.cards || [];

  const cards = useMemo(
    () => (Array.isArray(rawCards) ? rawCards.map((c) => normalizeFxCard(c)) : []),
    [rawCards]
  );

  const settlements = useMemo(() => summarizeSettlements(cards), [cards]);

  const selectedCardId = fxState.selectedCardId || null;
  const selectedCard = cards.find((c) => c.id === selectedCardId) || null;

  const setFxCards = (nextCards = []) => {
    const normalized = Array.isArray(nextCards) ? nextCards.map((c) => normalizeFxCard(c)) : [];
    dispatch({ type: "SET_FX_CARDS", payload: normalized });
  };

  const setSelectedFxCard = (cardOrId) => {
    const id = typeof cardOrId === "string" ? cardOrId : cardOrId?.id || null;
    dispatch({ type: "SET_SELECTED_FX_CARD", payload: id });
  };

  const clearFxSelection = () => dispatch({ type: "SET_SELECTED_FX_CARD", payload: null });

  return {
    cards,
    settlements,
    selectedCardId,
    selectedCard,
    setFxCards,
    setSelectedFxCard,
    clearFxSelection,
  };
}

export const setFxSelectedCardId = (dispatch, id) => {
  dispatch({ type: "SET_FX_SELECTED_CARD_ID", payload: id });
};
