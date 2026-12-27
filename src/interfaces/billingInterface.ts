import { colors } from "@src/styles/colors";

export type BillingInvoiceStatus = "paid" | "trial";

export type BillingInvoiceItem = {
  id: string;
  invoiceNumber: string;
  planTitle: string;
  shortPlanLabel: string;
  pdfPlanHeading: string;
  issueDate: string;
  billingPeriod: string;
  billingPeriodLines: readonly [string, string];
  storeChannel: string;
  storeOrderId: string;
  amount: string;
  currency: "USD" | "IDR";
  totalWithCurrency: string;
  status: BillingInvoiceStatus;
  wellColor: string;
  description: string;
};

// shortcut: replaced by real Firestore/backend invoice history during IAP & Billing integration
export const SLICE_BILLING_INVOICES: readonly BillingInvoiceItem[] = [
  {
    id: "inv-2026-1126",
    invoiceNumber: "INV-2026-1126",
    planTitle: "Alongio Plus · Yearly",
    shortPlanLabel: "Alongio Plus (Yearly)",
    pdfPlanHeading: "Alongio Plus — Yearly Plan",
    issueDate: "Nov 26, 2026",
    billingPeriod: "Nov 26, 2026 – Nov 26, 2027",
    billingPeriodLines: ["Nov 26, 2026 –", "Nov 26, 2027"],
    storeChannel: "Apple App Store",
    storeOrderId: "GPA.3381-4920-1182",
    amount: "$19.99",
    currency: "USD",
    totalWithCurrency: "$19.99 USD",
    status: "paid",
    wellColor: colors["green"],
    description:
      "One Plan for Two: 40 Spark Magic AI/mo, all 7 themed card decks, AI Micro-Reflections, Monthly Wrapped & unlimited Spark List/Archive.",
  },
  {
    id: "inv-2026-1026",
    invoiceNumber: "INV-2026-1026",
    planTitle: "Alongio Plus · Monthly",
    shortPlanLabel: "Alongio Plus (Monthly)",
    pdfPlanHeading: "Alongio Plus — Monthly Plan",
    issueDate: "Oct 26, 2026",
    billingPeriod: "Oct 26, 2026 – Nov 26, 2026",
    billingPeriodLines: ["Oct 26, 2026 –", "Nov 26, 2026"],
    storeChannel: "Apple App Store",
    storeOrderId: "GPA.3381-4920-1041",
    amount: "$2.99",
    currency: "USD",
    totalWithCurrency: "$2.99 USD",
    status: "paid",
    wellColor: colors["yellow"],
    description:
      "One Plan for Two: 40 Spark Magic AI/mo, all 7 themed card decks, AI Micro-Reflections, Monthly Wrapped & unlimited Spark List/Archive.",
  },
  {
    id: "inv-2026-1019",
    invoiceNumber: "INV-2026-1019",
    planTitle: "7-Day Free Trial",
    shortPlanLabel: "Alongio Plus (7-Day Trial)",
    pdfPlanHeading: "Alongio Plus — 7-Day Free Trial",
    issueDate: "Oct 19, 2026",
    billingPeriod: "Oct 19, 2026 – Oct 26, 2026",
    billingPeriodLines: ["Oct 19, 2026 –", "Oct 26, 2026"],
    storeChannel: "Apple App Store",
    storeOrderId: "GPA.3381-4920-0998",
    amount: "$0.00",
    currency: "USD",
    totalWithCurrency: "$0.00 USD",
    status: "trial",
    wellColor: colors["lavender"],
    description:
      "7-day introductory trial for One Plan for Two with full access to Spark Magic AI, all 7 themed decks, Monthly Wrapped & Archive.",
  },
] as const;

