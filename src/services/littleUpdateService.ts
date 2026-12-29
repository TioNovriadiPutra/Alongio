import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from "@react-native-firebase/firestore";
import type { DiaryMoodValue } from "@src/components/custom/DiaryMoodGlyph";
import type { VisibilityOptionValue } from "@src/components/shared/VisibilityPickerSheet";
import {
  toDiaryDateKey,
  toDiaryDetailParam,
  VALID_DIARY_MOODS,
} from "@src/interfaces/diaryInterface";
import {
  formatRelativeUpdateTime,
  getOpenActionLabel,
  getUpdateSectionTitle,
  isValidLittleUpdateCategory,
  isValidLittleUpdateTargetKind,
  LittleUpdateCategory,
  LittleUpdateFallbackReason,
  LittleUpdateItem,
  LittleUpdateTargetKind,
} from "@src/interfaces/littleUpdateInterface";
import { ResType } from "@src/interfaces/responseInterface";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NotificationPreferences,
} from "@src/interfaces/stateInterface";
import { useAuthStore } from "@src/stores/authStore";
import { firebaseAuth, firebaseDb } from "@src/utils/firebase";
import type { DiaryEntryDetailParam } from "@src/utils/navigation";
import { mapError, successResponse } from "@src/utils/serviceHelper";

export const LITTLE_UPDATES_PAGE_SIZE = 15;

export type LittleUpdatesCursor = Awaited<
  ReturnType<typeof getDocs>
>["docs"][number];

export type LittleUpdatesPage = {
  items: LittleUpdateItem[];
  nextCursor: LittleUpdatesCursor | null;
  hasMore: boolean;
};

export type EmitLittleUpdateInput = {
  category: LittleUpdateCategory;
  title: string;
  body: string;
  targetKind: LittleUpdateTargetKind;
  targetId?: string | null;
  targetVisibility?: VisibilityOptionValue | null;
  targetCoupleId?: string | null;
  preferenceKey?: keyof NotificationPreferences;
};

export type ResolvedLittleUpdateTarget =
  | {
      status: "ready";
      diaryEntry?: DiaryEntryDetailParam;
    }
  | {
      status: LittleUpdateFallbackReason;
    };

const MAX_UPDATE_TITLE_LENGTH = 160;
const MAX_UPDATE_BODY_LENGTH = 300;

const sanitizeUpdateText = (
  raw: string,
  maxLength: number,
  fallback = "",
): string => {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
};

const userLittleUpdatesCollection = (uid: string) =>
  collection(firebaseDb, "profiles", uid, "littleUpdates");

const toMillis = (value: unknown): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (
    value &&
    typeof value === "object" &&
    "toMillis" in value &&
    typeof (value as { toMillis?: unknown }).toMillis === "function"
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return Date.now();
};

const firstNameOf = (raw: unknown, fallback = "Your partner"): string => {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  return trimmed.split(/\s+/)[0] || fallback;
};

const isPermissionDeniedError = (error: unknown): boolean => {
  const code = String(
    (error as { code?: unknown } | null)?.code ?? "",
  ).toLowerCase();
  const message = String(
    (error as { message?: unknown } | null)?.message ?? "",
  ).toLowerCase();
  return (
    code.includes("permission-denied") ||
    message.includes("permission-denied") ||
    message.includes("permission_denied")
  );
};

