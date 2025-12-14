// src/modules/discount/discountEngine.js
import { useAppEngine } from "../../core/appEngine";

// کمک برای تبدیل به Date
function toDate(d) {
  return d instanceof Date ? d : new Date(d);
}

// XNPV: مشابه اکسل
export function xnpv(rate, cashflows) {
  if (!cashflows || cashflows.length === 0) return null;

  const t0 = toDate(cashflows[0].date);

  return cashflows.reduce((acc, cf) => {
    const ti = toDate(cf.date);
    const dt = (ti - t0) / (1000 * 60 * 60 * 24); // اختلاف روز
    const yearFrac = dt / 365.0;
    return acc + cf.amount / Math.pow(1 + rate, yearFrac);
  }, 0);
}

// XIRR با نیوتن–رافسون
export function xirr(cashflows, guess = 0.1) {
  if (!cashflows || cashflows.length === 0) return null;

  const maxIter = 100;
  const tol = 1e-6;
  let rate = guess;

  for (let i = 0; i < maxIter; i++) {
    let f = 0;
    let df = 0;
    const t0 = toDate(cashflows[0].date);

    for (const cf of cashflows) {
      const ti = toDate(cf.date);
      const dt = (ti - t0) / (1000 * 60 * 60 * 24);
      const yearFrac = dt / 365.0;

      const v = Math.pow(1 + rate, yearFrac);

      f += cf.amount / v;
      df += (-yearFrac * cf.amount) / (v * (1 + rate));
    }

    if (Math.abs(df) < 1e-12) break;

    const newRate = rate - f / df;
    if (Math.abs(newRate - rate) <= tol) {
      return newRate;
    }

    rate = newRate;
  }

  return rate;
}

// 🔥 انجین: خواندن و تنظیم discountRate از طریق state/dispatch
export function useDiscountEngine() {
  const { state, dispatch } = useAppEngine();
  const discountRate =
    typeof state.discountRate === "number" ? state.discountRate : 0.12;

  const setDiscountRate = (value) => {
    dispatch({ type: "SET_DISCOUNT_RATE", payload: value });
  };

  return {
    discountRate,     // عدد اعشاری: 0.12 یعنی 12٪
    setDiscountRate,  // setter که روی reducer کار می‌کند
    xnpv,
    xirr,
  };
}
