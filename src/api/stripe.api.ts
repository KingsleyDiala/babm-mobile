/**
 * Stripe API
 * Handles all Stripe-related API calls for mobile app
 * Includes Terminal (Tap to Pay), PaymentIntents, and PaymentMethods
 */

import { apiClient } from "./client";
import type {
  StripeConfig,
  StripeConfigResponse,
  TerminalConnectionToken,
  TerminalConnectionTokenResponse,
  TerminalConfig,
  TerminalConfigResponse,
  TerminalLocation,
  PaymentIntent,
  PaymentIntentResponse,
  CreatePaymentIntentRequest,
  CreateTerminalPaymentIntentRequest,
  TerminalCaptureResult,
  CaptureResultResponse,
  StripeCustomer,
  CustomerResponse,
  SavedPaymentMethod,
  PaymentMethodsResponse,
  PayNowLinkResult,
  PayNowLinkResponse,
  CreatePayNowLinkRequest,
  SetupIntent,
  SetupIntentResponse,
  CreateSetupIntentRequest,
  // SEPA types
  SepaSetupIntent,
  CreateSepaSetupIntentRequest,
  SyncSepaSetupIntentResult,
  AllPaymentMethodsResponse,
  PayableInvoice,
  PayableInvoicesResponse,
  PayInvoiceRequest,
  PayInvoiceResult,
  PayInvoiceResponse,
  PaymentSheetParams,
  PaymentSheetResponse,
  CreatePaymentSheetRequest,
  StripeRefund,
} from "@/types/stripe";

// ============================================
// CONFIGURATION
// ============================================

/**
 * Get Stripe configuration
 * @returns Stripe config (enabled, testMode, publishableKey)
 */
export const getStripeConfig = async (): Promise<StripeConfig> => {
  const response = await apiClient.get<StripeConfigResponse>("/stripe/config");
  return response.data.data;
};

/**
 * Get Stripe publishable key for SDK initialization
 * @returns Publishable key string
 */
export const getPublishableKey = async (): Promise<string> => {
  const response = await apiClient.get<{ success: boolean; data: { publishableKey: string } }>(
    "/stripe/publishable-key"
  );
  return response.data.data.publishableKey;
};

// ============================================
// TERMINAL / TAP TO PAY
// ============================================

/**
 * Get Terminal connection token for SDK initialization
 * @param locationId - Optional location to restrict token to
 * @returns Connection token secret
 */
export const getTerminalConnectionToken = async (
  locationId?: string
): Promise<TerminalConnectionToken> => {
  const response = await apiClient.post<TerminalConnectionTokenResponse>(
    "/stripe/terminal/connection-token",
    { locationId }
  );
  return response.data.data;
};

/**
 * Get Terminal configuration
 * @returns Terminal config (locationId, locationName)
 */
export const getTerminalConfig = async (): Promise<TerminalConfig> => {
  const response = await apiClient.get<TerminalConfigResponse>("/stripe/terminal/config");
  return response.data.data;
};

/**
 * List Terminal locations
 * @returns List of configured terminal locations
 */
export const listTerminalLocations = async (): Promise<TerminalLocation[]> => {
  const response = await apiClient.get<{ success: boolean; data: TerminalLocation[] }>(
    "/stripe/terminal/locations"
  );
  return response.data.data;
};

/**
 * Create Terminal payment intent for Tap to Pay
 * @param params - Payment details (amount, student/benefactor, invoices)
 * @returns Payment intent with client secret
 */
export const createTerminalPaymentIntent = async (
  params: CreateTerminalPaymentIntentRequest
): Promise<PaymentIntent> => {
  const response = await apiClient.post<PaymentIntentResponse>(
    "/stripe/terminal/payment-intents",
    params
  );
  return response.data.data;
};

/**
 * Capture Terminal payment after successful tap
 * @param paymentIntentId - Stripe payment intent ID (pi_xxx)
 * @returns Capture result with amount
 */
export const captureTerminalPayment = async (
  paymentIntentId: string
): Promise<TerminalCaptureResult> => {
  const response = await apiClient.post<CaptureResultResponse>(
    `/stripe/terminal/payment-intents/${paymentIntentId}/capture`
  );
  return response.data.data;
};

