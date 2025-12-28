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
import { useAtom } from "jotai";
import { biometricEnabledAtom } from "@/store";
import {
  biometricService,
  BiometricAvailability,
  BiometricAuthResult,
  BiometricType,
} from "@/services/biometric-auth";
import { useAuth } from "./useAuth";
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
  const { isAuthenticated } = useAuth();

  // Jotai state for UI reactivity
  const [isEnabled, setIsEnabled] = useAtom(biometricEnabledAtom);

  // Local state
  const [availability, setAvailability] = useState<BiometricAvailability>({
    available: false,
    enrolled: false,
    biometricTypes: [],
    primaryType: BiometricType.NONE,
  });
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  // Track app state for foreground detection
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const hasCheckedOnForeground = useRef(false);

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

  /**
   * Perform biometric authentication
   */
  const authenticate = useCallback(
    async (promptMessage?: string): Promise<BiometricAuthResult> => {
      if (isAuthenticating) {
        return { success: false, error: "Authentication already in progress" };
      }

      setIsAuthenticating(true);
      try {
        const result = await biometricService.authenticate(
          promptMessage || t("biometric.authenticatePrompt"),
          {
            fallbackLabel: t("biometric.usePasscode"),
            cancelLabel: t("common.cancel"),
          }
        );

        if (result.success) {
          setIsLocked(false);
        }

        return result;
      } finally {
        setIsAuthenticating(false);
      }
    },
    [isAuthenticating, t]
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
    const result = await authenticate(t("biometric.enablePrompt"));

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
  }, [setIsEnabled]);

  /**
   * Unlock the app (call after successful authentication)
   */
  const unlock = useCallback(() => {
    setIsLocked(false);
    biometricService.updateLastAuth();
  }, []);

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
        // Check if re-authentication is needed
        const needsReauth = await biometricService.needsReauth();

        if (needsReauth && !hasCheckedOnForeground.current) {
          hasCheckedOnForeground.current = true;
          setIsLocked(true);

          // Automatically prompt for biometric
          const result = await authenticate(t("biometric.unlockPrompt"));

          if (result.success) {
            setIsLocked(false);
          } else if (result.cancelled) {
            // User cancelled - keep locked but don't prompt again immediately
            logger.debug("User cancelled biometric prompt");
          }

          // Reset flag after a short delay to allow re-prompting
          setTimeout(() => {
            hasCheckedOnForeground.current = false;
          }, 1000);
        }
      }

      // Going to background - update last interaction time
      if (nextAppState.match(/inactive|background/)) {
        biometricService.updateLastAuth();
      }

      appStateRef.current = nextAppState;
    };

    const subscription = AppState.addEventListener("change", handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [isEnabled, isAuthenticated, authenticate, t]);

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
