/**
 * Biometric Authentication Service
 * Handles Face ID, Touch ID, and fingerprint authentication
 *
 * Security features:
 * - Prompts for biometric auth on app open when enabled
 * - Falls back to device passcode if biometric fails
 * - Tracks failed attempts and can lock out after too many failures
 */

import * as LocalAuthentication from "expo-local-authentication";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { logger } from "@/utils/logger";

// Storage keys
const BIOMETRIC_ENABLED_KEY = "biometric-enabled";
const BIOMETRIC_LAST_AUTH_KEY = "biometric-last-auth";
const BIOMETRIC_FAILED_ATTEMPTS_KEY = "biometric-failed-attempts";

// Configuration
const MAX_FAILED_ATTEMPTS = 5;
const AUTH_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes after max failures
const REAUTH_INTERVAL_MS = 5 * 60 * 1000; // Require re-auth after 5 minutes of inactivity

/**
 * Biometric authentication types available
 */
export enum BiometricType {
  NONE = "none",
  FINGERPRINT = "fingerprint",
  FACE_ID = "faceId",
  IRIS = "iris",
}

/**
 * Result of biometric authentication attempt
 */
export interface BiometricAuthResult {
  success: boolean;
  error?: string;
  cancelled?: boolean;
  fallbackToPasscode?: boolean;
}

/**
 * Biometric availability info
 */
export interface BiometricAvailability {
  available: boolean;
  enrolled: boolean;
  biometricTypes: BiometricType[];
  primaryType: BiometricType;
}

/**
 * Check if biometric hardware is available and enrolled
 */
export async function checkBiometricAvailability(): Promise<BiometricAvailability> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

    const biometricTypes: BiometricType[] = supportedTypes.map((type) => {
      switch (type) {
        case LocalAuthentication.AuthenticationType.FINGERPRINT:
          return BiometricType.FINGERPRINT;
        case LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION:
          return BiometricType.FACE_ID;
        case LocalAuthentication.AuthenticationType.IRIS:
          return BiometricType.IRIS;
        default:
          return BiometricType.NONE;
      }
    });

    // Determine primary biometric type (Face ID takes precedence)
    let primaryType = BiometricType.NONE;
    if (biometricTypes.includes(BiometricType.FACE_ID)) {
      primaryType = BiometricType.FACE_ID;
    } else if (biometricTypes.includes(BiometricType.FINGERPRINT)) {
      primaryType = BiometricType.FINGERPRINT;
    } else if (biometricTypes.includes(BiometricType.IRIS)) {
      primaryType = BiometricType.IRIS;
    }

    return {
      available: hasHardware,
      enrolled: isEnrolled,
      biometricTypes,
      primaryType,
    };
  } catch (error) {
    logger.error("Failed to check biometric availability", error);
    return {
      available: false,
      enrolled: false,
      biometricTypes: [],
      primaryType: BiometricType.NONE,
    };
  }
}

/**
 * Get user-friendly name for biometric type
 */
export function getBiometricTypeName(type: BiometricType, locale: "de" | "en" = "de"): string {
  const names = {
    de: {
      [BiometricType.NONE]: "Keine",
      [BiometricType.FINGERPRINT]: "Fingerabdruck",
      [BiometricType.FACE_ID]: "Face ID",
      [BiometricType.IRIS]: "Iris-Scan",
    },
    en: {
      [BiometricType.NONE]: "None",
      [BiometricType.FINGERPRINT]: "Fingerprint",
      [BiometricType.FACE_ID]: "Face ID",
      [BiometricType.IRIS]: "Iris Scan",
    },
  };

  return names[locale][type] || names["en"][type];
}

/**
 * Authenticate using biometrics with optional fallback to passcode
 */