/**
 * Cancel Terminal payment
 * @param paymentIntentId - Stripe payment intent ID (pi_xxx)
 */
export const cancelTerminalPayment = async (paymentIntentId: string): Promise<void> => {
  await apiClient.post(`/stripe/terminal/payment-intents/${paymentIntentId}/cancel`);
};

// ============================================
// PAYMENT INTENTS (Online Payments)
// ============================================

/**
 * Create payment intent for online payment
 * @param params - Payment details
 * @returns Payment intent with client secret
 */
export const createPaymentIntent = async (
  params: CreatePaymentIntentRequest
): Promise<PaymentIntent> => {
  const response = await apiClient.post<PaymentIntentResponse>("/stripe/payment-intents", params);
  return response.data.data;
};

/**
 * Get payment intent by ID
 * @param id - Internal payment intent ID
 * @returns Payment intent details
 */
export const getPaymentIntent = async (id: string): Promise<PaymentIntent> => {
  const response = await apiClient.get<PaymentIntentResponse>(`/stripe/payment-intents/${id}`);
  return response.data.data;
};

/**
 * Cancel payment intent
 * @param id - Internal payment intent ID
 */
export const cancelPaymentIntent = async (id: string): Promise<void> => {
  await apiClient.post(`/stripe/payment-intents/${id}/cancel`);
};

// ============================================
// CUSTOMERS
// ============================================

/**
 * Get or create Stripe customer for student
 * @param studentId - Student ID
 * @returns Stripe customer with IDs
 */
export const getOrCreateStudentCustomer = async (studentId: string): Promise<StripeCustomer> => {
  const response = await apiClient.post<CustomerResponse>(`/stripe/customers/student/${studentId}`);
  return response.data.data;
};

/**
 * Get or create Stripe customer for benefactor
 * @param benefactorId - Benefactor ID
 * @returns Stripe customer with IDs
 */
export const getOrCreateBenefactorCustomer = async (
  benefactorId: string
): Promise<StripeCustomer> => {
  const response = await apiClient.post<CustomerResponse>(
    `/stripe/customers/benefactor/${benefactorId}`
  );
  return response.data.data;
};

/**
 * Get Stripe customer for student (without creating)
 * @param studentId - Student ID
 * @returns Stripe customer or null
 */
export const getStudentCustomer = async (studentId: string): Promise<StripeCustomer | null> => {
  try {
    const response = await apiClient.get<CustomerResponse>(
      `/stripe/customers/student/${studentId}`
    );
    return response.data.data;
  } catch {
    return null;
  }
};

// ============================================
// PAYMENT METHODS
// ============================================

/**
 * Get saved payment methods for customer
 * @param customerId - Stripe customer ID (internal)
 * @returns List of saved payment methods
 */
export const getPaymentMethods = async (customerId: string): Promise<SavedPaymentMethod[]> => {
  const response = await apiClient.get<PaymentMethodsResponse>(
    `/stripe/customers/${customerId}/payment-methods`
  );
  return response.data.data;
};

/**
 * Get saved payment methods for student
 * @param studentId - Student ID
 * @returns List of saved payment methods
 */
/**
 * Get saved payment methods for student (legacy - cards only)
 * @deprecated Use getAllStudentPaymentMethods instead
 */
export const getStudentPaymentMethods = async (
  studentId: string
): Promise<SavedPaymentMethod[]> => {
  const response = await apiClient.get<AllPaymentMethodsResponse>(
    `/stripe/students/${studentId}/payment-methods`
  );
  // For backward compatibility, return only cards mapped to old format
  return response.data.data.cards.map((card) => ({
    id: card.id,
    stripePaymentMethodId: card.stripePaymentMethodId,
    cardBrand: card.cardBrand,
    cardLast4: card.cardLast4,
    cardExpMonth: card.cardExpMonth,
    cardExpYear: card.cardExpYear,
    status: "ACTIVE" as const,
    isDefault: card.isDefault,
    nickname: null,
    createdAt: card.createdAt,
  }));
};

/**
 * Get all saved payment methods for student (cards + SEPA bank accounts)
 * @param studentId - Student ID
 * @returns Object with cards array and sepaBankAccounts array
 */
