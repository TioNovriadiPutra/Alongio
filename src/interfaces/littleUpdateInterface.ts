import type { VisibilityOptionValue } from "@src/components/shared/VisibilityPickerSheet";

export type LittleUpdateCategory =
  | "task"
  | "routine"
  | "diary"
  | "spark"
  | "partner"
  | "security"
  | "growth";

export type LittleUpdateFallbackReason =
  | "deleted"
  | "inaccessible"
  | "unshared";

export type LittleUpdateStateVariant =
  | "empty"
  | "error"
  | "permission-denied"
  | "device-disabled"
  | LittleUpdateFallbackReason;

export type LittleUpdateTargetKind =
  | "task"
  | "routine"
  | "diary"
  | "dailySpark"
  | "sparkList"
  | "coupleSpace"
  | "account"
  | "togetherGrowth";

export type LittleUpdateItem = {
  id: string;
  category: LittleUpdateCategory;
  title: string;
  body: string;
  timeLabel: string;
  sectionTitle: string;
  isRead: boolean;
  targetKind: LittleUpdateTargetKind;
  targetId: string | null;
  targetVisibility: VisibilityOptionValue | null;
  targetCoupleId: string | null;
  actorUid: string;
  coupleId: string | null;
  openActionLabel: string;
  createdAt: number;
};

export type LittleUpdateSection = {
  title: string;
  items: LittleUpdateItem[];
};

const VALID_CATEGORIES: readonly LittleUpdateCategory[] = [
  "task",
  "routine",
  "diary",
  "spark",
  "partner",
  "security",
  "growth",
];

const VALID_TARGET_KINDS: readonly LittleUpdateTargetKind[] = [
  "task",
  "routine",
  "diary",
  "dailySpark",
  "sparkList",
  "coupleSpace",
  "account",
  "togetherGrowth",
];

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const isValidLittleUpdateCategory = (
  value: unknown,
): value is LittleUpdateCategory =>
  typeof value === "string" &&
  VALID_CATEGORIES.includes(value as LittleUpdateCategory);

export const isValidLittleUpdateTargetKind = (
  value: unknown,
): value is LittleUpdateTargetKind =>
  typeof value === "string" &&
  VALID_TARGET_KINDS.includes(value as LittleUpdateTargetKind);

export const getOpenActionLabel = (
  targetKind: LittleUpdateTargetKind,
): string => {
  switch (targetKind) {
    case "task":
      return "Open task";
    case "routine":
      return "Open routine";
    case "diary":
      return "Open diary";
    case "dailySpark":
    case "sparkList":
      return "Open spark";
    case "coupleSpace":
      return "Open space";
    case "account":
      return "Open settings";
    case "togetherGrowth":
      return "Open growth";
  }
};

export const formatRelativeUpdateTime = (
  timestampMs: number,
  nowMs = Date.now(),
): string => {
  if (!timestampMs || !Number.isFinite(timestampMs)) return "Just now";
  const diffMs = Math.max(0, nowMs - timestampMs);
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin} min ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;

  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 7) return `${diffDays} days ago`;

  const diffWeeks = Math.floor(diffDays / 7);
  return `${diffWeeks} wk ago`;
};

const startOfLocalDayMs = (timestampMs: number): number => {
  const date = new Date(timestampMs);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
};

export const getUpdateSectionTitle = (
  timestampMs: number,
  category: LittleUpdateCategory,
  nowMs = Date.now(),
): string => {
  if (!timestampMs || !Number.isFinite(timestampMs)) return "Today";

  const dayDiff = Math.round(
    (startOfLocalDayMs(nowMs) - startOfLocalDayMs(timestampMs)) / 86_400_000,
  );

  if (dayDiff <= 0) return "Today";
  if (dayDiff === 1) return "Yesterday";
  if (dayDiff === 2) {
    return WEEKDAY_NAMES[new Date(timestampMs).getDay()] ?? "Earlier this week";
  }
  if (dayDiff <= 6) return "Earlier this week";

  if (category === "growth") {
    const monthName = MONTH_NAMES[new Date(timestampMs).getMonth()];
    if (monthName) return `${monthName} milestones`;
  }

  return "Earlier updates";
};

export const groupLittleUpdatesBySection = (
  items: LittleUpdateItem[],
): LittleUpdateSection[] => {
  const sections: LittleUpdateSection[] = [];
  const byTitle = new Map<string, LittleUpdateSection>();

  for (const item of items) {
    let section = byTitle.get(item.sectionTitle);
    if (!section) {
      section = { title: item.sectionTitle, items: [] };
      byTitle.set(item.sectionTitle, section);
      sections.push(section);
    }
    section.items.push(item);
  }

  return sections;
};
