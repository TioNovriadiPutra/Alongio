import { Response } from "express";
import { FieldValue } from "firebase-admin/firestore";
import { env } from "../config/env";
import { adminDb } from "../config/firebase";
import { AuthenticatedRequest } from "../middlewares/verifyFirebaseToken";

type PlusPlanPeriod = "yearly" | "monthly";
type PlusCurrencyCode = "USD" | "IDR";

interface ActivateSandboxBody {
  plan?: unknown;
  currency?: unknown;
  platform?: unknown;
}

interface PlusSubscriptionRecord {
  status: "active" | "trial" | "expired" | "canceled";
  plan: PlusPlanPeriod;
  currency: PlusCurrencyCode;
  ownerUid: string;
  startedAtMs: number;
  renewsAtMs: number;
  storeChannel: string;
  source: "sandbox" | "app_store" | "play_store";
}

const DAY_MS = 24 * 60 * 60 * 1000;

const MONTHLY_PRICE: Record<PlusCurrencyCode, string> = {
  USD: "$2.99",
  IDR: "Rp 15.000",
};

const formatDateLabel = (ms: number): string =>
  new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

const buildInvoiceNumber = (now: Date): string => {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const suffix = String(now.getTime()).slice(-3);
  return `INV-${y}-${m}${d}${suffix}`;
};

const buildOrderId = (now: Date): string => {
  const tail = String(now.getTime()).slice(-8);
  return `SBX.${tail.slice(0, 4)}-${tail.slice(4)}`;
};

const isRecordActive = (
  raw: Record<string, unknown> | undefined,
  nowMs = Date.now(),
): boolean => {
  if (!raw || raw.isPlus !== true) return false;
  const sub =
    raw.plusSubscription && typeof raw.plusSubscription === "object"
      ? (raw.plusSubscription as Record<string, unknown>)
      : null;
  if (!sub) return true;
  if (sub.status !== "active" && sub.status !== "trial") return false;
  if (typeof sub.renewsAtMs === "number" && sub.renewsAtMs > 0 && sub.renewsAtMs <= nowMs) {
    return false;
  }
  return true;
};

async function findActiveCoupleIdForUser(uid: string): Promise<string | null> {
  const profileSnap = await adminDb.collection("profiles").doc(uid).get();
  const coupleId =
    typeof profileSnap.data()?.coupleId === "string"
      ? profileSnap.data()?.coupleId.trim()
      : "";
  if (!coupleId) return null;

  const coupleSnap = await adminDb.collection("couples").doc(coupleId).get();
  if (!coupleSnap.exists) return null;
  const data = coupleSnap.data();
  const members = Array.isArray(data?.memberUids) ? data.memberUids : [];
  if (data?.status !== "active" || !members.includes(uid)) return null;
  return coupleId;
}

