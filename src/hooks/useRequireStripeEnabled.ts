/**
 * useRequireStripeEnabled Hook
 * Navigation guard that redirects users when Stripe payments are disabled
 *
 * Usage:
 * - Add to any payment screen that should be blocked when Stripe is disabled
 * - Shows loading state while checking, then redirects if disabled
 * - Returns { isAllowed, isChecking } for conditional rendering
 */

import { useEffect, useRef } from "react";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import { useStripeEnabled } from "./useStripeConfig";

interface UseRequireStripeEnabledOptions {
  /**
   * Where to redirect when Stripe is disabled
   * @default "back" - Goes back to previous screen
   */
  redirectTo?: "back" | string;
  /**
   * Whether to show haptic feedback on redirect
   * @default true
   */
  hapticFeedback?: boolean;
  /**
   * Callback when redirect happens (for logging, analytics, etc.)
   */
  onRedirect?: () => void;
}

interface UseRequireStripeEnabledResult {
  /**
   * Whether user is allowed to view this screen
   * - true: Stripe is enabled, show content
   * - false: Stripe is disabled, will redirect
   */
  isAllowed: boolean;
  /**
   * Whether the check is still in progress
   * Use this to show a loading state
   */
  isChecking: boolean;
  /**
   * Whether Stripe is enabled (same as isAllowed but more semantic)
   */
  isStripeEnabled: boolean;
}

/**
 * Hook to protect payment screens when Stripe is disabled
 *
 * @example
 * ```tsx
 * export default function PaymentScreen() {
 *   const { isAllowed, isChecking } = useRequireStripeEnabled();
 *
 *   // Show loading while checking
 *   if (isChecking) {
 *     return <LoadingScreen />;
 *   }
 *
 *   // Will redirect automatically if not allowed
 *   if (!isAllowed) {
 *     return null;
 *   }
 *
 *   return <PaymentContent />;
 * }
 * ```
 */
export function useRequireStripeEnabled(
  options: UseRequireStripeEnabledOptions = {}
): UseRequireStripeEnabledResult {
  const { redirectTo = "back", hapticFeedback = true, onRedirect } = options;

  const { isEnabled, isLoading } = useStripeEnabled();

  // Track if we've already redirected to prevent double redirects
  const hasRedirected = useRef(false);

  useEffect(() => {
    // Don't redirect while still loading
    if (isLoading) return;

    // Don't redirect if Stripe is enabled
    if (isEnabled) return;

    // Don't redirect twice
    if (hasRedirected.current) return;

    // Mark as redirected
    hasRedirected.current = true;

    // Provide haptic feedback
    if (hapticFeedback) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }

    // Call onRedirect callback if provided
    onRedirect?.();

    // Perform redirect
    if (redirectTo === "back") {
      router.back();
    } else {
      // Use type assertion for dynamic routes
      router.replace(redirectTo as Parameters<typeof router.replace>[0]);
    }
  }, [isEnabled, isLoading, redirectTo, hapticFeedback, onRedirect]);

  return {
    isAllowed: isEnabled,
    isChecking: isLoading,
    isStripeEnabled: isEnabled,
  };
}

export default useRequireStripeEnabled;
