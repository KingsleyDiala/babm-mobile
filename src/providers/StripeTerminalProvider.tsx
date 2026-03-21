/**
 * Stripe Terminal Provider
 * Wraps components that need Tap to Pay functionality (instructor flow)
 *
 * Features:
 * - Provides token provider for Terminal SDK
 * - Initializes Terminal SDK connection
 * - Only needed for instructor screens that use Tap to Pay
 * - Gracefully handles Expo Go (no native modules)
 * - Skips SDK initialization when Stripe is not configured
 */

import React, { useCallback, useEffect, useState, type ReactNode } from "react";
import Constants from "expo-constants";

import { stripeApi } from "@/api/stripe.api";
import { logger } from "@/utils/logger";

interface StripeTerminalProviderProps {
  children: ReactNode;
  /** Terminal location ID (optional) */
  locationId?: string;
}

/**
 * Check if we're running in Expo Go (no native module support)
 */
const isExpoGo = Constants.appOwnership === "expo";

/**
 * Lazy-loaded Stripe Terminal SDK Provider
 * Only loaded when native modules are available
 */
let SDKTerminalProvider: React.ComponentType<{
  tokenProvider: () => Promise<string>;
  children: React.ReactNode;
}> | null = null;

// Only try to load Stripe Terminal SDK if not in Expo Go
if (!isExpoGo) {
  try {
    const terminalModule = require("@stripe/stripe-terminal-react-native");
    SDKTerminalProvider = terminalModule.StripeTerminalProvider;
  } catch (error) {
    logger.warn("[StripeTerminal] Native modules not available", {
      context: { error: error instanceof Error ? error.message : String(error) },
    });
  }
}

/**
 * Stripe Terminal Provider Component
 * Wraps instructor screens that need Tap to Pay NFC functionality
 *
 * @example
 * ```tsx
 * <StripeTerminalProvider locationId={locationId}>
 *   <LessonCompletionScreen />
 * </StripeTerminalProvider>
 * ```
 */
export function StripeTerminalProvider({
  children,
  locationId,
}: StripeTerminalProviderProps): React.JSX.Element {
  const [stripeEnabled, setStripeEnabled] = useState<boolean | null>(null);

  // Check if Stripe is configured before mounting the SDK
  useEffect(() => {
    if (!SDKTerminalProvider) {
      setStripeEnabled(false);
      return;
    }

    stripeApi
      .getStripeConfig()
      .then((config) => {
        setStripeEnabled(config.enabled && !!config.publishableKey);
      })
      .catch(() => {
        // Stripe not configured or backend unreachable — disable Terminal silently
        setStripeEnabled(false);
      });
  }, []);

  /**
   * Token provider function for Stripe Terminal SDK
   * Called by SDK when it needs a new connection token
   */
  const fetchConnectionToken = useCallback(async (): Promise<string> => {
    try {
      const tokenResponse = await stripeApi.getTerminalConnectionToken(locationId);
      return tokenResponse.secret;
    } catch (error) {
      logger.warn("[StripeTerminal] Could not fetch connection token — Terminal unavailable", {
        context: { error: error instanceof Error ? error.message : String(error) },
      });
      throw error;
    }
  }, [locationId]);

  // Not yet checked or Stripe is disabled / not configured
  if (!SDKTerminalProvider || stripeEnabled === false) {
    return <>{children}</>;
  }

  // Still checking config — render children without SDK to avoid blocking
  if (stripeEnabled === null) {
    return <>{children}</>;
  }

  return (
    <SDKTerminalProvider tokenProvider={fetchConnectionToken}>
      {children as React.ReactElement | React.ReactElement[]}
    </SDKTerminalProvider>
  );
}

export default StripeTerminalProvider;
