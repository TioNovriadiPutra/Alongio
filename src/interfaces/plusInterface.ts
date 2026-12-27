import { colors } from "@src/styles/colors";

export type PlusPlanPeriod = "yearly" | "monthly";

export type PlusCurrencyCode = "USD" | "IDR";

export type PlusSubscriptionStatus = "active" | "trial" | "expired" | "canceled";

export type PlusSubscriptionSource = "sandbox" | "app_store" | "play_store";

export type PlusSubscription = {
  status: PlusSubscriptionStatus;
  plan: PlusPlanPeriod;
  currency: PlusCurrencyCode;
  ownerUid: string;
  startedAtMs: number;
  renewsAtMs: number;
  storeChannel: string;
  source: PlusSubscriptionSource;
};

export const FREE_SPARK_LIST_CAP = 10;
export const PLUS_SPARK_MAGIC_LIMIT = 40;

export const parsePlusSubscription = (
  raw: unknown,
): PlusSubscription | null => {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const status = obj.status;
  if (
    status !== "active" &&
    status !== "trial" &&
    status !== "expired" &&
    status !== "canceled"
  ) {
    return null;
  }
  const plan: PlusPlanPeriod = obj.plan === "monthly" ? "monthly" : "yearly";
  const currency: PlusCurrencyCode = obj.currency === "IDR" ? "IDR" : "USD";
  const source: PlusSubscriptionSource =
    obj.source === "app_store" || obj.source === "play_store"
      ? obj.source
      : "sandbox";

  return {
    status,
    plan,
    currency,
    ownerUid: typeof obj.ownerUid === "string" ? obj.ownerUid : "",
    startedAtMs:
      typeof obj.startedAtMs === "number" && Number.isFinite(obj.startedAtMs)
        ? obj.startedAtMs
        : 0,
    renewsAtMs:
      typeof obj.renewsAtMs === "number" && Number.isFinite(obj.renewsAtMs)
        ? obj.renewsAtMs
        : 0,
    storeChannel:
      typeof obj.storeChannel === "string" && obj.storeChannel.trim()
        ? obj.storeChannel.trim()
        : "Store Sandbox",
    source,
  };
};

export const isSubscriptionActive = (
  subscription: PlusSubscription | null | undefined,
  nowMs = Date.now(),
): boolean => {
  if (!subscription) return false;
  if (subscription.status !== "active" && subscription.status !== "trial") {
    return false;
  }
  if (subscription.renewsAtMs > 0 && subscription.renewsAtMs <= nowMs) {
    return false;
  }
  return true;
};

export const formatPlusDate = (timestampMs: number): string => {
  if (!timestampMs || !Number.isFinite(timestampMs)) return "—";
  try {
    return new Date(timestampMs).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

export type PlusCurrencyOffer = {
  currency: PlusCurrencyCode;
  storeRegionLabel: string;
  yearlyBadge: string;
  yearlySubtitle: string;
  yearlyPrice: string;
  yearlyUnit: string;
  yearlyRenewalSummary: string;
  yearlyManageSub: string;
  yearlyCompactRate: string;
  monthlySubtitle: string;
  monthlyPrice: string;
  monthlyUnit: string;
  monthlyRenewalSummary: string;
  monthlyManageSub: string;
  monthlyCompactRate: string;
  paymentChannelLabel: string;
};

export const PLUS_OFFERS: Record<PlusCurrencyCode, PlusCurrencyOffer> = {
  USD: {
    currency: "USD",
    storeRegionLabel: "Local currency at checkout",
    yearlyBadge: "SAVE 44%",
    yearlySubtitle: "7-day free trial · Just $1.67/mo",
    yearlyPrice: "$19.99",
    yearlyUnit: "per year",
    yearlyRenewalSummary: "$19.99/yr",
    yearlyManageSub: "$19.99 / year",
    yearlyCompactRate: "Yearly ($19.99/yr)",
    monthlySubtitle: "Flexible · Cancel anytime",
    monthlyPrice: "$2.99",
    monthlyUnit: "per month",
    monthlyRenewalSummary: "$2.99/mo",
    monthlyManageSub: "$2.99 / month",
    monthlyCompactRate: "Monthly ($2.99/mo)",
    paymentChannelLabel: "App Store or Google Play",
  },
  IDR: {
    currency: "IDR",
    storeRegionLabel: "Indonesia Store · IDR",
    yearlyBadge: "SAVE 50%",
    yearlySubtitle: "7-day free trial · ~Rp 7.417/bln",
    yearlyPrice: "Rp 89.000",
    yearlyUnit: "per tahun",
    yearlyRenewalSummary: "Rp 89.000/tahun",
    yearlyManageSub: "Rp 89.000 / tahun",
    yearlyCompactRate: "Yearly (Rp 89.000/yr)",
    monthlySubtitle: "Flexible · Cancel anytime",
    monthlyPrice: "Rp 15.000",
    monthlyUnit: "per bulan",
    monthlyRenewalSummary: "Rp 15.000/bulan",
    monthlyManageSub: "Rp 15.000 / bulan",
    monthlyCompactRate: "Monthly (Rp 15.000/mo)",
    paymentChannelLabel: "Google Play or App Store",
  },
};

export const PLUS_INCLUDED_PERKS = [
  {
    key: "magic",
    wellColor: colors["yellow"],
    title: "40 Spark Magic AI / month",
    subtitle: "Date ideas, me-time plans & custom questions",
  },
  {
    key: "decks",
    wellColor: colors["green"],
    title: "All 7 themed card decks",
    subtitle: "Pillow Talk, Deep Talk, Future & more",
  },
  {
    key: "wrapped",
    wellColor: colors["pink"],
    title: "AI Micro-Reflections & Wrapped",
    subtitle: "Warm daily insights & monthly story recaps",
  },
  {
    key: "archive",
    wellColor: colors["lavender"],
    title: "Unlimited Spark List & Archive",
    subtitle: "No 10-item cap, search every past spark",
  },
] as const;

export const PLUS_SPARK_STAR_PATH =
  "M12 0 C12 7.5 16.5 12 24 12 C16.5 12 12 16.5 12 24 C12 16.5 7.5 12 0 12 C7.5 12 12 7.5 12 0 Z";

// shortcut: replaced by localized StoreKit / Play Billing offerings during IAP integration
export const detectPlusCurrency = (): PlusCurrencyCode => {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions();
    const locale = (resolved.locale ?? "").toLowerCase();
    const tz = (resolved.timeZone ?? "").toLowerCase();
    if (
      locale.startsWith("id") ||
      locale.endsWith("-id") ||
      tz === "asia/jakarta" ||
      tz === "asia/makassar" ||
      tz === "asia/jayapura"
    ) {
      return "IDR";
    }
  } catch {
    // Fallback to USD when Intl metadata is unavailable.
  }
  return "USD";
};
