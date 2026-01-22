/**
 * useStudentPayments Hooks
 * TanStack Query hooks for student payment features
 *
 * Features:
 * - Manage saved payment methods (cards)
 * - View and pay invoices
 * - Setup new payment methods with consent
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { stripeApi } from "@/api/stripe.api";
import {
  stripeQueryKeys,
  type SavedPaymentMethod,
  type SavedSepaBankAccount,
  type PayableInvoice,
  type PayInvoiceRequest,
  type PayInvoiceResult,
  type SetupIntent,
  type CreateSetupIntentRequest,
  type SepaSetupIntent,
  type CreateSepaSetupIntentRequest,
} from "@/types/stripe";
import { bookingEligibilityQueryKeys } from "./useStudentBookingEligibility";

// ============================================
// TYPES
// ============================================

interface UseStudentPaymentMethodsOptions {
  /** Student ID */
  studentId: string | null;
  /** Enable auto-fetching */
  enabled?: boolean;
}

interface UseStudentPaymentMethodsResult {
  /** List of saved card payment methods */
  paymentMethods: SavedPaymentMethod[];
  /** List of saved SEPA bank accounts */
  sepaBankAccounts: SavedSepaBankAccount[];
  /** Default card payment method */
  defaultPaymentMethod: SavedPaymentMethod | null;
  /** Default SEPA bank account */
  defaultSepaBankAccount: SavedSepaBankAccount | null;
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  error: Error | null;
  /** Refetch payment methods */
  refetch: () => void;
  /** Delete a card payment method */
  deletePaymentMethod: (paymentMethodId: string) => Promise<void>;
  /** Delete a SEPA bank account */
  deleteSepaBankAccount: (bankAccountId: string) => Promise<void>;
  /** Set a payment method as default */
  setDefaultPaymentMethod: (paymentMethodId: string) => Promise<void>;
  /** Is deleting card */
  isDeleting: boolean;
  /** Is deleting SEPA */
  isDeletingSepa: boolean;
  /** Is setting default */
  isSettingDefault: boolean;
}

interface UsePayableInvoicesOptions {
  /** Student ID */
  studentId: string | null;
  /** Enable auto-fetching */
  enabled?: boolean;
}

interface UsePayableInvoicesResult {
  /** List of payable invoices */
  invoices: PayableInvoice[];
  /** Total number of invoices */
  total: number;
  /** Total balance due */
  totalBalance: number;
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  error: Error | null;
  /** Refetch invoices */
  refetch: () => void;
}

interface UsePayInvoiceOptions {
  /** Student ID */
  studentId: string | null;
  /** Callback on success */
  onSuccess?: (result: PayInvoiceResult) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
}

interface UsePayInvoiceResult {
  /** Pay invoice mutation */
  payInvoice: (params: Omit<PayInvoiceRequest, "studentId">) => Promise<PayInvoiceResult>;
  /** Is paying */
  isPaying: boolean;
  /** Payment error */
  error: Error | null;
  /** Reset state */
  reset: () => void;
}

interface UseSetupPaymentMethodOptions {
  /** Callback on success */
  onSuccess?: (setupIntent: SetupIntent) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
}

interface UseSetupPaymentMethodResult {
  /** Create setup intent */
  createSetupIntent: (params: CreateSetupIntentRequest) => Promise<SetupIntent>;
  /** Is creating setup intent */
  isCreating: boolean;
  /** Error state */
  error: Error | null;
  /** Reset state */
  reset: () => void;
}

// ============================================
// PAYMENT METHODS HOOK
// ============================================

/**
 * Hook for managing student's saved payment methods (cards + SEPA bank accounts)
 *
 * @example
 * ```tsx
 * const {
 *   paymentMethods,
 *   sepaBankAccounts,
 *   defaultPaymentMethod,
 *   deletePaymentMethod,
 *   deleteSepaBankAccount,
 *   setDefaultPaymentMethod
 * } = useStudentPaymentMethods({ studentId: 'student-123' });
 * ```
 */
