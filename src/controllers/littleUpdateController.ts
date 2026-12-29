import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  LittleUpdateItem,
} from "@src/interfaces/littleUpdateInterface";
import {
  getLittleUpdatesPage,
  LittleUpdatesPage,
  markAllLittleUpdatesRead,
  markLittleUpdateRead,
  ResolvedLittleUpdateTarget,
  resolveLittleUpdateTarget,
  subscribeUnreadLittleUpdates,
} from "@src/services/littleUpdateService";
import { useAuthStore } from "@src/stores/authStore";
import { useToast } from "@src/stores/pageStore";

export const littleUpdatesKey = (uid: string | null) =>
  ["littleUpdates", uid] as const;

export function useLittleUpdates() {
  const [liveUnreadIds, setLiveUnreadIds] = useState<string[] | null>(null);

  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const coupleId = useAuthStore((state) => state.profile?.coupleId ?? null);
  const showToast = useToast((state) => state.showToast);

  const queryClient = useQueryClient();
  const prevUnreadKeyRef = useRef<string | null>(null);

  const query = useInfiniteQuery({
    queryKey: littleUpdatesKey(uid),
    queryFn: ({ pageParam }) => getLittleUpdatesPage(pageParam),
    initialPageParam: null as LittleUpdatesPage["nextCursor"],
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor : undefined,
    enabled: Boolean(uid),
    staleTime: 30_000,
  });

  const items = useMemo(() => {
    const pages = query.data?.pages ?? [];
    const seen = new Set<string>();
    const flat: LittleUpdateItem[] = [];
    for (const page of pages) {
      for (const item of page.items) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        flat.push(item);
      }
    }
    return flat;
  }, [query.data?.pages]);

  const unreadCount = useMemo(() => {
    if (liveUnreadIds !== null) return liveUnreadIds.length;
    return items.filter((item) => !item.isRead).length;
  }, [items, liveUnreadIds]);

  const patchItemReadInCache = useCallback(
    (id: string, isRead: boolean) => {
      queryClient.setQueryData<InfiniteData<LittleUpdatesPage>>(
        littleUpdatesKey(uid),
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.id === id ? { ...item, isRead } : item,
              ),
            })),
          };
        },
      );
    },
    [queryClient, uid],
  );

  const markReadMutation = useMutation({
    mutationKey: ["markLittleUpdateRead"],
    mutationFn: ({ id, isRead }: { id: string; isRead: boolean }) =>
      markLittleUpdateRead(id, isRead),
    onMutate: ({ id, isRead }) => {
      const previous = queryClient.getQueryData<InfiniteData<LittleUpdatesPage>>(
        littleUpdatesKey(uid),
      );
      patchItemReadInCache(id, isRead);
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(littleUpdatesKey(uid), context.previous);
      }
      showToast("failed", error.message);
    },
  });

  const markAllReadMutation = useMutation({
    mutationKey: ["markAllLittleUpdatesRead"],
    mutationFn: markAllLittleUpdatesRead,
    onMutate: () => {
      const previous = queryClient.getQueryData<InfiniteData<LittleUpdatesPage>>(
        littleUpdatesKey(uid),
      );
      queryClient.setQueryData<InfiniteData<LittleUpdatesPage>>(
        littleUpdatesKey(uid),
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) => ({ ...item, isRead: true })),
            })),
          };
        },
      );
      setLiveUnreadIds([]);
      return { previous };
    },
    onSuccess: (res) => {
      showToast("success", res.message);
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(littleUpdatesKey(uid), context.previous);
      }
      showToast("failed", error.message);
    },
  });

  const resolveTargetMutation = useMutation({
    mutationKey: ["resolveLittleUpdateTarget"],
    mutationFn: (item: LittleUpdateItem) =>
      resolveLittleUpdateTarget(item, coupleId),
  });

  const markUpdateRead = useCallback(
    (id: string, isRead: boolean) => {
      markReadMutation.mutate({ id, isRead });
    },
    [markReadMutation],
  );

  const markAllRead = useCallback(() => {
    if (markAllReadMutation.isPending || unreadCount === 0) return;
    markAllReadMutation.mutate();
  }, [markAllReadMutation, unreadCount]);

  const resolveTarget = useCallback(
    async (item: LittleUpdateItem): Promise<ResolvedLittleUpdateTarget> => {
      return resolveTargetMutation.mutateAsync(item);
    },
    [resolveTargetMutation],
  );

  useEffect(() => {
    setLiveUnreadIds(null);
    prevUnreadKeyRef.current = null;
    if (!uid) return;

    return subscribeUnreadLittleUpdates(uid, (unreadIds) => {
      setLiveUnreadIds(unreadIds);
      const nextKey = [...unreadIds].sort().join(",");
      if (
        prevUnreadKeyRef.current !== null &&
        prevUnreadKeyRef.current !== nextKey
      ) {
        void queryClient.invalidateQueries({
          queryKey: littleUpdatesKey(uid),
        });
      }
      prevUnreadKeyRef.current = nextKey;
    });
  }, [queryClient, uid]);

  return {
    items,
    unreadCount,
    isLoading: query.isLoading,
    isError: query.isError,
    isRefetching: query.isRefetching && !query.isFetchingNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    isResolvingTarget: resolveTargetMutation.isPending,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    markUpdateRead,
    markAllRead,
    resolveTarget,
  };
}