export const mapLittleUpdateDoc = (
  id: string,
  data: Record<string, unknown>,
  nowMs = Date.now(),
): LittleUpdateItem => {
  const category: LittleUpdateCategory = isValidLittleUpdateCategory(
    data.category,
  )
    ? data.category
    : "task";
  const targetKind: LittleUpdateTargetKind = isValidLittleUpdateTargetKind(
    data.targetKind,
  )
    ? data.targetKind
    : "task";
  const createdAt = toMillis(data.createdAt);
  const visibility: VisibilityOptionValue | null =
    data.targetVisibility === "Shared" || data.targetVisibility === "Personal"
      ? data.targetVisibility
      : null;

  return {
    id,
    category,
    title:
      typeof data.title === "string" && data.title.trim()
        ? data.title.trim()
        : "Little update",
    body: typeof data.body === "string" ? data.body.trim() : "",
    timeLabel: formatRelativeUpdateTime(createdAt, nowMs),
    sectionTitle: getUpdateSectionTitle(createdAt, category, nowMs),
    isRead: Boolean(data.isRead),
    targetKind,
    targetId:
      typeof data.targetId === "string" && data.targetId.trim()
        ? data.targetId.trim()
        : null,
    targetVisibility: visibility,
    targetCoupleId:
      typeof data.targetCoupleId === "string" && data.targetCoupleId.trim()
        ? data.targetCoupleId.trim()
        : null,
    actorUid: typeof data.actorUid === "string" ? data.actorUid : "",
    coupleId:
      typeof data.coupleId === "string" && data.coupleId.trim()
        ? data.coupleId.trim()
        : null,
    openActionLabel: getOpenActionLabel(targetKind),
    createdAt,
  };
};

export async function getLittleUpdatesPage(
  cursor?: LittleUpdatesCursor | null,
): Promise<LittleUpdatesPage> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) throw { status: 401 };

    const col = userLittleUpdatesCollection(user.uid);
    const q = cursor
      ? query(
          col,
          orderBy("createdAt", "desc"),
          startAfter(cursor),
          limit(LITTLE_UPDATES_PAGE_SIZE),
        )
      : query(
          col,
          orderBy("createdAt", "desc"),
          limit(LITTLE_UPDATES_PAGE_SIZE),
        );

    const snap = await getDocs(q);
    const nowMs = Date.now();
    const items = snap.docs.map((docSnap: LittleUpdatesCursor) =>
      mapLittleUpdateDoc(
        docSnap.id,
        (docSnap.data() ?? {}) as Record<string, unknown>,
        nowMs,
      ),
    );
    const nextCursor =
      snap.docs.length === LITTLE_UPDATES_PAGE_SIZE
        ? snap.docs[snap.docs.length - 1]
        : null;

    return {
      items,
      nextCursor,
      hasMore: Boolean(nextCursor),
    };
  } catch (error) {
    if (__DEV__) {
      console.error("[littleUpdateService] getLittleUpdatesPage error:", error);
    }
    throw new Error(
      mapError(error, "Your inbox couldn’t open. Try again when you’re ready."),
    );
  }
}

export function subscribeUnreadLittleUpdates(
  uid: string,
  onChange: (unreadIds: string[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  const q = query(
    userLittleUpdatesCollection(uid),
    where("isRead", "==", false),
  );

  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.docs.map((d: { id: string }) => d.id));
    },
    (error) => {
      if (__DEV__ && firebaseAuth.currentUser) {
        console.error(
          "[littleUpdateService] subscribeUnreadLittleUpdates error:",
          error,
        );
      }
      onError?.(error);
    },
  );
}

export async function markLittleUpdateRead(
  id: string,
  isRead: boolean,
): Promise<ResType> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) throw { status: 401 };

    await updateDoc(doc(userLittleUpdatesCollection(user.uid), id), {
      isRead,
      updatedAt: serverTimestamp(),
    });

    return successResponse(
      isRead ? "Marked as read." : "Marked as unread.",
    );
  } catch (error) {
    if (__DEV__) {
      console.error("[littleUpdateService] markLittleUpdateRead error:", error);
    }
    throw new Error(
      mapError(error, "Couldn't update this notification. Please try again."),
    );
  }
}

