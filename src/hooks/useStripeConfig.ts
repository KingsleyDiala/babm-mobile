/**
 * useStripeConfig Hook
 * Non-native hooks for Stripe configuration
 * These hooks can be safely used in Expo Go as they don't require native modules
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { stripeApi } from "@/api/stripe.api";
import { stripeQueryKeys, formatAmount } from "@/types/stripe";

// Re-export types for convenience
export type { TerminalConnectionStatus, PaymentCollectionStatus } from "./useStripeTerminal.types";

/**
 * Simple hook to check if Stripe is enabled
 * Safe to use in Expo Go - no native modules required
 */
export function useStripeEnabled() {
  const configQuery = useQuery({
    queryKey: stripeQueryKeys.config(),
    queryFn: stripeApi.getStripeConfig,
    staleTime: 1000 * 60 * 5,
  });

  return {
    isEnabled: configQuery.data?.enabled || false,
    isTestMode: configQuery.data?.testMode ?? true,
    publishableKey: configQuery.data?.publishableKey || null,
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
