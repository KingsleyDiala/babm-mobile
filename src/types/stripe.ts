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
 * Stripe fee rates for different payment methods
 */
export interface StripeFeeRates {
  card: { percentage: number; fixed: number };
  sepa: { percentage: number; fixed: number };
  klarna: { percentage: number; fixed: number };
  paypal: { percentage: number; fixed: number };
}

/**
 * Fee breakdown for payments (when student absorbs fees)
 */
export interface FeeBreakdown {
  /** Original invoice amount in cents */
  invoiceAmount: number;
  /** Calculated fee in cents (0 if company absorbs) */
  fee: number;
  /** Total amount to charge in cents (invoiceAmount + fee) */
  totalAmount: number;
}

/**
 * Stripe configuration from backend
 */
export interface StripeConfig {
  enabled: boolean;
  testMode: boolean;
  publishableKey: string | null;
  terminalLocationId: string | null;
  /**
   * Fee absorption configuration - who pays Stripe transaction fees
   * "company" = company absorbs fees, student pays only invoice amount (default)
   * "student" = student absorbs fees, pays invoice amount + Stripe processing fees
   */
  feeAbsorbedBy: "company" | "student";
  /**
   * Fee rates for client-side calculation (only relevant when student absorbs)
   * Card: 1.5% + €0.25, SEPA: €0.35 flat
   */
  feeRates?: StripeFeeRates;
  // Payment method toggles (admin-configurable)
  /** Whether Apple Pay is enabled */
  applePayEnabled: boolean;
  /** Whether Google Pay is enabled */
  googlePayEnabled: boolean;
  /** Whether card payments are enabled */
  cardEnabled: boolean;
  /** Whether SEPA Direct Debit is enabled */
  sepaEnabled: boolean;
  /** Whether Klarna/Online Banking is enabled */
  klarnaEnabled: boolean;
  /** Whether PayPal is enabled */
  paypalEnabled: boolean;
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
  currency: string;
  status: StripeRefundStatus;
  type: "FULL" | "PARTIAL";
  destination: StripeRefundDestination;
  reason: string | null;
  reason_text: string | null;
  created_at: string;
  succeeded_at: string | null;
  failed_at: string | null;
  initiated_by: {
    id: string;
    email: string;
  } | null;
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
// SEPA SETUP INTENT TYPES (for saving bank accounts)
// ============================================

/**
 * SEPA setup intent for saving a bank account
 */
export interface SepaSetupIntent {
  id: string;
  clientSecret: string;
  customerId: string;
}

/**
 * Create SEPA setup intent request
 */
export interface CreateSepaSetupIntentRequest {
  studentId: string;
  /** Account holder name (required for SEPA mandate) */
  accountHolderName: string;
  /** Consent acknowledgment */
  consent: {
    given: true;
    ipAddress?: string;
    userAgent?: string;
  };
}

/**
 * Sync SEPA setup intent result
 */
export interface SyncSepaSetupIntentResult {
  success: boolean;
  bankAccountId?: string;
  ibanLast4?: string;
  bankName?: string;
  isNew: boolean;
}

/**
 * Saved SEPA bank account
 */
export interface SavedSepaBankAccount {
  id: string;
  type: "sepa_debit";
  stripePaymentMethodId: string;
  ibanLast4: string;
  bankName: string | null;
  country: string;
  accountHolderName: string;
  mandateStatus: string | null;
  isDefault: boolean;
  createdAt: string;
}

/**
 * Saved card payment method (with type discriminator)
 */
export interface SavedCard {
  id: string;
  type: "card";
  stripePaymentMethodId: string;
  cardBrand: string;
  cardLast4: string;
  cardExpMonth: number;
  cardExpYear: number;
  isDefault: boolean;
  createdAt: string;
}

/**
 * All payment methods response (cards + SEPA bank accounts)
 */
export interface AllPaymentMethodsResponse {
  success: boolean;
  data: {
    cards: SavedCard[];
    sepaBankAccounts: SavedSepaBankAccount[];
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
  /** Payment method type for fee calculation (default: card) */
  paymentMethodType?: PaymentMethodType;
  /** Coupon code to apply (optional) */
  couponCode?: string;
  /** Pre-validated coupon discount amount (optional) */
  couponDiscountAmount?: number;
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
  /** Fee breakdown (when student absorbs fees) */
  feeBreakdown?: FeeBreakdown;
}

// ============================================
// PAYMENT SHEET TYPES (for all payment methods)
// ============================================

/**
 * Payment Sheet params returned from backend
 * Contains all data needed to initialize Stripe Payment Sheet
 * Supports all enabled payment methods (cards, SEPA, Apple Pay, Google Pay, etc.)
 */
export interface PaymentSheetParams {
  /** PaymentIntent client secret */
  paymentIntent: string;
  /** Ephemeral key secret for the customer */
  ephemeralKey: string;
  /** Stripe customer ID */
  customer: string;
  /** Our internal PaymentIntent ID */
  paymentIntentId: string;
  /** Amount in EUR */
  amount: number;
  /** Fee breakdown (when student absorbs fees) */
  feeBreakdown?: FeeBreakdown;
}

/**
 * Payment method type for fee calculation
 * Note: Klarna and PayPal are redirect-based methods that don't support setup_future_usage
 */
export type PaymentMethodType = "card" | "sepa" | "klarna" | "paypal";

/**
 * Create Payment Sheet request
 */
export interface CreatePaymentSheetRequest {
  /** Amount in EUR (e.g., 100.50) */
  amount: number;
  /** Invoice IDs being paid (optional) */
  invoiceIds?: string[];
  /** Description shown to customer (optional) */
  description?: string;
  /** Payment method type for fee calculation (default: card) */
  paymentMethodType?: PaymentMethodType;
  /** Coupon code to apply (optional) */
  couponCode?: string;
  /** Pre-validated coupon discount amount (optional) */
  couponDiscountAmount?: number;
}

/**
 * Payment Sheet response
 */
export interface PaymentSheetResponse {
  success: boolean;
  message?: string;
  data: PaymentSheetParams;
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

// ============================================
// FEE CALCULATION UTILITIES
// ============================================

/**
 * Default Stripe fee rates (EU pricing)
 * Card (including Apple Pay, Google Pay): 1.5% + €0.25
 * SEPA Direct Debit: €0.35 flat
 * Klarna: ~1.4% + €0.25 (varies by country, using card-like rate)
 * PayPal: ~1.5% + €0.25 (varies by country, using card-like rate)
 */
export const DEFAULT_FEE_RATES: StripeFeeRates = {
  card: { percentage: 1.5, fixed: 25 }, // 1.5% + €0.25 (in cents)
  sepa: { percentage: 0, fixed: 35 }, // €0.35 flat (in cents)
  klarna: { percentage: 1.5, fixed: 25 }, // Similar to card fees
  paypal: { percentage: 1.5, fixed: 25 }, // Similar to card fees
};

/**
 * Calculate Stripe fee for a given amount and payment method
 * @param amountInCents - Invoice amount in cents
 * @param methodType - Payment method type (card or sepa)
 * @param feeRates - Fee rates from config (optional, uses defaults if not provided)
 * @returns Fee amount in cents
 */
export const calculateStripeFee = (
  amountInCents: number,
  methodType: PaymentMethodType = "card",
  feeRates: StripeFeeRates = DEFAULT_FEE_RATES
): number => {
  const rates = feeRates[methodType];
  const percentageFee = Math.round((amountInCents * rates.percentage) / 100);
  return percentageFee + rates.fixed;
};

/**
 * Calculate fee breakdown for a payment
 * @param invoiceAmountInCents - Invoice amount in cents
 * @param methodType - Payment method type (card or sepa)
 * @param feeAbsorbedBy - Who absorbs the fee (company or student)
 * @param feeRates - Fee rates from config (optional)
 * @returns Fee breakdown object
 */
export const calculateFeeBreakdown = (
  invoiceAmountInCents: number,
  methodType: PaymentMethodType = "card",
  feeAbsorbedBy: "company" | "student" = "company",
  feeRates: StripeFeeRates = DEFAULT_FEE_RATES
): FeeBreakdown => {
  if (feeAbsorbedBy === "company") {
    return {
      invoiceAmount: invoiceAmountInCents,
      fee: 0,
      totalAmount: invoiceAmountInCents,
    };
  }

  const fee = calculateStripeFee(invoiceAmountInCents, methodType, feeRates);
  return {
    invoiceAmount: invoiceAmountInCents,
    fee,
    totalAmount: invoiceAmountInCents + fee,
  };
};

/**
 * Format fee for display (e.g., "1,5% + 0,25 €" or "0,35 €")
 * @param methodType - Payment method type
 * @param feeRates - Fee rates from config
 * @returns Formatted fee string
 */
export const formatFeeRate = (
  methodType: PaymentMethodType,
  feeRates: StripeFeeRates = DEFAULT_FEE_RATES
): string => {
  const rates = feeRates[methodType];
  const fixedEur = (rates.fixed / 100).toFixed(2).replace(".", ",");

  if (rates.percentage > 0) {
    const percentStr = rates.percentage.toString().replace(".", ",");
    return `${percentStr}% + ${fixedEur} €`;
  }
  return `${fixedEur} €`;
};
