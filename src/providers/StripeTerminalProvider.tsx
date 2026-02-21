/**
 * Stripe Terminal Provider
 * Wraps components that need Tap to Pay functionality (instructor flow)
 *
 * Features:
 * - Provides token provider for Terminal SDK
 * - Initializes Terminal SDK connection
 * - Only needed for instructor screens that use Tap to Pay
 * - Gracefully handles Expo Go (no native modules)
 */

import React, { useCallback, type ReactNode } from "react";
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
    logger.info("[StripeTerminal] Attempting to load Stripe Terminal SDK...");
    const terminalModule = require("@stripe/stripe-terminal-react-native");
    SDKTerminalProvider = terminalModule.StripeTerminalProvider;
    logger.info("[StripeTerminal] SDK loaded successfully", {
      context: { hasProvider: !!SDKTerminalProvider },
    });
  } catch (error) {
    logger.error("[StripeTerminal] Failed to load native modules", {
      context: { error: error instanceof Error ? error.message : String(error) },
    });
  }
} else {
  logger.info("[StripeTerminal] Running in Expo Go - SDK not available");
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
  /**
   * Token provider function for Stripe Terminal SDK
   * Called by SDK when it needs a new connection token
   */
  const fetchConnectionToken = useCallback(async (): Promise<string> => {
    logger.info("[StripeTerminal] Fetching connection token...", {
      context: { locationId: locationId || "none" },
    });
    try {
      const tokenResponse = await stripeApi.getTerminalConnectionToken(locationId);
      logger.info("[StripeTerminal] Connection token fetched successfully");
      return tokenResponse.secret;
    } catch (error) {
      logger.error("[StripeTerminal] Failed to fetch connection token", {
        context: { error: error instanceof Error ? error.message : String(error) },
      });
      throw error;
    }
  }, [locationId]);

  // If running in Expo Go or native modules not available, just render children
  if (!SDKTerminalProvider) {
    if (isExpoGo) {
      logger.info("Running in Expo Go - Stripe Terminal SDK not available");
    }
    return <>{children}</>;
  }

  return (
    <SDKTerminalProvider tokenProvider={fetchConnectionToken}>
      {children as React.ReactElement | React.ReactElement[]}
    </SDKTerminalProvider>
  );
}

export default StripeTerminalProvider;