export async function markAllLittleUpdatesRead(): Promise<ResType<number>> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) throw { status: 401 };

    const unreadSnap = await getDocs(
      query(userLittleUpdatesCollection(user.uid), where("isRead", "==", false)),
    );

    if (unreadSnap.empty) {
      return successResponse("Every update is marked read.", 0);
    }

    const docs = unreadSnap.docs;
    const CHUNK_SIZE = 450;
    for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(firebaseDb);
      const slice = docs.slice(i, i + CHUNK_SIZE);
      for (const docSnap of slice) {
        batch.update(docSnap.ref, {
          isRead: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    return successResponse("Every update is marked read.", docs.length);
  } catch (error) {
    if (__DEV__) {
      console.error(
        "[littleUpdateService] markAllLittleUpdatesRead error:",
        error,
      );
    }
    throw new Error(
      mapError(error, "Couldn't mark all updates as read. Please try again."),
    );
  }
}

export async function resolveLittleUpdateTarget(
  item: LittleUpdateItem,
  currentCoupleId: string | null,
): Promise<ResolvedLittleUpdateTarget> {
  const user = firebaseAuth.currentUser;
  if (!user) return { status: "inaccessible" };

  const requiresCouple =
    item.targetVisibility === "Shared" || Boolean(item.targetCoupleId);

  if (
    requiresCouple &&
    (!currentCoupleId ||
      (item.targetCoupleId && currentCoupleId !== item.targetCoupleId))
  ) {
    return { status: "inaccessible" };
  }

  if (!item.targetId) {
    return { status: "ready" };
  }

  try {
    if (item.targetKind === "task") {
      const ref =
        item.targetVisibility === "Shared" && currentCoupleId
          ? doc(firebaseDb, "couples", currentCoupleId, "tasks", item.targetId)
          : doc(firebaseDb, "profiles", user.uid, "tasks", item.targetId);
      const snap = await getDoc(ref);
      return snap.exists() ? { status: "ready" } : { status: "deleted" };
    }

    if (item.targetKind === "routine") {
      const ref =
        item.targetVisibility === "Shared" && currentCoupleId
          ? doc(
              firebaseDb,
              "couples",
              currentCoupleId,
              "routines",
              item.targetId,
            )
          : doc(firebaseDb, "profiles", user.uid, "routines", item.targetId);
      const snap = await getDoc(ref);
      return snap.exists() ? { status: "ready" } : { status: "deleted" };
    }

    if (item.targetKind === "diary") {
      const visibility: VisibilityOptionValue =
        item.targetVisibility === "Shared" ? "Shared" : "Personal";
      const ref =
        visibility === "Shared" && currentCoupleId
          ? doc(
              firebaseDb,
              "couples",
              currentCoupleId,
              "diaryEntries",
              item.targetId,
            )
          : doc(
              firebaseDb,
              "profiles",
              user.uid,
              "diaryEntries",
              item.targetId,
            );
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return {
          status: visibility === "Shared" ? "unshared" : "deleted",
        };
      }

      const data = (snap.data() ?? {}) as Record<string, unknown>;
      const rawMood = data.mood as DiaryMoodValue;
      const mood = VALID_DIARY_MOODS.includes(rawMood) ? rawMood : null;
      const createdAt = toMillis(data.createdAt);
      const dateKey =
        typeof data.dateKey === "string" && data.dateKey.trim()
          ? data.dateKey.trim()
          : toDiaryDateKey(new Date(createdAt));

      return {
        status: "ready",
        diaryEntry: toDiaryDetailParam(
          {
            id: snap.id,
            title: typeof data.title === "string" ? data.title : "",
            story: typeof data.story === "string" ? data.story : "",
            mood,
            photoUrl: typeof data.photoUrl === "string" ? data.photoUrl : null,
            photoPath:
              typeof data.photoPath === "string" ? data.photoPath : null,
            visibility,
            authorUid:
              typeof data.authorUid === "string" ? data.authorUid : "",
            authorName:
              typeof data.authorName === "string" && data.authorName.trim()
                ? data.authorName.trim()
                : "Partner",
            dateKey,
            createdAt,
            updatedAt: toMillis(data.updatedAt),
          },
          user.uid,
        ),
      };
    }

    if (item.targetKind === "sparkList") {
      const ref =
        item.targetVisibility === "Shared" && currentCoupleId
          ? doc(
              firebaseDb,
              "couples",
              currentCoupleId,
              "sparkItems",
              item.targetId,
            )
          : doc(firebaseDb, "profiles", user.uid, "sparkItems", item.targetId);
      const snap = await getDoc(ref);
      return snap.exists() ? { status: "ready" } : { status: "deleted" };
    }

    return { status: "ready" };
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return { status: "inaccessible" };
    }
    if (__DEV__) {
      console.error(
        "[littleUpdateService] resolveLittleUpdateTarget error:",
        error,
      );
    }
    return { status: "inaccessible" };
  }
}

