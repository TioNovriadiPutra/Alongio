import { useEffect, useRef } from "react";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CoupleInvite,
  CoupleSpace,
  getFirstName,
  getPartnerMember,
} from "@src/interfaces/coupleInterface";
import {
  acceptCoupleInvite,
  cancelCoupleInvite,
  CoupleLookupError,
  disconnectCoupleSpace,
  fetchCoupleInvite,
  fetchCoupleSpace,
  getOrCreateCoupleInvite,
  lookupCoupleInvite,
  subscribeCoupleInvite,
  subscribeCoupleSpace,
  syncAcceptedCoupleInvite,
  syncDisconnectedCouple,
} from "@src/services/coupleService";
import { getTasks } from "@src/services/plannerService";
import { getRoutines } from "@src/services/routineService";
import { useAuthStore } from "@src/stores/authStore";
import { useLoading, useToast } from "@src/stores/pageStore";
import { AppNavigationProp } from "@src/utils/navigation";
import {
  syncAllRoutineReminders,
  syncAllTaskReminders,
} from "@src/utils/notificationHelper";

const coupleSpaceKey = (coupleId: string | null) =>
  ["coupleSpace", coupleId] as const;
const coupleInviteKey = (code: string | null) =>
  ["coupleInvite", code] as const;

const isPermissionDeniedError = (error: unknown): boolean => {
  const err = (error ?? {}) as { code?: unknown; message?: unknown };
  const text = `${String(err.code ?? "")} ${String(err.message ?? "")}`.toLowerCase();
  return text.includes("permission-denied") || text.includes("permission_denied");
};

function clearCoupleQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  uid: string | null,
  coupleId: string,
) {
  queryClient.removeQueries({ queryKey: coupleSpaceKey(coupleId) });
  if (!uid) return;
  queryClient.removeQueries({ queryKey: ["plannerTasks", uid, coupleId] });
  queryClient.removeQueries({ queryKey: ["plannerRoutines", uid, coupleId] });
  queryClient.removeQueries({ queryKey: ["routineOccurrences", uid, coupleId] });
  queryClient.removeQueries({ queryKey: ["routineOccurrence", uid, coupleId] });
  queryClient.removeQueries({ queryKey: ["diaryEntries", uid, coupleId] });
  queryClient.removeQueries({ queryKey: ["sparkItems", uid, coupleId] });
  queryClient.removeQueries({ queryKey: ["dailySpark", uid, coupleId] });
  queryClient.removeQueries({ queryKey: ["sparkStreakDates", uid, coupleId] });
  queryClient.removeQueries({ queryKey: ["sparkArchive", uid, coupleId] });
  queryClient.removeQueries({ queryKey: ["monthlyWrapped", uid, coupleId] });

  // Drop Shared local reminders immediately even if Plans isn't mounted.
  const remindersEnabled =
    useAuthStore.getState().profile?.notifications.taskReminders ?? true;
  void Promise.all([
    getTasks(null)
      .then((tasks) => syncAllTaskReminders(tasks, remindersEnabled, false))
      .catch(() => null),
    getRoutines(null)
      .then((routines) =>
        syncAllRoutineReminders(routines, remindersEnabled, false),
      )
      .catch(() => null),
  ]);
}

export function useCoupleSpace(options?: { live?: boolean }) {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const coupleId = useAuthStore((state) => state.profile?.coupleId ?? null);

  const queryClient = useQueryClient();
  const isLive = Boolean(options?.live);
  const syncedDisconnectRef = useRef<string | null>(null);

  const query = useQuery<CoupleSpace | null>({
    queryKey: coupleSpaceKey(coupleId),
    queryFn: () => (coupleId ? fetchCoupleSpace(coupleId) : Promise.resolve(null)),
    enabled: Boolean(coupleId),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!isLive || !coupleId) return;

    const triggerDisconnectSync = () => {
      if (syncedDisconnectRef.current === coupleId) return;
      syncedDisconnectRef.current = coupleId;
      clearCoupleQueries(queryClient, uid, coupleId);
      void syncDisconnectedCouple().catch(() => {
        if (syncedDisconnectRef.current === coupleId) {
          syncedDisconnectRef.current = null;
        }
      });
    };

    return subscribeCoupleSpace(
      coupleId,
      (nextCouple) => {
        queryClient.setQueryData(coupleSpaceKey(coupleId), nextCouple);
        if (nextCouple === null || nextCouple.status === "disconnected") {
          triggerDisconnectSync();
        }
      },
      (error) => {
        if (isPermissionDeniedError(error)) {
          queryClient.setQueryData(coupleSpaceKey(coupleId), null);
          triggerDisconnectSync();
        }
      },
    );
  }, [coupleId, isLive, queryClient, uid]);

  const couple = query.data ?? null;
  const isConnected =
    Boolean(coupleId) && (couple ? couple.status !== "disconnected" : query.isLoading);
  const partner = getPartnerMember(couple, uid);
  const partnerFirstName = getFirstName(partner?.name, "Partner");

  return {
    couple,
    coupleId,
    partner,
    partnerFirstName,
    isConnected,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

export function useActiveCoupleInvite(options?: {
  live?: boolean;
  onAccepted?: (coupleId: string) => void;
}) {
  const activeInviteCode = useAuthStore(
    (state) => state.profile?.activeInviteCode ?? null,
  );
  const coupleId = useAuthStore((state) => state.profile?.coupleId ?? null);

  const queryClient = useQueryClient();
  const isLive = Boolean(options?.live);
  const onAcceptedRef = useRef(options?.onAccepted);
  onAcceptedRef.current = options?.onAccepted;
  const syncedAcceptRef = useRef<string | null>(null);

  const query = useQuery<CoupleInvite | null>({
    queryKey: coupleInviteKey(activeInviteCode),
    queryFn: () =>
      activeInviteCode
        ? fetchCoupleInvite(activeInviteCode)
        : Promise.resolve(null),
    enabled: Boolean(activeInviteCode) && !coupleId,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!isLive || !activeInviteCode || coupleId) return;

    return subscribeCoupleInvite(activeInviteCode, (nextInvite) => {
      queryClient.setQueryData(coupleInviteKey(activeInviteCode), nextInvite);

      if (
        nextInvite?.status === "accepted" &&
        nextInvite.coupleId &&
        syncedAcceptRef.current !== nextInvite.coupleId
      ) {
        const acceptedCoupleId = nextInvite.coupleId;
        syncedAcceptRef.current = acceptedCoupleId;
        void syncAcceptedCoupleInvite(acceptedCoupleId)
          .then(() => {
            const currentUid = useAuthStore.getState().user?.uid ?? null;
            if (currentUid) {
              void queryClient.invalidateQueries({
                queryKey: ["pendingCoupleSpark", currentUid],
              });
            }
            onAcceptedRef.current?.(acceptedCoupleId);
          })
          .catch(() => {
            if (syncedAcceptRef.current === acceptedCoupleId) {
              syncedAcceptRef.current = null;
            }
          });
      }
    });
  }, [activeInviteCode, coupleId, isLive, queryClient]);

  return {
    activeInviteCode,
    invite: query.data ?? null,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    refetch: query.refetch,
  };
}

