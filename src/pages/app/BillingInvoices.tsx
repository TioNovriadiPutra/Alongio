import { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import Svg, { Path, Rect } from "react-native-svg";
import { ArrowRight2 } from "iconsax-react-nativejs";
import {
  MascotAnimation,
  PressableScale,
  PullToRefreshScrollView,
  ScreenHeader,
} from "@src/components/shared";
import {
  useAlongioPlus,
  useBillingInvoices,
} from "@src/controllers/plusController";
import { PLUS_OFFERS } from "@src/interfaces/plusInterface";
import { colors } from "@src/styles/colors";
import { AppNavigationProp } from "@src/utils/navigation";

const HERO_ORNAMENT_LOTTIE = require("@src/assets/animations/plus-manage-hero.json");

const BillingInvoices = () => {
  const nav = useNavigation<AppNavigationProp>();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const {
    isPlus,
    isSharedFromPartner,
    partnerFirstName,
    plan,
    currency,
    subscription,
    renewalDateLabel,
  } = useAlongioPlus();
  const { invoices, isRefetching, isError, refetch } = useBillingInvoices();

  const offer = PLUS_OFFERS[currency];
  const isYearly = plan === "yearly";
  const planTitle = isPlus
    ? isYearly
      ? "Alongio Plus · Yearly"
      : "Alongio Plus · Monthly"
    : "Alongio · Free Plan";
  const planRate = isYearly ? offer.yearlyManageSub : offer.monthlyManageSub;
  const planRenewLine = isPlus
    ? `${subscription?.status === "trial" ? "Trial ends" : "Next renewal"} ${renewalDateLabel} · ${planRate}`
    : "Upgrade anytime for 40 monthly AI ideas & 7 decks";

  const handleOpenManage = useCallback(() => {
    if (isPlus) {
      nav.navigate("AlongioPlusManage");
      return;
    }
    nav.navigate("AlongioPlusPaywall");
  }, [isPlus, nav]);

  const handleOpenInvoice = useCallback(
    (invoiceId: string) => {
      nav.navigate("BillingDetail", { invoiceId });
    },
    [nav],
  );

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 48) }]}>
      <ScreenHeader
        title="Billing"
        right={
          <View
            style={[
              styles.activeBadge,
              !isPlus && styles.freeBadge,
            ]}
          >
            <Text style={styles.activeBadgeText}>
              {isPlus ? "Active" : "Free"}
            </Text>
          </View>
        }
      />

      <PullToRefreshScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) + 12 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshing={isRefetching}
        onRefresh={handleRefresh}
      >
        <View style={styles.planCard}>
          <View style={styles.planArtOverlay} pointerEvents="box-none">
            <MascotAnimation
              source={HERO_ORNAMENT_LOTTIE}
              aspectRatio={130 / 110}
              borderRadius={0}
              isActive={isFocused}
              tapToReplay
            />
          </View>

          <Text style={styles.planEyebrow}>CURRENT PLAN</Text>
          <Text style={styles.planTitle}>{planTitle}</Text>
          <Text style={styles.planRenew}>{planRenewLine}</Text>

          <View style={styles.planFooterRow}>
            <View style={styles.storePill}>
              <View pointerEvents="none">
                <Svg width={12} height={12} viewBox="0 0 14 14">
                  <Rect
                    x={2.5}
                    y={6.2}
                    width={9}
                    height={6.3}
                    rx={1.8}
                    fill="none"
                    stroke={colors["ink"]}
                    strokeWidth={1.6}
                  />
                  <Path
                    d="M4.6 6.2 V4.6 C4.6 3.1 5.7 2 7 2 C8.3 2 9.4 3.1 9.4 4.6 V6.2"
                    fill="none"
                    stroke={colors["ink"]}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                </Svg>
              </View>
              <Text style={styles.storePillText}>
                {subscription?.storeChannel ?? "App Store / Google Play"}
              </Text>
            </View>

            <PressableScale
              scaleTo={0.95}
              haptic
              containerStyle={styles.manageHitTarget}
              style={styles.managePill}
              onPress={handleOpenManage}
              accessibilityRole="button"
              accessibilityLabel={
                isPlus ? "Manage Alongio Plus plan" : "See Alongio Plus plans"
              }
            >
              <Text style={styles.managePillText}>
                {isPlus ? "Manage" : "Upgrade"}
              </Text>
              <View pointerEvents="none">
                <Svg width={10} height={10} viewBox="0 0 12 12">
                  <Path
                    d="M3 9 L9 3 M4 3 H9 V8"
                    fill="none"
                    stroke={colors["cream"]}
                    strokeWidth={1.9}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
            </PressableScale>
          </View>
        </View>

        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <Text style={styles.sectionEyebrow}>INVOICE HISTORY</Text>
            <Text style={styles.pdfReadyLabel}>PDF ready</Text>
          </View>

          {isError ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Couldn’t load invoices</Text>
              <Text style={styles.emptySub}>
                Pull down to try again in a moment.
              </Text>
            </View>
          ) : invoices.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No invoices yet</Text>
              <Text style={styles.emptySub}>
                {isSharedFromPartner
                  ? `Your Plus plan is shared by ${partnerFirstName}. Invoices appear on the subscriber’s account.`
                  : "Your Alongio Plus trial and subscription receipts will appear here as printable A4 PDFs."}
              </Text>
            </View>
          ) : (
            invoices.map((invoice) => {
              const isPaid = invoice.status === "paid";

              return (
                <PressableScale
                  key={invoice.id}
                  scaleTo={0.98}
                  haptic
                  style={styles.invoiceRow}
                  onPress={() => handleOpenInvoice(invoice.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${invoice.planTitle}, ${invoice.issueDate}, ${invoice.amount}, ${isPaid ? "Paid" : "Trial"}`}
                >
                  <View
                    style={[
                      styles.receiptWell,
                      { backgroundColor: invoice.wellColor },
                    ]}
                  >
                    <View pointerEvents="none">
                      <Svg width={16} height={17} viewBox="0 0 16 17">
                        <Path
                          d="M2.5 2.5 C2.5 1.9 3 1.5 3.5 1.5 H12.5 C13 1.5 13.5 1.9 13.5 2.5 V15.2 L11.4 13.8 L9.6 15.2 L8 13.8 L6.4 15.2 L4.6 13.8 L2.5 15.2 Z"
                          fill="none"
                          stroke={colors["ink"]}
                          strokeWidth={1.6}
                          strokeLinejoin="round"
                        />
                        <Path
                          d="M5.2 5.5 H10.8 M5.2 8.7 H9.2"
                          fill="none"
                          stroke={colors["ink"]}
                          strokeWidth={1.6}
                          strokeLinecap="round"
                        />
                      </Svg>
                    </View>
                  </View>

                  <View style={styles.invoiceCopy}>
                    <Text style={styles.invoiceTitle} numberOfLines={1}>
                      {invoice.planTitle}
                    </Text>
                    <Text style={styles.invoiceMeta} numberOfLines={1}>
                      {`${invoice.issueDate} · ${invoice.invoiceNumber}`}
                    </Text>
                  </View>

                  <View style={styles.invoiceRight}>
                    <Text style={styles.invoiceAmount}>{invoice.amount}</Text>
                    <View
                      style={[
                        styles.statusPill,
                        isPaid ? styles.statusPillPaid : styles.statusPillTrial,
                      ]}
                    >
                      <Text style={styles.statusPillText}>
                        {isPaid ? "Paid" : "Trial"}
                      </Text>
                    </View>
                  </View>

                  <ArrowRight2 size={16} color={colors["ink"]} />
                </PressableScale>
              );
            })
          )}
        </View>

        <View style={styles.noteCard}>
          <View style={styles.noteLock} pointerEvents="none">
            <Svg width={14} height={14} viewBox="0 0 14 14">
              <Rect
                x={2.5}
                y={6.2}
                width={9}
                height={6.3}
                rx={1.8}
                fill="none"
                stroke={colors["ink"]}
                strokeWidth={1.6}
              />
              <Path
                d="M4.6 6.2 V4.6 C4.6 3.1 5.7 2 7 2 C8.3 2 9.4 3.1 9.4 4.6 V6.2"
                fill="none"
                stroke={colors["ink"]}
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            </Svg>
          </View>
          <Text style={styles.noteText}>
            Tap any invoice to view full details or save a printable A4 PDF
            receipt. Official store tax receipts are also emailed by App Store /
            Google Play.
          </Text>
        </View>
      </PullToRefreshScrollView>
    </View>
  );
};

export default BillingInvoices;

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
  freeBadge: {
    backgroundColor: colors["lavender"],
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
  planCard: {
    position: "relative",
    borderRadius: 24,
    backgroundColor: colors["indigo"],
    padding: 18,
    gap: 7,
    overflow: "hidden",
  },
  planArtOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 130,
    height: 110,
  },
  planEyebrow: {
    fontFamily: "DMBold",
    fontSize: 10.5,
    letterSpacing: 0.7,
    color: colors["ink"],
  },
  planTitle: {
    fontFamily: "SpaceBold",
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.45,
    color: colors["ink"],
    paddingRight: 72,
  },
  planRenew: {
    fontFamily: "DMMedium",
    fontSize: 13,
    color: colors["ink"],
  },
  planFooterRow: {
    paddingTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  storePill: {
    height: 28,
    borderRadius: 999,
    paddingHorizontal: 10,
    backgroundColor: colors["cream"],
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  storePillText: {
    fontFamily: "DMBold",
    fontSize: 11.5,
    color: colors["ink"],
  },
  manageHitTarget: {
    minHeight: 48,
    justifyContent: "center",
    marginVertical: -10,
  },
  managePill: {
    height: 28,
    borderRadius: 999,
    paddingHorizontal: 11,
    backgroundColor: colors["ink"],
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  managePillText: {
    fontFamily: "DMBold",
    fontSize: 12,
    color: colors["cream"],
  },
  historySection: {
    paddingTop: 4,
    gap: 10,
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionEyebrow: {
    fontFamily: "DMBold",
    fontSize: 11,
    letterSpacing: 0.7,
    color: colors["muted"],
  },
  pdfReadyLabel: {
    fontFamily: "DMBold",
    fontSize: 11.5,
    color: colors["muted"],
  },
  emptyCard: {
    borderRadius: 18,
    backgroundColor: colors["cream"],
    borderWidth: 1.3,
    borderColor: colors["ink"],
    padding: 18,
    gap: 4,
  },
  emptyTitle: {
    fontFamily: "SpaceBold",
    fontSize: 16,
    color: colors["ink"],
  },
  emptySub: {
    fontFamily: "DMRegular",
    fontSize: 12.5,
    lineHeight: 18,
    color: colors["muted"],
  },
  invoiceRow: {
    minHeight: 69,
    borderRadius: 18,
    backgroundColor: colors["cream"],
    borderWidth: 1.3,
    borderColor: colors["ink"],
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  receiptWell: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  invoiceCopy: {
    flex: 1,
    gap: 2,
  },
  invoiceTitle: {
    fontFamily: "SpaceBold",
    fontSize: 14.5,
    lineHeight: 19,
    letterSpacing: -0.25,
    color: colors["ink"],
  },
  invoiceMeta: {
    fontFamily: "DMRegular",
    fontSize: 11.5,
    lineHeight: 15,
    color: colors["muted"],
  },
  invoiceRight: {
    alignItems: "flex-end",
    gap: 3,
  },
  invoiceAmount: {
    fontFamily: "SpaceBold",
    fontSize: 15,
    lineHeight: 19,
    color: colors["ink"],
  },
  statusPill: {
    height: 20,
    borderRadius: 999,
    paddingHorizontal: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  statusPillPaid: {
    backgroundColor: colors["green"],
  },
  statusPillTrial: {
    backgroundColor: colors["yellow"],
  },
  statusPillText: {
    fontFamily: "DMBold",
    fontSize: 10,
    color: colors["ink"],
  },
  noteCard: {
    borderRadius: 18,
    backgroundColor: colors["lavender"],
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  noteLock: {
    marginTop: 2,
  },
  noteText: {
    flex: 1,
    fontFamily: "DMRegular",
    fontSize: 12,
    lineHeight: 17,
    color: colors["ink"],
  },
});
