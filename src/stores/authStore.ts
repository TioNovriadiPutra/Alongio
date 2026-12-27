import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthStateType } from "@src/interfaces/stateInterface";
import { create } from "zustand";

export const LEGACY_READY_UID = "__legacy__";

export const useAuthStore = create<AuthStateType>((set, get) => ({
  user: null,
  profile: null,
  isReady: false,
  readyUid: null,
  isChecking: true,
  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  setChecking: (isChecking) => set({ isChecking }),
  setReady: async (val, uid) => {
    const targetUid = val ? (uid ?? get().user?.uid ?? null) : null;
    const nextReady = Boolean(targetUid);

    set({ isReady: nextReady, readyUid: targetUid });

    try {
      if (targetUid) {
        await AsyncStorage.setItem("@isReady", targetUid);
      } else {
        await AsyncStorage.removeItem("@isReady");
      }
    } catch (error) {
      if (__DEV__) {
        console.warn("[authStore] AsyncStorage setReady error:", error);
      }
    }
  },
  hydrateReady: async () => {
    try {
      const stored = await AsyncStorage.getItem("@isReady");
      if (!stored) {
        set({ isReady: false, readyUid: null });
        return;
      }
      const readyUid = stored === "true" ? LEGACY_READY_UID : stored;
      set({ isReady: true, readyUid });
    } catch (error) {
      if (__DEV__) {
        console.warn("[authStore] AsyncStorage hydrateReady error:", error);
      }
      set({ isReady: false, readyUid: null });
    }
  },
}));
