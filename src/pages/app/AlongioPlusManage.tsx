import { useCallback } from "react";
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import Svg, { Path, Rect } from "react-native-svg";
import { ArrowRight2 } from "iconsax-react-nativejs";
import {
  MascotAnimation,
  PressableScale,
  ScreenHeader,
} from "@src/components/shared";
import usePlusController, {
  useAlongioPlus,
} from "@src/controllers/plusController";
import { useSparkMagicUsage } from "@src/controllers/sparkController";
import {
  PLUS_OFFERS,
  PLUS_SPARK_STAR_PATH,
} from "@src/interfaces/plusInterface";
import { useToast } from "@src/stores/pageStore";
import { colors } from "@src/styles/colors";
import {
  AlongioPlusManageRouteProp,
  AppNavigationProp,
} from "@src/utils/navigation";

const STORE_SUBSCRIPTIONS_URL =
  Platform.OS === "ios"
    ? "https://apps.apple.com/account/subscriptions"
    : "https://play.google.com/store/account/subscriptions";
const MANAGE_HERO_LOTTIE = require("@src/assets/animations/plus-manage-hero.json");

const AlongioPlusManage = () => {
  const showToast = useToast((state) => state.showToast);

  const nav = useNavigation<AppNavigationProp>();
  const route = useRoute<AlongioPlusManageRouteProp>();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const {
    isPlus,
    isSharedFromPartner,
    subscription,
    plan: activePlan,
    currency: activeCurrency,
    renewalDateLabel,
    isConnected,
    partnerFirstName,
  } = useAlongioPlus();
  const { cancelPlus, restorePlus, isMutatingPlus } = usePlusController();
  const { usage, remaining } = useSparkMagicUsage();

  const plan = subscription?.plan ?? route.params?.plan ?? activePlan;
  const currency =
    subscription?.currency ?? route.params?.currency ?? activeCurrency;
  const offer = PLUS_OFFERS[currency];
  const isYearly = plan === "yearly";

  const planTitle = isYearly
    ? "Alongio Plus · Yearly"
    : "Alongio Plus · Monthly";
  const manageSubRate = isYearly
    ? offer.yearlyManageSub
    : offer.monthlyManageSub;
  const compactRate = isYearly
    ? offer.yearlyCompactRate
    : offer.monthlyCompactRate;
  const renewalPrefix = subscription?.status === "trial" ? "Trial ends" : "Renews";
  const sharedText = isSharedFromPartner
    ? `Shared via ${partnerFirstName}’s plan`
    : isConnected
      ? `Shared automatically with ${partnerFirstName}`
      : "Covers your partner once connected";
  const meterRatio =
    usage.limit > 0 ? Math.max(0, Math.min(1, remaining / usage.limit)) : 0;

  const handleViewPlans = useCallback(() => {
    nav.navigate("AlongioPlusPaywall", {
      initialPlan: plan,
      currency,
    });
  }, [currency, nav, plan]);

  const handleManageStore = useCallback(async () => {
    if (isSharedFromPartner) {
      showToast(
        "info",
        `Your Plus plan is managed from ${partnerFirstName}’s account.`,
      );
      return;
    }

    if (subscription?.source === "sandbox") {
      Alert.alert(
        "Manage Sandbox Plan",
        "This Plus plan is active in local sandbox mode. You can switch back to Free to test paywall gates.",
        [
          { text: "Keep Plus", style: "cancel" },
          {
            text: "Cancel Sandbox Plan",
            style: "destructive",
            onPress: () => cancelPlus(),
          },
        ],
      );
      return;
    }

    try {
      await Linking.openURL(STORE_SUBSCRIPTIONS_URL);
    } catch {
      showToast("failed", "Couldn't open store subscription settings.");
    }
  }, [
    cancelPlus,
    isSharedFromPartner,
    partnerFirstName,
    showToast,
    subscription?.source,
  ]);

  const handleRestorePurchases = useCallback(() => {
    if (isMutatingPlus) return;
    restorePlus();
  }, [isMutatingPlus, restorePlus]);

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 48) }]}>
      <ScreenHeader
        title="Alongio Plus"
        right={
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>
              {isPlus ? "Active" : "Free"}
            </Text>
          </View>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) + 12 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.activePlanCard}>
          <View style={styles.planArtOverlay} pointerEvents="box-none">
            <MascotAnimation
              source={MANAGE_HERO_LOTTIE}
              aspectRatio={130 / 110}
              borderRadius={0}
              isActive={isFocused}
              tapToReplay
            />
          </View>

          <View style={styles.planPill}>
            <View pointerEvents="none">
              <Svg width={11} height={11} viewBox="0 0 24 24">
                <Path d={PLUS_SPARK_STAR_PATH} fill={colors["ink"]} />
              </Svg>
            </View>
            <Text style={styles.planPillText}>ONE PLAN FOR TWO · ACTIVE</Text>
          </View>

          <View style={styles.planTitleBlock}>
            <Text style={styles.planTitle}>{planTitle}</Text>
            <Text style={styles.planRenewal}>
              {`${manageSubRate} · ${renewalPrefix} ${renewalDateLabel}`}
            </Text>
          </View>

          <View style={styles.sharedStrip}>
            <View style={styles.pairRow}>
              <View style={styles.miaDot} />
              <View style={styles.alexDot} />
              <Text style={styles.sharedText} numberOfLines={1}>
                {sharedText}
              </Text>
            </View>

            <View pointerEvents="none">
              <Svg width={14} height={14} viewBox="0 0 14 14">
                <Path
                  d="M2.2 7.4 L5.5 10.7 L11.8 3.6"
                  fill="none"
                  stroke={colors["ink"]}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          </View>
        </View>

        <View style={styles.usageCard}>
          <Text style={styles.eyebrow}>THIS MONTH’S ALLOWANCE</Text>

          <View style={styles.meterBlock}>
            <View style={styles.meterTopRow}>
              <Text style={styles.meterTitle}>Spark Magic AI</Text>
              <Text style={styles.meterCount}>
                {`${remaining} of ${usage.limit} left`}
              </Text>
            </View>

            <View style={styles.barTrack}>
              <View
                style={[styles.barFill, { width: `${meterRatio * 100}%` }]}
              />
            </View>
          </View>

          <View style={styles.quotaPillsRow}>
            <View style={styles.quotaPillYellow}>
              <Text style={styles.quotaPillText}>All 7 decks unlocked</Text>
            </View>
            <View style={styles.quotaPillLavender}>
              <Text style={styles.quotaPillText}>Unlimited archive</Text>
            </View>
          </View>
        </View>

        <View style={styles.actionsSection}>
          <Text style={styles.sectionEyebrow}>PLAN & BILLING</Text>

          <PressableScale
            scaleTo={0.98}
            haptic
            style={styles.actionRow}
            onPress={handleViewPlans}
            accessibilityRole="button"
            accessibilityLabel={`View plans and upcoming tiers, ${compactRate}, More tiers coming`}
          >
            <View
              style={[styles.actionWell, { backgroundColor: colors["yellow"] }]}
            >
              <View pointerEvents="none">
                <Svg width={15} height={15} viewBox="0 0 24 24">
                  <Path d={PLUS_SPARK_STAR_PATH} fill={colors["ink"]} />
                </Svg>
              </View>
            </View>

            <View style={styles.actionText}>
              <Text style={styles.actionTitle}>View plans & upcoming tiers</Text>
              <Text style={styles.actionSub}>
                {`${compactRate} · More tiers coming`}
              </Text>
            </View>

            <ArrowRight2 size={18} color={colors["ink"]} />
          </PressableScale>

          <PressableScale
            scaleTo={0.98}
            haptic
            style={styles.actionRow}
            onPress={handleManageStore}
            accessibilityRole="button"
            accessibilityLabel="Manage store subscription, Update billing or cancel anytime"
          >
            <View
              style={[styles.actionWell, { backgroundColor: colors["green"] }]}
            >
              <View pointerEvents="none">
                <Svg width={17} height={17} viewBox="0 0 18 18">
                  <Rect
                    x={2.5}
                    y={4.5}
                    width={10}
                    height={10.5}
                    rx={2.2}
                    fill="none"
                    stroke={colors["ink"]}
                    strokeWidth={1.8}
                  />
                  <Path
                    d="M5.5 4.5 V3.6 C5.5 2.7 6.2 2 7.1 2 H13.9 C14.8 2 15.5 2.7 15.5 3.6 V11.4 C15.5 12.3 14.8 13 13.9 13 H12.5"
                    fill="none"
                    stroke={colors["ink"]}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  />
                </Svg>
              </View>
            </View>

            <View style={styles.actionText}>
              <Text style={styles.actionTitle}>Manage store subscription</Text>
              <Text style={styles.actionSub}>
                {isSharedFromPartner
                  ? `Managed by ${partnerFirstName}’s store account`
                  : "Update billing or cancel anytime"}
              </Text>
            </View>

            <ArrowRight2 size={18} color={colors["ink"]} />
          </PressableScale>

          <PressableScale
            scaleTo={0.98}
            haptic
            style={styles.actionRow}
            onPress={handleRestorePurchases}
            accessibilityRole="button"
            accessibilityLabel="Restore purchases, Sync your App Store or Play receipt"
          >
            <View
              style={[styles.actionWell, { backgroundColor: colors["cream"] }]}
            >
              <View pointerEvents="none">
                <Svg width={15} height={15} viewBox="0 0 14 14">
                  <Path
                    d="M2.2 7.4 L5.5 10.7 L11.8 3.6"
                    fill="none"
                    stroke={colors["ink"]}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
            </View>

            <View style={styles.actionText}>
              <Text style={styles.actionTitle}>Restore purchases</Text>
              <Text style={styles.actionSub}>
                Sync your App Store or Play receipt
              </Text>
            </View>

            <ArrowRight2 size={18} color={colors["ink"]} />
          </PressableScale>
        </View>
      </ScrollView>
    </View>
  );
};

