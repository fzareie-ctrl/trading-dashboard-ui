// src/modules/fx/fxMetrics.js
import { useMemo } from "react";
import { useFxEngine } from "./fxEngine";
import { topSettlements } from "./fxSelectors";

export function useFxMetrics(cardsSource) {
  const { cards, settlements } = useFxEngine(cardsSource);

  const metrics = useMemo(() => {
    const totals = cards.reduce(
      (acc, c) => {
        acc.totalIn += Number(c.totalIn) || 0;
        acc.totalOut += Number(c.totalOut) || 0;
        acc.fee += Number(c.fee) || 0;
        acc.profitUsd += Number(c.profitUsd) || 0;
        return acc;
      },
      { totalIn: 0, totalOut: 0, fee: 0, profitUsd: 0 }
    );

    const bestSettlement = settlements.length ? settlements[0] : null;

    return {
      cards,
      settlements,
      totals,
      bestSettlement,
      topSettlements: topSettlements(settlements, 5),
    };
  }, [cards, settlements]);

  return metrics;
}