function useCoupleController() {
  const { showLoading, hideLoading } = useLoading();
  const showToast = useToast((state) => state.showToast);

  const nav = useNavigation<AppNavigationProp>();
  const queryClient = useQueryClient();

  const ensureInviteMutation = useMutation({
    mutationKey: ["getOrCreateCoupleInvite"],
    mutationFn: () => getOrCreateCoupleInvite(),
    onSuccess: (response) => {
      if (response.data) {
        queryClient.setQueryData(
          coupleInviteKey(response.data.code),
          response.data,
        );
      }
    },
    onError: (error) => showToast("failed", error.message),
  });

  const cancelInviteMutation = useMutation({
    mutationKey: ["cancelCoupleInvite"],
    mutationFn: (code: string) => cancelCoupleInvite(code),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (_response, code) => {
      queryClient.setQueryData(coupleInviteKey(code), null);
      showToast("info", "Invitation canceled");
    },
    onError: (error) => showToast("failed", error.message),
  });

  const lookupInviteMutation = useMutation({
    mutationKey: ["lookupCoupleInvite"],
    mutationFn: (code: string) => lookupCoupleInvite(code),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (response) => {
      if (!response.data) return;
      nav.navigate("ConfirmPartner", {
        code: response.data.code,
        partnerName: response.data.inviterName,
      });
    },
    onError: (error) => {
      if (!(error instanceof CoupleLookupError)) {
        showToast("failed", error.message);
      }
    },
  });

  const acceptInviteMutation = useMutation({
    mutationKey: ["acceptCoupleInvite"],
    mutationFn: (code: string) => acceptCoupleInvite(code),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (response) => {
      if (!response.data) return;
      const uid = useAuthStore.getState().user?.uid ?? null;
      void queryClient.invalidateQueries({
        queryKey: coupleSpaceKey(response.data.coupleId),
      });
      if (uid) {
        void queryClient.invalidateQueries({
          queryKey: ["pendingCoupleSpark", uid],
        });
      }
      showToast("success", "You’re connected!");
      nav.replace("PartnerConnected", {
        partnerName: response.data.partnerName,
      });
    },
    onError: (error) => showToast("failed", error.message),
  });

  const disconnectCoupleMutation = useMutation({
    mutationKey: ["disconnectCoupleSpace"],
    mutationFn: async (coupleId: string) => {
      const uid = useAuthStore.getState().user?.uid ?? null;
      const prevProfile = useAuthStore.getState().profile;

      if (prevProfile) {
        useAuthStore.getState().setProfile({
          ...prevProfile,
          coupleId: null,
          mode: "personal",
        });
      }
      clearCoupleQueries(queryClient, uid, coupleId);

      // Allow active couples/{coupleId}/* onSnapshot listeners to detach before Firestore flips status to disconnected.
      await new Promise((resolve) => setTimeout(resolve, 60));

      try {
        return await disconnectCoupleSpace(coupleId);
      } catch (error) {
        if (prevProfile) {
          useAuthStore.getState().setProfile(prevProfile);
        }
        throw error;
      }
    },
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (_response, coupleId) => {
      const uid = useAuthStore.getState().user?.uid ?? null;
      clearCoupleQueries(queryClient, uid, coupleId);
      nav.popTo("MainApp", {
        screen: "Us",
        params: { disconnected: true },
      });
    },
    onError: (error) => showToast("failed", error.message),
  });

  const lookupError =
    lookupInviteMutation.error instanceof CoupleLookupError
      ? lookupInviteMutation.error
      : null;

  return {
    ensureInviteService: () => ensureInviteMutation.mutate(),
    ensuredInvite: ensureInviteMutation.data?.data ?? null,
    isEnsuringInvite: ensureInviteMutation.isPending,
    cancelInviteService: (code: string, onSuccess?: () => void) =>
      cancelInviteMutation.mutate(code, { onSuccess }),
    lookupInviteService: (code: string) => lookupInviteMutation.mutate(code),
    lookupError,
    clearLookupError: lookupInviteMutation.reset,
    acceptInviteService: (code: string) => acceptInviteMutation.mutate(code),
    disconnectCoupleService: (coupleId: string) =>
      disconnectCoupleMutation.mutate(coupleId),
  };
}

export default useCoupleController;
