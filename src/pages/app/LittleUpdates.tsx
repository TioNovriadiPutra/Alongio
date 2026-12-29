import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AppState,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { Notification } from "iconsax-react-nativejs";
import Svg, { Path } from "react-native-svg";
import {
  Button,
  PressableScale,
  PullToRefreshScrollView,
  ScreenHeader,
} from "@src/components/shared";
import {
  LittleUpdateOptionsSheet,
  LittleUpdateRow,
  LittleUpdatesSkeleton,
  LittleUpdateStateCard,
  NotificationPermissionSheet,
} from "@src/components/custom";
import { useLittleUpdates } from "@src/controllers/littleUpdateController";
import {
  groupLittleUpdatesBySection,
  LittleUpdateItem,
  LittleUpdateStateVariant,
} from "@src/interfaces/littleUpdateInterface";
import { useAuthStore } from "@src/stores/authStore";
import { useToast } from "@src/stores/pageStore";
import { colors } from "@src/styles/colors";
import {
  AppNavigationProp,
  LittleUpdatesRouteProp,
} from "@src/utils/navigation";
import { ensureNotificationChannel } from "@src/utils/notificationHelper";

let hasPromptedNotificationsThisSession = false;

const LittleUpdates = () => {
  const [selectedItem, setSelectedItem] = useState<LittleUpdateItem | null>(
    null,
  );
  const [viewState, setViewState] = useState<LittleUpdateStateVariant | null>(
    null,
  );
  const [showPermissionSheet, setShowPermissionSheet] = useState(false);

  const profileMode = useAuthStore((state) => state.profile?.mode ?? "personal");
  const showToast = useToast((state) => state.showToast);

  const nav = useNavigation<AppNavigationProp>();
  const route = useRoute<LittleUpdatesRouteProp>();
  const insets = useSafeAreaInsets();
  const {
    items,
    unreadCount,
    isLoading,
    isError,
    isRefetching,
    isFetchingNextPage,
    hasNextPage,
    isResolvingTarget,
    refetch,
    fetchNextPage,
    markUpdateRead,
    markAllRead,
    resolveTarget,
  } = useLittleUpdates();

  const sections = useMemo(() => groupLittleUpdatesBySection(items), [items]);

  const firstUnreadId = useMemo(() => {
    const first = items.find((entry) => !entry.isRead);
    return first?.id ?? null;
  }, [items]);

  const activeState: LittleUpdateStateVariant | null = useMemo(() => {
    if (viewState) return viewState;
    if (isError && items.length === 0) return "error";
    if (!isLoading && items.length === 0) return "empty";
    return null;
  }, [isError, isLoading, items.length, viewState]);

  const syncDevicePermission = useCallback(async (allowPrompt: boolean) => {
    await ensureNotificationChannel();
    const status = await Notifications.getPermissionsAsync();

    if (status.granted) {
      setShowPermissionSheet(false);
      return;
    }

    if (
      allowPrompt &&
      !hasPromptedNotificationsThisSession &&
      (status.status === "undetermined" || status.canAskAgain)
    ) {
      hasPromptedNotificationsThisSession = true;
      setShowPermissionSheet(true);
    }
  }, []);

  const handleBack = useCallback(() => {
    if (viewState && viewState !== "empty") {
      setViewState(null);
      return;
    }
    if (nav.canGoBack()) {
      nav.goBack();
    }
  }, [nav, viewState]);

  const handleOpenNotificationSettings = useCallback(() => {
    nav.navigate("NotificationSettings");
  }, [nav]);

  const handleMarkAllRead = useCallback(() => {
    if (unreadCount === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    markAllRead();
  }, [markAllRead, unreadCount]);

  const handleOpenResolvedTarget = useCallback(
    async (item: LittleUpdateItem) => {
      if (isResolvingTarget) return;

      const resolved = await resolveTarget(item);
      if (resolved.status !== "ready") {
        setViewState(resolved.status);
        return;
      }

      const spaceTab =
        item.targetVisibility === "Shared"
          ? "shared"
          : item.targetVisibility === "Personal"
            ? "personal"
            : profileMode === "couple"
              ? "shared"
              : "personal";

      switch (item.targetKind) {
        case "task":
          if (item.targetId) {
            nav.navigate("PlanDetail", { id: item.targetId });
          } else {
            nav.navigate("MainApp", {
              screen: "Plans",
              params: { tab: "overview" },
            });
          }
          break;
        case "routine":
          if (item.targetId) {
            nav.navigate("RoutineDetail", { id: item.targetId });
          } else {
            nav.navigate("MainApp", {
              screen: "Plans",
              params: { tab: "routines" },
            });
          }
          break;
        case "diary":
          if (resolved.diaryEntry) {
            nav.navigate("DiaryEntryDetail", { entry: resolved.diaryEntry });
          } else {
            nav.navigate("HeartDiary", { tab: spaceTab });
          }
          break;
        case "dailySpark":
          nav.navigate("DailySpark", { mode: spaceTab });
          break;
        case "sparkList":
          if (item.targetId && item.targetVisibility) {
            nav.navigate("SparkDetail", {
              id: item.targetId,
              visibility: item.targetVisibility,
            });
          } else {
            nav.navigate("SparkList", { tab: spaceTab });
          }
          break;
        case "coupleSpace":
          nav.navigate("MainApp", { screen: "Us" });
          break;
        case "account":
          nav.navigate("AccountSettings");
          break;
        case "togetherGrowth":
          nav.navigate("TogetherGrowth");
          break;
      }
    },
    [isResolvingTarget, nav, profileMode, resolveTarget],
  );

  const handlePressRow = useCallback(
    (item: LittleUpdateItem) => {
      if (!item.isRead) {
        markUpdateRead(item.id, true);
      }
      void handleOpenResolvedTarget(item);
    },
    [handleOpenResolvedTarget, markUpdateRead],
  );

  const handleOpenOptions = useCallback((item: LittleUpdateItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedItem(item);
  }, []);

  const handleToggleReadFromSheet = useCallback(
    (item: LittleUpdateItem) => {
      markUpdateRead(item.id, !item.isRead);
    },
    [markUpdateRead],
  );

  const handleOpenTargetFromSheet = useCallback(
    (item: LittleUpdateItem) => {
      if (!item.isRead) {
        markUpdateRead(item.id, true);
      }
      void handleOpenResolvedTarget(item);
    },
    [handleOpenResolvedTarget, markUpdateRead],
  );

  const handleLoadMore = useCallback(() => {
    if (isFetchingNextPage || !hasNextPage) return;
    void fetchNextPage().then((res) => {
      if (res.isError) {
        showToast("failed", "Couldn’t load earlier updates.");
      }
    });
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, showToast]);

  const handleRefresh = useCallback(() => {
    void refetch().then((res) => {
      if (res.isError) {
        showToast("failed", "Couldn’t refresh updates.");
      }
    });
  }, [refetch, showToast]);

  const handleRetryLoad = useCallback(() => {
    setViewState(null);
    void refetch();
  }, [refetch]);

  const handleAllowNotifications = useCallback(async () => {
    await ensureNotificationChannel();
    const result = await Notifications.requestPermissionsAsync();
    if (!result.granted) {
      setViewState("permission-denied");
    }
  }, []);

  const handleDeclinePermission = useCallback(() => {
    setViewState("permission-denied");
  }, []);

  const handleBackToHome = useCallback(() => {
    nav.popTo("MainApp", { screen: "Home" });
  }, [nav]);

  useEffect(() => {
    if (route.params?.initialState) {
      setViewState(route.params.initialState);
    }
  }, [route.params?.initialState]);

  useEffect(() => {
    void syncDevicePermission(true);

    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void syncDevicePermission(false);
      }
    });

    return () => sub.remove();
  }, [syncDevicePermission]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (selectedItem) {
        setSelectedItem(null);
        return true;
      }
      if (viewState && viewState !== "empty") {
        setViewState(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedItem, viewState]);

  const showUnreadBar = !isLoading && (!activeState || activeState === "empty");

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 48) }]}>
      <ScreenHeader
        title="Little Updates"
        onBack={handleBack}
        right={
          <TouchableOpacity
            style={styles.bellButton}
            onPress={handleOpenNotificationSettings}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Notification preferences"
          >
            <Notification size={20} color={colors["ink"]} />
          </TouchableOpacity>
        }
      />

      {isLoading ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 24) + 12 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <LittleUpdatesSkeleton />
        </ScrollView>
      ) : activeState ? (
        <View style={styles.stateLayout}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {showUnreadBar && (
              <View style={styles.unreadBar}>
                <Text style={styles.caughtUpLabel}>All caught up</Text>
              </View>
            )}

            <LittleUpdateStateCard variant={activeState} />
          </ScrollView>

          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 20) + 8 },
            ]}
          >
            {activeState === "empty" && (
              <Button
                mode="secondary"
                label="Back to Home"
                onPress={handleBackToHome}
              />
            )}

            {activeState === "error" && (
              <Button label="Try again" onPress={handleRetryLoad} />
            )}

            {(activeState === "permission-denied" ||
              activeState === "device-disabled") && (
              <View style={styles.stackedFooter}>
                <Button
                  label="Open notification preferences"
                  onPress={handleOpenNotificationSettings}
                />
                <Button
                  mode="secondary"
                  label="Back to updates"
                  onPress={() => setViewState(null)}
                />
              </View>
            )}

            {(activeState === "deleted" ||
              activeState === "inaccessible" ||
              activeState === "unshared") && (
              <Button
                mode="secondary"
                label="Back to updates"
                onPress={() => setViewState(null)}
              />
            )}
          </View>
        </View>
      ) : (
        <View style={styles.stateLayout}>
          {showUnreadBar && (
            <View style={[styles.unreadBar, styles.fixedUnreadBar]}>
              {unreadCount > 0 ? (
                <>
                  <View style={styles.unreadCountGroup}>
                    <View style={styles.unreadCountPill}>
                      <Text style={styles.unreadCountText}>{unreadCount}</Text>
                    </View>
                    <Text style={styles.unreadLabel}>unread</Text>
                  </View>

                  <PressableScale
                    scaleTo={0.96}
                    style={styles.markAllButton}
                    onPress={handleMarkAllRead}
                    accessibilityRole="button"
                    accessibilityLabel="Mark all as read"
                  >
                    <View pointerEvents="none">
                      <Svg
                        width={18}
                        height={18}
                        viewBox="0 0 18 18"
                        accessible={false}
                      >
                        <Path
                          d="M2.2 9.4L5.5 12.7L11.8 5.4M7.2 12.7L15.6 5.4"
                          fill="none"
                          stroke={colors["ink"]}
                          strokeWidth={1.8}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </Svg>
                    </View>
                    <Text style={styles.markAllText}>Mark all as read</Text>
                  </PressableScale>
                </>
              ) : (
                <Text style={styles.caughtUpLabel}>All caught up</Text>
              )}
            </View>
          )}

          <PullToRefreshScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              { paddingBottom: Math.max(insets.bottom, 20) + 16 },
            ]}
            showsVerticalScrollIndicator={false}
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            onEndReached={hasNextPage ? handleLoadMore : undefined}
          >
            {sections.map((section) => (
              <View key={section.title} style={styles.section}>
                <Text style={styles.sectionTitle}>{section.title}</Text>

                <View style={styles.sectionList}>
                  {section.items.map((item) => (
                    <LittleUpdateRow
                      key={item.id}
                      item={item}
                      showQuickOptionsHint={item.id === firstUnreadId}
                      onPress={handlePressRow}
                      onOpenOptions={handleOpenOptions}
                    />
                  ))}
                </View>
              </View>
            ))}

            {isFetchingNextPage && (
              <View
                style={styles.loadingMoreRow}
                accessibilityRole="progressbar"
                accessibilityLabel="Loading earlier updates"
              >
                <View style={styles.loadingDots}>
                  <View style={[styles.loadingDot, styles.loadingDotActive]} />
                  <View style={styles.loadingDot} />
                  <View style={styles.loadingDot} />
                </View>
                <Text style={styles.loadingMoreText}>
                  Loading earlier updates…
                </Text>
              </View>
            )}

            {!hasNextPage && !isFetchingNextPage && items.length > 0 && (
              <View style={styles.endOfFeedRow}>
                <Text style={styles.endOfFeedText}>
                  You’ve reached the end of your updates.
                </Text>
              </View>
            )}
          </PullToRefreshScrollView>
        </View>
      )}

      {selectedItem && (
        <LittleUpdateOptionsSheet
          item={selectedItem}
          onToggleRead={handleToggleReadFromSheet}
          onOpenTarget={handleOpenTargetFromSheet}
          onClose={() => setSelectedItem(null)}
        />
      )}

      {showPermissionSheet && (
        <NotificationPermissionSheet
          title="Allow notifications?"
          description="Get device alerts for the reminders and shared updates you choose."
          allowLabel="Allow notifications"
          cancelLabel="Not now"
          onAllow={handleAllowNotifications}
          onCancel={handleDeclinePermission}
          onClose={() => setShowPermissionSheet(false)}
        />
      )}
    </View>
  );
};

