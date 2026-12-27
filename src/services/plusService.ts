import { Platform } from "react-native";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from "@react-native-firebase/firestore";
import {
  BillingInvoiceItem,
  BillingInvoiceStatus,
} from "@src/interfaces/billingInterface";
import {
  PlusCurrencyCode,
  PlusPlanPeriod,
  PlusSubscription,
} from "@src/interfaces/plusInterface";
import { ResType } from "@src/interfaces/responseInterface";
import { colors } from "@src/styles/colors";
import { firebaseAuth, firebaseDb } from "@src/utils/firebase";
import { errorResponse, successResponse } from "@src/utils/serviceHelper";

const UTIL_TIMEOUT_MS = 15_000;

export type ActivatePlusInput = {
  plan: PlusPlanPeriod;
  currency: PlusCurrencyCode;
};

const userInvoicesCollection = (uid: string) =>
  collection(firebaseDb, "profiles", uid, "billingInvoices");

const getUtilBaseUrl = (): string => {
  const baseUrl = process.env.EXPO_PUBLIC_UTIL_SERVICE_URL?.trim().replace(
    /\/+$/,
    "",
  );
  if (!baseUrl) {
    throw errorResponse(
      new Error("UTIL_SERVICE_URL_MISSING"),
      "Subscription service is not configured yet.",
    );
  }
  return baseUrl;
};

async function callPlusEndpoint<T>(
  path: string,
  body?: Record<string, unknown>,
): Promise<ResType<T>> {
  const user = firebaseAuth.currentUser;
  if (!user) throw { status: 401 };

  const baseUrl = getUtilBaseUrl();
  const idToken = await user.getIdToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UTIL_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/plus${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body ?? {}),
      signal: controller.signal,
    });

    const json = (await response.json().catch(() => null)) as
      | ResType<T>
      | null;

    if (!response.ok || !json?.success) {
      throw errorResponse(
        { status: response.status },
        json?.message || "Couldn't complete subscription request.",
      );
    }

    return successResponse(json.message, json.data ?? undefined);
  } finally {
    clearTimeout(timer);
  }
}

const mapInvoiceDoc = (
  id: string,
  data: Record<string, unknown>,
): BillingInvoiceItem | null => {
  const invoiceNumber =
    typeof data.invoiceNumber === "string" && data.invoiceNumber.trim()
      ? data.invoiceNumber.trim()
      : null;
  if (!invoiceNumber) return null;

  const status: BillingInvoiceStatus =
    data.status === "trial" ? "trial" : "paid";
  const currency: PlusCurrencyCode = data.currency === "IDR" ? "IDR" : "USD";
  const planTitle =
    typeof data.planTitle === "string" ? data.planTitle : "Alongio Plus";
  const issueDate = typeof data.issueDate === "string" ? data.issueDate : "—";
  const billingPeriod =
    typeof data.billingPeriod === "string" ? data.billingPeriod : "—";
  const periodParts = billingPeriod.split(" – ");
  const billingPeriodLines: readonly [string, string] =
    periodParts.length === 2
      ? [`${periodParts[0]} –`, periodParts[1]]
      : [billingPeriod, ""];

  const wellColor =
    status === "trial"
      ? colors["lavender"]
      : planTitle.toLowerCase().includes("monthly")
        ? colors["yellow"]
        : colors["green"];

  return {
    id,
    invoiceNumber,
    planTitle,
    shortPlanLabel:
      typeof data.shortPlanLabel === "string" ? data.shortPlanLabel : planTitle,
    pdfPlanHeading:
      typeof data.pdfPlanHeading === "string" ? data.pdfPlanHeading : planTitle,
    issueDate,
    billingPeriod,
    billingPeriodLines,
    storeChannel:
      typeof data.storeChannel === "string"
        ? data.storeChannel
        : "Store Sandbox",
    storeOrderId:
      typeof data.storeOrderId === "string" ? data.storeOrderId : "—",
    amount: typeof data.amount === "string" ? data.amount : "$0.00",
    currency,
    totalWithCurrency:
      typeof data.totalWithCurrency === "string"
        ? data.totalWithCurrency
        : "$0.00 USD",
    status,
    wellColor,
    description:
      typeof data.description === "string"
        ? data.description
        : "One Plan for Two: 40 Spark Magic AI/mo, all 7 themed card decks, AI Micro-Reflections, Monthly Wrapped & unlimited Spark List/Archive.",
  };
};

// shortcut: replaced by RevenueCat purchase + server webhook once Play Console / App Store Connect are configured
export async function activateSandboxPlus(
  input: ActivatePlusInput,
): Promise<ResType<{ subscription: PlusSubscription; invoiceId: string }>> {
  try {
    const res = await callPlusEndpoint<{
      subscription: PlusSubscription;
      invoiceId: string;
    }>("/sandbox/activate", {
      plan: input.plan,
      currency: input.currency,
      platform: Platform.OS,
    });

    if (__DEV__) {
      console.log("[plusService] activateSandboxPlus ok:", {
        plan: input.plan,
        currency: input.currency,
      });
    }

    return res;
  } catch (error) {
    if (__DEV__) {
      console.error("[plusService] activateSandboxPlus error:", error);
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "success" in error &&
      (error as ResType).success === false
    ) {
      throw error;
    }
    throw errorResponse(
      error,
      "Couldn't activate Alongio Plus right now. Please try again.",
    );
  }
}

export async function cancelSandboxPlus(): Promise<ResType> {
  try {
    const res = await callPlusEndpoint("/sandbox/cancel");
    if (__DEV__) {
      console.log("[plusService] cancelSandboxPlus ok");
    }
    return res;
  } catch (error) {
    if (__DEV__) {
      console.error("[plusService] cancelSandboxPlus error:", error);
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "success" in error &&
      (error as ResType).success === false
    ) {
      throw error;
    }
    throw errorResponse(
      error,
      "Couldn't cancel subscription right now. Please try again.",
    );
  }
}

export async function syncCouplePlusEntitlement(): Promise<boolean> {
  try {
    await callPlusEndpoint("/sync-couple");
    return true;
  } catch (error) {
    if (__DEV__) {
      console.error("[plusService] syncCouplePlusEntitlement error:", error);
    }
    return false;
  }
}

export async function restorePlusEntitlement(): Promise<
  ResType<{ isPlus: boolean }>
> {
  try {
    return await callPlusEndpoint<{ isPlus: boolean }>("/restore");
  } catch (error) {
    if (__DEV__) {
      console.error("[plusService] restorePlusEntitlement error:", error);
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "success" in error &&
      (error as ResType).success === false
    ) {
      throw error;
    }
    throw errorResponse(
      error,
      "Couldn't check your subscription right now. Please try again.",
    );
  }
}

export async function getBillingInvoices(): Promise<BillingInvoiceItem[]> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) return [];

    const snap = await getDocs(
      query(
        userInvoicesCollection(user.uid),
        orderBy("createdAtMs", "desc"),
        limit(30),
      ),
    );

    const items: BillingInvoiceItem[] = [];
    snap.docs.forEach((docSnap) => {
      const mapped = mapInvoiceDoc(
        docSnap.id,
        (docSnap.data() ?? {}) as Record<string, unknown>,
      );
      if (mapped) items.push(mapped);
    });

    if (__DEV__) {
      console.log("[plusService] getBillingInvoices ok:", {
        count: items.length,
      });
    }

    return items;
  } catch (error) {
    if (__DEV__) {
      console.error("[plusService] getBillingInvoices error:", error);
    }
    throw new Error("Couldn't load billing invoices. Pull to refresh.");
  }
}
