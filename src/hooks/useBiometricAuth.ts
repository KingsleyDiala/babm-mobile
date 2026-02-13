/**
 * useBiometricAuth Hook
 * Manages biometric authentication state and provides authentication functions
 *
 * Features:
 * - Checks biometric availability on mount
 * - Prompts for authentication on app foreground (when enabled)
 * - Provides toggle for enabling/disabling biometric auth
 * - Syncs with Jotai state for UI reactivity
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus } from "react-native";
import { useAtom, useAtomValue } from "jotai";
import { biometricEnabledAtom, biometricLockedAtom, isAuthenticatedAtom } from "@/store";
import {
  biometricService,
  BiometricAvailability,
  BiometricAuthResult,
  BiometricType,
} from "@/services/biometric-auth";
import { hasCheckedColdStart, markColdStartChecked } from "@/services/biometric-state";
import { useTranslation } from "@/i18n";
import { logger } from "@/utils/logger";

export interface UseBiometricAuthReturn {
  /** Whether biometric hardware is available */
  isAvailable: boolean;
  /** Whether biometrics are enrolled on device */
  isEnrolled: boolean;
  /** The primary biometric type (Face ID, fingerprint, etc.) */
  biometricType: BiometricType;
  /** User-friendly name for the biometric type */
  biometricTypeName: string;
  /** Whether biometric auth is enabled for the app */
  isEnabled: boolean;
  /** Whether authentication is currently in progress */
  isAuthenticating: boolean;
  /** Whether the app is locked (waiting for biometric) */
  isLocked: boolean;
  /** Enable biometric authentication */
  enableBiometric: () => Promise<boolean>;
  /** Disable biometric authentication */
  disableBiometric: () => Promise<void>;
  /** Manually trigger authentication */
  authenticate: (promptMessage?: string) => Promise<BiometricAuthResult>;
  /** Unlock the app (after successful auth) */
  unlock: () => void;
}

/**
 * Hook for managing biometric authentication
 *
 * @example
 * ```tsx
 * function SecurityScreen() {
 *   const {
 *     isAvailable,
 *     isEnabled,
 *     biometricTypeName,
 *     enableBiometric,
 *     disableBiometric,
 *   } = useBiometricAuth();
 *
 *   return (
 *     <View>
 *       {isAvailable && (
 *         <Switch
 *           value={isEnabled}
 *           onValueChange={(value) => value ? enableBiometric() : disableBiometric()}
 *         />
 *       )}
 *     </View>
 *   );
 * }
 * ```
 */