export default AlongioPlusManage;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors["cream"],
  },
  activeBadge: {
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 12,
    backgroundColor: colors["green"],
    alignItems: "center",
    justifyContent: "center",
  },
  activeBadgeText: {
    fontFamily: "DMBold",
    fontSize: 12,
    color: colors["ink"],
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 14,
  },
  activePlanCard: {
    position: "relative",
    borderRadius: 24,
    backgroundColor: colors["indigo"],
    padding: 18,
    gap: 11,
    overflow: "hidden",
  },
  planArtOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 130,
    height: 110,
  },
  planPill: {
    alignSelf: "flex-start",
    height: 25,
    borderRadius: 999,
    paddingHorizontal: 13,
    backgroundColor: colors["yellow"],
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  planPillText: {
    fontFamily: "DMBold",
    fontSize: 10,
    letterSpacing: 0.3,
    color: colors["ink"],
  },
  planTitleBlock: {
    gap: 3,
  },
  planTitle: {
    fontFamily: "SpaceBold",
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.5,
    color: colors["ink"],
  },
  planRenewal: {
    fontFamily: "DMMedium",
    fontSize: 13.5,
    color: colors["ink"],
  },
  sharedStrip: {
    borderRadius: 14,
    backgroundColor: colors["cream"],
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  pairRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  miaDot: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: colors["pink"],
    borderWidth: 1.3,
    borderColor: colors["ink"],
  },
  alexDot: {
    width: 14,
    height: 14,
    borderRadius: 4,
    backgroundColor: colors["yellow"],
    borderWidth: 1.3,
    borderColor: colors["ink"],
  },
  sharedText: {
    flex: 1,
    fontFamily: "DMBold",
    fontSize: 12.5,
    color: colors["ink"],
  },
  usageCard: {
    borderRadius: 22,
    backgroundColor: colors["cream"],
    borderWidth: 1.4,
    borderColor: colors["ink"],
    padding: 16,
    gap: 12,
  },
  eyebrow: {
    fontFamily: "DMBold",
    fontSize: 10.5,
    letterSpacing: 0.7,
    color: colors["muted"],
  },
  meterBlock: {
    gap: 7,
  },
  meterTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  meterTitle: {
    fontFamily: "SpaceBold",
    fontSize: 15,
    color: colors["ink"],
  },
  meterCount: {
    fontFamily: "DMBold",
    fontSize: 13,
    color: colors["ink"],
  },
  barTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors["lavender"],
    overflow: "hidden",
  },
  barFill: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors["green"],
  },
  quotaPillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quotaPillYellow: {
    height: 28,
    borderRadius: 999,
    paddingHorizontal: 13,
    backgroundColor: colors["yellow"],
    alignItems: "center",
    justifyContent: "center",
  },
  quotaPillLavender: {
    height: 28,
    borderRadius: 999,
    paddingHorizontal: 13,
    backgroundColor: colors["lavender"],
    alignItems: "center",
    justifyContent: "center",
  },
  quotaPillText: {
    fontFamily: "DMBold",
    fontSize: 11.5,
    color: colors["ink"],
  },
  actionsSection: {
    paddingTop: 4,
    gap: 9,
  },
  sectionEyebrow: {
    fontFamily: "DMBold",
    fontSize: 11,
    letterSpacing: 0.7,
    color: colors["muted"],
  },
  actionRow: {
    minHeight: 60,
    borderRadius: 18,
    backgroundColor: colors["lavender"],
    paddingVertical: 11,
    paddingLeft: 12,
    paddingRight: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  actionWell: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    flex: 1,
    gap: 1,
  },
  actionTitle: {
    fontFamily: "SpaceBold",
    fontSize: 14.5,
    lineHeight: 19,
    letterSpacing: -0.25,
    color: colors["ink"],
  },
  actionSub: {
    fontFamily: "DMRegular",
    fontSize: 12,
    color: colors["muted"],
  },
});
