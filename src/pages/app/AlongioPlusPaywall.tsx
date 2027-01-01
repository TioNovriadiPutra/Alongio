import { useCallback, useEffect, useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import Svg, { Path } from "react-native-svg";
import { MascotAnimation, PressableScale } from "@src/components/shared";
import usePlusController, {
  useAlongioPlus,
} from "@src/controllers/plusController";
import {
  detectPlusCurrency,
  PLUS_INCLUDED_PERKS,
  PLUS_OFFERS,
  PLUS_SPARK_STAR_PATH,
  PlusPlanPeriod,
} from "@src/interfaces/plusInterface";
import { useToast } from "@src/stores/pageStore";
import { colors } from "@src/styles/colors";
import {
  AlongioPlusPaywallRouteProp,
  AppNavigationProp,
} from "@src/utils/navigation";

const PAYWALL_HERO_LOTTIE = require("@src/assets/animations/plus-paywall-hero.json");
const TERMS_OF_SERVICE_URL = "https://alongio.id/terms";

const AlongioPlusPaywall = () => {
  const [selectedPlan, setSelectedPlan] = useState<PlusPlanPeriod>("yearly");

  const showToast = useToast((state) => state.showToast);

  const nav = useNavigation<AppNavigationProp>();
  const route = useRoute<AlongioPlusPaywallRouteProp>();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const {
    isPlus,
    isOwnSubscription,
    isSharedFromPartner,
    plan: activePlan,
    partnerFirstName,
  } = useAlongioPlus();
  const { activatePlus, restorePlus, isMutatingPlus } = usePlusController();

  const currency = route.params?.currency ?? detectPlusCurrency();
  const offer = PLUS_OFFERS[currency];
  const isYearly = selectedPlan === "yearly";
  const isSameActivePlan =
    isOwnSubscription && isPlus && activePlan === selectedPlan;
  const isPurchaseBlocked = isSharedFromPartner || isSameActivePlan;
  const renewalSummary = isYearly
    ? offer.yearlyRenewalSummary
    : offer.monthlyRenewalSummary;
  const ctaLabel = isSharedFromPartner
    ? `Covered by ${partnerFirstName}’s Plus`
    : isSameActivePlan
      ? "Current active plan"
      : isOwnSubscription && isPlus
        ? isYearly
          ? "Switch to Yearly plan"
          : "Switch to Monthly plan"
        : isYearly
          ? "Start 7-day free trial"
          : "Continue with Monthly";

  const handleClose = useCallback(() => {
    if (nav.canGoBack()) {
      nav.goBack();
    }
  }, [nav]);

  const handleRestore = useCallback(() => {
    if (isMutatingPlus) return;
    restorePlus();
  }, [isMutatingPlus, restorePlus]);

  const handleSelectYearly = useCallback(() => {
    setSelectedPlan("yearly");
  }, []);

  const handleSelectMonthly = useCallback(() => {
    setSelectedPlan("monthly");
  }, []);

  const handleOpenPrivacy = useCallback(() => {
    nav.navigate("PrivacySettings");
  }, [nav]);

  const handleOpenTerms = useCallback(async () => {
    try {
      await Linking.openURL(TERMS_OF_SERVICE_URL);
    } catch {
      showToast("failed", "Couldn't open link right now.");
    }
  }, [showToast]);

  const handleSubscribe = useCallback(() => {
    if (isMutatingPlus || isPurchaseBlocked) return;
    activatePlus({
      plan: selectedPlan,
      currency,
    });
  }, [activatePlus, currency, isMutatingPlus, isPurchaseBlocked, selectedPlan]);

  useEffect(() => {
    if (route.params?.initialPlan) {
      setSelectedPlan(route.params.initialPlan);
    }
  }, [route.params?.initialPlan]);

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 44) }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <PressableScale
            scaleTo={0.94}
            haptic
            containerStyle={styles.closeHitTarget}
            style={styles.closeButton}
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel="Close Alongio Plus"
          >
            <View pointerEvents="none">
              <Svg width={14} height={14} viewBox="0 0 14 14">
                <Path
                  d="M1.5 1.5 L12.5 12.5 M12.5 1.5 L1.5 12.5"
                  stroke={colors["ink"]}
                  strokeWidth={2.1}
                  strokeLinecap="round"
                />
              </Svg>
            </View>
          </PressableScale>
        </View>

        <Text style={styles.headerTitle} numberOfLines={1}>
          Alongio Plus
        </Text>

        <View style={styles.headerRight}>
          <PressableScale
            scaleTo={0.96}
            haptic
            style={styles.restoreButton}
            onPress={handleRestore}
            accessibilityRole="button"
            accessibilityLabel="Restore purchases"
          >
            <Text style={styles.restoreLabel}>Restore</Text>
          </PressableScale>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 22) + 8 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.heroArtOverlay} pointerEvents="box-none">
            <MascotAnimation
              source={PAYWALL_HERO_LOTTIE}
              aspectRatio={140 / 159}
              borderRadius={0}
              isActive={isFocused}
              tapToReplay
            />
          </View>

          <View style={styles.heroPill}>
            <View pointerEvents="none">
              <Svg width={11} height={11} viewBox="0 0 24 24">
                <Path d={PLUS_SPARK_STAR_PATH} fill={colors["ink"]} />
              </Svg>
            </View>
            <Text style={styles.heroPillText}>ONE PLAN FOR TWO</Text>
          </View>

          <View style={styles.heroCopy}>
            <Text style={styles.heroHeadline}>
              {"Little moments,\nunlocked for two."}
            </Text>
            <Text style={styles.heroSubtitle}>
              Subscribe once — automatically shared with your partner too.
            </Text>
          </View>
        </View>

        <View style={styles.perksCard}>
          <Text style={styles.eyebrow}>WHAT YOU BOTH GET</Text>

          {PLUS_INCLUDED_PERKS.map((perk) => (
            <View key={perk.key} style={styles.perkRow}>
              <View
                style={[styles.perkWell, { backgroundColor: perk.wellColor }]}
              >
                <View pointerEvents="none">
                  <Svg width={13} height={13} viewBox="0 0 14 14">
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

              <View style={styles.perkCopy}>
                <Text style={styles.perkTitle}>{perk.title}</Text>
                <Text style={styles.perkSubtitle}>{perk.subtitle}</Text>
              </View>
            </View>
          ))}

          <View style={styles.futureStrip}>
            <View pointerEvents="none">
              <Svg width={12} height={12} viewBox="0 0 24 24">
                <Path d={PLUS_SPARK_STAR_PATH} fill={colors["ink"]} />
              </Svg>
            </View>
            <Text style={styles.futureStripText}>
              Includes upcoming Plus perks as Alongio grows
            </Text>
          </View>
        </View>

        <View style={styles.planSection}>
          <View style={styles.planHeaderRow}>
            <Text style={styles.eyebrow}>CHOOSE YOUR PLAN</Text>
            <Text style={styles.storeRegionLabel}>
              {offer.storeRegionLabel}
            </Text>
          </View>

          <PressableScale
            scaleTo={0.98}
            haptic
            style={[
              styles.planCard,
              isYearly ? styles.planCardSelected : styles.planCardIdle,
            ]}
            onPress={handleSelectYearly}
            accessibilityRole="radio"
            accessibilityState={{ selected: isYearly }}
            accessibilityLabel={`Yearly plan, ${offer.yearlyBadge}, ${offer.yearlySubtitle}, ${offer.yearlyPrice} ${offer.yearlyUnit}`}
          >
            <View style={styles.planLeft}>
              <View style={styles.yearlyTitleRow}>
                <Text style={styles.yearlyTitle}>Yearly</Text>
                <View style={styles.savePill}>
                  <Text style={styles.savePillText}>{offer.yearlyBadge}</Text>
                </View>
              </View>
              <Text
                style={[
                  styles.planSubtitle,
                  isYearly
                    ? styles.planSubtitleSelected
                    : styles.planSubtitleIdle,
                ]}
              >
                {offer.yearlySubtitle}
              </Text>
            </View>

            <View style={styles.planPriceCol}>
              <Text style={styles.yearlyPrice}>{offer.yearlyPrice}</Text>
              <Text
                style={[
                  styles.planUnit,
                  isYearly ? styles.planUnitSelected : styles.planUnitIdle,
                ]}
              >
                {offer.yearlyUnit}
              </Text>
            </View>
          </PressableScale>

          <PressableScale
            scaleTo={0.98}
            haptic
            style={[
              styles.planCard,
              styles.monthlyPlanCard,
              !isYearly ? styles.planCardSelected : styles.planCardIdle,
            ]}
            onPress={handleSelectMonthly}
            accessibilityRole="radio"
            accessibilityState={{ selected: !isYearly }}
            accessibilityLabel={`Monthly plan, ${offer.monthlySubtitle}, ${offer.monthlyPrice} ${offer.monthlyUnit}`}
          >
            <View style={styles.planLeft}>
              <Text style={styles.monthlyTitle}>Monthly</Text>
              <Text
                style={[
                  styles.planSubtitle,
                  !isYearly
                    ? styles.planSubtitleSelected
                    : styles.planSubtitleIdle,
                ]}
              >
                {offer.monthlySubtitle}
              </Text>
            </View>

            <View style={styles.planPriceCol}>
              <Text style={styles.monthlyPrice}>{offer.monthlyPrice}</Text>
              <Text
                style={[
                  styles.planUnit,
                  !isYearly ? styles.planUnitSelected : styles.planUnitIdle,
                ]}
              >
                {offer.monthlyUnit}
              </Text>
            </View>
          </PressableScale>
        </View>

        <View style={styles.ctaSection}>
          <PressableScale
            scaleTo={0.98}
            haptic={!isPurchaseBlocked}
            disabled={isMutatingPlus || isPurchaseBlocked}
            style={[
              styles.ctaButton,
              isPurchaseBlocked && styles.ctaButtonDisabled,
            ]}
            onPress={handleSubscribe}
            accessibilityRole="button"
            accessibilityState={{
              disabled: isMutatingPlus || isPurchaseBlocked,
            }}
            accessibilityLabel={ctaLabel}
          >
            <View pointerEvents="none">
              <Svg width={14} height={14} viewBox="0 0 24 24">
                <Path d={PLUS_SPARK_STAR_PATH} fill={colors["yellow"]} />
              </Svg>
            </View>
            <Text style={styles.ctaLabel}>{ctaLabel}</Text>
          </PressableScale>

          <Text style={styles.legalText}>
            {`Payment via ${offer.paymentChannelLabel} · Then ${renewalSummary}.\nAuto-renews unless canceled 24h before renewal · `}
            <Text style={styles.legalLink} onPress={handleOpenTerms}>
              Terms
            </Text>
            {" · "}
            <Text style={styles.legalLink} onPress={handleOpenPrivacy}>
              Privacy
            </Text>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default AlongioPlusPaywall;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors["cream"],
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    width: 68,
    alignItems: "flex-start",
  },
  closeHitTarget: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: "center",
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors["lavender"],
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: "SpaceBold",
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.45,
    color: colors["ink"],
  },
  headerRight: {
    width: 68,
    alignItems: "flex-end",
  },
  restoreButton: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  restoreLabel: {
    fontFamily: "DMBold",
    fontSize: 13,
    color: colors["muted"],
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 6,
    gap: 12,
  },
  heroCard: {
    position: "relative",
    borderRadius: 24,
    backgroundColor: colors["indigo"],
    paddingVertical: 16,
    paddingHorizontal: 18,
    gap: 8,
    overflow: "hidden",
  },
  heroArtOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 140,
    height: 159,
  },
  heroPill: {
    alignSelf: "flex-start",
    height: 24,
    borderRadius: 999,
    paddingHorizontal: 13,
    backgroundColor: colors["yellow"],
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  heroPillText: {
    fontFamily: "DMBold",
    fontSize: 10,
    letterSpacing: 0.3,
    color: colors["ink"],
  },
  heroCopy: {
    paddingTop: 2,
    paddingRight: 88,
    gap: 5,
  },
  heroHeadline: {
    fontFamily: "SpaceBold",
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.5,
    color: colors["ink"],
  },
  heroSubtitle: {
    fontFamily: "DMMedium",
    fontSize: 13,
    lineHeight: 18,
    color: colors["ink"],
  },
  perksCard: {
    borderRadius: 22,
    backgroundColor: colors["cream"],
    borderWidth: 1.4,
    borderColor: colors["ink"],
    paddingVertical: 14,
    paddingHorizontal: 15,
    gap: 10,
  },
  eyebrow: {
    fontFamily: "DMBold",
    fontSize: 10.5,
    letterSpacing: 0.7,
    color: colors["muted"],
  },
  perkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  perkWell: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  perkCopy: {
    flex: 1,
    gap: 1,
  },
  perkTitle: {
    fontFamily: "SpaceBold",
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.2,
    color: colors["ink"],
  },
  perkSubtitle: {
    fontFamily: "DMRegular",
    fontSize: 11.5,
    lineHeight: 15,
    color: colors["muted"],
  },
  futureStrip: {
    borderRadius: 12,
    backgroundColor: colors["lavender"],
    paddingVertical: 8,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  futureStripText: {
    flex: 1,
    fontFamily: "DMBold",
    fontSize: 11.5,
    color: colors["ink"],
  },
  planSection: {
    gap: 8,
  },
  planHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  storeRegionLabel: {
    fontFamily: "DMMedium",
    fontSize: 11,
    color: colors["muted"],
  },
  planCard: {
    borderRadius: 18,
    borderWidth: 1.8,
    paddingVertical: 13,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  monthlyPlanCard: {
    paddingVertical: 12,
  },
  planCardSelected: {
    backgroundColor: colors["green"],
    borderColor: colors["ink"],
  },
  planCardIdle: {
    backgroundColor: colors["lavender"],
    borderColor: "transparent",
  },
  planLeft: {
    flex: 1,
    gap: 3,
  },
  yearlyTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  yearlyTitle: {
    fontFamily: "SpaceBold",
    fontSize: 17,
    color: colors["ink"],
  },
  savePill: {
    height: 22,
    borderRadius: 999,
    paddingHorizontal: 13,
    backgroundColor: colors["yellow"],
    alignItems: "center",
    justifyContent: "center",
  },
  savePillText: {
    fontFamily: "DMBold",
    fontSize: 10,
    color: colors["ink"],
  },
  monthlyTitle: {
    fontFamily: "SpaceBold",
    fontSize: 16,
    color: colors["ink"],
  },
  planSubtitle: {
    fontSize: 12,
  },
  planSubtitleSelected: {
    fontFamily: "DMBold",
    color: colors["ink"],
  },
  planSubtitleIdle: {
    fontFamily: "DMRegular",
    color: colors["muted"],
  },
  planPriceCol: {
    alignItems: "flex-end",
    gap: 1,
  },
  yearlyPrice: {
    fontFamily: "SpaceBold",
    fontSize: 20,
    lineHeight: 23,
    letterSpacing: -0.4,
    color: colors["ink"],
  },
  monthlyPrice: {
    fontFamily: "SpaceBold",
    fontSize: 18,
    lineHeight: 21,
    letterSpacing: -0.3,
    color: colors["ink"],
  },
  planUnit: {
    fontSize: 11.5,
  },
  planUnitSelected: {
    fontFamily: "DMMedium",
    color: colors["ink"],
  },
  planUnitIdle: {
    fontFamily: "DMRegular",
    color: colors["muted"],
  },
  ctaSection: {
    paddingTop: 4,
    gap: 7,
  },
  ctaButton: {
    height: 52,
    borderRadius: 999,
    backgroundColor: colors["ink"],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ctaButtonDisabled: {
    opacity: 0.55,
  },
  ctaLabel: {
    fontFamily: "DMBold",
    fontSize: 15,
    color: colors["cream"],
  },
  legalText: {
    textAlign: "center",
    fontFamily: "DMRegular",
    fontSize: 11,
    lineHeight: 15,
    color: colors["muted"],
  },
  legalLink: {
    fontFamily: "DMBold",
    color: colors["ink"],
  },
});
