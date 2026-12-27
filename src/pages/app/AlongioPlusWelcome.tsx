import { useCallback } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import Svg, { Path, Rect } from "react-native-svg";
import { ArrowRight2, Heart } from "iconsax-react-nativejs";
import {
  MascotAnimation,
  PressableScale,
  ScreenHeader,
} from "@src/components/shared";
import { useCoupleSpace } from "@src/controllers/coupleController";
import { getFirstName } from "@src/interfaces/coupleInterface";
import {
  detectPlusCurrency,
  PLUS_SPARK_STAR_PATH,
} from "@src/interfaces/plusInterface";
import { useAuthStore } from "@src/stores/authStore";
import { colors } from "@src/styles/colors";
import {
  AlongioPlusWelcomeRouteProp,
  AppNavigationProp,
} from "@src/utils/navigation";

const WELCOME_HERO_LOTTIE = require("@src/assets/animations/plus-welcome-hero.json");

const AlongioPlusWelcome = () => {
  const profile = useAuthStore((state) => state.profile);

  const nav = useNavigation<AppNavigationProp>();
  const route = useRoute<AlongioPlusWelcomeRouteProp>();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { isConnected, partnerFirstName } = useCoupleSpace();

  const plan = route.params?.plan ?? "yearly";
  const currency = route.params?.currency ?? detectPlusCurrency();
  const myName = getFirstName(profile?.username, "You");
  const isCoupleSpace = isConnected && (profile?.mode ?? "personal") === "couple";
  const sparkMode = isCoupleSpace ? "shared" : "personal";

  const heroTitle = isConnected ? "You’re both in Plus!" : "You’re in Plus!";
  const heroSubtitle = isConnected
    ? plan === "yearly"
      ? `Your 7-day free trial is active for both ${myName} & ${partnerFirstName}. Enjoy every spark together.`
      : `Alongio Plus is active for both ${myName} & ${partnerFirstName}. Enjoy every spark together.`
    : plan === "yearly"
      ? `Your 7-day free trial is active for ${myName}. Enjoy every spark in your space.`
      : `Alongio Plus is active for ${myName}. Enjoy every spark in your space.`;

  const handleOpenManage = useCallback(() => {
    nav.navigate("AlongioPlusManage", { plan, currency });
  }, [currency, nav, plan]);

  const handleOpenMagic = useCallback(() => {
    nav.navigate("SparkMagic", { mode: sparkMode });
  }, [nav, sparkMode]);

  const handleOpenDecks = useCallback(() => {
    nav.navigate("CardDecks", { mode: sparkMode });
  }, [nav, sparkMode]);

  const handleOpenWrapped = useCallback(() => {
    nav.navigate("MonthlyWrapped", { mode: sparkMode });
  }, [nav, sparkMode]);

  const handleContinue = useCallback(() => {
    nav.navigate("LittleSparks", { tab: sparkMode });
  }, [nav, sparkMode]);

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 48) }]}>
      <ScreenHeader
        title="Alongio Plus"
        right={
          <PressableScale
            scaleTo={0.95}
            haptic
            containerStyle={styles.activeBadgeHitTarget}
            style={styles.activeBadge}
            onPress={handleOpenManage}
            accessibilityRole="button"
            accessibilityLabel="Alongio Plus Active, manage plan"
          >
            <Text style={styles.activeBadgeText}>Active</Text>
          </PressableScale>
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
        <View style={styles.heroCard}>
          <View style={styles.heroIndigoArch} pointerEvents="none" />

          <View style={styles.heroStage}>
            <MascotAnimation
              source={WELCOME_HERO_LOTTIE}
              aspectRatio={350 / 188}
              borderRadius={0}
              isActive={isFocused}
              tapToReplay
            />

            <View style={styles.activePillWrap} pointerEvents="none">
              <View style={styles.activePill}>
                <View pointerEvents="none">
                  <Svg width={11} height={11} viewBox="0 0 24 24">
                    <Path d={PLUS_SPARK_STAR_PATH} fill={colors["ink"]} />
                  </Svg>
                </View>
                <Text style={styles.activePillText}>ALONGIO PLUS · ACTIVE</Text>
              </View>
            </View>
          </View>

          <View style={styles.heroCopy}>
            <Text style={styles.heroTitle}>{heroTitle}</Text>
            <Text style={styles.heroSubtitle}>{heroSubtitle}</Text>
          </View>
        </View>

        <View style={styles.perksSection}>
          <Text style={styles.sectionEyebrow}>TRY YOUR NEW PLUS PERKS</Text>

          <PressableScale
            scaleTo={0.98}
            haptic
            style={styles.perkActionCard}
            onPress={handleOpenMagic}
            accessibilityRole="button"
            accessibilityLabel="Spark Magic AI, 40 tailored ideas and prompts ready"
          >
            <View
              style={[styles.perkWell, { backgroundColor: colors["yellow"] }]}
            >
              <View pointerEvents="none">
                <Svg width={16} height={16} viewBox="0 0 24 24">
                  <Path d={PLUS_SPARK_STAR_PATH} fill={colors["ink"]} />
                </Svg>
              </View>
            </View>

            <View style={styles.perkText}>
              <Text style={styles.perkTitle}>Spark Magic AI</Text>
              <Text style={styles.perkSub}>
                40 tailored ideas & prompts ready
              </Text>
            </View>

            <ArrowRight2 size={18} color={colors["ink"]} />
          </PressableScale>

          <PressableScale
            scaleTo={0.98}
            haptic
            style={styles.perkActionCard}
            onPress={handleOpenDecks}
            accessibilityRole="button"
            accessibilityLabel="Explore 7 themed decks, Pillow Talk, Deep Talk, Future and more"
          >
            <View
              style={[styles.perkWell, { backgroundColor: colors["indigo"] }]}
            >
              <View pointerEvents="none">
                <Svg width={18} height={18} viewBox="0 0 18 18">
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

            <View style={styles.perkText}>
              <Text style={styles.perkTitle}>Explore 7 themed decks</Text>
              <Text style={styles.perkSub}>
                Pillow Talk, Deep Talk, Future & more
              </Text>
            </View>

            <ArrowRight2 size={18} color={colors["ink"]} />
          </PressableScale>

          <PressableScale
            scaleTo={0.98}
            haptic
            style={styles.perkActionCard}
            onPress={handleOpenWrapped}
            accessibilityRole="button"
            accessibilityLabel="Monthly Spark Wrapped, Shareable story cards each month"
          >
            <View
              style={[styles.perkWell, { backgroundColor: colors["pink"] }]}
            >
              <Heart size={18} color={colors["ink"]} variant="Bold" />
            </View>

            <View style={styles.perkText}>
              <Text style={styles.perkTitle}>Monthly Spark Wrapped</Text>
              <Text style={styles.perkSub}>
                Shareable story cards each month
              </Text>
            </View>

            <ArrowRight2 size={18} color={colors["ink"]} />
          </PressableScale>
        </View>

        <View style={styles.continueWrap}>
          <PressableScale
            scaleTo={0.98}
            haptic
            style={styles.continueButton}
            onPress={handleContinue}
            accessibilityRole="button"
            accessibilityLabel="Continue to Little Sparks"
          >
            <Text style={styles.continueLabel}>Continue to Little Sparks</Text>
          </PressableScale>
        </View>
      </ScrollView>
    </View>
  );
};

