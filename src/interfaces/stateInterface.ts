import type { User } from "@react-native-firebase/auth";
import type { PlusSubscription } from "@src/interfaces/plusInterface";

export type LoadingStateType = {
  show: boolean;
  pendingCount: number;
  showLoading: () => void;
  hideLoading: () => void;
};

export type TaskSyncStateType = {
  syncingIds: Record<string, boolean>;
  setTaskSyncing: (id: string, syncing: boolean) => void;
  clearTaskSyncing: () => void;
};

export type ToastStateType = {
  show: boolean;
  type: "success" | "failed" | "info";
  message: string;
  showToast: (type: "success" | "failed" | "info", message: string) => void;
  hideToast: () => void;
};

export type UserMode = "personal" | "couple";

export type NotificationPreferences = {
  taskReminders: boolean;
  sharedActivity: boolean;
  sharedDiary: boolean;
  sparkReminders: boolean;
  partnerUpdates: boolean;
  togetherGrowth: boolean;
};

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  taskReminders: true,
  sharedActivity: true,
  sharedDiary: true,
  sparkReminders: true,
  partnerUpdates: true,
  togetherGrowth: true,
};

export type UserProfile = {
  email: string | null;
  username: string | null;
  profile_pic: string | null;
  mode: UserMode;
  coupleId: string | null;
  activeInviteCode: string | null;
  notifications: NotificationPreferences;
  personalizeSparks: boolean;
  isPlus: boolean;
  plusSubscription: PlusSubscription | null;
};

export type AuthStateType = {
  user: User | null;
  profile: UserProfile | null;
  isReady: boolean;
  readyUid: string | null;
  isChecking: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setChecking: (val: boolean) => void;
  setReady: (val: boolean, uid?: string | null) => Promise<void>;
  hydrateReady: () => Promise<void>;
};
