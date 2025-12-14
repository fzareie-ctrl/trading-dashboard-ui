import React, { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useDiscountEngine } from "../../modules/discount/discountEngine";
import {
  deriveMilestoneState,
  MILESTONES,
  MILESTONE_DOCS,
  MILESTONE_OWNER,
} from "../../modules/projects/projectSpec";
import { formatNumber, formatDate } from "../../utils/formatters";
import "./ProjectCard.css";

const NOT_DONE_LABEL = "نامشخص";

const isIsoDateString = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value);

const toMoney = (val, currency = "USD") =>
  val === null || val === undefined || Number.isNaN(val)
    ? "نامشخص"
    : `${formatNumber(val)} ${currency}`;

const formatPercent = (val) =>
  val === null || val === undefined || Number.isNaN(val)
    ? "نامشخص"
    : `${(Number(val) * 100).toFixed(2)}%`;

const parseDateSafe = (value) => {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const statusLabel = (status) => {
  if (status === "DELIVERED_SETTLED") return "تحویل و تسویه‌شده";
  if (status === "DELIVERED_UNSETTLED") return "تحویل‌شده (در انتظار تسویه)";
  if (status === "IN_PROGRESS") return "در حال اجرا";
  return status || "نامشخص";
};

export default function ProjectCard({ project, currency, isSelected, onToggleSelection }) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const { discountRate } = useDiscountEngine();
  if (!project) return null;

  const contract = project.contract || {};
  const financials = project.financials || {};
  const breakdown = contract.purchaseBreakdown || {};
  const cashflows = Array.isArray(project.cashflows) ? project.cashflows : [];
  const currencyFinal = contract.currency || currency || "USD";
  const milestoneState = useMemo(() => deriveMilestoneState(project), [project]);
  const milestoneRows = useMemo(() => {
    const doneSet = new Set(milestoneState.doneIds || []);
    const currentId = milestoneState.currentId;
    return MILESTONES.map((m) => {
      const status = doneSet.has(m.id)
        ? "done"
        : currentId === m.id
          ? "current"
          : "upcoming";
      return {
        ...m,
        status,
        docs: MILESTONE_DOCS[m.id] || [],
        owners: MILESTONE_OWNER[m.id] || [],
      };
    });
  }, [milestoneState.currentId, milestoneState.doneIds]);
  const milestoneProgress = milestoneState.progressPercent;
  const printMilestoneView = useMemo(() => {
    const firstNotDoneIdx = milestoneRows.findIndex((r) => r.status !== "done");
    let prefixWeight = 0;
    let rows = [];
    if (firstNotDoneIdx === -1) {
      const startAllDone = Math.max(0, milestoneRows.length - 3);
      prefixWeight = milestoneRows.slice(0, startAllDone).reduce((s, r) => s + r.weight, 0);
      if (prefixWeight > 0) {
        rows.push({
          id: "prefix-done",
          title: "مراحل قبلی",
          weight: prefixWeight,
          status: "done",
          isSummary: true,
        });
      }
      rows = [...rows, ...milestoneRows.slice(startAllDone)];
      return { rows, prefixWeight };
    }
    const start = Math.max(0, firstNotDoneIdx - 2);
    const end = firstNotDoneIdx + 1; // شامل خود مرحله انجام‌نشده
    prefixWeight = milestoneRows.slice(0, start).reduce((s, r) => s + r.weight, 0);
    rows = [];
    if (prefixWeight > 0) {
      rows.push({
        id: "prefix-done",
        title: "مراحل قبلی",
        weight: prefixWeight,
        status: "done",
        isSummary: true,
      });
    }
    rows = [...rows, ...milestoneRows.slice(start, end)];
    return { rows, prefixWeight };
  }, [milestoneRows]);

  const code = project.code || project.id || "-";
  const product = project.productGroup || project.equipmentType || "نامشخص";
  const customer = project.customer?.name || "نامشخص";
  const term = contract.term || "نامشخص";
  const origin = contract.origin || "نامشخص";

  const saleAmount = contract.salesAmount ?? 0;
  const purchaseAmount = contract.purchaseAmount ?? 0;
  const grossMargin = saleAmount - purchaseAmount;
  const receivables = financials.receivables ?? 0;
  const npvValue = financials.npv ?? financials.npvAllPayments ?? 0;
  const irrValue = financials.irr ?? null;
  const totalInflow = financials.totalInflow ?? 0;
  const totalOutflow = financials.totalOutflow ?? 0;
  const netCashFlow = financials.netCash ?? totalInflow - totalOutflow;

  const isDeliveredUnsettled = project.status === "DELIVERED_UNSETTLED";

  const rawActualDelivery = project.dates?.actualDelivery;
  const plannedDelivery = project.dates?.plannedDelivery;
  const deliverySource = rawActualDelivery || plannedDelivery || null;

  const { applicableDelay, delayDays, delayCost } = useMemo(() => {
    if (!isDeliveredUnsettled) return { applicableDelay: false, delayDays: null, delayCost: null };
    if (!deliverySource) return { applicableDelay: true, delayDays: null, delayCost: null };
    const deliveredAt = new Date(deliverySource);
    if (Number.isNaN(deliveredAt.getTime())) {
      return { applicableDelay: true, delayDays: null, delayCost: null };
    }
    const now = new Date();
    const diffDays = Math.max(0, Math.floor((now - deliveredAt) / (1000 * 60 * 60 * 24)));
    const cost =
      diffDays > 0 && receivables
        ? receivables * discountRate * (diffDays / 365)
        : diffDays > 0
          ? 0
          : 0;
    return { applicableDelay: true, delayDays: diffDays, delayCost: cost };
  }, [deliverySource, discountRate, isDeliveredUnsettled, receivables]);

  const earliestCashflowDate = useMemo(() => {
    if (!Array.isArray(cashflows)) return null;
    const parsed = cashflows
      .map((cf) => parseDateSafe(cf?.date))
      .filter(Boolean)
      .sort((a, b) => a.getTime() - b.getTime());
    return parsed.length ? parsed[0] : null;
  }, [cashflows]);

  const startDateValue =
    parseDateSafe(contract.startDate) ||
    parseDateSafe(project.startDate) ||
    parseDateSafe(project.dates?.start) ||
    earliestCashflowDate ||
    parseDateSafe(project.dates?.plannedDelivery) ||
    parseDateSafe(project.dates?.actualDelivery) ||
    null;

  const startDate = startDateValue ? formatDate(startDateValue) : "نامشخص";
  const isDelivered =
    project.status === "DELIVERED_SETTLED" || project.status === "DELIVERED_UNSETTLED";
  const hasDeliveryDate = isIsoDateString(deliverySource);
  const hasActualDeliveryDate = isIsoDateString(rawActualDelivery);
  const rawSettlement = project.dates?.settlement;
  const hasSettlementDate = isIsoDateString(rawSettlement);

  const deliveryDate =
    isDelivered && hasActualDeliveryDate
      ? formatDate(rawActualDelivery)
      : isDelivered
        ? NOT_DONE_LABEL
        : hasDeliveryDate
          ? `${formatDate(deliverySource)} (برنامه‌ای)`
          : "نامشخص";

  const settlementDate =
    isDelivered && project.status === "DELIVERED_SETTLED"
      ? hasSettlementDate
        ? formatDate(rawSettlement)
        : NOT_DONE_LABEL
      : isDelivered
        ? NOT_DONE_LABEL
        : null;

  const breakdownRows = [
    { label: "قیمت پایه", value: breakdown.base },
    { label: "حمل و نقل", value: breakdown.shipping },
    { label: "هزینه ابعاد/سایز", value: breakdown.sizeCost },
    { label: "گارانتی", value: breakdown.guarantee },
    { label: "کمیسیون", value: breakdown.commission },
    { label: "جمع قطعات", value: breakdown.sumParts ?? purchaseAmount },
    breakdown.reported !== undefined && { label: "ارزش اظهار شده", value: breakdown.reported },
  ].filter(Boolean);

  const delayBadgeClass =
    !applicableDelay || delayDays === null
      ? "delay-unknown"
      : delayDays <= 60
        ? "delay-ok"
        : delayDays <= 100
          ? "delay-warn"
          : "delay-bad";
  const delayLabel = !applicableDelay ? "مشمول نیست" : delayDays === null ? "نامشخص" : `${delayDays} روز`;
  const delayCostDisplay =
    !applicableDelay || delayCost === null ? "مشمول نیست" : toMoney(delayCost, currencyFinal);
  const showDelayCostRed = applicableDelay && delayCost !== null && delayCost > 0;

  const cashflowRows = useMemo(
    () =>
      cashflows.map((cf, idx) => ({
        key: cf.date ? `${cf.date}-${idx}` : idx,
        date: cf.date ? formatDate(cf.date) : "-",
        type: cf.type === "IN" ? "دریافت" : cf.type === "OUT" ? "پرداخت" : cf.type || "-",
        amount: cf.amount ?? 0,
        note: cf.note || "-",
      })),
    [cashflows],
  );

  const checkboxId = `proj-select-${code}`;

  return (
    <div className="project-card project-card--full print-card" dir="rtl">
      <header className="pc-header">
        <div className="pc-header-right">
          <img className="pc-logo" src="/logo.jpg" alt="لوگو" />
        </div>
        <div className="pc-header-center">
          <div className="pc-card-label">کارت پروژه</div>
          <div className="pc-card-code">{code}</div>
        </div>
        <div className="pc-header-left">
          <label className="pc-select no-print" htmlFor={checkboxId}>
            <input
              id={checkboxId}
              type="checkbox"
              aria-label="انتخاب کارت پروژه"
              checked={!!isSelected}
              onChange={(e) => {
                e.stopPropagation();
                if (onToggleSelection) onToggleSelection(project);
              }}
            />
            <span>انتخاب کارت</span>
          </label>
          <span className="pill pill-status">{statusLabel(project.status)}</span>
        </div>
      </header>

      <section className="pc-top-grid">
        <div className="pc-block">
          <div className="pc-block-title">۱. اطلاعات پروژه</div>
          <dl className="pc-datalist">
            <div className="pc-dl-row">
              <dt>مشتری</dt>
              <dd>{customer}</dd>
            </div>
            <div className="pc-dl-row">
              <dt>گروه محصول</dt>
              <dd>{product}</dd>
            </div>
            <div className="pc-dl-row">
              <dt>دوره قرارداد</dt>
              <dd>{term}</dd>
            </div>
            {contract.location && (
              <div className="pc-dl-row">
                <dt>محل اجرا</dt>
                <dd>{contract.location}</dd>
              </div>
            )}
            {!isDelivered && (
              <div className="pc-dl-row">
                <dt>مبدا/منشأ</dt>
                <dd>{origin}</dd>
              </div>
            )}
            <div className="pc-dl-row">
              <dt>تاریخ شروع</dt>
              <dd>{startDate}</dd>
            </div>
            <div className="pc-dl-row">
              <dt>تاریخ تحویل</dt>
              <dd>{deliveryDate}</dd>
            </div>
            {settlementDate && (
              <div className="pc-dl-row">
                <dt>تاریخ تسویه</dt>
                <dd>{settlementDate}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="pc-block">
          <div className="pc-block-title">۲. مالی</div>
          <dl className="pc-datalist">
            <div className="pc-dl-row">
              <dt>مبلغ فروش</dt>
              <dd>{toMoney(saleAmount, currencyFinal)}</dd>
            </div>
            <div
              className="pc-dl-row pc-dl-row-clickable"
              role="button"
              tabIndex={0}
              onClick={() => setShowBreakdown((v) => !v)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setShowBreakdown((v) => !v)}
            >
              <dt>مبلغ خرید</dt>
              <dd>{toMoney(purchaseAmount, currencyFinal)}</dd>
            </div>
            {showBreakdown && breakdownRows.length > 0 && (
              <div className="pc-breakdown pc-breakdown-compact">
                {breakdownRows.map((item) => (
                  <div key={item.label}>
                    {item.label}: {toMoney(item.value, currencyFinal)}
                  </div>
                ))}
              </div>
            )}
            <div className="pc-dl-row">
              <dt>حاشیه سود ناخالص</dt>
              <dd>{toMoney(grossMargin, currencyFinal)}</dd>
            </div>
            <div className="pc-dl-row">
              <dt>مانده مطالبات</dt>
              <dd>{toMoney(receivables, currencyFinal)}</dd>
            </div>
            <div className="pc-dl-row">
              <dt>تاخیر پرداخت</dt>
              <dd>
                <span className={`delay-badge ${delayBadgeClass}`}>{delayLabel}</span>
              </dd>
            </div>
            <div className="pc-dl-row">
              <dt>هزینه تاخیر @{(discountRate * 100).toFixed(1)}% سالانه</dt>
              <dd className={showDelayCostRed ? "delay-cost-red" : undefined}>{delayCostDisplay}</dd>
            </div>
          </dl>
        </div>

        <div className="pc-block">
          <div className="pc-block-title">۳. جریان‌های نقدی</div>
          <dl className="pc-datalist">
            <div className="pc-dl-row">
              <dt>جمع ورودی‌ها</dt>
              <dd>{toMoney(totalInflow, currencyFinal)}</dd>
            </div>
            <div className="pc-dl-row">
              <dt>جمع خروجی‌ها</dt>
              <dd>{toMoney(totalOutflow, currencyFinal)}</dd>
            </div>
            <div className="pc-dl-row">
              <dt>خالص جریان نقد</dt>
              <dd>{toMoney(netCashFlow, currencyFinal)}</dd>
            </div>
            <div className="pc-dl-row">
              <dt>XNPV</dt>
              <dd>{toMoney(npvValue, currencyFinal)}</dd>
            </div>
            <div className="pc-dl-row">
              <dt>XIRR</dt>
              <dd>{formatPercent(irrValue)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="pc-bottom-single">
        <div className="pc-block pc-block-table">
          <div className="pc-stages-header">
            <div className="pc-stages-title">۴. مراحل و پیشرفت</div>
            <div className="pc-stages-summary">
              {milestoneProgress !== null && milestoneProgress !== undefined
                ? `پیشرفت ${milestoneProgress}%`
                : "پیشرفت ثبت نشده"}
            </div>
          </div>
          <div className="pc-stage-list pc-screen-only" aria-label="مراحل پروژه">
            {milestoneRows.map((row) => {
              const fillClass =
                row.status === "done"
                  ? "done"
                  : row.status === "current"
                    ? "current"
                    : "upcoming";
              const rowClassName =
                row.status === "done"
                  ? "milestone-row-done"
                  : row.status === "current"
                    ? "milestone-row-current"
                    : "";
              const statusText =
                row.status === "done"
                  ? "انجام شده"
                  : row.status === "current"
                    ? "در حال انجام"
                    : "در انتظار";
              const fillWidth = fillClass === "done" ? 100 : fillClass === "current" ? 60 : 18;
              return (
                <div key={row.id} className={`pc-stage-card ${rowClassName} status-${fillClass}`}>
                  <div className="pc-stage-card-top">
                    <div className="pc-stage-title">{row.title}</div>
                    <div className={`pc-stage-status pc-stage-pill status-${fillClass}`}>{statusText}</div>
                    <div className="pc-stage-pill">{row.weight}%</div>
                  </div>
                  <div className="pc-stage-bar">
                    <div className={`pc-stage-fill ${fillClass}`} style={{ width: `${fillWidth}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pc-stage-list pc-print-only" aria-label="مراحل پروژه (چاپ)">
            {printMilestoneView.rows.map((row) => {
              const fillClass =
                row.status === "done"
                  ? "done"
                  : row.status === "current"
                    ? "current"
                    : "upcoming";
              const statusText =
                row.status === "done"
                  ? "انجام شده"
                  : row.status === "current"
                    ? "در حال انجام"
                    : "در انتظار";
              const fillWidth = fillClass === "done" ? 100 : fillClass === "current" ? 60 : 18;
              return (
                <div key={`print-${row.id}`} className={`pc-stage-card status-${fillClass}`}>
                  <div className="pc-stage-card-top">
                    <div className="pc-stage-title">{row.title}</div>
                    <div className={`pc-stage-status pc-stage-pill status-${fillClass}`}>{statusText}</div>
                    <div className="pc-stage-pill">{row.weight}%</div>
                  </div>
                  <div className="pc-stage-bar">
                    <div className={`pc-stage-fill ${fillClass}`} style={{ width: `${fillWidth}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pc-bottom-single">
        <div className="pc-block pc-block-table pc-cashflow-block">
          <div className="pc-block-title">۵. جزئیات جریان‌های نقدی</div>
          <table className="pc-table pc-cashflows" aria-label="جریان‌های نقدی پروژه">
            <thead>
              <tr>
                <th>تاریخ</th>
                <th>نوع</th>
                <th>مبلغ</th>
                <th>شرح</th>
              </tr>
            </thead>
            <tbody>
              {cashflowRows.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: "10px" }}>
                    جریان نقدی ثبت نشده است.
                  </td>
                </tr>
              ) : (
                cashflowRows.map((cf) => (
                  <tr key={cf.key}>
                    <td>{cf.date}</td>
                    <td>{cf.type}</td>
                    <td className="number-cell">{toMoney(Math.abs(cf.amount), currencyFinal)}</td>
                    <td>{cf.note}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

ProjectCard.propTypes = {
  project: PropTypes.object,
  currency: PropTypes.string,
  isSelected: PropTypes.bool,
  onToggleSelection: PropTypes.func,
};

ProjectCard.defaultProps = {
  project: null,
  currency: undefined,
  isSelected: false,
  onToggleSelection: null,
};