export function useBiometricAuth(): UseBiometricAuthReturn {
  const { t, locale } = useTranslation();
  // Use atom directly to avoid require cycle with useAuth
  const isAuthenticated = useAtomValue(isAuthenticatedAtom);

  // Jotai state for UI reactivity
  const [isEnabled, setIsEnabled] = useAtom(biometricEnabledAtom);

  // Jotai atom for lock state — survives component remounts (Face ID dialog causes remounts)
  const [isLocked, setIsLocked] = useAtom(biometricLockedAtom);

  // Local state
  const [availability, setAvailability] = useState<BiometricAvailability>({
    available: false,
    enrolled: false,
    biometricTypes: [],
    primaryType: BiometricType.NONE,
  });
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Track app state for foreground detection
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const hasCheckedOnForeground = useRef(false);

  // Track whether a Face ID prompt is currently active (system dialog showing)
  // This prevents the app state handler from firing a second prompt when the
  // Face ID dialog causes an inactive->active transition
  const isAuthPromptActiveRef = useRef(false);

  // Check biometric availability on mount
  useEffect(() => {
    const checkAvailability = async () => {
      const result = await biometricService.checkAvailability();
      setAvailability(result);
    };

    checkAvailability();
  }, []);

  // Sync enabled state with storage on mount
  useEffect(() => {
    const syncEnabledState = async () => {
      const enabled = await biometricService.isEnabled();
      if (enabled !== isEnabled) {
        setIsEnabled(enabled);
      }
    };

    syncEnabledState();
  }, [isEnabled, setIsEnabled]);

  // Check if biometric lock is needed on cold start (app first opens)
  // On cold start, ALWAYS lock when biometric is enabled - this is a security requirement
  // The actual Face ID prompt is triggered by BiometricLockOverlay after the lock screen renders
  // Uses module-level flag in biometric-state service to prevent double-locking
  useEffect(() => {
    if (hasCheckedColdStart() || !isAuthenticated || !isEnabled) {
      return;
    }

    // Set flag immediately to prevent other hook instances from triggering
    markColdStartChecked();

    // Lock the app — the overlay will trigger Face ID after rendering the opaque lock screen
    logger.info("Biometric lock required on app launch (cold start)");
    setIsLocked(true);
  }, [isAuthenticated, isEnabled, setIsLocked]);

  /**
   * Perform biometric authentication
   * Sets isAuthPromptActiveRef to prevent the app state handler from
   * triggering a duplicate prompt while the Face ID system dialog is showing
   */
  const authenticate = useCallback(
    async (promptMessage?: string): Promise<BiometricAuthResult> => {
      if (isAuthenticating) {
        return { success: false, error: "Authentication already in progress" };
      }

      setIsAuthenticating(true);
      isAuthPromptActiveRef.current = true;
      try {
        const result = await biometricService.authenticate(
          promptMessage || t("security.biometric.authenticatePrompt"),
          {
            fallbackLabel: t("security.biometric.usePasscode"),
            cancelLabel: t("common.cancel"),
          }
        );

        if (result.success) {
          setIsLocked(false);
          // Await to ensure timestamp is written before any app state handler reads it
          await biometricService.updateLastAuth();
        }

        return result;
      } finally {
        setIsAuthenticating(false);
        // Keep the ref true for a short window to absorb the inactive->active
        // transition that occurs when the Face ID dialog dismisses
        setTimeout(() => {
          isAuthPromptActiveRef.current = false;
        }, 500);
      }
    },
    [isAuthenticating, t, setIsLocked]
  );

  /**
   * Enable biometric authentication
   * Requires successful biometric auth to enable
   */
  const enableBiometric = useCallback(async (): Promise<boolean> => {
    if (!availability.available || !availability.enrolled) {
      logger.warn("Cannot enable biometric: not available or not enrolled");
      return false;
    }

    // Require successful biometric auth to enable
    const result = await authenticate(t("security.biometric.enablePrompt"));

    if (result.success) {
      await biometricService.setEnabled(true);
      setIsEnabled(true);
      return true;
    }

    return false;
  }, [availability, authenticate, setIsEnabled, t]);

  /**
   * Disable biometric authentication
   */
  const disableBiometric = useCallback(async (): Promise<void> => {
    await biometricService.setEnabled(false);
    setIsEnabled(false);
    setIsLocked(false);
  }, [setIsEnabled, setIsLocked]);

  /**
   * Unlock the app (call after successful authentication)
   */
  const unlock = useCallback(() => {
    setIsLocked(false);
    // updateLastAuth is now awaited inside authenticate() to prevent race conditions
  }, [setIsLocked]);

  /**
   * Handle app state changes for biometric lock
   */
  useEffect(() => {
    if (!isEnabled || !isAuthenticated) {
      return;
    }

    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      // Coming back to foreground from background
      if (appStateRef.current.match(/inactive|background/) && nextAppState === "active") {
        // Skip if a Face ID prompt is currently active (e.g., cold start or retry)
        // The Face ID dialog causes an inactive->active transition when dismissed
        if (isAuthPromptActiveRef.current) {
          appStateRef.current = nextAppState;
          return;
        }

        // Check if re-authentication is needed (5-min inactivity timer)
        const needsReauth = await biometricService.needsReauth();

        if (needsReauth && !hasCheckedOnForeground.current) {
          hasCheckedOnForeground.current = true;
          setIsLocked(true);
          // Face ID will be auto-triggered by BiometricLockOverlay

          // Reset flag after a short delay to allow re-prompting on next bg->fg
          setTimeout(() => {
            hasCheckedOnForeground.current = false;
          }, 1000);
        }
      }

      // Going to background - update last interaction time
      // Skip if auth prompt is active (Face ID dialog causes inactive state)
      if (nextAppState.match(/inactive|background/) && !isAuthPromptActiveRef.current) {
        await biometricService.updateLastAuth();
      }

      appStateRef.current = nextAppState;
    };

    const subscription = AppState.addEventListener("change", handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [isEnabled, isAuthenticated, setIsLocked]);

  // Get biometric type name based on locale
  const biometricTypeName = biometricService.getTypeName(
    availability.primaryType,
    locale as "de" | "en"
  );

  return {
    isAvailable: availability.available,
    isEnrolled: availability.enrolled,
    biometricType: availability.primaryType,
    biometricTypeName,
    isEnabled,
    isAuthenticating,
    isLocked,
    enableBiometric,
    disableBiometric,
    authenticate,
    unlock,
  };
}

export default useBiometricAuth;
