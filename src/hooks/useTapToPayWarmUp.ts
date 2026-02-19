/**
 * useTapToPayWarmUp Hook
 * Pre-warms the Stripe Terminal SDK when the instructor enters the app.
 *
 * Apple TTPOi requirement 1.4:
 * "Your app must trigger initial preparation/warming up of Tap to Pay on iPhone
 *  at launch of your app or when your app comes into the foreground."
 *
 * This hook fetches the Stripe and Terminal configuration eagerly so that
 * the SDK is ready to discover readers when the instructor initiates a payment.
 * It does NOT connect to a reader automatically — that happens on first payment.
 */

import { useEffect } from "react";
import { Platform, AppState, type AppStateStatus } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { stripeApi } from "@/api/stripe.api";
import { stripeQueryKeys } from "@/types/stripe";
import { logger } from "@/utils/logger";

/**
 * Prefetches Stripe configuration and Terminal configuration
 * so the SDK is warmed up when the instructor needs to collect payment.
 *
 * Also re-fetches when the app returns to the foreground.
 */
export function useTapToPayWarmUp(): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Only on iOS — TTPOi is not available on Android
    if (Platform.OS !== "ios") return;

    const warmUp = async () => {
      try {
        // Prefetch Stripe config (publishable key, enabled status, test mode)
        await queryClient.prefetchQuery({
          queryKey: stripeQueryKeys.config(),
          queryFn: stripeApi.getStripeConfig,
          staleTime: 1000 * 60 * 5, // 5 minutes
        });

        // Prefetch Terminal config (location ID, etc.)
        await queryClient.prefetchQuery({
          queryKey: stripeQueryKeys.terminalConfig(),
          queryFn: stripeApi.getTerminalConfig,
          staleTime: 1000 * 60 * 5,
        });

        logger.info("[TTPOi WarmUp] Configuration prefetched successfully");
      } catch (error) {
        // Non-critical — payment will still work, just with a slight delay
        logger.warn("[TTPOi WarmUp] Failed to prefetch configuration", {
          context: { error: error instanceof Error ? error.message : "Unknown" },
        });
      }
    };

    // Warm up on mount
    warmUp();

    // Re-warm when app comes to foreground
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === "active") {
        warmUp();
      }
    };

    const subscription = AppState.addEventListener("change", handleAppStateChange);
    return () => subscription.remove();
  }, [queryClient]);
}
