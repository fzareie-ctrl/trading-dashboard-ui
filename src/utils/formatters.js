import { deriveMilestoneState } from "../modules/projects/projectSpec";

export const formatNumber = (n) =>
  n === null || n === undefined
    ? "-"
    : n.toLocaleString("en-US", { maximumFractionDigits: 0 });

export const formatFloat = (n) =>
  n === null || n === undefined
    ? "-"
    : n.toLocaleString("en-US", { maximumFractionDigits: 2 });

// Accept Date or ISO string; return YYYY-MM-DD or "-"
export const formatDate = (d) => {
  if (!d) return "-";
  if (d instanceof Date) {
    if (Number.isNaN(d.getTime())) return "-";
    return d.toISOString().slice(0, 10);
  }
  const str = String(d);
  return str ? str.slice(0, 10) : "-";
};

const mojibakeMap = {
  // "پیش دریافت از مشتری (انجام نشده)" coming from Excel in garbled Windows-1256 form
  "ب?گ?ب?ب?گ? ب?ب?ب?ب? ب?گ?گ?": "پیش دریافت از مشتری (انجام نشده)",
  // older mojibake variant
  "??¨? ¨ת¨??¨?©?¨‎ ¨?¨? ©?¨?¨‎¨?? (¨?©?¨?¨?©? ©?¨?¨ת©?)":
    "پیش دریافت از مشتری (انجام نشده)",
};

export const normalizeGarble = (text = "") => {
  const raw = String(text || "");
  return mojibakeMap[raw] || raw;
};

export const noteIsPending = (note = "") => {
  // Normalize common garbled variants then check for any "not done"/"pending" markers
  const normalized = normalizeGarble(note || "");
  const n = normalized.toLowerCase();
  const patterns = [
    /انجام\s*نشده/,
    /ب.?گ.?ب.?ب.?گ.? .?گ.?ب.?ب.?گ.?/, // garbled "(انجام نشده)" with Arabic letters
    /А.?Б.?А.?А.?Б.? .?Б.?А.?А.?Б.?/, // garbled "(انجام نشده)" with Cyrillic letters
    /not\s+done/i,
    /pending/i,
  ];
  return patterns.some((re) => re.test(n));
};

export const getProgressPercent = (project) => {
  const { progressPercent } = deriveMilestoneState(project || {});
  return progressPercent ?? null;
};
