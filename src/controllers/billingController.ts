import { useMutation } from "@tanstack/react-query";
import {
  BillingPdfInput,
  printBillingInvoicePdf,
  shareBillingInvoicePdf,
} from "@src/services/billingService";
import { useLoading, useToast } from "@src/stores/pageStore";

function useBillingController() {
  const { showLoading, hideLoading } = useLoading();
  const showToast = useToast((state) => state.showToast);

  const printPdfMutation = useMutation({
    mutationKey: ["printBillingInvoicePdf"],
    mutationFn: (input: BillingPdfInput) => printBillingInvoicePdf(input),
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => showToast("failed", error.message),
  });

  const sharePdfMutation = useMutation({
    mutationKey: ["shareBillingInvoicePdf"],
    mutationFn: (input: BillingPdfInput) => shareBillingInvoicePdf(input),
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => showToast("failed", error.message),
  });

  return {
    printInvoicePdf: printPdfMutation.mutate,
    shareInvoicePdf: sharePdfMutation.mutate,
    isExportingPdf: printPdfMutation.isPending || sharePdfMutation.isPending,
  };
}

export default useBillingController;