export function useStudentPaymentMethods(
  options: UseStudentPaymentMethodsOptions
): UseStudentPaymentMethodsResult {
  const { studentId, enabled = true } = options;
  const queryClient = useQueryClient();

  // Query all payment methods (cards + SEPA)
  const query = useQuery({
    queryKey: stripeQueryKeys.studentPaymentMethods(studentId || ""),
    queryFn: () => stripeApi.getAllStudentPaymentMethods(studentId ?? ""),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Memoized card data
  const paymentMethods = useMemo(() => {
    if (!query.data?.cards) return [];
    // Map to SavedPaymentMethod format for backward compatibility
    return query.data.cards.map((card) => ({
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
  }, [query.data?.cards]);

  // Memoized SEPA bank accounts
  const sepaBankAccounts = useMemo(
    () => query.data?.sepaBankAccounts || [],
    [query.data?.sepaBankAccounts]
  );

  const defaultPaymentMethod = useMemo(
    () => paymentMethods.find((pm) => pm.isDefault) || null,
    [paymentMethods]
  );

  const defaultSepaBankAccount = useMemo(
    () => sepaBankAccounts.find((ba) => ba.isDefault) || null,
    [sepaBankAccounts]
  );

  // Delete card mutation
  const deleteMutation = useMutation({
    mutationFn: stripeApi.deletePaymentMethod,
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({
        queryKey: stripeQueryKeys.studentPaymentMethods(studentId || ""),
      });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  // Delete SEPA bank account mutation
  const deleteSepaMutation = useMutation({
    mutationFn: stripeApi.deleteSepaBankAccount,
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({
        queryKey: stripeQueryKeys.studentPaymentMethods(studentId || ""),
      });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  // Set default mutation
  const setDefaultMutation = useMutation({
    mutationFn: (paymentMethodId: string) =>
      stripeApi.setDefaultPaymentMethod(studentId ?? "", paymentMethodId),
    onSuccess: () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      queryClient.invalidateQueries({
        queryKey: stripeQueryKeys.studentPaymentMethods(studentId || ""),
      });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  // Callbacks
  const deletePaymentMethod = useCallback(
    async (paymentMethodId: string) => {
      await deleteMutation.mutateAsync(paymentMethodId);
    },
    [deleteMutation]
  );

  const deleteSepaBankAccount = useCallback(
    async (bankAccountId: string) => {
      await deleteSepaMutation.mutateAsync(bankAccountId);
    },
    [deleteSepaMutation]
  );

  const setDefaultPaymentMethod = useCallback(
    async (paymentMethodId: string) => {
      if (!studentId) return;
      await setDefaultMutation.mutateAsync(paymentMethodId);
    },
    [studentId, setDefaultMutation]
  );

  const refetch = useCallback(() => {
    query.refetch();
  }, [query]);

  return {
    paymentMethods,
    sepaBankAccounts,
    defaultPaymentMethod,
    defaultSepaBankAccount,
    isLoading: query.isLoading,
    error: query.error,
    refetch,
    deletePaymentMethod,
    deleteSepaBankAccount,
    setDefaultPaymentMethod,
    isDeleting: deleteMutation.isPending,
    isDeletingSepa: deleteSepaMutation.isPending,
    isSettingDefault: setDefaultMutation.isPending,
  };
}

// ============================================
// PAYABLE INVOICES HOOK
// ============================================

/**
 * Hook for fetching student's payable (unpaid) invoices
 *
 * @example
 * ```tsx
 * const { invoices, totalBalance } = usePayableInvoices({ studentId: 'student-123' });
 * ```
 */
export function usePayableInvoices(options: UsePayableInvoicesOptions): UsePayableInvoicesResult {
  const { studentId, enabled = true } = options;

  const query = useQuery({
    queryKey: stripeQueryKeys.payableInvoices(studentId || ""),
    queryFn: () => stripeApi.getPayableInvoices(studentId ?? ""),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 1, // 1 minute
  });

  const invoices = useMemo(() => query.data?.invoices || [], [query.data]);
  const total = useMemo(() => query.data?.total || 0, [query.data]);
  const totalBalance = useMemo(() => query.data?.totalBalance || 0, [query.data]);

  const refetch = useCallback(() => {
    query.refetch();
  }, [query]);

  return {
    invoices,
    total,
    totalBalance,
    isLoading: query.isLoading,
    error: query.error,
    refetch,
  };
}

// ============================================
// PAY INVOICE HOOK
// ============================================

/**
 * Hook for paying invoices with a saved payment method
 *
 * @example
 * ```tsx
 * const { payInvoice, isPaying } = usePayInvoice({
 *   studentId: 'student-123',
 *   onSuccess: (result) => toast.success('Payment successful!'),
 * });
 *
 * const handlePay = async () => {
 *   await payInvoice({
 *     invoiceIds: ['inv-1', 'inv-2'],
 *     paymentMethodId: 'pm-123',
 *     amount: 150.00,
 *   });
 * };
 * ```
 */
export function usePayInvoice(options: UsePayInvoiceOptions): UsePayInvoiceResult {
  const { studentId, onSuccess, onError } = options;
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (params: PayInvoiceRequest) => stripeApi.payInvoice(studentId ?? "", params),
    onSuccess: (result) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Invalidate related queries
      queryClient.invalidateQueries({
        queryKey: stripeQueryKeys.payableInvoices(studentId || ""),
      });
      queryClient.invalidateQueries({
        queryKey: ["invoices"],
      });
      // Invalidate booking eligibility - paying invoices may allow booking again
      queryClient.invalidateQueries({
        queryKey: bookingEligibilityQueryKeys.all,
      });

      onSuccess?.(result);
    },
    onError: (error: Error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      onError?.(error);
    },
  });

  const payInvoice = useCallback(
    async (params: PayInvoiceRequest): Promise<PayInvoiceResult> => {
      if (!studentId) {
        throw new Error("Student ID is required");
      }
      return mutation.mutateAsync(params);
    },
    [studentId, mutation]
  );

  const reset = useCallback(() => {
    mutation.reset();
  }, [mutation]);

  return {
    payInvoice,
    isPaying: mutation.isPending,
    error: mutation.error,
    reset,
  };
}

// ============================================
// SETUP PAYMENT METHOD HOOK
// ============================================

/**
 * Hook for creating a setup intent to save a new payment method
 *
 * @example
 * ```tsx
 * const { createSetupIntent, isCreating } = useSetupPaymentMethod({
 *   onSuccess: (setupIntent) => {
 *     // Use setupIntent.clientSecret with Stripe SDK
 *   },
 * });
 *
 * const handleAddCard = async () => {
 *   await createSetupIntent({
 *     studentId: 'student-123',
 *     consent: { given: true },
 *   });
 * };
 * ```
 */
export function useSetupPaymentMethod(
  options: UseSetupPaymentMethodOptions = {}
): UseSetupPaymentMethodResult {
  const { onSuccess, onError } = options;
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: stripeApi.createSetupIntent,
    onSuccess: (setupIntent) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onSuccess?.(setupIntent);
    },
    onError: (error: Error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      onError?.(error);
    },
  });

  const createSetupIntent = useCallback(
    async (params: CreateSetupIntentRequest): Promise<SetupIntent> => {
      const result = await mutation.mutateAsync(params);

      // After successful setup, invalidate payment methods
      if (params.studentId) {
        queryClient.invalidateQueries({
          queryKey: stripeQueryKeys.studentPaymentMethods(params.studentId),
        });
      }

      return result;
    },
    [mutation, queryClient]
  );

  const reset = useCallback(() => {
    mutation.reset();
  }, [mutation]);

  return {
    createSetupIntent,
    isCreating: mutation.isPending,
    error: mutation.error,
    reset,
  };
}

// ============================================
// SEPA SETUP PAYMENT METHOD HOOK
// ============================================

interface UseSepaSetupPaymentMethodOptions {
  /** Callback on success */
  onSuccess?: (setupIntent: SepaSetupIntent) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
}

interface UseSepaSetupPaymentMethodResult {
  /** Create SEPA setup intent */
  createSepaSetupIntent: (params: CreateSepaSetupIntentRequest) => Promise<SepaSetupIntent>;
  /** Sync SEPA setup intent to save bank account */
  syncSepaSetupIntent: (
    setupIntentId: string,
    studentId: string
  ) => Promise<{
    success: boolean;
    bankAccountId?: string;
    ibanLast4?: string;
    bankName?: string;
    isNew: boolean;
  }>;
  /** Is creating setup intent */
  isCreating: boolean;
  /** Is syncing */
  isSyncing: boolean;
  /** Error state */
  error: Error | null;
  /** Reset state */
  reset: () => void;
}

/**
 * Hook for creating a SEPA setup intent to save a bank account
 *
 * @example
 * ```tsx
 * const { createSepaSetupIntent, syncSepaSetupIntent, isCreating } = useSepaSetupPaymentMethod({
 *   onSuccess: (setupIntent) => {
 *     // Use setupIntent.clientSecret with Stripe SDK confirmSetupIntent
 *   },
 * });
 *
 * const handleAddBankAccount = async () => {
 *   const setupIntent = await createSepaSetupIntent({
 *     studentId: 'student-123',
 *     accountHolderName: 'Max Mustermann',
 *     consent: {
 *       given: true,
 *       ipAddress: '192.168.1.1',
 *       userAgent: 'Mobile App',
 *       acceptedAt: new Date().toISOString(),
 *     },
 *   });
 *   // After Stripe SDK confirmSetupIntent, sync to backend
 *   await syncSepaSetupIntent(setupIntent.id, 'student-123');
 * };
 * ```
 */
export function useSepaSetupPaymentMethod(
  options: UseSepaSetupPaymentMethodOptions = {}
): UseSepaSetupPaymentMethodResult {
  const { onSuccess, onError } = options;
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: stripeApi.createSepaSetupIntent,
    onSuccess: (setupIntent) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onSuccess?.(setupIntent);
    },
    onError: (error: Error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      onError?.(error);
    },
  });

  const syncMutation = useMutation({
    mutationFn: ({ setupIntentId, studentId }: { setupIntentId: string; studentId: string }) =>
      stripeApi.syncSepaSetupIntent(setupIntentId, studentId),
    onSuccess: (result, variables) => {
      if (result.isNew) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      // Invalidate payment methods to refresh the list
      queryClient.invalidateQueries({
        queryKey: stripeQueryKeys.studentPaymentMethods(variables.studentId),
      });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const createSepaSetupIntent = useCallback(
    async (params: CreateSepaSetupIntentRequest): Promise<SepaSetupIntent> => {
      return createMutation.mutateAsync(params);
    },
    [createMutation]
  );

  const syncSepaSetupIntent = useCallback(
    async (setupIntentId: string, studentId: string) => {
      return syncMutation.mutateAsync({ setupIntentId, studentId });
    },
    [syncMutation]
  );

  const reset = useCallback(() => {
    createMutation.reset();
    syncMutation.reset();
  }, [createMutation, syncMutation]);

  return {
    createSepaSetupIntent,
    syncSepaSetupIntent,
    isCreating: createMutation.isPending,
    isSyncing: syncMutation.isPending,
    error: createMutation.error || syncMutation.error,
    reset,
  };
}

// ============================================
// COMBINED HOOK FOR PAYMENT SCREEN
// ============================================

interface UseStudentPaymentsOptions {
  /** Student ID */
  studentId: string | null;
  /** Enable auto-fetching */
  enabled?: boolean;
}

interface UseStudentPaymentsResult {
  // Card Payment Methods
  paymentMethods: SavedPaymentMethod[];
  defaultPaymentMethod: SavedPaymentMethod | null;
  // SEPA Bank Accounts
  sepaBankAccounts: SavedSepaBankAccount[];
  defaultSepaBankAccount: SavedSepaBankAccount | null;
  // Loading state
  isLoadingPaymentMethods: boolean;
  paymentMethodsError: Error | null;

  // Payable Invoices
  payableInvoices: PayableInvoice[];
  totalInvoices: number;
  totalBalance: number;
  isLoadingInvoices: boolean;
  invoicesError: Error | null;

  // Actions
  refetchAll: () => void;
}

/**
 * Combined hook for student payment screen
 * Fetches both payment methods and payable invoices
 *
 * @example
 * ```tsx
 * const {
 *   paymentMethods,
 *   payableInvoices,
 *   totalBalance,
 * } = useStudentPayments({ studentId: 'student-123' });
 * ```
 */
export function useStudentPayments(options: UseStudentPaymentsOptions): UseStudentPaymentsResult {
  const { studentId, enabled = true } = options;

  const paymentMethodsResult = useStudentPaymentMethods({
    studentId,
    enabled,
  });

  const invoicesResult = usePayableInvoices({
    studentId,
    enabled,
  });

  const refetchAll = useCallback(() => {
    paymentMethodsResult.refetch();
    invoicesResult.refetch();
  }, [paymentMethodsResult, invoicesResult]);

  return {
    // Card Payment Methods
    paymentMethods: paymentMethodsResult.paymentMethods,
    defaultPaymentMethod: paymentMethodsResult.defaultPaymentMethod,
    // SEPA Bank Accounts
    sepaBankAccounts: paymentMethodsResult.sepaBankAccounts,
    defaultSepaBankAccount: paymentMethodsResult.defaultSepaBankAccount,
    // Loading state
    isLoadingPaymentMethods: paymentMethodsResult.isLoading,
    paymentMethodsError: paymentMethodsResult.error,

    // Payable Invoices
    payableInvoices: invoicesResult.invoices,
    totalInvoices: invoicesResult.total,
    totalBalance: invoicesResult.totalBalance,
    isLoadingInvoices: invoicesResult.isLoading,
    invoicesError: invoicesResult.error,

    // Actions
    refetchAll,
  };
}

export default useStudentPayments;