export const getAllStudentPaymentMethods = async (
  studentId: string
): Promise<AllPaymentMethodsResponse["data"]> => {
  const response = await apiClient.get<AllPaymentMethodsResponse>(
    `/stripe/students/${studentId}/payment-methods`
  );
  return response.data.data;
};

/**
 * Delete a saved payment method
 * @param paymentMethodId - Internal payment method ID
 */
export const deletePaymentMethod = async (paymentMethodId: string): Promise<void> => {
  await apiClient.delete(`/stripe/payment-methods/${paymentMethodId}`);
};

/**
 * Set default payment method for student
 * @param studentId - Student ID
 * @param paymentMethodId - Payment method ID to set as default
 */
export const setDefaultPaymentMethod = async (
  studentId: string,
  paymentMethodId: string
): Promise<void> => {
  await apiClient.post(`/stripe/students/${studentId}/default-payment-method`, {
    paymentMethodId,
  });
};

// ============================================
// SETUP INTENTS (Save Card)
// ============================================

/**
 * Create setup intent for saving a payment method
 * @param params - Setup intent parameters with consent
 * @returns Setup intent with client secret
 */
export const createSetupIntent = async (params: CreateSetupIntentRequest): Promise<SetupIntent> => {
  const response = await apiClient.post<SetupIntentResponse>("/stripe/setup-intents", params);
  return response.data.data;
};

/**
 * Sync a confirmed setup intent's payment method to our database
 * Call this after confirmSetupIntent succeeds to ensure the card is saved
 * @param setupIntentId - The Stripe setup intent ID (seti_xxx)
 * @param studentId - The student ID
 * @returns Sync result with payment method details
 */
export const syncSetupIntent = async (
  setupIntentId: string,
  studentId: string
): Promise<{
  success: boolean;
  paymentMethodId?: string;
  cardBrand?: string;
  cardLast4?: string;
  isNew: boolean;
}> => {
  const response = await apiClient.post<{
    success: boolean;
    data: {
      success: boolean;
      paymentMethodId?: string;
      cardBrand?: string;
      cardLast4?: string;
      isNew: boolean;
    };
  }>(`/stripe/setup-intents/${setupIntentId}/sync`, { studentId });
  return response.data.data;
};

// ============================================
// SEPA SETUP INTENTS (Save Bank Account)
// ============================================

/**
 * Create SEPA setup intent for saving a bank account
 * @param params - SEPA setup intent parameters with consent and account holder name
 * @returns Setup intent with client secret
 */
export const createSepaSetupIntent = async (
  params: CreateSepaSetupIntentRequest
): Promise<SepaSetupIntent> => {
  const response = await apiClient.post<{ success: boolean; data: SepaSetupIntent }>(
    "/stripe/sepa/setup-intents",
    params
  );
  return response.data.data;
};

/**
 * Sync a confirmed SEPA setup intent's payment method to our database
 * Call this after confirmSetupIntent succeeds to ensure the bank account is saved
 * @param setupIntentId - The Stripe setup intent ID (seti_xxx)
 * @param studentId - The student ID
 * @returns Sync result with bank account details
 */
export const syncSepaSetupIntent = async (
  setupIntentId: string,
  studentId: string
): Promise<SyncSepaSetupIntentResult> => {
  const response = await apiClient.post<{ success: boolean; data: SyncSepaSetupIntentResult }>(
    `/stripe/sepa/setup-intents/${setupIntentId}/sync`,
    { studentId }
  );
  return response.data.data;
};

/**
 * Delete a saved SEPA bank account
 * @param bankAccountId - The bank account ID to delete
 */
export const deleteSepaBankAccount = async (bankAccountId: string): Promise<void> => {
  await apiClient.delete(`/stripe/sepa/bank-accounts/${bankAccountId}`);
};

// ============================================
// STUDENT PAYMENTS
// ============================================

/**
 * Get payable (unpaid) invoices for student
 * @param studentId - Student ID
 * @returns List of payable invoices
 */
export const getPayableInvoices = async (
  studentId: string
): Promise<{
  invoices: PayableInvoice[];
  total: number;
  totalBalance: number;
}> => {
  const response = await apiClient.get<PayableInvoicesResponse>(
    `/stripe/students/${studentId}/invoices/payable`
  );
  return {
    invoices: response.data.data,
    total: response.data.meta.total,
    totalBalance: response.data.meta.totalBalance,
  };
};

