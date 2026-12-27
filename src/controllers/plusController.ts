import { useEffect, useRef } from "react";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCoupleSpace } from "@src/controllers/coupleController";
import { BillingInvoiceItem } from "@src/interfaces/billingInterface";
import {
  detectPlusCurrency,
  formatPlusDate,
  PlusCurrencyCode,
  PlusPlanPeriod,
  PlusSubscription,
} from "@src/interfaces/plusInterface";
import {
  activateSandboxPlus,
  cancelSandboxPlus,
  getBillingInvoices,
  restorePlusEntitlement,
  syncCouplePlusEntitlement,
} from "@src/services/plusService";
import { useAuthStore } from "@src/stores/authStore";
import { useLoading, useToast } from "@src/stores/pageStore";
import { AppNavigationProp } from "@src/utils/navigation";

export const billingInvoicesKey = (uid: string | null) =>
  ["billingInvoices", uid] as const;

export function useAlongioPlus() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const profile = useAuthStore((state) => state.profile);
  const { couple, coupleId, isConnected, partnerFirstName } = useCoupleSpace();
  const syncedCoupleRef = useRef<string | null>(null);

  const ownPlus = Boolean(profile?.isPlus);
  const sharedPlus = Boolean(isConnected && couple?.isPlus);
  const isPlus = ownPlus || sharedPlus;

  const subscription: PlusSubscription | null = ownPlus
    ? (profile?.plusSubscription ?? null)
    : sharedPlus
      ? (couple?.plusSubscription ?? null)
      : null;

  const isOwnSubscription = Boolean(
    ownPlus || (subscription && uid && subscription.ownerUid === uid),
  );
  const isSharedFromPartner = Boolean(isPlus && !isOwnSubscription);
  const plan: PlusPlanPeriod = subscription?.plan ?? "yearly";
  const currency: PlusCurrencyCode =
    subscription?.currency ?? detectPlusCurrency();
  const renewalDateLabel = subscription?.renewsAtMs
    ? formatPlusDate(subscription.renewsAtMs)
    : "—";

  // Propagate One Plan for Two automatically via server Admin SDK when a Plus subscriber pairs.
  useEffect(() => {
    if (!ownPlus || !isConnected || !coupleId || couple?.isPlus) {
      return;
    }
    if (syncedCoupleRef.current === coupleId) return;
    syncedCoupleRef.current = coupleId;
    void syncCouplePlusEntitlement().then((ok) => {
      if (!ok && syncedCoupleRef.current === coupleId) {
        syncedCoupleRef.current = null;
      }
    });
  }, [couple?.isPlus, coupleId, isConnected, ownPlus]);

  return {
    isPlus,
    isOwnSubscription,
    isSharedFromPartner,
    subscription,
    plan,
    currency,
    renewalDateLabel,
    partnerFirstName,
    isConnected,
  };
}

export function useBillingInvoices() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const query = useQuery<BillingInvoiceItem[]>({
    queryKey: billingInvoicesKey(uid),
    queryFn: getBillingInvoices,
    enabled: Boolean(uid),
    staleTime: 60_000,
    retry: false,
  });

  return {
    invoices: query.data ?? [],
    isLoading: Boolean(uid) && query.isLoading,
    isRefetching: query.isRefetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}

function usePlusController() {
  const { showLoading, hideLoading } = useLoading();
  const showToast = useToast((state) => state.showToast);
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const nav = useNavigation<AppNavigationProp>();
  const queryClient = useQueryClient();

  const invalidatePlusQueries = () => {
    void queryClient.invalidateQueries({ queryKey: billingInvoicesKey(uid) });
    void queryClient.invalidateQueries({ queryKey: ["sparkMagicUsage", uid] });
    void queryClient.invalidateQueries({ queryKey: ["sparkArchive", uid] });
  };

  const activatePlusMutation = useMutation({
    mutationKey: ["activateSandboxPlus"],
    mutationFn: (params: {
      plan: PlusPlanPeriod;
      currency: PlusCurrencyCode;
    }) =>
      activateSandboxPlus({
        plan: params.plan,
        currency: params.currency,
      }),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (_response, variables) => {
      invalidatePlusQueries();
      nav.replace("AlongioPlusWelcome", {
        plan: variables.plan,
        currency: variables.currency,
      });
    },
    onError: (error) => showToast("failed", error.message),
  });

  const cancelPlusMutation = useMutation({
    mutationKey: ["cancelSandboxPlus"],
    mutationFn: () => cancelSandboxPlus(),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (response) => {
      invalidatePlusQueries();
      showToast("info", response.message);
      if (nav.canGoBack()) {
        nav.goBack();
      }
    },
    onError: (error) => showToast("failed", error.message),
  });

  const restorePlusMutation = useMutation({
    mutationKey: ["restorePlusEntitlement"],
    mutationFn: () => restorePlusEntitlement(),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (response) => {
      invalidatePlusQueries();
      showToast(
        response.data?.isPlus ? "success" : "info",
        response.message,
      );
    },
    onError: (error) => showToast("failed", error.message),
  });

  return {
    activatePlus: activatePlusMutation.mutate,
    cancelPlus: cancelPlusMutation.mutate,
    restorePlus: restorePlusMutation.mutate,
    isMutatingPlus:
      activatePlusMutation.isPending ||
      cancelPlusMutation.isPending ||
      restorePlusMutation.isPending,
  };
}

export default usePlusController;
