import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "@react-native-firebase/firestore";
import {
  CoupleCodeErrorKind,
  CoupleGrowth,
  CoupleInvite,
  CoupleInviteStatus,
  CoupleMember,
  CoupleSpace,
  CoupleSpaceStatus,
  GrowthAchievement,
  isInviteExpired,
} from "@src/interfaces/coupleInterface";
import {
  isSubscriptionActive,
  parsePlusSubscription,
} from "@src/interfaces/plusInterface";
import type { TogetherGrowthMonthSummary } from "@src/interfaces/routineInterface";
import { ResType } from "@src/interfaces/responseInterface";
import {
  emitPartnerLittleUpdate,
  emitSelfLittleUpdate,
} from "@src/services/littleUpdateService";
import { migratePendingCoupleSpark } from "@src/services/sparkService";
import { firebaseAuth, firebaseDb } from "@src/utils/firebase";
import { mapError, successResponse } from "@src/utils/serviceHelper";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;
const INVITE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

export class CoupleLookupError extends Error {
  kind: CoupleCodeErrorKind;

  constructor(kind: CoupleCodeErrorKind, message: string) {
    super(message);
    this.name = "CoupleLookupError";
    this.kind = kind;
  }
}

const generateInviteCode = (): string => {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    const idx = Math.floor(Math.random() * CODE_ALPHABET.length);
    code += CODE_ALPHABET[idx];
  }
  return code;
};

const mapInviteDoc = (
  code: string,
  data: Record<string, unknown>,
): CoupleInvite => {
  const status: CoupleInviteStatus =
    data.status === "accepted" || data.status === "canceled"
      ? data.status
      : "pending";

  return {
    code,
    inviterUid: typeof data.inviterUid === "string" ? data.inviterUid : "",
    inviterName:
      typeof data.inviterName === "string" && data.inviterName.trim()
        ? data.inviterName.trim()
        : "Partner",
    inviterPhoto:
      typeof data.inviterPhoto === "string" ? data.inviterPhoto : null,
    status,
    expiresAtMs: typeof data.expiresAtMs === "number" ? data.expiresAtMs : 0,
    coupleId: typeof data.coupleId === "string" ? data.coupleId : null,
    acceptedBy: typeof data.acceptedBy === "string" ? data.acceptedBy : null,
  };
};

const parseGrowth = (raw: unknown): CoupleGrowth => {
  const obj =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const level =
    typeof obj.level === "number" && Number.isFinite(obj.level) && obj.level >= 1
      ? Math.floor(obj.level)
      : 1;

  const rawAchievements = Array.isArray(obj.achievements)
    ? obj.achievements
    : [];
  const achievements: GrowthAchievement[] = [];

  for (const item of rawAchievements) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    if (typeof entry.monthKey !== "string" || !entry.monthKey) continue;
    const levelEarned =
      typeof entry.levelEarned === "number" && entry.levelEarned >= 2
        ? Math.floor(entry.levelEarned)
        : 2;
    const levelBefore =
      typeof entry.levelBefore === "number" && entry.levelBefore >= 1
        ? Math.floor(entry.levelBefore)
        : Math.max(1, levelEarned - 1);

    achievements.push({
      monthKey: entry.monthKey,
      monthName:
        typeof entry.monthName === "string" && entry.monthName
          ? entry.monthName
          : entry.monthKey,
      monthYearLabel:
        typeof entry.monthYearLabel === "string" && entry.monthYearLabel
          ? entry.monthYearLabel
          : entry.monthKey,
      completedCount:
        typeof entry.completedCount === "number" ? entry.completedCount : 0,
      totalCount: typeof entry.totalCount === "number" ? entry.totalCount : 0,
      levelBefore,
      levelEarned,
    });
  }

  achievements.sort((a, b) => b.monthKey.localeCompare(a.monthKey));

  return { level, achievements };
};