export default LittleUpdates;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors["cream"],
  },
  bellButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors["lavender"],
    alignItems: "center",
    justifyContent: "center",
  },
  stateLayout: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 16,
  },
  unreadBar: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  fixedUnreadBar: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
  },
  unreadCountGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  unreadCountPill: {
    minWidth: 32,
    height: 28,
    borderRadius: 14,
    paddingHorizontal: 10,
    backgroundColor: colors["indigo"],
    alignItems: "center",
    justifyContent: "center",
  },
  unreadCountText: {
    fontFamily: "DMBold",
    fontSize: 13.5,
    color: colors["ink"],
  },
  unreadLabel: {
    fontFamily: "DMBold",
    fontSize: 14,
    color: colors["ink"],
  },
  caughtUpLabel: {
    fontFamily: "DMBold",
    fontSize: 14,
    color: colors["ink"],
  },
  markAllButton: {
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: colors["lavender"],
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  markAllText: {
    fontFamily: "DMBold",
    fontSize: 13.5,
    color: colors["ink"],
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontFamily: "SpaceBold",
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.5,
    color: colors["ink"],
  },
  sectionList: {
    gap: 10,
  },
  loadingMoreRow: {
    paddingTop: 8,
    paddingBottom: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  loadingDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  loadingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors["lavender"],
  },
  loadingDotActive: {
    backgroundColor: colors["indigo"],
  },
  loadingMoreText: {
    fontFamily: "DMMedium",
    fontSize: 13,
    lineHeight: 18,
    color: colors["muted"],
  },
  endOfFeedRow: {
    paddingTop: 12,
    paddingBottom: 4,
    alignItems: "center",
  },
  endOfFeedText: {
    fontFamily: "DMRegular",
    fontSize: 13,
    lineHeight: 18,
    color: colors["muted"],
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors["cream"],
  },
  stackedFooter: {
    gap: 12,
  },
});
