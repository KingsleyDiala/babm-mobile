/**
 * useStudentInvoices Hook
 * Fetches and manages student invoices
 */

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cacheDirectory, writeAsStringAsync, EncodingType } from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { invoiceApi } from "@/api/invoice.api";
import { useAuth } from "./useAuth";
import {
  invoiceQueryKeys,
  type Invoice,
  type InvoiceStatus,
  type GetStudentInvoicesParams,
  isInvoicePaid,
  isInvoiceOverdue,
} from "@/types/invoice";

interface UseStudentInvoicesOptions {
  /** Filter by invoice status */
  status?: InvoiceStatus;
  /** Page number (1-based) */
  page?: number;
  /** Items per page */
  limit?: number;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseStudentInvoicesResult {
  /** All invoices */
  invoices: Invoice[];
  /** Unpaid invoices (SENT, OVERDUE, PARTIALLY_PAID) */
  unpaidInvoices: Invoice[];
  /** Paid invoices */
  paidInvoices: Invoice[];
  /** Overdue invoices */
  overdueInvoices: Invoice[];
  /** Total invoice count */
  totalCount: number;
  /** Current page */
  currentPage: number;
  /** Total pages */
  totalPages: number;
  /** Count of unpaid invoices */
  unpaidCount: number;
  /** Count of overdue invoices */
  overdueCount: number;
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching (background) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Download and share invoice PDF */
  downloadInvoice: (invoice: Invoice) => Promise<void>;
  /** Whether download is in progress */
  isDownloading: boolean;
  /** Error downloading invoice */
  downloadError: string | null;
}

/**
 * Hook to fetch and manage student invoices
 * Uses useAuth to get student ID automatically
 */
export function useStudentInvoices(
  options: UseStudentInvoicesOptions = {}
): UseStudentInvoicesResult {
  const { user } = useAuth();
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const studentId = user?.entityId || "";
  const { status, page = 1, limit = 20, enabled = true } = options;

  // Build query params
  const params: GetStudentInvoicesParams = useMemo(
    () => ({
      status,
      page,
      limit,
    }),
    [status, page, limit]
  );

  // Fetch invoices
  const query = useQuery({
    queryKey: invoiceQueryKeys.studentInvoicesWithParams(studentId, params),
    queryFn: () => invoiceApi.getStudentInvoices(studentId, params),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Memoized invoice lists
  const invoices = useMemo(() => query.data?.invoices || [], [query.data?.invoices]);

  // Unpaid invoices
  const unpaidInvoices = useMemo(
    () =>
      invoices.filter(
        (inv) =>
          inv.status === "SENT" || inv.status === "OVERDUE" || inv.status === "PARTIALLY_PAID"
      ),
    [invoices]
  );

  // Paid invoices
  const paidInvoices = useMemo(() => invoices.filter((inv) => isInvoicePaid(inv)), [invoices]);

  // Overdue invoices
  const overdueInvoices = useMemo(
    () => invoices.filter((inv) => isInvoiceOverdue(inv)),
    [invoices]
  );

  // Download and share invoice PDF
  const downloadInvoice = useCallback(async (invoice: Invoice) => {
    setIsDownloading(true);
    setDownloadError(null);

    try {
      // Get the PDF blob from the API
      const blob = await invoiceApi.getInvoicePdfBlob(invoice.id);

      // Convert blob to base64
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          // Remove data URL prefix
          const base64 = result.split(",")[1];
          if (!base64) {
            reject(new Error("Failed to convert PDF to base64"));
            return;
          }
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      // Create file path
      const filename = `${invoice.invoice_number.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
      const fileUri = `${cacheDirectory}${filename}`;

      // Write base64 to file
      await writeAsStringAsync(fileUri, base64Data, {
        encoding: EncodingType.Base64,
      });

      // Share the file
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: "application/pdf",
          dialogTitle: invoice.invoice_number,
          UTI: "com.adobe.pdf",
        });
      } else {
        throw new Error("Sharing is not available on this device");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Download failed";
      setDownloadError(message);
      throw error;
    } finally {
      setIsDownloading(false);
    }
  }, []);

  return {
    invoices,
    unpaidInvoices,
    paidInvoices,
    overdueInvoices,
    totalCount: query.data?.meta.total || 0,
    currentPage: query.data?.meta.page || page,
    totalPages: query.data?.meta.total_pages || 1,
    unpaidCount: unpaidInvoices.length,
    overdueCount: overdueInvoices.length,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
    downloadInvoice,
    isDownloading,
    downloadError,
  };
}

/**
 * Hook to get invoice counts for badges
 */
export function useStudentInvoiceCounts() {
  const { user } = useAuth();
  const studentId = user?.entityId || "";

  const query = useQuery({
    queryKey: [...invoiceQueryKeys.studentInvoices(studentId), "counts"],
    queryFn: () => invoiceApi.getStudentInvoiceCount(studentId),
    enabled: !!studentId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  return {
    total: query.data?.total || 0,
    unpaid: query.data?.unpaid || 0,
    isLoading: query.isLoading,
    error: query.error,
  };
}
