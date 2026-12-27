import { useCallback } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute } from "@react-navigation/native";
import Svg, { Path } from "react-native-svg";
import { PressableScale, ScreenHeader } from "@src/components/shared";
import useBillingController from "@src/controllers/billingController";
import { useCoupleSpace } from "@src/controllers/coupleController";
import { useBillingInvoices } from "@src/controllers/plusController";
import { getFirstName } from "@src/interfaces/coupleInterface";
import { PLUS_SPARK_STAR_PATH } from "@src/interfaces/plusInterface";
import { useAuthStore } from "@src/stores/authStore";
import { colors } from "@src/styles/colors";
import { BillingInvoicePreviewRouteProp } from "@src/utils/navigation";

const BillingInvoicePreview = () => {
  const profile = useAuthStore((state) => state.profile);
  const user = useAuthStore((state) => state.user);

  const route = useRoute<BillingInvoicePreviewRouteProp>();
  const insets = useSafeAreaInsets();
  const { isConnected, partnerFirstName } = useCoupleSpace();
  const { invoices, isLoading } = useBillingInvoices();
  const { printInvoicePdf, shareInvoicePdf, isExportingPdf } =
    useBillingController();

  const invoice = invoices.find((item) => item.id === route.params?.invoiceId);
  const isPaid = invoice?.status === "paid";
  const myFirstName = getFirstName(profile?.username, "You");
  const fullName = profile?.username?.trim() || myFirstName;
  const email = profile?.email ?? user?.email ?? "member@alongio.app";
  const spaceSummary = isConnected
    ? `Couple Space: ${myFirstName} & ${partnerFirstName} (One Plan for Two)`
    : `Personal Space: ${myFirstName}`;

  const handleSavePdf = useCallback(() => {
    if (!invoice) return;
    printInvoicePdf({
      invoice,
      billedToName: fullName,
      billedToEmail: email,
      spaceSummary,
    });
  }, [email, fullName, invoice, printInvoicePdf, spaceSummary]);

  const handleSharePdf = useCallback(() => {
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
        <ScreenHeader title="PDF Invoice" />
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
        title="PDF Invoice"
        right={
          <View style={styles.a4Badge}>
            <Text style={styles.a4BadgeText}>A4</Text>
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
        <View style={styles.paper}>
          <View style={styles.brandStripe}>
            <View style={styles.stripeGreen} />
            <View style={styles.stripeYellow} />
            <View style={styles.stripePink} />
          </View>

          <View style={styles.paperBody}>
            <View style={styles.pdfHeader}>
              <View style={styles.brandLeft}>
                <View style={styles.wordmarkRow}>
                  <Text style={styles.wordmark}>alongio</Text>
                  <View style={styles.wordmarkDot} />
                </View>
                <Text style={styles.tagline}>
                  Personal & Couple Lifestyle Companion
                </Text>
              </View>

              <View style={styles.invoiceRight}>
                <View style={styles.invoiceTitleRow}>
                  <Text style={styles.invoiceHeading}>INVOICE</Text>
                  <View
                    style={[
                      styles.paidPill,
                      isPaid ? styles.paidPillGreen : styles.paidPillYellow,
                    ]}
                  >
                    <View pointerEvents="none">
                      <Svg width={9} height={9} viewBox="0 0 14 14">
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
                    <Text style={styles.paidPillText}>
                      {isPaid ? "PAID" : "TRIAL"}
                    </Text>
                  </View>
                </View>
                <Text style={styles.invoiceNumber}>
                  {`#${invoice.invoiceNumber}`}
                </Text>
              </View>
            </View>

            <View style={styles.headerDivider} />

            <View style={styles.metaRow}>
              <View style={styles.billedBox}>
                <Text style={styles.boxEyebrow}>BILLED TO</Text>
                <Text style={styles.billedName} numberOfLines={1}>
                  {fullName}
                </Text>
                <Text style={styles.billedEmail} numberOfLines={1}>
                  {email}
                </Text>
                <Text style={styles.billedSpace}>{spaceSummary}</Text>
              </View>

              <View style={styles.metaDetailsBox}>
                <Text style={styles.boxEyebrow}>INVOICE DETAILS</Text>

                <View style={styles.metaKv}>
                  <Text style={styles.metaKey}>Issue date</Text>
                  <Text style={styles.metaVal} numberOfLines={1}>
                    {invoice.issueDate}
                  </Text>
                </View>
                <View style={styles.metaKv}>
                  <Text style={styles.metaKey}>Store channel</Text>
                  <Text style={styles.metaVal} numberOfLines={1}>
                    {invoice.storeChannel}
                  </Text>
                </View>
                <View style={styles.metaKv}>
                  <Text style={styles.metaKey}>Store order ID</Text>
                  <Text style={styles.metaVal} numberOfLines={1}>
                    {invoice.storeOrderId}
                  </Text>
                </View>
                <View style={styles.metaKv}>
                  <Text style={styles.metaKey}>Currency</Text>
                  <Text style={styles.metaVal} numberOfLines={1}>
                    {`${invoice.currency} (Store localized)`}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.tableWrap}>
              <View style={styles.tableHead}>
                <Text style={[styles.thText, styles.colDesc]}>DESCRIPTION</Text>
                <Text style={[styles.thText, styles.colPeriod]}>PERIOD</Text>
                <Text style={[styles.thText, styles.colQty]}>QTY</Text>
                <Text style={[styles.thText, styles.colAmt]}>AMOUNT</Text>
              </View>

              <View style={styles.tableRow}>
                <View style={styles.colDesc}>
                  <Text style={styles.itemTitle}>{invoice.pdfPlanHeading}</Text>
                  <Text style={styles.itemDesc}>{invoice.description}</Text>
                </View>

                <Text style={[styles.tdText, styles.colPeriod]}>
                  {`${invoice.billingPeriodLines[0]}\n${invoice.billingPeriodLines[1]}`}
                </Text>

                <Text style={[styles.tdQty, styles.colQty]}>1</Text>

                <Text style={[styles.tdAmt, styles.colAmt]}>
                  {invoice.amount}
                </Text>
              </View>
            </View>

            <View style={styles.totalsRow}>
              <View style={styles.totalsLeft}>
                <View style={styles.sharedPill}>
                  <View pointerEvents="none">
                    <Svg width={9} height={9} viewBox="0 0 24 24">
                      <Path d={PLUS_SPARK_STAR_PATH} fill={colors["ink"]} />
                    </Svg>
                  </View>
                  <Text style={styles.sharedPillText}>
                    ONE PLAN FOR TWO · SHARED
                  </Text>
                </View>
                <Text style={styles.regionalNote}>
                  Regional store pricing applies automatically (e.g. Rp
                  89.000/yr on Indonesia App Store & Google Play).
                </Text>
              </View>

              <View style={styles.totalsRight}>
                <View style={styles.sumKv}>
                  <Text style={styles.sumKey}>Subtotal</Text>
                  <Text style={styles.sumVal}>{invoice.amount}</Text>
                </View>
                <View style={styles.sumKv}>
                  <Text style={styles.sumKey}>Store Tax / VAT</Text>
                  <Text style={styles.sumVal}>Included</Text>
                </View>
                <View style={styles.totalPaidBar}>
                  <Text style={styles.totalPaidKey}>Total Paid</Text>
                  <Text style={styles.totalPaidVal}>
                    {invoice.totalWithCurrency}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.termsBox}>
              <Text style={styles.termsEyebrow}>
                PAYMENT & SUBSCRIPTION TERMS
              </Text>
              <Text style={styles.termsBody}>
                Payment was processed natively via Apple App Store / Google Play
                Billing. This PDF serves as your Alongio subscription summary;
                official fiscal tax receipts are issued directly by your store
                provider. Manage or cancel anytime in your device store settings
                at least 24 hours before renewal.
              </Text>
            </View>
          </View>

          <View style={styles.paperFooter}>
            <View style={styles.footerDivider} />
            <View style={styles.footerRow}>
              <View style={styles.footerBrand}>
                <View style={styles.miaDot} />
                <View style={styles.alexDot} />
                <Text style={styles.footerThanks} numberOfLines={1}>
                  Thank you for making little moments together.
                </Text>
              </View>
              <Text style={styles.footerMeta}>alongio.app · Page 1 of 1</Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomActions}>
          <PressableScale
            scaleTo={0.98}
            haptic
            disabled={isExportingPdf}
            containerStyle={styles.savePdfWrap}
            style={styles.savePdfButton}
            onPress={handleSavePdf}
            accessibilityRole="button"
            accessibilityLabel="Save A4 PDF Invoice"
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
            <Text style={styles.savePdfLabel}>Save A4 PDF</Text>
          </PressableScale>

          <PressableScale
            scaleTo={0.98}
            haptic
            disabled={isExportingPdf}
            containerStyle={styles.sharePdfWrap}
            style={styles.sharePdfButton}
            onPress={handleSharePdf}
            accessibilityRole="button"
            accessibilityLabel="Share PDF invoice"
          >
            <Text style={styles.sharePdfLabel}>Share</Text>
          </PressableScale>
        </View>
      </ScrollView>
    </View>
  );
};

