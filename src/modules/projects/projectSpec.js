// src/modules/projects/projectSpec.js

export const MILESTONES = [
  { id: 1, title: "امضای قرارداد با مشتری", weight: 5 },
  { id: 2, title: "دریافت پیش‌پرداخت از مشتری", weight: 10 },
  { id: 3, title: "پرداخت پیش‌پرداخت به سازنده / تأمین‌کننده", weight: 10 },
  { id: 4, title: "تکمیل ساخت کالا / تأیید بازرسی فنی", weight: 25 },
  { id: 5, title: "ارسال کالا از کارخانه یا بندر مبدأ", weight: 15 },
  { id: 6, title: "حمل بین‌المللی در مسیر", weight: 10 },
  { id: 7, title: "رسیدن کالا به گمرک ایران", weight: 10 },
  { id: 8, title: "تحویل کالا به مشتری (داخلی یا خارجی)", weight: 10 },
  { id: 9, title: "تسویه نهایی با مشتری", weight: 5 },
];

export const MILESTONE_DOCS = {
  1: ["نسخه امضا‌شده قرارداد", "تأیید مدیریت بازرگانی"],
  2: ["فیش واریز بانکی مشتری", "تأیید مالی"],
  3: ["حواله ارزی یا فیش پرداختی معتبر"],
  4: ["گزارش بازرسی", "گواهی سازنده یا تأییدیه فنی"],
  5: ["بارنامه (B/L یا CMR)", "اعلام حمل از کارگزار"],
  6: ["گزارش وضعیت حمل / ترانزیت"],
  7: ["قبض انبار", "اظهارنامه گمرکی"],
  8: ["صورتجلسه تحویل امضا‌شده"],
  9: ["رسید پرداخت نهایی مشتری", "تأیید حسابداری"],
};

export const MILESTONE_OWNER = {
  1: ["بازرگانی", "مالی"],
  2: ["بازرگانی", "مالی", "مدیر مالی"],
  3: ["بازرگانی", "مالی", "مدیر مالی"],
  4: ["بازرگانی", "مالی", "مدیر مالی"],
  5: ["بازرگانی", "مالی"],
  6: ["بازرگانی"],
  7: ["بازرگانی"],
  8: ["بازرگانی", "مالی"],
  9: ["مالی", "مدیر مالی"],
};

// درصد پیشرفت تجمعی = جمع وزن مراحل Done
export function computeProgressPercent(doneMilestoneIds = []) {
  const done = new Set(doneMilestoneIds);
  let sum = 0;
  for (const m of MILESTONES) {
    if (done.has(m.id)) sum += m.weight;
  }
  return sum; // 0..100
}

const DONE_STATUSES = new Set(["DONE", "COMPLETED", "FINISHED", "مُنجَز"]);
const IN_PROGRESS_STATUSES = new Set(["IN_PROGRESS", "CURRENT", "ACTIVE", "درحال انجام"]);

function coerceMilestoneId(value) {
  if (typeof value === "number") return value;
  const maybe = Number(value);
  return Number.isFinite(maybe) ? maybe : null;
}

export function deriveMilestoneState(project = {}) {
  const status = project?.status || null;
  const rawMilestones =
    (Array.isArray(project?.milestones) && project.milestones.length > 0
      ? project.milestones
      : Array.isArray(project?.milestoneIds)
        ? project.milestoneIds
        : []) || [];

  const doneIds = [];
  const inProgressIds = [];

  rawMilestones.forEach((item) => {
    if (item === null || item === undefined) return;
    if (typeof item === "number") {
      doneIds.push(item);
      return;
    }
    const id = coerceMilestoneId(item.id ?? item);
    if (id === null) return;

    const statusText = typeof item.status === "string" ? item.status.toUpperCase() : "";
    const isDone =
      item.done === true ||
      item.completed === true ||
      DONE_STATUSES.has(statusText);
    const isInProgress =
      item.inProgress === true ||
      item.active === true ||
      IN_PROGRESS_STATUSES.has(statusText);

    if (isDone) doneIds.push(id);
    else if (isInProgress) inProgressIds.push(id);
  });

  // If no explicit milestones exist, infer a reasonable default from project status
  if (doneIds.length === 0) {
    if (status === "DELIVERED_SETTLED") {
      doneIds.push(...MILESTONES.map((m) => m.id));
    } else if (status === "DELIVERED_UNSETTLED") {
      doneIds.push(...MILESTONES.filter((m) => m.id !== 9).map((m) => m.id));
    }
  }

  const uniqueDoneIds = Array.from(new Set(doneIds));
  const computedProgress = computeProgressPercent(uniqueDoneIds);
  const progressFromProject =
    project.progressPercent ?? project.progress ?? null;

  const progressPercent =
    uniqueDoneIds.length > 0
      ? computedProgress
      : progressFromProject ?? computedProgress;

  const doneSet = new Set(uniqueDoneIds);
  const currentId =
    (inProgressIds.length > 0 && inProgressIds[0]) ||
    MILESTONES.find((m) => !doneSet.has(m.id))?.id ||
    null;

  return {
    doneIds: uniqueDoneIds,
    inProgressIds: Array.from(new Set(inProgressIds)),
    currentId,
    progressPercent,
  };
}
