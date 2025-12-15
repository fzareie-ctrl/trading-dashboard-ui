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

  const profitUsd = totalIn - totalOut - fee;

  return {
    id: String(raw.id || raw.reference || raw.code || `fx-${currency}-${raw.settlementDate || "unknown"}`),
    currency,
    pair: raw.pair || `${currency}/USD`,
    settlementDate: raw.settlementDate || raw.date || null,
    counterparty: raw.counterparty || raw.customer || raw.vendor || "",
    reference: raw.reference || raw.code || "",
    totalIn,
    totalOut,
    fee,
    profitUsd,
    meta: raw.meta || {},
  };
}

export { DEFAULT_CURRENCY as DEFAULT_FX_CURRENCY, normalizeCurrency as normalizeFxCurrency };
