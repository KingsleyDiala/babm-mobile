/**
 * Invoice API
 * Handles all invoice-related API calls for students
 */

import { apiClient } from "./client";
import type {
  GetStudentInvoicesResponse,
  GetStudentInvoicesParams,
  Invoice,
} from "@/types/invoice";

/**
 * Get student's invoices
 * @param studentId - Student ID
 * @param params - Optional query parameters (status, page, limit)
 * @returns Invoices list with pagination metadata
 */
export const getStudentInvoices = async (
  studentId: string,
  params?: GetStudentInvoicesParams
): Promise<{ invoices: Invoice[]; meta: GetStudentInvoicesResponse["meta"] }> => {
  const response = await apiClient.get<GetStudentInvoicesResponse>(
    `/fahrschule/students/${studentId}/invoices`,
    { params }
  );
  return {
    invoices: response.data.data,
    meta: response.data.meta,
  };
};

/**
 * Get invoice PDF URL
 * Returns a URL that can be used to download/view the invoice PDF
 * @param invoiceId - Invoice ID
 * @returns PDF URL
 */
export const getInvoicePdfUrl = async (invoiceId: string): Promise<string> => {
  const response = await apiClient.get<{ success: boolean; url?: string }>(
    `/fahrschule/invoices/${invoiceId}/pdf`,
    { responseType: "blob" }
  );

  // If we get a blob, create a URL for it
  if (response.data instanceof Blob) {
    // For web, we could create an object URL
    // For mobile, we'll use the direct URL instead
    throw new Error("Direct PDF streaming not supported - use getInvoicePdfBlob instead");
  }

  // Otherwise return the URL
  return response.data.url || `/fahrschule/invoices/${invoiceId}/pdf`;
};

/**
 * Get invoice PDF as Blob for download/sharing
 * @param invoiceId - Invoice ID
 * @returns PDF Blob data
 */
export const getInvoicePdfBlob = async (invoiceId: string): Promise<Blob> => {
  const response = await apiClient.get(`/fahrschule/invoices/${invoiceId}/pdf`, {
    responseType: "blob",
  });
  return response.data;
};

/**
 * Get student invoice count (for badges)
 * @param studentId - Student ID
 * @returns Invoice count
 */
export const getStudentInvoiceCount = async (
  studentId: string
): Promise<{ total: number; unpaid: number }> => {
  const response = await apiClient.get<GetStudentInvoicesResponse>(
    `/fahrschule/students/${studentId}/invoices`,
    { params: { limit: 1 } }
  );

  // Get unpaid count
  const unpaidResponse = await apiClient.get<GetStudentInvoicesResponse>(
    `/fahrschule/students/${studentId}/invoices`,
    { params: { status: "SENT", limit: 1 } }
  );

  return {
    total: response.data.meta.total,
    unpaid: unpaidResponse.data.meta.total,
  };
};

/**
 * Invoice API endpoints object
 */
export const invoiceApi = {
  /**
   * Get student's invoices
   */
  getStudentInvoices,

  /**
   * Get invoice PDF URL
   */
  getInvoicePdfUrl,

  /**
   * Get invoice PDF as blob
   */
  getInvoicePdfBlob,

  /**
   * Get student invoice count
   */
  getStudentInvoiceCount,
};

export default invoiceApi;
