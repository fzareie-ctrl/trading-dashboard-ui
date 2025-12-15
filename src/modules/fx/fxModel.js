// src/modules/fx/fxModel.js
const DEFAULT_CURRENCY = "USD";

const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const normalizeCurrency = (code) => {
  if (!code) return DEFAULT_CURRENCY;
  const normalized = String(code).trim().toUpperCase();
  return normalized || DEFAULT_CURRENCY;
};

/**
 * Normalize an FX card into a consistent shape.
 * Realized profit (USD) = totalIn - totalOut - fee.
 */
export function normalizeFxCard(raw = {}) {
  const currency = normalizeCurrency(
    raw.settlementCurrency || raw.currency || raw.baseCurrency || DEFAULT_CURRENCY
  );
  const totalIn = toNumber(raw.totalIn ?? raw.in);
  const totalOut = toNumber(raw.totalOut ?? raw.out);
  const fee = toNumber(raw.fee ?? raw.cost ?? raw.commission);
  const projectCode =
    raw.projectCode ||
    raw.project?.code ||
    raw.contract?.code ||
    raw.code ||
    null;
  const settledAt = raw.settledAt || raw.settlementDate || raw.date || null;

  const profitUsd = totalIn - totalOut - fee;

  return {
    id: String(raw.id || raw.reference || raw.code || `fx-${currency}-${raw.settlementDate || "unknown"}`),
    code: raw.code || raw.reference || raw.id || null,
    currency,
    pair: raw.pair || `${currency}/USD`,
    settlementDate: settledAt,
    settledAt,
    counterparty: raw.counterparty || raw.customer || raw.vendor || "",
    reference: raw.reference || raw.code || "",
    status: raw.status || "SETTLED",
    projectCode,
    title: raw.title || raw.reference || raw.code || "",
    description: raw.description || raw.notes || "",
    totalIn,
    totalOut,
    fee,
    profit: profitUsd,
    profitUsd,
    meta: raw.meta || {},
  };
}

export { DEFAULT_CURRENCY as DEFAULT_FX_CURRENCY, normalizeCurrency as normalizeFxCurrency };
