// src/modules/metrics/returnsEngine.js

// کمک: تبدیل ورودی به Date
function toDate(d) {
  return d instanceof Date ? d : new Date(d);
}

/**
 * XNPV – شبیه اکسل
 * rate = نرخ تنزیل سالانه (مثلاً 0.15 برای 15٪)
 * cashflows = آرایه‌ای از { date, amount }
 */
export function computeXnpv(rate, cashflows) {
  if (!cashflows || cashflows.length === 0) return null;

  const t0 = toDate(cashflows[0].date);
  let npv = 0;

  for (const cf of cashflows) {
    const ti = toDate(cf.date);
    const dt = (ti - t0) / (1000 * 60 * 60 * 24); // فاصله روز
    const yearFrac = dt / 365.0;
    npv += cf.amount / Math.pow(1 + rate, yearFrac);
  }

  return npv;
}

/**
 * XIRR – با روش نیوتن–رافسون
 * cashflows = آرایه‌ای از { date, amount }
 */
export function computeXirr(cashflows, guess = 0.1) {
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

    if (Math.abs(df) < 1e-12) break; // جلوگیری از تقسیم بر صفر

    const newRate = rate - f / df;
    if (Math.abs(newRate - rate) <= tol) {
      return newRate;
    }
    rate = newRate;
  }

  return rate;
}

/**
 * انجین محاسبه برای یک پروژه
 * discountRate = نرخ تنزیل برای XNPV (مثلاً 0.15)
 */
export function computeProjectReturns(project, discountRate = 0.15) {
  const cashflows = project.cashflows || [];
  if (!cashflows || cashflows.length === 0) {
    return { xnpv: null, xirr: null };
  }

  const xnpv = computeXnpv(discountRate, cashflows);
  const xirr = computeXirr(cashflows, 0.1);

  return { xnpv, xirr };
}
