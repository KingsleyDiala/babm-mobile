/**
 * useStripeConfig Hook
 * Non-native hooks for Stripe configuration
 * These hooks can be safely used in Expo Go as they don't require native modules
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { stripeApi } from "@/api/stripe.api";
import {
  stripeQueryKeys,
  formatAmount,
  DEFAULT_FEE_RATES,
  type StripeFeeRates,
} from "@/types/stripe";

// Re-export types for convenience
export type { TerminalConnectionStatus, PaymentCollectionStatus } from "./useStripeTerminal.types";

/**
 * Simple hook to check if Stripe is enabled and get fee configuration
 * Safe to use in Expo Go - no native modules required
 */
export function useStripeEnabled() {
  const configQuery = useQuery({
    queryKey: stripeQueryKeys.config(),
    queryFn: stripeApi.getStripeConfig,
    staleTime: 1000 * 60 * 5,
  });

  // Get fee rates from config or use defaults
  const feeRates: StripeFeeRates = configQuery.data?.feeRates || DEFAULT_FEE_RATES;

  return {
    isEnabled: configQuery.data?.enabled || false,
    isTestMode: configQuery.data?.testMode ?? true,
    publishableKey: configQuery.data?.publishableKey || null,
    /**
     * Fee absorption configuration
     * "company" = company absorbs fees, student pays only invoice amount (default)
     * "student" = student absorbs fees, pays invoice amount + Stripe processing fees
     */
    feeAbsorbedBy: configQuery.data?.feeAbsorbedBy ?? "company",
    /**
     * Whether student absorbs transaction fees (convenience boolean)
     * When true, fees should be calculated and shown to the student
     */
    studentAbsorbsFees: configQuery.data?.feeAbsorbedBy === "student",
    /**
     * Fee rates for client-side calculation
     * Card: 1.5% + €0.25, SEPA: €0.35 flat
     */
    feeRates,
    /**
     * Payment method toggles (admin-configurable)
     * When false, the payment method should not be displayed to students
     */
    applePayEnabled: configQuery.data?.applePayEnabled ?? true,
    googlePayEnabled: configQuery.data?.googlePayEnabled ?? true,
    cardEnabled: configQuery.data?.cardEnabled ?? true,
    sepaEnabled: configQuery.data?.sepaEnabled ?? true,
    klarnaEnabled: configQuery.data?.klarnaEnabled ?? true,
    paypalEnabled: configQuery.data?.paypalEnabled ?? true,
    isLoading: configQuery.isLoading,
    error: configQuery.error,
  };
}

/**
 * Hook to format payment amount for display
 * Safe to use in Expo Go - no native modules required
 */
export function usePaymentAmountDisplay(amount: number | null) {
  return useMemo(() => {
    if (amount === null) return null;
    return formatAmount(amount);
  }, [amount]);
}