export const getBillingInvoiceById = (id?: string): BillingInvoiceItem =>
  SLICE_BILLING_INVOICES.find((item) => item.id === id) ??
  SLICE_BILLING_INVOICES[0];

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Ready for expo-print (Print.printToFileAsync / Print.printAsync)
export const buildBillingInvoicePdfHtml = (
  invoice: BillingInvoiceItem,
  billedToName: string,
  billedToEmail: string,
  spaceSummary: string,
): string => {
  const statusLabel = invoice.status === "paid" ? "PAID" : "TRIAL";
  const statusBg =
    invoice.status === "paid" ? colors["green"] : colors["yellow"];

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  @page { size: A4; margin: 0; }
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    width: 100%;
    height: 100%;
    background: ${colors["cream"]};
    color: ${colors["ink"]};
    font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  }
  body {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .stripe { display: flex; height: 10px; width: 100%; }
  .s1 { width: 57%; background: ${colors["green"]}; }
  .s2 { width: 24%; background: ${colors["yellow"]}; }
  .s3 { width: 19%; background: ${colors["pink"]}; }
  .inner { padding: 28px 40px 20px; display: flex; flex-direction: column; gap: 18px; }
  .hdr { display: flex; justify-content: space-between; align-items: flex-start; }
  .wm { font-size: 32px; font-weight: 700; letter-spacing: -1.1px; line-height: 36px; display: flex; align-items: flex-end; gap: 4px; }
  .dot { width: 7px; height: 7px; border-radius: 99px; background: ${colors["pink"]}; margin-bottom: 6px; }
  .tag { font-size: 11.5px; color: ${colors["muted"]}; margin-top: 4px; }
  .inv-r { text-align: right; }
  .inv-top { display: flex; align-items: center; gap: 10px; justify-content: flex-end; }
  .inv-t { font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
  .pill { background: ${statusBg}; border-radius: 999px; padding: 4px 13px; font-size: 10.5px; font-weight: 700; }
  .inv-no { font-size: 12.5px; font-weight: 700; color: ${colors["muted"]}; margin-top: 4px; }
  .divider { height: 2px; background: ${colors["ink"]}; }
  .meta { display: flex; gap: 14px; }
  .billed { flex: 1; background: ${colors["lavender"]}; border-radius: 14px; padding: 14px 16px; }
  .details { flex: 1; background: #fff; border: 1.2px solid ${colors["ink"]}; border-radius: 14px; padding: 14px 16px; }
  .lbl { font-size: 10px; font-weight: 700; letter-spacing: 0.8px; color: ${colors["muted"]}; margin-bottom: 6px; }
  .kv { display: flex; justify-content: space-between; font-size: 11.5px; margin-top: 5px; gap: 8px; }
  .table-head { display: flex; background: ${colors["ink"]}; color: ${colors["cream"]}; border-radius: 12px 12px 0 0; padding: 10px 14px; font-size: 10px; font-weight: 700; letter-spacing: 0.7px; }
  .table-row { display: flex; background: #fff; border: 1.2px solid ${colors["ink"]}; border-top: none; border-radius: 0 0 12px 12px; padding: 14px; font-size: 11.5px; }
  .c1 { flex: 2.3; padding-right: 10px; } .c2 { flex: 1.4; } .c3 { width: 40px; text-align: center; } .c4 { width: 76px; text-align: right; font-weight: 700; }
  .totals { display: flex; gap: 14px; }
  .t-left { flex: 1.1; } .t-right { flex: 1; display: flex; flex-direction: column; gap: 8px; }
  .total-bar { display: flex; justify-content: space-between; align-items: center; background: ${colors["green"]}; border: 1.4px solid ${colors["ink"]}; border-radius: 12px; padding: 10px 12px; font-weight: 700; }
  .notice { background: ${colors["lavender"]}; border-radius: 14px; padding: 13px 16px; font-size: 11px; line-height: 16px; }
  .footer { padding: 0 40px 26px; }
  .fdiv { height: 1px; background: ${colors["lavender"]}; margin-bottom: 12px; }
  .frow { display: flex; justify-content: space-between; align-items: center; font-size: 11px; }
  .fbrand { display: flex; align-items: center; gap: 7px; }
  .mia-dot { width: 14px; height: 14px; border-radius: 99px; background: ${colors["pink"]}; border: 1.3px solid ${colors["ink"]}; display: inline-block; }
  .alex-dot { width: 13px; height: 13px; border-radius: 4px; background: ${colors["yellow"]}; border: 1.3px solid ${colors["ink"]}; display: inline-block; }
</style>
</head>
<body>
  <div>
    <div class="stripe"><div class="s1"></div><div class="s2"></div><div class="s3"></div></div>
    <div class="inner">
      <div class="hdr">
        <div>
          <div class="wm">alongio<span class="dot"></span></div>
          <div class="tag">Personal &amp; Couple Lifestyle Companion</div>
        </div>
        <div class="inv-r">
          <div class="inv-top"><span class="inv-t">INVOICE</span><span class="pill">${statusLabel}</span></div>
          <div class="inv-no">#${escapeHtml(invoice.invoiceNumber)}</div>
        </div>
      </div>
      <div class="divider"></div>
      <div class="meta">
        <div class="billed">
          <div class="lbl">BILLED TO</div>
          <div style="font-size:15.5px;font-weight:700;">${escapeHtml(billedToName)}</div>
          <div style="font-size:12px;margin-top:3px;">${escapeHtml(billedToEmail)}</div>
          <div style="font-size:11.5px;color:${colors["muted"]};margin-top:5px;">${escapeHtml(spaceSummary)}</div>
        </div>
        <div class="details">
          <div class="lbl">INVOICE DETAILS</div>
          <div class="kv"><span style="color:${colors["muted"]}">Issue date</span><strong>${escapeHtml(invoice.issueDate)}</strong></div>
          <div class="kv"><span style="color:${colors["muted"]}">Store channel</span><strong>${escapeHtml(invoice.storeChannel)}</strong></div>
          <div class="kv"><span style="color:${colors["muted"]}">Store order ID</span><strong>${escapeHtml(invoice.storeOrderId)}</strong></div>
          <div class="kv"><span style="color:${colors["muted"]}">Currency</span><strong>${invoice.currency} (Store localized)</strong></div>
        </div>
      </div>
      <div>
        <div class="table-head"><div class="c1">DESCRIPTION</div><div class="c2">BILLING PERIOD</div><div class="c3">QTY</div><div class="c4">AMOUNT</div></div>
        <div class="table-row">
          <div class="c1"><div style="font-size:13.5px;font-weight:700;">${escapeHtml(invoice.pdfPlanHeading)}</div><div style="color:${colors["muted"]};margin-top:4px;line-height:15.5px;">${escapeHtml(invoice.description)}</div></div>
          <div class="c2">${escapeHtml(invoice.billingPeriodLines[0])}<br/>${escapeHtml(invoice.billingPeriodLines[1])}</div>
          <div class="c3">1</div>
          <div class="c4">${escapeHtml(invoice.amount)}</div>
        </div>
      </div>
      <div class="totals">
        <div class="t-left">
          <span style="display:inline-block;background:${colors["yellow"]};border-radius:999px;padding:4px 12px;font-size:9.5px;font-weight:700;">ONE PLAN FOR TWO · SHARED</span>
          <div style="font-size:11px;color:${colors["muted"]};margin-top:7px;line-height:15.5px;">Regional store pricing applies automatically (e.g. Rp 89.000/yr on Indonesia App Store &amp; Google Play).</div>
        </div>
        <div class="t-right">
          <div class="kv"><span style="color:${colors["muted"]}">Subtotal</span><strong>${escapeHtml(invoice.amount)}</strong></div>
          <div class="kv"><span style="color:${colors["muted"]}">Store Tax / VAT</span><strong>Included</strong></div>
          <div class="total-bar"><span>Total Paid</span><span>${escapeHtml(invoice.totalWithCurrency)}</span></div>
        </div>
      </div>
      <div class="notice">
        <div style="font-size:9.5px;font-weight:700;letter-spacing:0.7px;margin-bottom:4px;">PAYMENT &amp; SUBSCRIPTION TERMS</div>
        Payment was processed natively via Apple App Store / Google Play Billing. This PDF serves as your Alongio subscription summary; official fiscal tax receipts are issued directly by your store provider. Manage or cancel anytime in your device store settings at least 24 hours before renewal.
      </div>
    </div>
  </div>
  <div class="footer">
    <div class="fdiv"></div>
    <div class="frow">
      <div class="fbrand">
        <span class="mia-dot"></span>
        <span class="alex-dot"></span>
        <strong>Thank you for making little moments together.</strong>
      </div>
      <span style="color:${colors["muted"]}">alongio.app · Page 1 of 1</span>
    </div>
  </div>
</body>
</html>`;
};
