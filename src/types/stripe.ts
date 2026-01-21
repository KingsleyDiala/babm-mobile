/**
 * Stripe TypeScript types for mobile app
 * Types for Stripe payment integration - Terminal, PaymentIntent, etc.
 */

// ============================================
// ENUMS & STATUSES
// ============================================

/**
 * Payment type enum (matches backend StripePaymentType)
 */
export type StripePaymentType = "TAP_TO_PAY" | "ONLINE" | "PAY_NOW_LINK";

/**
 * Payment intent status enum (matches backend StripePaymentIntentStatus)
 */
export type StripePaymentIntentStatus =
  | "PENDING"
  | "PROCESSING"
  | "REQUIRES_ACTION"
  | "REQUIRES_CAPTURE"
  | "SUCCEEDED"
  | "CANCELED"
  | "FAILED";

/**
 * Payment method status (matches backend StripePaymentMethodStatus)
 */
export type StripePaymentMethodStatus = "ACTIVE" | "DETACHED" | "EXPIRED";

/**
 * Refund status (matches backend StripeRefundStatus)
 */
export type StripeRefundStatus = "PENDING" | "SUCCEEDED" | "FAILED" | "CANCELED";

/**
 * Refund destination (matches backend StripeRefundDestination)
 */
export type StripeRefundDestination = "CARD" | "BALANCE";

// ============================================
// STRIPE CONFIG
// ============================================

/**
 * Stripe configuration from backend
 */
export interface StripeConfig {
  enabled: boolean;
  testMode: boolean;
  publishableKey: string | null;
  terminalLocationId: string | null;
}

// ============================================
// TERMINAL TYPES
// ============================================

/**
 * Terminal connection token for SDK initialization
 */
export interface TerminalConnectionToken {
  secret: string;
  object: string;
}

/**
 * Terminal location
 */
export interface TerminalLocation {
  id: string;
  displayName: string;
  address: {
    city: string | null;
    country: string;
    line1: string | null;
    line2: string | null;
    postalCode: string | null;
    state: string | null;
  };
}

/**
 * Terminal configuration
 */
export interface TerminalConfig {
  locationId: string | null;
  locationName: string | null;
}

// ============================================
// PAYMENT INTENT TYPES
// ============================================

/**
 * Payment intent from API
 */
export interface PaymentIntent {
  id: string;
  stripePaymentIntentId: string;
  clientSecret: string;
  amount: number;
  currency: string;
  status: StripePaymentIntentStatus;
  paymentType: StripePaymentType;
}

/**
 * Create payment intent request
 */
export interface CreatePaymentIntentRequest {
  amount: number;
  paymentType: StripePaymentType;
  studentId?: string;
  benefactorId?: string;
  invoiceIds?: string[];
  appointmentId?: string;
  description?: string;
  metadata?: Record<string, string>;
  paymentMethodId?: string;
  setupFutureUsage?: "on_session" | "off_session";
}

/**
 * Create terminal payment intent request
 */
export interface CreateTerminalPaymentIntentRequest {
  amount: number;
  studentId?: string;
  benefactorId?: string;
  invoiceIds?: string[];
  appointmentId?: string;
  description?: string;
}

/**
 * Terminal payment capture result
 */
export interface TerminalCaptureResult {
  status: string;
  amountCaptured: number;
}

// ============================================
// PAYMENT METHOD TYPES
// ============================================

/**
 * Saved payment method
 */
export interface SavedPaymentMethod {
  id: string;
  stripePaymentMethodId: string;
  cardBrand: string;
  cardLast4: string;
  cardExpMonth: number;
  cardExpYear: number;
  status: StripePaymentMethodStatus;
  isDefault: boolean;
  nickname: string | null;
  createdAt: string;
}

// ============================================
// CUSTOMER TYPES
// ============================================

/**
 * Stripe customer
 */
export interface StripeCustomer {
  id: string;
  stripeCustomerId: string;
  studentId?: string;
  benefactorId?: string;
  defaultPaymentMethodId?: string;
}

// ============================================
// REFUND TYPES
// ============================================

/**
 * Refund from API
 */
export interface StripeRefund {
  id: string;
  stripeRefundId: string;
  amount: number;
  status: StripeRefundStatus;
  type: "FULL" | "PARTIAL";
  destination: StripeRefundDestination;
}

// ============================================
// SETUP INTENT TYPES (for saving cards)
// ============================================

/**
 * Setup intent for saving a payment method
 */
export interface SetupIntent {
  id: string;
  clientSecret: string;
  customerId: string;
  status: "requires_payment_method" | "requires_confirmation" | "succeeded" | "canceled";
}

/**
 * Create setup intent request
 */
export interface CreateSetupIntentRequest {
  studentId?: string;
  benefactorId?: string;
  /** Consent acknowledgment */
  consent: {
    given: true;
    ipAddress?: string;
  };
}

// ============================================
// PAYABLE INVOICE TYPES
// ============================================

/**
 * Invoice available for online payment
 */
export interface PayableInvoice {
  id: string;
  invoiceNumber: string;
  invoiceType: "REGISTRATION" | "ADVANCE_PAYMENT" | "SERVICE";
  status: "SENT" | "PARTIALLY_PAID" | "OVERDUE";
  issueDate: string;
  dueDate: string | null;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  description: string | null;
  isOverdue: boolean;
}

/**
 * Pay invoice request
 */
export interface PayInvoiceRequest {
  invoiceIds: string[];
  paymentMethodId: string;
  /** Amount to pay (must equal sum of invoice balances) */
  amount: number;
}

/**
 * Pay invoice result
 */
