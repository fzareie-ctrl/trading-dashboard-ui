// src/modules/fx/fxSelectors.js
import { normalizeFxCurrency } from "./fxModel";

export function summarizeSettlements(cards = []) {
  const acc = new Map();

  const ensure = (currency) => {
    const code = normalizeFxCurrency(currency);
    if (!acc.has(code)) {
      acc.set(code, {
        currency: code,
        totalIn: 0,
        totalOut: 0,
        fee: 0,
        profitUsd: 0,
        count: 0,
      });
    }
    return acc.get(code);
  };

  cards.forEach((c) => {
    const rec = ensure(c.currency);
    rec.totalIn += Number(c.totalIn) || 0;
    rec.totalOut += Number(c.totalOut) || 0;
    rec.fee += Number(c.fee) || 0;
    rec.profitUsd += Number(c.profitUsd) || 0;
    rec.count += 1;
  });

  return Array.from(acc.values()).sort((a, b) => b.profitUsd - a.profitUsd);
}

export function topSettlements(summary = [], limit = 5) {
  return summary.slice(0, limit);
}

export const selectFxByProjectCode = (fxCards, projectCode) => {
  if (!projectCode) return [];
  return (fxCards || []).filter(
    (c) => c.projectCode && c.projectCode === projectCode
  );
};

export const selectFxProjects = (fxCards) => {
  const rows = fxCards || [];
  const map = new Map();

  for (const c of rows) {
    const key = c.projectCode || "NO_PROJECT";
    if (!map.has(key)) {
      map.set(key, {
        projectCode: key,
        cards: [],
        totalIn: 0,
        totalOut: 0,
        fee: 0,
        profitUsd: 0,
        currency: c.currency || "USD",
      });
    }
    const p = map.get(key);
    p.cards.push(c);

    // جمع‌های تجمعی
    p.totalIn += Number(c.totalIn || 0);
    p.totalOut += Number(c.totalOut || 0);
    p.fee += Number(c.fee || 0);
  }

  const result = Array.from(map.values()).map((p) => ({
    ...p,
    profitUsd: p.totalIn - p.totalOut - p.fee,
  }));

  return result;
};