/**
 * Pay invoices with saved payment method
 * @param studentId - Student ID
 * @param params - Payment details (invoices, payment method, amount)
 * @returns Payment result
 */
export const payInvoice = async (
  studentId: string,
  params: PayInvoiceRequest
): Promise<PayInvoiceResult> => {
  const response = await apiClient.post<PayInvoiceResponse>(
    `/stripe/students/${studentId}/pay-invoice`,
    params
  );
  return response.data.data;
};

/**
 * Create Payment Sheet params for mobile Payment Sheet
 * Supports all enabled payment methods (cards, SEPA, Apple Pay, Google Pay, etc.)
 * @param studentId - Student ID
 * @param params - Payment details (amount, invoices, description)
 * @returns Payment Sheet params for initializing Stripe Payment Sheet
 */
export const createPaymentSheet = async (
  studentId: string,
  params: CreatePaymentSheetRequest
): Promise<PaymentSheetParams> => {
  const response = await apiClient.post<PaymentSheetResponse>(
    `/stripe/students/${studentId}/payment-sheet`,
    params
  );
  return response.data.data;
};

// ============================================
// PAY NOW LINKS
// ============================================

/**
 * Create Pay Now link for payment reminder emails
 * @param params - Link details (amount, URLs, etc.)
 * @returns Pay Now link result with URL
 */
export const createPayNowLink = async (
  params: CreatePayNowLinkRequest
): Promise<PayNowLinkResult> => {
  const response = await apiClient.post<PayNowLinkResponse>("/stripe/pay-now-links", params);
  return response.data.data;
};

/**
 * Get checkout session status
 * @param sessionId - Stripe checkout session ID
 * @returns Session status details
 */
export const getCheckoutSession = async (
  sessionId: string
): Promise<{
  status: string;
  paymentStatus: string;
  paymentIntentId: string | null;
  amountTotal: number | null;
  customerEmail: string | null;
}> => {
  const response = await apiClient.get(`/stripe/checkout-sessions/${sessionId}`);
  return response.data.data;
};

// ============================================
// REFUNDS (view-only for instructors)
// ============================================

/**
 * Get refunds for a payment intent
 * GET /api/stripe/payment-intents/:id/refunds
 */
async function getRefundsForPayment(paymentIntentId: string): Promise<StripeRefund[]> {
  const response = await apiClient.get<{ data: StripeRefund[] }>(
    `/stripe/payment-intents/${paymentIntentId}/refunds`
  );
  return response.data.data;
}

/**
 * Get a single refund by ID
 * GET /api/stripe/refunds/:id
 */
async function getRefundById(refundId: string): Promise<StripeRefund> {
  const response = await apiClient.get<{ data: StripeRefund }>(`/stripe/refunds/${refundId}`);
  return response.data.data;
}

// ============================================
// EXPORT API OBJECT
// ============================================

/**
 * Stripe API endpoints object
 */
export const stripeApi = {
  // Config
  getStripeConfig,
  getPublishableKey,

  // Terminal / Tap to Pay
  getTerminalConnectionToken,
  getTerminalConfig,
  listTerminalLocations,
  createTerminalPaymentIntent,
  captureTerminalPayment,
  cancelTerminalPayment,

  // Payment Intents
  createPaymentIntent,
  getPaymentIntent,
  cancelPaymentIntent,

  // Customers
  getOrCreateStudentCustomer,
  getOrCreateBenefactorCustomer,
  getStudentCustomer,

  // Payment Methods
  getPaymentMethods,
  getStudentPaymentMethods,
  getAllStudentPaymentMethods,
  deletePaymentMethod,
  setDefaultPaymentMethod,

  // Setup Intents (Save Card)
  createSetupIntent,
  syncSetupIntent,

  // SEPA Setup Intents (Save Bank Account)
  createSepaSetupIntent,
  syncSepaSetupIntent,
  deleteSepaBankAccount,

  // Student Payments
  getPayableInvoices,
  payInvoice,
  createPaymentSheet,

  // Pay Now Links
  createPayNowLink,
  getCheckoutSession,

  // Refunds
  getRefundsForPayment,
  getRefundById,
};

export default stripeApi;