export default AlongioPlusWelcome;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors["cream"],
  },
  activeBadgeHitTarget: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: "center",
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
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 14,
  },
  heroCard: {
    position: "relative",
    minHeight: 300,
    borderRadius: 28,
    backgroundColor: colors["green"],
    paddingBottom: 24,
    overflow: "hidden",
  },
  heroIndigoArch: {
    position: "absolute",
    bottom: -36,
    left: -38,
    width: 148,
    height: 124,
    borderRadius: 74,
    backgroundColor: colors["indigo"],
  },
  heroStage: {
    position: "relative",
    width: "100%",
  },
  activePillWrap: {
    position: "absolute",
    top: 20,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  activePill: {
    height: 26,
    borderRadius: 999,
    paddingHorizontal: 12,
    backgroundColor: colors["cream"],
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  activePillText: {
    fontFamily: "DMBold",
    fontSize: 10.5,
    letterSpacing: 0.7,
    color: colors["ink"],
  },
  heroCopy: {
    paddingHorizontal: 20,
    marginTop: 8,
    alignItems: "center",
  },
  heroTitle: {
    fontFamily: "SpaceBold",
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.6,
    textAlign: "center",
    color: colors["ink"],
  },
  heroSubtitle: {
    marginTop: 7,
    paddingHorizontal: 4,
    fontFamily: "DMMedium",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    color: colors["ink"],
  },
  perksSection: {
    paddingTop: 4,
    gap: 9,
  },
  sectionEyebrow: {
    fontFamily: "DMBold",
    fontSize: 11,
    letterSpacing: 0.7,
    color: colors["muted"],
  },
  perkActionCard: {
    minHeight: 65,
    borderRadius: 18,
    backgroundColor: colors["cream"],
    borderWidth: 1.3,
    borderColor: colors["ink"],
    paddingVertical: 11,
    paddingLeft: 12,
    paddingRight: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  perkWell: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  perkText: {
    flex: 1,
    gap: 1,
  },
  perkTitle: {
    fontFamily: "SpaceBold",
    fontSize: 14.5,
    lineHeight: 19,
    letterSpacing: -0.25,
    color: colors["ink"],
  },
  perkSub: {
    fontFamily: "DMRegular",
    fontSize: 12,
    color: colors["muted"],
  },
  continueWrap: {
    marginTop: "auto",
    paddingTop: 28,
  },
  continueButton: {
    height: 54,
    borderRadius: 999,
    backgroundColor: colors["ink"],
    alignItems: "center",
    justifyContent: "center",
  },
  continueLabel: {
    fontFamily: "DMBold",
    fontSize: 15,
    color: colors["cream"],
  },
});
