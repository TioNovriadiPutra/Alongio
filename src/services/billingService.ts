import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  BillingInvoiceItem,
  buildBillingInvoicePdfHtml,
} from "@src/interfaces/billingInterface";
import { ResType } from "@src/interfaces/responseInterface";
import { errorResponse, successResponse } from "@src/utils/serviceHelper";

const A4_WIDTH_PT = 595;
const A4_HEIGHT_PT = 842;

export type BillingPdfInput = {
  invoice: BillingInvoiceItem;
  billedToName: string;
  billedToEmail: string;
  spaceSummary: string;
};

const isUserCancelError = (error: unknown): boolean => {
  const message =
    typeof error === "object" && error !== null && "message" in error
      ? String((error as { message?: unknown }).message ?? "").toLowerCase()
      : String(error ?? "").toLowerCase();
  return (
    message.includes("cancel") || message.includes("printing did not complete")
  );
};

export const printBillingInvoicePdf = async (
  input: BillingPdfInput,
): Promise<ResType<{ cancelled: boolean }>> => {
  try {
    const html = buildBillingInvoicePdfHtml(
      input.invoice,
      input.billedToName,
      input.billedToEmail,
      input.spaceSummary,
    );

    await Print.printAsync({
      html,
      width: A4_WIDTH_PT,
      height: A4_HEIGHT_PT,
    });

    if (__DEV__) {
      console.log(
        "[billingService] Printed PDF invoice:",
        input.invoice.invoiceNumber,
      );
    }

    return successResponse("Invoice PDF ready.", { cancelled: false });
  } catch (error) {
    if (isUserCancelError(error)) {
      return successResponse("Cancelled.", { cancelled: true });
    }
    if (__DEV__) {
      console.error("[billingService] printBillingInvoicePdf error:", error);
    }
    throw errorResponse(
      error,
      "Couldn't open PDF print dialog. Please try again.",
    );
  }
};

export const shareBillingInvoicePdf = async (
  input: BillingPdfInput,
): Promise<ResType<{ uri: string }>> => {
  try {
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      throw errorResponse(
        new Error("SHARING_UNAVAILABLE"),
        "File sharing isn't available on this device.",
      );
    }

    const html = buildBillingInvoicePdfHtml(
      input.invoice,
      input.billedToName,
      input.billedToEmail,
      input.spaceSummary,
    );

    const { uri } = await Print.printToFileAsync({
      html,
      width: A4_WIDTH_PT,
      height: A4_HEIGHT_PT,
    });

    if (__DEV__) {
      console.log(
        "[billingService] Generated PDF invoice:",
        input.invoice.invoiceNumber,
      );
    }

    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      UTI: "com.adobe.pdf",
      dialogTitle: `Alongio Invoice #${input.invoice.invoiceNumber}`,
    });

    return successResponse("Invoice PDF shared.", { uri });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "success" in error &&
      (error as ResType).success === false
    ) {
      throw error;
    }
    if (__DEV__) {
      console.error("[billingService] shareBillingInvoicePdf error:", error);
    }
    throw errorResponse(
      error,
      "Couldn't generate PDF invoice right now. Please try again.",
    );
  }
};