const mapCoupleDoc = (
  id: string,
  data: Record<string, unknown>,
): CoupleSpace => {
  const memberUids = Array.isArray(data.memberUids)
    ? data.memberUids.filter((item): item is string => typeof item === "string")
    : [];

  const rawMembers =
    data.members && typeof data.members === "object"
      ? (data.members as Record<string, Record<string, unknown>>)
      : {};

  const members: Record<string, CoupleMember> = {};
  for (const [uid, entry] of Object.entries(rawMembers)) {
    if (!entry || typeof entry !== "object") continue;
    members[uid] = {
      uid,
      name:
        typeof entry.name === "string" && entry.name.trim()
          ? entry.name.trim()
          : "Partner",
      photo: typeof entry.photo === "string" ? entry.photo : null,
    };
  }

  const status: CoupleSpaceStatus =
    data.status === "disconnected" ? "disconnected" : "active";
  const plusSubscription = parsePlusSubscription(data.plusSubscription);
  const isPlus =
    status === "active" &&
    data.isPlus === true &&
    (plusSubscription ? isSubscriptionActive(plusSubscription) : true);

  return {
    id,
    memberUids,
    members,
    status,
    growth: parseGrowth(data.growth),
    isPlus,
    plusSubscription,
  };
};

export async function getOrCreateCoupleInvite(): Promise<
  ResType<CoupleInvite>
> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) throw { status: 401 };

    const profileRef = doc(firebaseDb, "profiles", user.uid);
    const profileSnap = await getDoc(profileRef);
    const profileData = (profileSnap.data() ?? {}) as Record<string, unknown>;

    if (typeof profileData.coupleId === "string" && profileData.coupleId) {
      throw new Error("You’re already connected with a partner.");
    }

    const existingCode =
      typeof profileData.activeInviteCode === "string"
        ? profileData.activeInviteCode.trim().toUpperCase()
        : "";

    if (existingCode) {
      const existingSnap = await getDoc(
        doc(firebaseDb, "coupleInvites", existingCode),
      );
      if (existingSnap.exists()) {
        const existingInvite = mapInviteDoc(
          existingSnap.id,
          (existingSnap.data() ?? {}) as Record<string, unknown>,
        );
        if (
          existingInvite.inviterUid === user.uid &&
          existingInvite.status === "pending" &&
          !isInviteExpired(existingInvite)
        ) {
          return successResponse("Invitation ready.", existingInvite);
        }
      }
    }

    const inviterName =
      typeof profileData.username === "string" && profileData.username.trim()
        ? profileData.username.trim()
        : user.displayName?.trim() || "Partner";
    const inviterPhoto =
      typeof profileData.profile_pic === "string"
        ? profileData.profile_pic
        : null;

    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
      const candidateCode = generateInviteCode();
      const inviteRef = doc(firebaseDb, "coupleInvites", candidateCode);
      const expiresAtMs = Date.now() + INVITE_TTL_MS;

      const created = await runTransaction(firebaseDb, async (tx) => {
        const existing = await tx.get(inviteRef);
        if (existing.exists()) {
          return null;
        }

        tx.set(inviteRef, {
          code: candidateCode,
          inviterUid: user.uid,
          inviterName,
          inviterPhoto,
          status: "pending",
          expiresAtMs,
          coupleId: null,
          acceptedBy: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(
          profileRef,
          {
            activeInviteCode: candidateCode,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );

        return {
          code: candidateCode,
          inviterUid: user.uid,
          inviterName,
          inviterPhoto,
          status: "pending" as const,
          expiresAtMs,
          coupleId: null,
          acceptedBy: null,
        };
      });

      if (created) {
        return successResponse("Invitation created.", created);
      }
    }

    throw new Error("Couldn't generate an invitation code. Please try again.");
  } catch (error) {
    throw new Error(
      mapError(
        error,
        "Couldn't prepare your invitation code. Please try again.",
      ),
    );
  }
}

export async function fetchCoupleInvite(
  code: string,
): Promise<CoupleInvite | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const snap = await getDoc(doc(firebaseDb, "coupleInvites", normalized));
  if (!snap.exists()) return null;

  return mapInviteDoc(
    snap.id,
    (snap.data() ?? {}) as Record<string, unknown>,
  );
}

