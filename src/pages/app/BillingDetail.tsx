import { useCallback } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import Svg, { Path } from "react-native-svg";
import {
  MascotAnimation,
  PressableScale,
  ScreenHeader,
} from "@src/components/shared";
import useBillingController from "@src/controllers/billingController";
import { useCoupleSpace } from "@src/controllers/coupleController";
import { useBillingInvoices } from "@src/controllers/plusController";
import { getFirstName } from "@src/interfaces/coupleInterface";
import { useAuthStore } from "@src/stores/authStore";
import { colors } from "@src/styles/colors";
import {
  AppNavigationProp,
  BillingDetailRouteProp,
} from "@src/utils/navigation";

const HERO_ORNAMENT_LOTTIE = require("@src/assets/animations/plus-manage-hero.json");

const BillingDetail = () => {
  const profile = useAuthStore((state) => state.profile);
  const user = useAuthStore((state) => state.user);

  const nav = useNavigation<AppNavigationProp>();
  const route = useRoute<BillingDetailRouteProp>();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { isConnected, partnerFirstName } = useCoupleSpace();
  const { invoices, isLoading } = useBillingInvoices();
  const { shareInvoicePdf, isExportingPdf } = useBillingController();

  const invoice = invoices.find((item) => item.id === route.params?.invoiceId);
  const isPaid = invoice?.status === "paid";
  const myFirstName = getFirstName(profile?.username, "You");
  const fullName = profile?.username?.trim() || myFirstName;
  const email = profile?.email ?? user?.email ?? "member@alongio.app";
  const coverageLabel = isConnected
    ? `One Plan for Two (${myFirstName} & ${partnerFirstName})`
    : `Personal Space (${myFirstName})`;
  const spaceSummary = isConnected
    ? `Couple Space: ${myFirstName} & ${partnerFirstName} (One Plan for Two)`
    : `Personal Space: ${myFirstName}`;
  const billedToLabel = `${fullName} · ${email}`;
  const statusLine = invoice
    ? isPaid
      ? `Paid on ${invoice.issueDate} · ${invoice.shortPlanLabel}`
      : `Started on ${invoice.issueDate} · ${invoice.shortPlanLabel}`
    : "";

  const handleOpenPdfPreview = useCallback(() => {
    if (!invoice) return;
    nav.navigate("BillingInvoicePreview", { invoiceId: invoice.id });
  }, [invoice, nav]);

  const handleShareInvoice = useCallback(() => {
    if (!invoice) return;
    shareInvoicePdf({
      invoice,
      billedToName: fullName,
      billedToEmail: email,
      spaceSummary,
    });
  }, [email, fullName, invoice, shareInvoicePdf, spaceSummary]);

  if (!invoice) {
    return (
      <View style={[styles.screen, { paddingTop: Math.max(insets.top, 48) }]}>
        <ScreenHeader title="Invoice detail" />
        <View style={styles.emptyWrap}>
          {isLoading ? (
            <ActivityIndicator color={colors["ink"]} />
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Invoice not found</Text>
              <Text style={styles.emptySub}>
                This receipt isn’t available on your account.
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 48) }]}>
      <ScreenHeader
        title="Invoice detail"
        right={
          <View
            style={[
              styles.statusBadge,
              isPaid ? styles.statusBadgePaid : styles.statusBadgeTrial,
            ]}
          >
            <Text style={styles.statusBadgeText}>
              {isPaid ? "Paid" : "Trial"}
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
        <View
          style={[
            styles.heroCard,
            isPaid ? styles.heroCardPaid : styles.heroCardTrial,
          ]}
        >
          <View style={styles.heroArtOverlay} pointerEvents="box-none">
            <MascotAnimation
              source={HERO_ORNAMENT_LOTTIE}
              aspectRatio={130 / 110}
              borderRadius={0}
              isActive={isFocused}
              tapToReplay
            />
          </View>

          <View style={styles.invoicePill}>
            <Text style={styles.invoicePillText}>
              {`INVOICE #${invoice.invoiceNumber}`}
            </Text>
          </View>

          <Text style={styles.heroAmount}>{invoice.amount}</Text>
          <Text style={styles.heroDate}>{statusLine}</Text>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionEyebrow}>RECEIPT DETAILS</Text>

          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Plan</Text>
            <Text style={styles.kvValue} numberOfLines={1}>
              {invoice.planTitle}
            </Text>
          </View>

          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Coverage</Text>
            <Text style={styles.kvValue} numberOfLines={1}>
              {coverageLabel}
            </Text>
          </View>

          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Billing period</Text>
            <Text style={styles.kvValue} numberOfLines={1}>
              {invoice.billingPeriod}
            </Text>
          </View>

          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Payment store</Text>
            <Text style={styles.kvValue} numberOfLines={1}>
              {invoice.storeChannel}
            </Text>
          </View>

          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Store order ID</Text>
            <Text style={styles.kvValue} numberOfLines={1}>
              {invoice.storeOrderId}
            </Text>
          </View>

          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Billed to</Text>
            <Text style={styles.kvValue} numberOfLines={1}>
              {billedToLabel}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Subtotal</Text>
            <Text style={styles.kvValue}>{invoice.amount}</Text>
          </View>

          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Store tax / VAT</Text>
            <Text style={styles.kvValue}>Included</Text>
          </View>

          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Total paid</Text>
            <Text style={styles.totalValue}>{invoice.totalWithCurrency}</Text>
          </View>
        </View>

        <View style={styles.actionsSection}>
          <PressableScale
            scaleTo={0.98}
            haptic
            style={styles.downloadButton}
            onPress={handleOpenPdfPreview}
            accessibilityRole="button"
            accessibilityLabel="Download PDF Invoice"
          >
            <View pointerEvents="none">
              <Svg width={15} height={15} viewBox="0 0 16 16">
                <Path
                  d="M8 2.2 V10.4 M4.6 7.4 L8 10.8 L11.4 7.4 M2.5 13.4 H13.5"
                  fill="none"
                  stroke={colors["yellow"]}
                  strokeWidth={2.1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
            <Text style={styles.downloadLabel}>Download PDF Invoice</Text>
          </PressableScale>

          <PressableScale
            scaleTo={0.98}
            haptic
            disabled={isExportingPdf}
            style={styles.shareButton}
            onPress={handleShareInvoice}
            accessibilityRole="button"
            accessibilityLabel="Share invoice"
          >
            <View pointerEvents="none">
              <Svg width={14} height={14} viewBox="0 0 16 16">
                <Path
                  d="M8 10.6 V2.4 M4.8 5.6 L8 2.4 L11.2 5.6 M2.8 10.2 V12.4 C2.8 13.1 3.3 13.6 4 13.6 H12 C12.7 13.6 13.2 13.1 13.2 12.4 V10.2"
                  fill="none"
                  stroke={colors["ink"]}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
            <Text style={styles.shareLabel}>Share invoice</Text>
          </PressableScale>
        </View>
      </ScrollView>
    </View>
  );
};