export async function emitSelfLittleUpdate(
  input: EmitLittleUpdateInput,
): Promise<void> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) return;

    if (input.preferenceKey) {
      const prefs =
        useAuthStore.getState().profile?.notifications ??
        DEFAULT_NOTIFICATION_PREFERENCES;
      if (!prefs[input.preferenceKey]) return;
    }

    await addDoc(userLittleUpdatesCollection(user.uid), {
      category: input.category,
      title: sanitizeUpdateText(
        input.title,
        MAX_UPDATE_TITLE_LENGTH,
        "Little update",
      ),
      body: sanitizeUpdateText(input.body, MAX_UPDATE_BODY_LENGTH),
      targetKind: input.targetKind,
      targetId: input.targetId ?? null,
      targetVisibility: input.targetVisibility ?? null,
      targetCoupleId: input.targetCoupleId ?? null,
      actorUid: user.uid,
      coupleId: null,
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-blocking: inbox feed must never fail the primary user action.
    if (__DEV__ && firebaseAuth.currentUser) {
      console.error("[littleUpdateService] emitSelfLittleUpdate skipped:", error);
    }
  }
}

export async function emitPartnerLittleUpdate(
  coupleId: string | null | undefined,
  buildInput: (actorFirstName: string) => EmitLittleUpdateInput,
): Promise<void> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user || !coupleId) return;

    const coupleSnap = await getDoc(doc(firebaseDb, "couples", coupleId));
    if (!coupleSnap.exists()) return;

    const coupleData = (coupleSnap.data() ?? {}) as Record<string, unknown>;
    if (coupleData.status !== "active") return;

    const memberUids = Array.isArray(coupleData.memberUids)
      ? coupleData.memberUids.filter(
          (value): value is string => typeof value === "string",
        )
      : [];
    if (!memberUids.includes(user.uid)) return;

    const partnerUid = memberUids.find((uid) => uid !== user.uid);
    if (!partnerUid) return;

    const members =
      coupleData.members && typeof coupleData.members === "object"
        ? (coupleData.members as Record<string, Record<string, unknown>>)
        : {};
    const actorName = firstNameOf(
      members[user.uid]?.name ??
        useAuthStore.getState().profile?.username ??
        user.displayName,
    );

    const input = buildInput(actorName);

    await addDoc(userLittleUpdatesCollection(partnerUid), {
      category: input.category,
      title: sanitizeUpdateText(
        input.title,
        MAX_UPDATE_TITLE_LENGTH,
        "Little update",
      ),
      body: sanitizeUpdateText(input.body, MAX_UPDATE_BODY_LENGTH),
      targetKind: input.targetKind,
      targetId: input.targetId ?? null,
      targetVisibility: input.targetVisibility ?? "Shared",
      targetCoupleId: input.targetCoupleId ?? coupleId,
      actorUid: user.uid,
      coupleId,
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-blocking: partner update delivery must never fail the primary user action.
    if (__DEV__ && firebaseAuth.currentUser) {
      console.error(
        "[littleUpdateService] emitPartnerLittleUpdate skipped:",
        error,
      );
    }
  }
}