export function subscribeCoupleInvite(
  code: string,
  onChange: (invite: CoupleInvite | null) => void,
): () => void {
  const normalized = code.trim().toUpperCase();
  return onSnapshot(
    doc(firebaseDb, "coupleInvites", normalized),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(
        mapInviteDoc(snap.id, (snap.data() ?? {}) as Record<string, unknown>),
      );
    },
    () => {
      onChange(null);
    },
  );
}

export async function cancelCoupleInvite(code: string): Promise<ResType> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) throw { status: 401 };

    const normalized = code.trim().toUpperCase();
    const profileRef = doc(firebaseDb, "profiles", user.uid);
    const inviteRef = normalized
      ? doc(firebaseDb, "coupleInvites", normalized)
      : null;

    await runTransaction(firebaseDb, async (tx) => {
      if (inviteRef) {
        const inviteSnap = await tx.get(inviteRef);
        const inviteData = inviteSnap.exists()
          ? (inviteSnap.data() as Record<string, unknown>)
          : null;
        // Rules require status == "pending" for invite updates.
        if (
          inviteSnap.exists() &&
          inviteData?.inviterUid === user.uid &&
          inviteData?.status === "pending"
        ) {
          tx.update(inviteRef, {
            status: "canceled",
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.set(
        profileRef,
        {
          activeInviteCode: null,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    });

    return successResponse("Invitation canceled");
  } catch (error) {
    throw new Error(
      mapError(
        error,
        "Couldn't cancel your invitation. Please try again.",
      ),
    );
  }
}

export async function lookupCoupleInvite(
  rawCode: string,
): Promise<ResType<CoupleInvite>> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) throw { status: 401 };

    const code = rawCode.trim().toUpperCase();
    if (code.length !== CODE_LENGTH) {
      throw new CoupleLookupError("invalid", "That code couldn’t be found.");
    }

    const snap = await getDoc(doc(firebaseDb, "coupleInvites", code));
    if (!snap.exists()) {
      throw new CoupleLookupError("invalid", "That code couldn’t be found.");
    }

    const invite = mapInviteDoc(
      snap.id,
      (snap.data() ?? {}) as Record<string, unknown>,
    );

    if (invite.inviterUid === user.uid) {
      throw new CoupleLookupError(
        "self",
        "You can’t use your own invitation code.",
      );
    }

    if (invite.status !== "pending") {
      throw new CoupleLookupError("invalid", "That code couldn’t be found.");
    }

    if (isInviteExpired(invite)) {
      throw new CoupleLookupError("expired", "This invitation has expired.");
    }

    return successResponse("Invitation found.", invite);
  } catch (error) {
    if (error instanceof CoupleLookupError) throw error;
    throw new Error(
      mapError(error, "Couldn't check that code. Please try again."),
    );
  }
}

export type AcceptInviteResult = {
  coupleId: string;
  partnerName: string;
};

export async function acceptCoupleInvite(
  rawCode: string,
): Promise<ResType<AcceptInviteResult>> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) throw { status: 401 };

    const code = rawCode.trim().toUpperCase();
    const inviteRef = doc(firebaseDb, "coupleInvites", code);
    const acceptorProfileRef = doc(firebaseDb, "profiles", user.uid);
    const coupleRef = doc(collection(firebaseDb, "couples"));

    const result = await runTransaction(firebaseDb, async (tx) => {
      const [inviteSnap, acceptorSnap] = await Promise.all([
        tx.get(inviteRef),
        tx.get(acceptorProfileRef),
      ]);

      const acceptorData = (acceptorSnap.data() ?? {}) as Record<
        string,
        unknown
      >;
      if (typeof acceptorData.coupleId === "string" && acceptorData.coupleId) {
        throw new CoupleLookupError(
          "alreadyConnected",
          "You’re already connected with a partner.",
        );
      }

      const oldInviteCode =
        typeof acceptorData.activeInviteCode === "string"
          ? acceptorData.activeInviteCode.trim().toUpperCase()
          : "";
      const oldInviteRef =
        oldInviteCode && oldInviteCode !== code
          ? doc(firebaseDb, "coupleInvites", oldInviteCode)
          : null;
      const oldInviteSnap = oldInviteRef ? await tx.get(oldInviteRef) : null;

      if (!inviteSnap.exists()) {
        throw new CoupleLookupError("invalid", "That code couldn’t be found.");
      }

      const invite = mapInviteDoc(
        inviteSnap.id,
        (inviteSnap.data() ?? {}) as Record<string, unknown>,
      );

      if (invite.inviterUid === user.uid) {
        throw new CoupleLookupError(
          "self",
          "You can’t use your own invitation code.",
        );
      }

      if (invite.status !== "pending") {
        throw new CoupleLookupError("invalid", "That code couldn’t be found.");
      }

      if (isInviteExpired(invite)) {
        throw new CoupleLookupError("expired", "This invitation has expired.");
      }

      const acceptorName =
        typeof acceptorData.username === "string" &&
        acceptorData.username.trim()
          ? acceptorData.username.trim()
          : user.displayName?.trim() || "Partner";
      const acceptorPhoto =
        typeof acceptorData.profile_pic === "string"
          ? acceptorData.profile_pic
          : null;

      // Cancel acceptor's own pending invite atomically to prevent split-brain second couples.
      if (oldInviteRef && oldInviteSnap?.exists()) {
        const oldInviteData = (oldInviteSnap.data() ?? {}) as Record<
          string,
          unknown
        >;
        if (
          oldInviteData.inviterUid === user.uid &&
          oldInviteData.status === "pending"
        ) {
          tx.update(oldInviteRef, {
            status: "canceled",
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.set(coupleRef, {
        inviteCode: code,
        memberUids: [invite.inviterUid, user.uid],
        members: {
          [invite.inviterUid]: {
            uid: invite.inviterUid,
            name: invite.inviterName,
            photo: invite.inviterPhoto,
          },
          [user.uid]: {
            uid: user.uid,
            name: acceptorName,
            photo: acceptorPhoto,
          },
        },
        status: "active",
        growth: {
          level: 1,
          achievements: [],
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.update(inviteRef, {
        status: "accepted",
        acceptedBy: user.uid,
        coupleId: coupleRef.id,
        updatedAt: serverTimestamp(),
      });

      tx.set(
        acceptorProfileRef,
        {
          coupleId: coupleRef.id,
          mode: "couple",
          activeInviteCode: null,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      return {
        coupleId: coupleRef.id,
        partnerName: invite.inviterName,
      };
    });

    await migratePendingCoupleSpark(result.coupleId);

    void emitSelfLittleUpdate({
      category: "partner",
      title: "You’re connected",
      body: "Your shared space is ready.",
      targetKind: "coupleSpace",
      targetCoupleId: result.coupleId,
      preferenceKey: "partnerUpdates",
    });
    void emitPartnerLittleUpdate(result.coupleId, (actor) => ({
      category: "partner",
      title: "Invitation accepted",
      body: `${actor} accepted your invitation to connect.`,
      targetKind: "coupleSpace",
      targetVisibility: "Shared",
      targetCoupleId: result.coupleId,
    }));

    return successResponse("You’re connected!", result);
  } catch (error) {
    if (error instanceof CoupleLookupError) throw error;
    throw new Error(
      mapError(
        error,
        "Couldn't connect with your partner. Please try again.",
      ),
    );
  }
}

export async function syncAcceptedCoupleInvite(
  coupleId: string,
): Promise<void> {
  const user = firebaseAuth.currentUser;
  if (!user || !coupleId) return;

  await setDoc(
    doc(firebaseDb, "profiles", user.uid),
    {
      coupleId,
      mode: "couple",
      activeInviteCode: null,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  await migratePendingCoupleSpark(coupleId);
}

export async function fetchCoupleSpace(
  coupleId: string,
): Promise<CoupleSpace | null> {
  if (!coupleId) return null;

  const snap = await getDoc(doc(firebaseDb, "couples", coupleId));
  if (!snap.exists()) return null;

  return mapCoupleDoc(
    snap.id,
    (snap.data() ?? {}) as Record<string, unknown>,
  );
}

export function subscribeCoupleSpace(
  coupleId: string,
  onChange: (couple: CoupleSpace | null) => void,
  onError?: (error: unknown) => void,
): () => void {
  return onSnapshot(
    doc(firebaseDb, "couples", coupleId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(
        mapCoupleDoc(snap.id, (snap.data() ?? {}) as Record<string, unknown>),
      );
    },
    (error) => {
      if (__DEV__) {
        console.error("[coupleService] subscribeCoupleSpace error:", error);
      }
      if (onError) {
        onError(error);
      } else {
        onChange(null);
      }
    },
  );
}

export async function disconnectCoupleSpace(
  coupleId: string,
): Promise<ResType> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) throw { status: 401 };

    const profileRef = doc(firebaseDb, "profiles", user.uid);
    const coupleRef = coupleId ? doc(firebaseDb, "couples", coupleId) : null;

    await runTransaction(firebaseDb, async (tx) => {
      if (coupleRef) {
        const coupleSnap = await tx.get(coupleRef);
        const currentStatus = coupleSnap.exists()
          ? (coupleSnap.data() as Record<string, unknown> | undefined)?.status
          : null;
        // Rules only allow updating couples/{coupleId} while status == "active".
        if (coupleSnap.exists() && currentStatus === "active") {
          tx.update(coupleRef, {
            status: "disconnected",
            disconnectedBy: user.uid,
            disconnectedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.set(
        profileRef,
        {
          coupleId: null,
          mode: "personal",
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    });

    return successResponse("You’re no longer connected.");
  } catch (error) {
    throw new Error(
      mapError(
        error,
        "Couldn't disconnect right now. Please try again.",
      ),
    );
  }
}

export async function awardPerfectMonth(
  coupleId: string,
  summary: TogetherGrowthMonthSummary,
): Promise<GrowthAchievement | null> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user || !coupleId) return null;
    if (
      summary.totalCount <= 0 ||
      summary.completedCount < summary.totalCount
    ) {
      return null;
    }

    const coupleRef = doc(firebaseDb, "couples", coupleId);

    const earned = await runTransaction(firebaseDb, async (tx) => {
      const snap = await tx.get(coupleRef);
      if (!snap.exists()) return null;

      const data = (snap.data() ?? {}) as Record<string, unknown>;
      if (data.status === "disconnected") return null;

      const currentGrowth = parseGrowth(data.growth);
      if (
        currentGrowth.achievements.some(
          (item) => item.monthKey === summary.monthKey,
        )
      ) {
        return null;
      }

      const levelBefore = currentGrowth.level;
      const levelEarned = levelBefore + 1;
      const nextAchievement: GrowthAchievement = {
        monthKey: summary.monthKey,
        monthName: summary.monthName,
        monthYearLabel: summary.monthYearLabel,
        completedCount: summary.completedCount,
        totalCount: summary.totalCount,
        levelBefore,
        levelEarned,
      };

      tx.update(coupleRef, {
        growth: {
          level: levelEarned,
          achievements: [nextAchievement, ...currentGrowth.achievements],
        },
        updatedAt: serverTimestamp(),
      });

      return nextAchievement;
    });

    if (__DEV__ && earned) {
      console.log(
        "[coupleService] awardPerfectMonth ok:",
        coupleId,
        earned.monthKey,
        `Level ${earned.levelBefore} -> ${earned.levelEarned}`,
      );
    }

    if (earned) {
      const levelTitle = `You reached Level ${earned.levelEarned}`;
      const levelBody = "A little milestone you earned together.";
      void emitSelfLittleUpdate({
        category: "growth",
        title: levelTitle,
        body: levelBody,
        targetKind: "togetherGrowth",
        targetCoupleId: coupleId,
        preferenceKey: "togetherGrowth",
      });
      void emitPartnerLittleUpdate(coupleId, () => ({
        category: "growth",
        title: levelTitle,
        body: levelBody,
        targetKind: "togetherGrowth",
        targetVisibility: "Shared",
        targetCoupleId: coupleId,
      }));
    }

    return earned;
  } catch (error) {
    if (__DEV__) {
      console.error("[coupleService] awardPerfectMonth error:", error);
    }
    return null;
  }
}

export async function syncDisconnectedCouple(): Promise<void> {
  const user = firebaseAuth.currentUser;
  if (!user) return;

  await setDoc(
    doc(firebaseDb, "profiles", user.uid),
    {
      coupleId: null,
      mode: "personal",
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}