export async function authenticateWithBiometrics(
  promptMessage?: string,
  options: {
    fallbackLabel?: string;
    cancelLabel?: string;
    disableDeviceFallback?: boolean;
  } = {}
): Promise<BiometricAuthResult> {
  try {
    // Check for failed attempt lockout
    const failedAttempts = await getFailedAttempts();
    if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
      const lastAttempt = await AsyncStorage.getItem(BIOMETRIC_LAST_AUTH_KEY);
      const lastAttemptTime = lastAttempt ? parseInt(lastAttempt, 10) : 0;
      const timeSinceLastAttempt = Date.now() - lastAttemptTime;

      if (timeSinceLastAttempt < AUTH_COOLDOWN_MS) {
        const remainingMinutes = Math.ceil((AUTH_COOLDOWN_MS - timeSinceLastAttempt) / 60000);
        return {
          success: false,
          error: `Too many failed attempts. Please try again in ${remainingMinutes} minutes.`,
        };
      } else {
        // Reset failed attempts after cooldown
        await resetFailedAttempts();
      }
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: promptMessage || "Authentifizieren Sie sich, um fortzufahren",
      fallbackLabel: options.fallbackLabel || "Passcode verwenden",
      cancelLabel: options.cancelLabel || "Abbrechen",
      disableDeviceFallback: options.disableDeviceFallback ?? false,
    });

    if (result.success) {
      // Reset failed attempts on success
      await resetFailedAttempts();
      // Update last successful auth time
      await AsyncStorage.setItem(BIOMETRIC_LAST_AUTH_KEY, Date.now().toString());
      logger.auth("Biometric authentication successful");
      return { success: true };
    }

    // Handle different error types
    if (result.error === "user_cancel") {
      return { success: false, cancelled: true };
    }

    if (result.error === "user_fallback") {
      return { success: false, fallbackToPasscode: true };
    }

    // Increment failed attempts for actual failures
    if (result.error === "authentication_failed") {
      await incrementFailedAttempts();
    }

    logger.warn("Biometric authentication failed", { context: { error: result.error } });
    return {
      success: false,
      error: result.error,
    };
  } catch (error) {
    logger.error("Biometric authentication error", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Check if re-authentication is needed based on inactivity
 */
export async function needsReauthentication(): Promise<boolean> {
  try {
    const lastAuth = await AsyncStorage.getItem(BIOMETRIC_LAST_AUTH_KEY);
    if (!lastAuth) {
      return true;
    }

    const lastAuthTime = parseInt(lastAuth, 10);
    const timeSinceAuth = Date.now() - lastAuthTime;

    return timeSinceAuth > REAUTH_INTERVAL_MS;
  } catch {
    return true;
  }
}

/**
 * Update last authentication timestamp (call on successful auth or app foregrounding)
 */
export async function updateLastAuthTime(): Promise<void> {
  await AsyncStorage.setItem(BIOMETRIC_LAST_AUTH_KEY, Date.now().toString());
}

/**
 * Get the number of failed authentication attempts
 */
async function getFailedAttempts(): Promise<number> {
  try {
    const attempts = await AsyncStorage.getItem(BIOMETRIC_FAILED_ATTEMPTS_KEY);
    return attempts ? parseInt(attempts, 10) : 0;
  } catch {
    return 0;
  }
}

/**
 * Increment failed authentication attempts
 */
async function incrementFailedAttempts(): Promise<void> {
  const current = await getFailedAttempts();
  await AsyncStorage.setItem(BIOMETRIC_FAILED_ATTEMPTS_KEY, (current + 1).toString());
  await AsyncStorage.setItem(BIOMETRIC_LAST_AUTH_KEY, Date.now().toString());
}

/**
 * Reset failed authentication attempts
 */
async function resetFailedAttempts(): Promise<void> {
  await AsyncStorage.removeItem(BIOMETRIC_FAILED_ATTEMPTS_KEY);
}

/**
 * Check if biometric is enabled for the app
 */
export async function isBiometricEnabled(): Promise<boolean> {
  try {
    const enabled = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
    return enabled === "true";
  } catch {
    return false;
  }
}

/**
 * Enable or disable biometric authentication
 */
export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, enabled.toString());

  if (enabled) {
    // Update last auth time when enabling
    await updateLastAuthTime();
  }

  logger.auth(`Biometric authentication ${enabled ? "enabled" : "disabled"}`);
}

export const biometricService = {
  checkAvailability: checkBiometricAvailability,
  authenticate: authenticateWithBiometrics,
  needsReauth: needsReauthentication,
  updateLastAuth: updateLastAuthTime,
  isEnabled: isBiometricEnabled,
  setEnabled: setBiometricEnabled,
  getTypeName: getBiometricTypeName,
};

export default biometricService;
