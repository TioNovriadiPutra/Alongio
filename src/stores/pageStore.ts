import {
  LoadingStateType,
  TaskSyncStateType,
  ToastStateType,
} from "@src/interfaces/stateInterface";
import { create } from "zustand";

export const useLoading = create<LoadingStateType>((set) => ({
  show: false,
  pendingCount: 0,
  showLoading: () =>
    set((state) => {
      const next = state.pendingCount + 1;
      return { pendingCount: next, show: next > 0 };
    }),
  hideLoading: () =>
    set((state) => {
      const next = Math.max(0, state.pendingCount - 1);
      return { pendingCount: next, show: next > 0 };
    }),
}));

export const useTaskSync = create<TaskSyncStateType>((set) => ({
  syncingIds: {},
  setTaskSyncing: (id, syncing) =>
    set((state) => {
      if (syncing) {
        return { syncingIds: { ...state.syncingIds, [id]: true } };
      }
      const { [id]: _, ...rest } = state.syncingIds;
      return { syncingIds: rest };
    }),
  clearTaskSyncing: () => set({ syncingIds: {} }),
}));

export const useToast = create<ToastStateType>((set) => ({
  show: false,
  type: "failed",
  message: "",
  showToast: (type, message) => set({ show: true, type, message }),
  hideToast: () => set({ show: false, type: "failed", message: "" }),
}));
