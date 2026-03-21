/**
 * Invoice TypeScript types for mobile app
 * Based on backend TrainingInvoice model and API responses
 */

// ============================================
// ENUMS & STATUSES
// ============================================

/**
 * Invoice type enum (matches backend InvoiceType)
 */
export type InvoiceType =
  | "REGISTRATION"
  | "ADVANCE_PAYMENT"
  | "SERVICE"
  | "CREDIT_NOTE"
  | "STATEMENT";

/**
 * Invoice status enum (matches backend InvoiceStatus)
 */
export type InvoiceStatus =
  | "DRAFT"
  | "SENT"
  | "PAID"
  | "PARTIALLY_PAID"
  | "OVERDUE"
  | "VOID"
  | "CANCELLED";

// ============================================
// INVOICE ENTITIES
// ============================================

/**
 * Invoice from API (simplified for mobile list view)
 */
export interface Invoice {
  id: string;
  invoice_number: string;
  invoice_type: InvoiceType;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string | null;
  subtotal: string;
  tax_amount: string;
  total_amount: string;
  amount_paid: string;
  balance_due: string;
  paid_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
  note: string | null;
  line_items_count: number;
  created_at: string;
}

// ============================================
// API RESPONSES
// ============================================

/**
 * Get student invoices response
 */
export interface GetStudentInvoicesResponse {
  success: boolean;
  data: Invoice[];
  meta: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

/**
 * Invoice PDF download response
 */
export interface InvoicePDFResponse {
  success: boolean;
  data: {
    url: string;
  };
}

// ============================================
// QUERY PARAMS
// ============================================

/**
 * Query params for getting student invoices
 */
export interface GetStudentInvoicesParams {
  status?: InvoiceStatus;
  page?: number;
  limit?: number;
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for invoice data
 */
export const invoiceQueryKeys = {
  all: ["invoices"] as const,
  studentInvoices: (studentId: string) => [...invoiceQueryKeys.all, "student", studentId] as const,
  studentInvoicesWithParams: (studentId: string, params?: GetStudentInvoicesParams) =>
    [...invoiceQueryKeys.studentInvoices(studentId), params] as const,
  invoicePDF: (invoiceId: string) => [...invoiceQueryKeys.all, "pdf", invoiceId] as const,
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Check if invoice is paid
 */
export const isInvoicePaid = (invoice: Invoice): boolean => {
  return invoice.status === "PAID";
};

/**
 * Check if invoice is overdue
 */
export const isInvoiceOverdue = (invoice: Invoice): boolean => {
  if (invoice.status === "OVERDUE") return true;
  if (!invoice.due_date || invoice.status === "PAID" || invoice.status === "VOID") return false;
  return new Date(invoice.due_date) < new Date();
};

/**
 * Check if invoice is voided
 */
export const isInvoiceVoided = (invoice: Invoice): boolean => {
  return invoice.status === "VOID" || invoice.voided_at !== null;
};

/**
 * Check if invoice can be paid (status allows payment)
 * Payable statuses: SENT, PARTIALLY_PAID, OVERDUE
 */
export const isInvoicePayable = (status: InvoiceStatus): boolean => {
  return status === "SENT" || status === "PARTIALLY_PAID" || status === "OVERDUE";
};

/**
 * Student-facing payment status
 * Simplifies internal invoice workflow states into what students care about
 */
export type StudentPaymentStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID" | "OVERDUE" | "CANCELLED";

/**
 * Map internal invoice status to student-facing payment status
 * DRAFT/SENT → UNPAID (students don't need to know about internal workflow)
 */
export const getStudentPaymentStatus = (status: InvoiceStatus): StudentPaymentStatus => {
  switch (status) {
    case "DRAFT":
    case "SENT":
      return "UNPAID";
    case "PARTIALLY_PAID":
      return "PARTIALLY_PAID";
    case "PAID":
      return "PAID";
    case "OVERDUE":
      return "OVERDUE";
    case "VOID":
    case "CANCELLED":
      return "CANCELLED";
    default:
      return "UNPAID";
  }
};

/**
 * Get payment status color (works for both internal and student-facing statuses)
 */
export const getInvoiceStatusColor = (status: InvoiceStatus | StudentPaymentStatus): string => {
  const statusColors: Record<string, string> = {
    DRAFT: "#FF9500", // warning/orange
    SENT: "#FF9500", // warning/orange (same as unpaid)
    UNPAID: "#FF9500", // warning/orange
    PAID: "#2ECC71", // success/green
    PARTIALLY_PAID: "#F39C12", // amber
    OVERDUE: "#E74C3C", // error/red
    VOID: "#95A5A6", // gray
    CANCELLED: "#95A5A6", // gray
  };
  return statusColors[status] || "#757575";
};

/**
 * Get invoice type display text (German)
 */
export const getInvoiceTypeLabel = (type: InvoiceType, locale: "de" | "en" = "de"): string => {
  const labels: Record<InvoiceType, { de: string; en: string }> = {
    REGISTRATION: { de: "Anmelderechnung", en: "Registration Invoice" },
    ADVANCE_PAYMENT: { de: "Vorauszahlung", en: "Advance Payment" },
    SERVICE: { de: "Rechnung", en: "Invoice" },
    CREDIT_NOTE: { de: "Gutschrift", en: "Credit Note" },
    STATEMENT: { de: "Kontoauszug", en: "Statement" },
  };
  return labels[type]?.[locale] || type;
};

/**
 * Get invoice status display text
 */
export const getInvoiceStatusLabel = (
  status: InvoiceStatus,
  locale: "de" | "en" = "de"
): string => {
  const labels: Record<InvoiceStatus, { de: string; en: string }> = {
    DRAFT: { de: "Entwurf", en: "Draft" },
    SENT: { de: "Versendet", en: "Sent" },
    PAID: { de: "Bezahlt", en: "Paid" },
    PARTIALLY_PAID: { de: "Teilweise bezahlt", en: "Partially Paid" },
    OVERDUE: { de: "Überfällig", en: "Overdue" },
    VOID: { de: "Storniert", en: "Void" },
    CANCELLED: { de: "Abgebrochen", en: "Cancelled" },
  };
  return labels[status]?.[locale] || status;
};

/**
 * Format currency for display (German format)
 */
export const formatCurrency = (amount: string | number): string => {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(num);
};
