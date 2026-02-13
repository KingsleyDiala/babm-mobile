/**
 * Stripe Provider
 * Initializes and provides Stripe SDK context to the app
 *
 * Features:
 * - Fetches publishable key from backend (only when authenticated)
 * - Initializes Stripe SDK
 * - Provides Stripe context to child components
 * - Handles initialization errors gracefully
 * - Gracefully handles Expo Go (no native modules)
 * - Handles 3DS redirect URL callbacks for proper browser closing
 */

import React, { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import * as Linking from "expo-linking";

import { stripeApi } from "@/api/stripe.api";
import { stripeQueryKeys } from "@/types/stripe";
import { isAuthenticatedAtom } from "@/store";
import { logger } from "@/utils/logger";

// Import centralized Stripe SDK loader
import { isExpoGo, getStripeSDK } from "@/lib/stripe-sdk";

interface StripeProviderProps {
  children: ReactNode;
}

/**
 * Get Stripe SDK components via centralized loader
 */
const stripeModule = getStripeSDK();
const StripeSDKProvider = stripeModule?.StripeProvider || null;
const handleURLCallback = stripeModule?.handleURLCallback || null;

if (!isExpoGo && !stripeModule) {
  logger.info("Stripe native modules not available - running without Stripe SDK");
}

/**
 * Stripe Provider Component
 * Wraps the app with Stripe SDK context
 *
 * @example
 * ```tsx
 * <StripeProvider>
 *   <App />
 * </StripeProvider>
 * ```
 */
export function StripeProvider({ children }: StripeProviderProps): React.JSX.Element | null {
  const [isReady, setIsReady] = useState(false);
  const isAuthenticated = useAtomValue(isAuthenticatedAtom);

  // Fetch Stripe configuration from backend (only when authenticated)
  const { data: config, error } = useQuery({
    queryKey: stripeQueryKeys.config(),
    queryFn: stripeApi.getStripeConfig,
    staleTime: 1000 * 60 * 10, // 10 minutes
    retry: 2,
    enabled: isAuthenticated, // Only fetch when user is logged in
  });

  useEffect(() => {
    if (config) {
      if (config.enabled && config.publishableKey) {
        setIsReady(true);
        logger.info("Stripe SDK initialized", {
          context: { testMode: config.testMode },
        });
      } else if (!config.enabled) {
        logger.info("Stripe is disabled for this company");
        setIsReady(true); // Allow app to continue without Stripe
      }
    }
  }, [config]);

  useEffect(() => {
    if (error) {
      // Extract meaningful error message from various error formats
      let errorMessage = "Unknown error";
      let isAuthError = false;

      if (error instanceof Error) {
        errorMessage = error.message;
        // Check if this is an auth-related error (expected when not logged in)
        isAuthError =
          errorMessage.includes("No refresh token") ||
          errorMessage.includes("No active session") ||
          error.name === "NoSessionError";
      } else if (typeof error === "object" && error !== null) {
        // Handle Axios/API error structure
        const axiosError = error as {
          response?: { data?: { message?: string }; status?: number };
          message?: string;
        };
        if (axiosError.response?.status === 401) {
          isAuthError = true;
        }
        if (axiosError.response?.data?.message) {
          errorMessage = axiosError.response.data.message;
        } else if (axiosError.message) {
          errorMessage = axiosError.message;
        } else {
          try {
            errorMessage = JSON.stringify(error);
          } catch {
            errorMessage = "Error object could not be stringified";
          }
        }
      } else {
        errorMessage = String(error);
      }

      // Only log as error for unexpected failures, not auth issues
      if (isAuthError) {
        logger.debug("Stripe config not fetched - user not authenticated");
      } else {
        logger.error("Failed to fetch Stripe config", undefined, { context: { errorMessage } });
      }
      setIsReady(true); // Allow app to continue even if Stripe fails
    }
  }, [error]);

  // Handle Stripe 3DS redirect URL callbacks
  // This is critical for closing the 3DS browser/webview after authentication
  useEffect(() => {
    if (!handleURLCallback || !isReady || !config?.enabled) {
      return;
    }

    // Handle URLs that open the app (deep links from 3DS redirect)
    const handleUrl = (event: { url: string }) => {
      const { url } = event;

      // Check if this is a Stripe-related redirect
      if (url.includes("safepay") || url.includes("stripe-redirect") || url.includes("stripe")) {
        logger.info("Handling Stripe 3DS redirect URL", { context: { url: url.substring(0, 50) } });

        // Call Stripe SDK's handleURLCallback to close the 3DS browser
        const handled = handleURLCallback(url);

        if (handled) {
          logger.info("Stripe SDK handled the URL callback");
        }
      }
    };

    // Subscribe to URL events
    const subscription = Linking.addEventListener("url", handleUrl);

    // Also check for initial URL (in case app was opened via deep link)
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleUrl({ url });
      }
    });

    return () => {
      subscription.remove();
    };
  }, [isReady, config?.enabled]);

  // If not authenticated, render children without Stripe context (query won't run)
  if (!isAuthenticated) {
    return <>{children}</>;
  }

  // While authenticated and Stripe decision is pending, delay rendering children.
  // This prevents the Fragment → StripeSDKProvider wrapper switch that causes
  // React to unmount and remount the entire children subtree.
  // The delay is imperceptible because AuthInitializer already gates rendering
  // until auth + cache are ready, and the Stripe config is cached via TanStack Query.
  if (!isReady) {
    return null;
  }

  // If Stripe is disabled, no publishable key, or native modules not available
  if (!config?.enabled || !config?.publishableKey || !StripeSDKProvider) {
    if (isExpoGo) {
      logger.info("Running in Expo Go - Stripe SDK not available");
    }
    return <>{children}</>;
  }

  // Wrap with Stripe SDK provider (children render for the first time under this wrapper)
  return (
    <StripeSDKProvider
      publishableKey={config.publishableKey}
      merchantIdentifier="merchant.com.bafahrschule.mobile" // Apple Pay merchant ID (matches app.json)
      urlScheme="ba-fahrschule" // Deep link scheme for 3DS redirects (matches app.json scheme)
    >
      {children as React.ReactElement}
    </StripeSDKProvider>
  );
}

export default StripeProvider;
