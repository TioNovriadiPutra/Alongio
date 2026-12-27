import { useNavigation } from "@react-navigation/native";
import { useMutation } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { clearAllPendingToggles } from "@src/controllers/plannerController";
import { clearAllPendingCheckIns } from "@src/controllers/routineController";
import { resetSparkTapRateLimit } from "@src/controllers/sparkController";
import {
  NotificationPreferences,
  UserMode,
} from "@src/interfaces/stateInterface";
import { getTasks } from "@src/services/plannerService";
import { getRoutines } from "@src/services/routineService";
import {
  changeAccountPassword,
  ChangeAccountPasswordInput,
  logoutAccount,
  updateExperienceMode,
  updateNotificationPreferences,
  updatePersonalizeSparks,
  updateProfile,
  UpdateProfileInput,
} from "@src/services/profileService";
import { useAuthStore } from "@src/stores/authStore";
import { useLoading, useTaskSync, useToast } from "@src/stores/pageStore";
import { AppNavigationProp } from "@src/utils/navigation";
import {
  cancelAllRoutineReminders,
  cancelAllTaskReminders,
  syncAllRoutineReminders,
  syncAllTaskReminders,
} from "@src/utils/notificationHelper";
import { queryClient } from "@src/utils/queryClient";

function useProfileController() {
  const { showLoading, hideLoading } = useLoading();
  const showToast = useToast((state) => state.showToast);
  const setUser = useAuthStore((state) => state.setUser);
  const setReady = useAuthStore((state) => state.setReady);
  const setProfile = useAuthStore((state) => state.setProfile);

  const nav = useNavigation<AppNavigationProp>();

  const resyncLocalReminders = (
    enabled: boolean,
    nextMode: UserMode,
  ) => {
    if (!enabled) {
      void cancelAllTaskReminders();
      void cancelAllRoutineReminders();
      return;
    }
    const coupleId = useAuthStore.getState().profile?.coupleId ?? null;
    const includeShared = Boolean(coupleId) && nextMode !== "personal";
    const fetchCoupleId = includeShared ? coupleId : null;
    void Promise.all([
      getTasks(fetchCoupleId)
        .then((tasks) => syncAllTaskReminders(tasks, true, includeShared))
        .catch(() => null),
      getRoutines(fetchCoupleId)
        .then((routines) =>
          syncAllRoutineReminders(routines, true, includeShared),
        )
        .catch(() => null),
    ]);
  };

  const updateModeMutation = useMutation({
    mutationKey: ["updateExperienceMode"],
    mutationFn: (mode: UserMode) => updateExperienceMode(mode),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (response, mode) => {
      const nextMode = response.data ?? mode;
      const enabled =
        useAuthStore.getState().profile?.notifications.taskReminders ?? true;
      resyncLocalReminders(enabled, nextMode);
      nav.popTo("MainApp", {
        screen: "Me",
        params: { switchedMode: nextMode },
      });
    },
    onError: (error) => showToast("failed", error.message),
  });

  const updateProfileMutation = useMutation({
    mutationKey: ["updateProfile"],
    mutationFn: (body: UpdateProfileInput) => {
      const profile = useAuthStore.getState().profile;
      return updateProfile(
        body,
        profile?.coupleId ?? null,
        profile?.activeInviteCode ?? null,
      );
    },
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: () => {
      nav.popTo("MainApp", {
        screen: "Me",
        params: { profileUpdated: true },
      });
    },
    onError: (error) => showToast("failed", error.message),
  });

  const changePasswordMutation = useMutation({
    mutationKey: ["changeAccountPassword"],
    mutationFn: (body: ChangeAccountPasswordInput) =>
      changeAccountPassword(body),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: () => {
      nav.popTo("AccountSettings", { passwordUpdated: true });
    },
  });

  const logoutMutation = useMutation({
    mutationKey: ["logoutAccount"],
    mutationFn: async () => {
      const prevUser = useAuthStore.getState().user;
      const prevProfile = useAuthStore.getState().profile;

      clearAllPendingToggles();
      clearAllPendingCheckIns();
      resetSparkTapRateLimit();
      useTaskSync.getState().clearTaskSyncing();
      useToast.getState().hideToast();
      void cancelAllTaskReminders();
      void cancelAllRoutineReminders();
      void Notifications.dismissAllNotificationsAsync().catch(() => null);

      // Detach active Firestore listeners by unmounting AppRoute before revoking auth token.
      void queryClient.cancelQueries();
      setUser(null);
      setProfile(null);
      useLoading.getState().hideLoading();
      await new Promise((resolve) => setTimeout(resolve, 0));

      try {
        const res = await logoutAccount();
        void setReady(false);
        queryClient.clear();
        return res;
      } catch (error) {
        setUser(prevUser);
        setProfile(prevProfile);
        throw error;
      }
    },
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => showToast("failed", error.message),
  });

  const updateNotificationsMutation = useMutation({
    mutationKey: ["updateNotificationPreferences"],
    mutationFn: (notifications: NotificationPreferences) =>
      updateNotificationPreferences(notifications),
    onSuccess: (_response, notifications) => {
      const currentMode = useAuthStore.getState().profile?.mode ?? "couple";
      resyncLocalReminders(notifications.taskReminders, currentMode);
    },
    onError: (error) => showToast("failed", error.message),
  });

  const updatePersonalizeSparksMutation = useMutation({
    mutationKey: ["updatePersonalizeSparks"],
    mutationFn: (enabled: boolean) => updatePersonalizeSparks(enabled),
    onError: (error) => showToast("failed", error.message),
  });

  return {
    updateModeService: (mode: UserMode) => updateModeMutation.mutate(mode),
    updateProfileService: (body: UpdateProfileInput) =>
      updateProfileMutation.mutate(body),
    changePasswordService: (body: ChangeAccountPasswordInput) =>
      changePasswordMutation.mutate(body),
    changePasswordError: changePasswordMutation.error?.message ?? null,
    clearChangePasswordError: changePasswordMutation.reset,
    logoutService: () => logoutMutation.mutate(),
    updateNotificationsService: (
      notifications: NotificationPreferences,
      onError?: () => void,
    ) => updateNotificationsMutation.mutate(notifications, { onError }),
    updatePersonalizeSparksService: (
      enabled: boolean,
      onError?: () => void,
    ) => updatePersonalizeSparksMutation.mutate(enabled, { onError }),
    isUpdatingPersonalizeSparks: updatePersonalizeSparksMutation.isPending,
  };
}

export default useProfileController;