export default BillingInvoicePreview;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors["cream"],
  },
  a4Badge: {
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 12,
    backgroundColor: colors["lavender"],
    alignItems: "center",
    justifyContent: "center",
  },
  a4BadgeText: {
    fontFamily: "DMBold",
    fontSize: 12,
    color: colors["ink"],
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 16,
  },
  paper: {
    borderRadius: 16,
    backgroundColor: colors["cream"],
    borderWidth: 1.3,
    borderColor: colors["ink"],
    overflow: "hidden",
  },
  brandStripe: {
    height: 8,
    flexDirection: "row",
  },
  stripeGreen: {
    flex: 340,
    backgroundColor: colors["green"],
  },
  stripeYellow: {
    flex: 140,
    backgroundColor: colors["yellow"],
  },
  stripePink: {
    flex: 115,
    backgroundColor: colors["pink"],
  },
  paperBody: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    gap: 12,
  },
  pdfHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  brandLeft: {
    flex: 1,
    gap: 2,
  },
  wordmarkRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
  },
  wordmark: {
    fontFamily: "SpaceBold",
    fontSize: 22,
    lineHeight: 25,
    letterSpacing: -0.9,
    color: colors["ink"],
  },
  wordmarkDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors["pink"],
    marginBottom: 4,
  },
  tagline: {
    fontFamily: "DMMedium",
    fontSize: 8.5,
    color: colors["muted"],
  },
  invoiceRight: {
    alignItems: "flex-end",
    gap: 3,
  },
  invoiceTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  invoiceHeading: {
    fontFamily: "SpaceBold",
    fontSize: 16,
    lineHeight: 19,
    letterSpacing: -0.4,
    color: colors["ink"],
  },
  paidPill: {
    height: 18,
    borderRadius: 999,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  paidPillGreen: {
    backgroundColor: colors["green"],
  },
  paidPillYellow: {
    backgroundColor: colors["yellow"],
  },
  paidPillText: {
    fontFamily: "DMBold",
    fontSize: 8,
    color: colors["ink"],
  },
  invoiceNumber: {
    fontFamily: "SpaceBold",
    fontSize: 9.5,
    color: colors["muted"],
  },
  headerDivider: {
    height: 1.5,
    backgroundColor: colors["ink"],
  },
  metaRow: {
    flexDirection: "row",
    gap: 8,
  },
  billedBox: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: colors["lavender"],
    padding: 10,
    gap: 2,
  },
  metaDetailsBox: {
    flex: 1.15,
    borderRadius: 10,
    backgroundColor: colors["cream"],
    borderWidth: 1,
    borderColor: colors["ink"],
    padding: 10,
    gap: 4,
  },
  boxEyebrow: {
    fontFamily: "DMBold",
    fontSize: 7.5,
    letterSpacing: 0.6,
    color: colors["muted"],
    marginBottom: 1,
  },
  billedName: {
    fontFamily: "SpaceBold",
    fontSize: 11,
    color: colors["ink"],
  },
  billedEmail: {
    fontFamily: "DMRegular",
    fontSize: 8.5,
    color: colors["ink"],
  },
  billedSpace: {
    marginTop: 2,
    fontFamily: "DMMedium",
    fontSize: 8,
    lineHeight: 11,
    color: colors["muted"],
  },
  metaKv: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
  },
  metaKey: {
    fontFamily: "DMMedium",
    fontSize: 8,
    color: colors["muted"],
  },
  metaVal: {
    flex: 1,
    textAlign: "right",
    fontFamily: "DMBold",
    fontSize: 8,
    color: colors["ink"],
  },
  tableWrap: {
    overflow: "hidden",
  },
  tableHead: {
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
    backgroundColor: colors["ink"],
    paddingVertical: 7,
    paddingHorizontal: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  thText: {
    fontFamily: "DMBold",
    fontSize: 7.5,
    letterSpacing: 0.5,
    color: colors["cream"],
  },
  tableRow: {
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 9,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: colors["ink"],
    backgroundColor: colors["cream"],
    paddingVertical: 10,
    paddingHorizontal: 9,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  colDesc: {
    flex: 2.2,
    gap: 3,
  },
  colPeriod: {
    flex: 1.25,
  },
  colQty: {
    width: 24,
    textAlign: "center",
  },
  colAmt: {
    width: 48,
    textAlign: "right",
  },
  itemTitle: {
    fontFamily: "SpaceBold",
    fontSize: 9.5,
    color: colors["ink"],
  },
  itemDesc: {
    fontFamily: "DMRegular",
    fontSize: 8,
    lineHeight: 11,
    color: colors["muted"],
  },
  tdText: {
    fontFamily: "DMMedium",
    fontSize: 8,
    lineHeight: 11,
    color: colors["ink"],
  },
  tdQty: {
    fontFamily: "DMBold",
    fontSize: 8.5,
    color: colors["ink"],
  },
  tdAmt: {
    fontFamily: "SpaceBold",
    fontSize: 9.5,
    color: colors["ink"],
  },
  totalsRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  totalsLeft: {
    flex: 1.05,
    gap: 5,
    paddingTop: 2,
  },
  sharedPill: {
    alignSelf: "flex-start",
    borderRadius: 999,
    backgroundColor: colors["yellow"],
    paddingVertical: 3,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  sharedPillText: {
    fontFamily: "DMBold",
    fontSize: 7,
    color: colors["ink"],
  },
  regionalNote: {
    fontFamily: "DMRegular",
    fontSize: 8,
    lineHeight: 11,
    color: colors["muted"],
  },
  totalsRight: {
    flex: 1,
    gap: 5,
  },
  sumKv: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sumKey: {
    fontFamily: "DMMedium",
    fontSize: 8.5,
    color: colors["muted"],
  },
  sumVal: {
    fontFamily: "DMBold",
    fontSize: 8.5,
    color: colors["ink"],
  },
  totalPaidBar: {
    borderRadius: 9,
    backgroundColor: colors["green"],
    borderWidth: 1.2,
    borderColor: colors["ink"],
    paddingVertical: 7,
    paddingHorizontal: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalPaidKey: {
    fontFamily: "SpaceBold",
    fontSize: 9.5,
    color: colors["ink"],
  },
  totalPaidVal: {
    fontFamily: "SpaceBold",
    fontSize: 10.5,
    color: colors["ink"],
  },
  termsBox: {
    borderRadius: 10,
    backgroundColor: colors["lavender"],
    paddingVertical: 9,
    paddingHorizontal: 11,
    gap: 3,
  },
  termsEyebrow: {
    fontFamily: "DMBold",
    fontSize: 7.5,
    letterSpacing: 0.5,
    color: colors["ink"],
  },
  termsBody: {
    fontFamily: "DMRegular",
    fontSize: 8,
    lineHeight: 11.5,
    color: colors["ink"],
  },
  paperFooter: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 8,
  },
  footerDivider: {
    height: 1,
    backgroundColor: colors["lavender"],
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  footerBrand: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  miaDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors["pink"],
    borderWidth: 1,
    borderColor: colors["ink"],
  },
  alexDot: {
    width: 9,
    height: 9,
    borderRadius: 2.5,
    backgroundColor: colors["yellow"],
    borderWidth: 1,
    borderColor: colors["ink"],
  },
  footerThanks: {
    flex: 1,
    fontFamily: "DMBold",
    fontSize: 8,
    color: colors["ink"],
  },
  footerMeta: {
    fontFamily: "DMMedium",
    fontSize: 8,
    color: colors["muted"],
  },
  bottomActions: {
    flexDirection: "row",
    gap: 10,
  },
  savePdfWrap: {
    flex: 1.5,
  },
  savePdfButton: {
    height: 52,
    borderRadius: 999,
    backgroundColor: colors["ink"],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  savePdfLabel: {
    fontFamily: "DMBold",
    fontSize: 14.5,
    color: colors["cream"],
  },
  sharePdfWrap: {
    flex: 1,
  },
  sharePdfButton: {
    height: 52,
    borderRadius: 999,
    backgroundColor: colors["cream"],
    borderWidth: 1.5,
    borderColor: colors["ink"],
    alignItems: "center",
    justifyContent: "center",
  },
  sharePdfLabel: {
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