export default BillingDetail;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors["cream"],
  },
  statusBadge: {
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadgePaid: {
    backgroundColor: colors["green"],
  },
  statusBadgeTrial: {
    backgroundColor: colors["yellow"],
  },
  statusBadgeText: {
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
  heroCard: {
    position: "relative",
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 20,
    gap: 6,
    overflow: "hidden",
  },
  heroCardPaid: {
    backgroundColor: colors["green"],
  },
  heroCardTrial: {
    backgroundColor: colors["yellow"],
  },
  heroArtOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 130,
    height: 110,
  },
  invoicePill: {
    alignSelf: "flex-start",
    height: 26,
    borderRadius: 999,
    paddingHorizontal: 13,
    backgroundColor: colors["cream"],
    alignItems: "center",
    justifyContent: "center",
  },
  invoicePillText: {
    fontFamily: "DMBold",
    fontSize: 10.5,
    color: colors["ink"],
  },
  heroAmount: {
    fontFamily: "SpaceBold",
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.8,
    color: colors["ink"],
  },
  heroDate: {
    fontFamily: "DMMedium",
    fontSize: 13.5,
    color: colors["ink"],
  },
  detailsCard: {
    borderRadius: 22,
    backgroundColor: colors["cream"],
    borderWidth: 1.4,
    borderColor: colors["ink"],
    padding: 16,
    gap: 10,
  },
  sectionEyebrow: {
    fontFamily: "DMBold",
    fontSize: 10.5,
    letterSpacing: 0.7,
    color: colors["muted"],
  },
  kvRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  kvKey: {
    fontFamily: "DMMedium",
    fontSize: 13,
    color: colors["muted"],
  },
  kvValue: {
    flex: 1,
    textAlign: "right",
    fontFamily: "DMBold",
    fontSize: 13,
    color: colors["ink"],
  },
  divider: {
    height: 1,
    backgroundColor: colors["lavender"],
  },
  totalValue: {
    fontFamily: "SpaceBold",
    fontSize: 14,
    color: colors["ink"],
  },
  actionsSection: {
    paddingTop: 18,
    gap: 10,
  },
  downloadButton: {
    height: 54,
    borderRadius: 999,
    backgroundColor: colors["ink"],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  downloadLabel: {
    fontFamily: "DMBold",
    fontSize: 15,
    color: colors["cream"],
  },
  shareButton: {
    height: 50,
    borderRadius: 999,
    backgroundColor: colors["cream"],
    borderWidth: 1.5,
    borderColor: colors["ink"],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  shareLabel: {
    fontFamily: "DMBold",
    fontSize: 14.5,
    color: colors["ink"],
  },
  emptyWrap: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1.4,
    borderColor: colors["ink"],
    backgroundColor: colors["cream"],
    padding: 20,
    gap: 6,
  },
  emptyTitle: {
    fontFamily: "SpaceBold",
    fontSize: 17,
    color: colors["ink"],
  },
  emptySub: {
    fontFamily: "DMRegular",
    fontSize: 13.5,
    lineHeight: 19,
    color: colors["muted"],
  },
});