export async function activateSandboxPlus(
  req: AuthenticatedRequest,
  res: Response,
) {
  const uid = req.user?.uid;
  if (!uid) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access!",
      data: {},
    });
  }

  if (!env.plus.sandboxEnabled) {
    return res.status(403).json({
      success: false,
      message: "Sandbox subscriptions are disabled.",
      data: {},
    });
  }

  try {
    const body = (req.body ?? {}) as ActivateSandboxBody;
    const plan: PlusPlanPeriod = body.plan === "monthly" ? "monthly" : "yearly";
    const currency: PlusCurrencyCode = body.currency === "IDR" ? "IDR" : "USD";
    const storeChannel =
      body.platform === "ios"
        ? "Apple App Store (Sandbox)"
        : "Google Play (Sandbox)";

    const now = new Date();
    const nowMs = now.getTime();
    const isYearly = plan === "yearly";
    const renewsAtMs = nowMs + (isYearly ? 7 * DAY_MS : 30 * DAY_MS);

    const subscription: PlusSubscriptionRecord = {
      status: isYearly ? "trial" : "active",
      plan,
      currency,
      ownerUid: uid,
      startedAtMs: nowMs,
      renewsAtMs,
      storeChannel,
      source: "sandbox",
    };

    const activeCoupleId = await findActiveCoupleIdForUser(uid);

    // Prevent double-billing when partner already covers this couple space.
    if (activeCoupleId) {
      const coupleSnap = await adminDb
        .collection("couples")
        .doc(activeCoupleId)
        .get();
      const coupleData = coupleSnap.data();
      if (isRecordActive(coupleData)) {
        const coupleSub = coupleData?.plusSubscription as
          | Record<string, unknown>
          | undefined;
        const ownerUid =
          typeof coupleSub?.ownerUid === "string" ? coupleSub.ownerUid : "";
        if (ownerUid && ownerUid !== uid) {
          return res.status(409).json({
            success: false,
            message:
              "Your couple space already has an active Alongio Plus plan shared by your partner.",
            data: {},
          });
        }
      }
    }

    const profileRef = adminDb.collection("profiles").doc(uid);
    const existingProfileSnap = await profileRef.get();
    const existingProfileData = existingProfileSnap.data();
    if (isRecordActive(existingProfileData)) {
      const existingSub = existingProfileData?.plusSubscription as
        | Record<string, unknown>
        | undefined;
      if (existingSub?.plan === plan) {
        return res.status(409).json({
          success: false,
          message: "You’re already on this Alongio Plus plan.",
          data: {},
        });
      }
    }

    const invoiceNumber = buildInvoiceNumber(now);
    const invoiceId = invoiceNumber.toLowerCase();
    const issueDate = formatDateLabel(nowMs);
    const endDate = formatDateLabel(renewsAtMs);
    const amount = isYearly
      ? currency === "IDR"
        ? "Rp 0"
        : "$0.00"
      : MONTHLY_PRICE[currency];

    const batch = adminDb.batch();

    batch.set(
      profileRef,
      {
        isPlus: true,
        plusExpiresAt: renewsAtMs,
        subscriptionStatus: subscription.status,
        plusSubscription: subscription,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    if (activeCoupleId) {
      batch.update(adminDb.collection("couples").doc(activeCoupleId), {
        isPlus: true,
        plusExpiresAt: renewsAtMs,
        subscriptionStatus: subscription.status,
        plusSubscription: subscription,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    batch.set(profileRef.collection("billingInvoices").doc(invoiceId), {
      invoiceNumber,
      planTitle: isYearly ? "7-Day Free Trial" : "Alongio Plus · Monthly",
      shortPlanLabel: isYearly
        ? "Alongio Plus (7-Day Trial)"
        : "Alongio Plus (Monthly)",
      pdfPlanHeading: isYearly
        ? "Alongio Plus — 7-Day Free Trial"
        : "Alongio Plus — Monthly Plan",
      issueDate,
      billingPeriod: `${issueDate} – ${endDate}`,
      storeChannel,
      storeOrderId: buildOrderId(now),
      amount,
      currency,
      totalWithCurrency: `${amount} ${currency}`,
      status: isYearly ? "trial" : "paid",
      description: isYearly
        ? "7-day introductory trial for One Plan for Two with full access to Spark Magic AI, all 7 themed decks, Monthly Wrapped & Archive."
        : "One Plan for Two: 40 Spark Magic AI/mo, all 7 themed card decks, AI Micro-Reflections, Monthly Wrapped & unlimited Spark List/Archive.",
      createdAtMs: nowMs,
      createdAt: FieldValue.serverTimestamp(),
    });

    await batch.commit();

    return res.status(200).json({
      success: true,
      message: "Alongio Plus is now active!",
      data: { subscription, invoiceId },
    });
  } catch (error) {
    console.error("[plusController] activateSandboxPlus error:", error);
    return res.status(500).json({
      success: false,
      message: "Couldn't activate Alongio Plus right now. Please try again.",
      data: {},
    });
  }
}

export async function cancelSandboxPlus(
  req: AuthenticatedRequest,
  res: Response,
) {
  const uid = req.user?.uid;
  if (!uid) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access!",
      data: {},
    });
  }

  if (!env.plus.sandboxEnabled) {
    return res.status(403).json({
      success: false,
      message: "Sandbox subscriptions are disabled.",
      data: {},
    });
  }

  try {
    const profileRef = adminDb.collection("profiles").doc(uid);
    const profileSnap = await profileRef.get();
    const profileSub = profileSnap.data()?.plusSubscription as
      | Record<string, unknown>
      | undefined;
    if (profileSub && profileSub.source && profileSub.source !== "sandbox") {
      return res.status(400).json({
        success: false,
        message: "Manage store subscriptions through App Store or Google Play.",
        data: {},
      });
    }

    const activeCoupleId = await findActiveCoupleIdForUser(uid);
    const batch = adminDb.batch();

    batch.set(
      profileRef,
      {
        isPlus: false,
        plusExpiresAt: null,
        subscriptionStatus: "canceled",
        plusSubscription: null,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    if (activeCoupleId) {
      const coupleRef = adminDb.collection("couples").doc(activeCoupleId);
      const coupleSnap = await coupleRef.get();
      const coupleSub = coupleSnap.data()?.plusSubscription as
        | Record<string, unknown>
        | undefined;
      if (!coupleSub || coupleSub.ownerUid === uid) {
        batch.update(coupleRef, {
          isPlus: false,
          plusExpiresAt: null,
          subscriptionStatus: "canceled",
          plusSubscription: null,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }

    await batch.commit();

    return res.status(200).json({
      success: true,
      message: "Sandbox subscription canceled.",
      data: {},
    });
  } catch (error) {
    console.error("[plusController] cancelSandboxPlus error:", error);
    return res.status(500).json({
      success: false,
      message: "Couldn't cancel subscription right now. Please try again.",
      data: {},
    });
  }
}

export async function syncCouplePlus(req: AuthenticatedRequest, res: Response) {
  const uid = req.user?.uid;
  if (!uid) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access!",
      data: {},
    });
  }

  try {
    const profileSnap = await adminDb.collection("profiles").doc(uid).get();
    const profileData = profileSnap.data();
    const activeCoupleId = await findActiveCoupleIdForUser(uid);

    if (!activeCoupleId) {
      return res.status(200).json({
        success: true,
        message: "No active couple space to sync.",
        data: { synced: false },
      });
    }

    if (isRecordActive(profileData)) {
      await adminDb.collection("couples").doc(activeCoupleId).update({
        isPlus: true,
        plusExpiresAt: profileData?.plusExpiresAt ?? null,
        subscriptionStatus: profileData?.subscriptionStatus ?? "active",
        plusSubscription: profileData?.plusSubscription ?? null,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return res.status(200).json({
        success: true,
        message: "Couple Plus synced.",
        data: { synced: true },
      });
    }

    return res.status(200).json({
      success: true,
      message: "No active Plus subscription to sync.",
      data: { synced: false },
    });
  } catch (error) {
    console.error("[plusController] syncCouplePlus error:", error);
    return res.status(500).json({
      success: false,
      message: "Couldn't sync Plus status right now.",
      data: {},
    });
  }
}

export async function restorePlus(req: AuthenticatedRequest, res: Response) {
  const uid = req.user?.uid;
  if (!uid) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access!",
      data: {},
    });
  }

  try {
    const profileSnap = await adminDb.collection("profiles").doc(uid).get();
    const profileData = profileSnap.data();
    const activeCoupleId = await findActiveCoupleIdForUser(uid);

    if (isRecordActive(profileData)) {
      if (activeCoupleId) {
        await adminDb.collection("couples").doc(activeCoupleId).update({
          isPlus: true,
          plusExpiresAt: profileData?.plusExpiresAt ?? null,
          subscriptionStatus: profileData?.subscriptionStatus ?? "active",
          plusSubscription: profileData?.plusSubscription ?? null,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      return res.status(200).json({
        success: true,
        message: "Your Alongio Plus plan is active!",
        data: { isPlus: true },
      });
    }

    if (activeCoupleId) {
      const coupleSnap = await adminDb
        .collection("couples")
        .doc(activeCoupleId)
        .get();
      if (isRecordActive(coupleSnap.data())) {
        return res.status(200).json({
          success: true,
          message: "Shared Alongio Plus plan restored!",
          data: { isPlus: true },
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: "No active Alongio Plus subscription found.",
      data: { isPlus: false },
    });
  } catch (error) {
    console.error("[plusController] restorePlus error:", error);
    return res.status(500).json({
      success: false,
      message: "Couldn't check your subscription right now. Please try again.",
      data: {},
    });
  }
}
