// src/modules/fx/fxMetrics.js
import { useMemo } from "react";
import { useFxEngine } from "./fxEngine";
import { topSettlements } from "./fxSelectors";

const safeNum = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export function useFxMetrics(cardsSource) {
  const { cards, settlements } = useFxEngine(cardsSource);

  const metrics = useMemo(() => {
    const totals = cards.reduce(
      (acc, c) => {
        acc.totalIn += Number(c.totalIn) || 0;
        acc.totalOut += Number(c.totalOut) || 0;
        acc.fee += Number(c.fee) || 0;
        acc.profitUsd += Number(c.profitUsd ?? c.profit) || 0;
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

export function computeFxKpis(fxCards = []) {
  const cards = Array.isArray(fxCards) ? fxCards : [];

  let totalIn = 0;
  let totalOut = 0;
  let totalFee = 0;
  let profit = 0;

  let countAll = cards.length;
  let countSettled = 0;
  let countOpen = 0;
  let countPartial = 0;

  for (const c of cards) {
    const tin = safeNum(c.totalIn);
    const tout = safeNum(c.totalOut);
    const fee = safeNum(c.fee);
    const p = safeNum(c.profit);

    totalIn += tin;
    totalOut += tout;
    totalFee += fee;
    profit += p;

    const st = (c.status || "").toUpperCase();
    if (st === "SETTLED") countSettled += 1;
    else if (st === "PARTIAL") countPartial += 1;
    else countOpen += 1;
  }

  return {
    totalIn,
    totalOut,
    totalFee,
    profit,
    countAll,
    countSettled,
    countOpen,
    countPartial,
  };
}