export interface PayInvoiceResult {
  paymentIntentId: string;
  status: StripePaymentIntentStatus;
  amountPaid: number;
  invoicesPaid: string[];
  /** Client secret for 3D Secure/authentication (optional - only when requires_action) */
  clientSecret?: string;
}

// ============================================
// PAY NOW LINK TYPES
// ============================================

/**
 * Pay Now link result
 */
export interface PayNowLinkResult {
  id: string;
  url: string;
  expiresAt: string;
  amount: number;
}

/**
 * Create Pay Now link request
 */
export interface CreatePayNowLinkRequest {
  amount: number;
  description?: string;
  studentId?: string;
  benefactorId?: string;
  invoiceIds?: string[];
  successUrl: string;
  cancelUrl: string;
  expiresInHours?: number;
}

// ============================================
// API RESPONSES
// ============================================

/**
 * Stripe config response
 */
export interface StripeConfigResponse {
  success: boolean;
  data: StripeConfig;
}

/**
 * Terminal connection token response
 */
export interface TerminalConnectionTokenResponse {
  success: boolean;
  data: TerminalConnectionToken;
}

/**
 * Terminal config response
 */
export interface TerminalConfigResponse {
  success: boolean;
  data: TerminalConfig;
}

/**
 * Payment intent response
 */
export interface PaymentIntentResponse {
  success: boolean;
  message?: string;
  data: PaymentIntent;
}

/**
 * Capture result response
 */
export interface CaptureResultResponse {
  success: boolean;
  message?: string;
  data: TerminalCaptureResult;
}

/**
 * Customer response
 */
export interface CustomerResponse {
  success: boolean;
  data: StripeCustomer;
}

/**
 * Payment methods list response
 */
export interface PaymentMethodsResponse {
  success: boolean;
  data: SavedPaymentMethod[];
}

/**
 * Pay Now link response
 */
export interface PayNowLinkResponse {
  success: boolean;
  message?: string;
  data: PayNowLinkResult;
}

/**
 * Setup intent response
 */
export interface SetupIntentResponse {
  success: boolean;
  message?: string;
  data: SetupIntent;
}

/**
 * Payable invoices response
 */
export interface PayableInvoicesResponse {
  success: boolean;
  data: PayableInvoice[];
  meta: {
    total: number;
    totalBalance: number;
  };
}

/**
 * Pay invoice response
 */
export interface PayInvoiceResponse {
  success: boolean;
  message?: string;
  data: PayInvoiceResult;
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for Stripe data
 */
export const stripeQueryKeys = {
  all: ["stripe"] as const,
  config: () => [...stripeQueryKeys.all, "config"] as const,
  terminalConfig: () => [...stripeQueryKeys.all, "terminal", "config"] as const,
  terminalLocations: () => [...stripeQueryKeys.all, "terminal", "locations"] as const,
  customer: (entityType: "student" | "benefactor", entityId: string) =>
    [...stripeQueryKeys.all, "customer", entityType, entityId] as const,
  paymentMethods: (customerId: string) =>
    [...stripeQueryKeys.all, "paymentMethods", customerId] as const,
  studentPaymentMethods: (studentId: string) =>
    [...stripeQueryKeys.all, "studentPaymentMethods", studentId] as const,
  paymentIntent: (id: string) => [...stripeQueryKeys.all, "paymentIntent", id] as const,
  payableInvoices: (studentId: string) =>
    [...stripeQueryKeys.all, "payableInvoices", studentId] as const,
  paymentHistory: (studentId: string) =>
    [...stripeQueryKeys.all, "paymentHistory", studentId] as const,
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get status color for payment intent
 */
export const getPaymentStatusColor = (status: StripePaymentIntentStatus): string => {
  const statusColors: Record<StripePaymentIntentStatus, string> = {
    PENDING: "#FF9500", // orange
    PROCESSING: "#3498DB", // blue
    REQUIRES_ACTION: "#F39C12", // amber
    REQUIRES_CAPTURE: "#9B59B6", // purple
    SUCCEEDED: "#2ECC71", // green
    CANCELED: "#95A5A6", // gray
    FAILED: "#E74C3C", // red
  };
  return statusColors[status] || "#757575";
};

/**
 * Get status label for payment intent
 */
export const getPaymentStatusLabel = (
  status: StripePaymentIntentStatus,
  locale: "de" | "en" = "de"
): string => {
  const labels: Record<StripePaymentIntentStatus, { de: string; en: string }> = {
    PENDING: { de: "Ausstehend", en: "Pending" },
    PROCESSING: { de: "Wird verarbeitet", en: "Processing" },
    REQUIRES_ACTION: { de: "Aktion erforderlich", en: "Requires Action" },
    REQUIRES_CAPTURE: { de: "Erfassung erforderlich", en: "Requires Capture" },
    SUCCEEDED: { de: "Erfolgreich", en: "Succeeded" },
    CANCELED: { de: "Abgebrochen", en: "Canceled" },
    FAILED: { de: "Fehlgeschlagen", en: "Failed" },
  };
  return labels[status]?.[locale] || status;
};

/**
 * Get card brand display name
 */
export const getCardBrandLabel = (brand: string): string => {
  const brands: Record<string, string> = {
    visa: "Visa",
    mastercard: "Mastercard",
    amex: "American Express",
    discover: "Discover",
    diners: "Diners Club",
    jcb: "JCB",
    unionpay: "UnionPay",
  };
  return brands[brand.toLowerCase()] || brand;
};

/**
 * Format card expiry for display
 */
export const formatCardExpiry = (month: number, year: number): string => {
  const monthStr = month.toString().padStart(2, "0");
  const yearStr = year.toString().slice(-2);
  return `${monthStr}/${yearStr}`;
};

/**
 * Format amount for display (EUR)
 */
export const formatAmount = (amount: number): string => {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
};
