/**
 * Push Notification Service
 * Handles push notification registration, permissions, and listeners
 */

import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import * as Application from "expo-application";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { router } from "expo-router";
import { apiClient } from "@/api/client";
import { logger } from "@/utils/logger";

/**
 * Check if we're running in Expo Go (no native module/entitlement support)
 * Push notifications require a development build with proper entitlements
 */
const isExpoGo = Constants.appOwnership === "expo";

// Configure how notifications appear when the app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Platform type for push tokens
 */
type PushTokenPlatform = "ios" | "android";

/**
 * Response from registering push token with backend
 */
interface RegisterPushTokenResponse {
  success: boolean;
  message: string;
  data?: {
    push_token_updated_at: string;
  };
}

/**
 * Notification data from the backend
 */
export interface PushNotificationData {
  type?: string;
  entityType?: string;
  entityId?: string;
  screen?: string;
  appointmentId?: string;
  [key: string]: string | number | boolean | undefined;
}

/**
 * SECURITY: Allowlist of valid navigation routes from push notifications
 * This prevents malicious notifications from navigating to arbitrary screens
 */
const ALLOWED_NOTIFICATION_ROUTES: readonly string[] = [
  // Student routes
  "/(student)/(tabs)",
  "/(student)/(tabs)/home",
  "/(student)/(tabs)/calendar",
  "/(student)/(tabs)/messages",
  "/(student)/(tabs)/profile",
  "/(student)/appointments",
  "/(student)/booking",
  "/(student)/lessons",
  "/(student)/notifications",
  "/(student)/requests-offers",
  // Instructor routes
  "/(instructor)/(tabs)",
  "/(instructor)/(tabs)/home",
  "/(instructor)/(tabs)/calendar",
  "/(instructor)/(tabs)/students",
  "/(instructor)/(tabs)/profile",
  "/(instructor)/appointments",
  "/(instructor)/requests-offers",
  "/(instructor)/notifications",
  "/(instructor)/lessons/attendance",
  "/(instructor)/settings",
  "/(instructor)/vehicles",
] as const;

/**
 * SECURITY: Validate that a route is in the allowlist
 * Routes with dynamic segments (e.g., /appointments/123) are validated by prefix
 * Routes with query parameters (e.g., /requests-offers?tab=offers) are validated by base path
 */
function isValidNotificationRoute(route: string): boolean {
  // Extract base path (remove query params)
  const basePath = route.split("?")[0] || route;

  // Check exact match first (with or without query params)
  if (
    ALLOWED_NOTIFICATION_ROUTES.includes(basePath as (typeof ALLOWED_NOTIFICATION_ROUTES)[number])
  ) {
    return true;
  }

  // Check if route starts with an allowed prefix (for dynamic routes like /appointments/[id])
  return ALLOWED_NOTIFICATION_ROUTES.some((allowedRoute) => {
    // Allow routes that extend an allowed route with an ID segment
    // e.g., "/(student)/appointments/123" matches "/(student)/appointments"
    return basePath.startsWith(allowedRoute + "/");
  });
}

/**
 * Get a unique device identifier for multi-device support
 * Uses Android ID on Android and installationId on iOS
 */
async function getDeviceId(): Promise<string | null> {
  try {
    if (Platform.OS === "android") {
      return Application.getAndroidId();
    } else if (Platform.OS === "ios") {
      // iOS doesn't allow permanent device IDs, so use installation ID
      return await Application.getIosIdForVendorAsync();
    }
    return null;
  } catch (error) {
    logger.error("Failed to get device ID", error);
    return null;
  }
}

/**
 * Request push notification permissions
 * @returns true if permissions were granted
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  // Check if running in Expo Go - push notifications require development build
  if (isExpoGo) {
    logger.debug("Push notifications not available in Expo Go - requires development build");
    return false;
  }

  // Check if device supports push notifications
  if (!Device.isDevice) {
    logger.debug("Push notifications only work on physical devices");
    return false;
  }

  // Check existing permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();

  if (existingStatus === "granted") {
    return true;
  }

  // Request permissions
  const { status } = await Notifications.requestPermissionsAsync();
  logger.notification("Permission requested", { status });

  return status === "granted";
}

/**
 * Get the native device push token (APNs for iOS, FCM for Android)
 * Uses native tokens instead of Expo tokens so notifications always open
 * the app directly rather than routing through Expo.
 * @returns The native push token or null if unavailable
 */
export async function getDevicePushToken(): Promise<string | null> {
  // Early exit for Expo Go - avoids noisy errors
  if (isExpoGo) {
    return null;
  }

  try {
    // Ensure we have permissions
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      // This is expected on simulator or when user denies - use debug level
      logger.debug("Notification permissions not granted");
      return null;
    }

    // Get native device push token (APNs on iOS, FCM on Android)
    const tokenData = await Notifications.getDevicePushTokenAsync();

    logger.notification("Native device push token obtained", {
      platform: tokenData.type,
      token: String(tokenData.data).substring(0, 20) + "...",
    });
    return String(tokenData.data);
  } catch (error) {
    // Check if this is an expected error (missing entitlements in Expo Go or simulator)
    const errorMessage = error instanceof Error ? error.message : String(error);
    const isExpectedError =
      errorMessage.includes("aps-environment") ||
      errorMessage.includes("entitlement") ||
      errorMessage.includes("not supported");

    if (isExpectedError) {
      logger.debug(
        "Push notifications not available - requires development build with entitlements"
      );
    } else {
      logger.error("Failed to get device push token", error);
    }
    return null;
  }
}

/**
 * @deprecated Use getDevicePushToken() instead. Kept for backward compatibility.
 */
export const getExpoPushToken = getDevicePushToken;

/**
 * Register the push token with the backend (multi-device support)
 * @param token The Expo push token
 * @returns true if registration was successful
 */
export async function registerPushTokenWithBackend(token: string): Promise<boolean> {
  try {
    const platform: PushTokenPlatform = Platform.OS === "ios" ? "ios" : "android";
    const deviceId = await getDeviceId();

    const response = await apiClient.patch<RegisterPushTokenResponse>("/accounts/push-token", {
      push_token: token,
      platform,
      device_id: deviceId,
    });

    if (response.data.success) {
      logger.notification("Token registered with backend", { platform, deviceId });
      return true;
    }

    logger.error("Failed to register push token", undefined, {
      context: { message: response.data.message },
    });
    return false;
  } catch (error) {
    // Use warn instead of error - this is expected to fail in Expo Go
    // and shouldn't clutter the console with error logs
    logger.warn("Could not register push token with backend", {
      context: { error: error instanceof Error ? error.message : "Unknown error" },
    });
    return false;
  }
}

/**
 * Remove the push token from the backend (on logout)
 * Only removes the token for this specific device
 * @returns true if removal was successful
 */
export async function removePushTokenFromBackend(): Promise<boolean> {
  try {
    const deviceId = await getDeviceId();

    const response = await apiClient.patch<RegisterPushTokenResponse>("/accounts/push-token", {
      push_token: null,
      device_id: deviceId,
    });

    if (response.data.success) {
      logger.notification("Token removed from backend", { deviceId });
      return true;
    }

    return false;
  } catch (error) {
    // Use warn instead of error - this can fail in Expo Go or when offline
    logger.warn("Could not remove push token from backend", {
      context: { error: error instanceof Error ? error.message : "Unknown error" },
    });
    return false;
  }
}

/**
 * Initialize push notifications
 * Sets up notification handlers and registers token
 * @returns The push token or null if setup failed
 */
export async function initializePushNotifications(): Promise<string | null> {
  try {
    // Get the native device push token (APNs/FCM)
    const token = await getDevicePushToken();

    if (!token) {
      return null;
    }

    // Set up Android notification channel
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "BA Fahrschule",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF6B35",
      });
      logger.notification("Android notification channel configured");
    }

    logger.notification("Push notifications initialized successfully");
    return token;
  } catch (error) {
    logger.error("Failed to initialize push notifications", error);
    return null;
  }
}

/**
 * Handle deep linking from notification data
 * SECURITY: Validates routes against allowlist before navigation
 * @param data The notification data containing the screen to navigate to
 */
export function handleNotificationNavigation(data: PushNotificationData): void {
  if (!data.screen) {
    return;
  }

  // SECURITY: Validate route against allowlist
  if (!isValidNotificationRoute(data.screen)) {
    logger.security("Blocked invalid notification route", {
      attemptedRoute: data.screen,
      notificationType: data.type,
    });
    return;
  }

  // Navigate to the validated screen
  try {
    // Type assertion needed as router.push accepts string paths
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    router.push(data.screen as any);
    logger.notification("Navigated from notification", { screen: data.screen });
  } catch (error) {
    logger.error("Failed to navigate from notification", error, {
      context: { screen: data.screen },
    });
  }
}

/**
 * Add a listener for incoming notifications while the app is in foreground
 * @param callback Function to call when a notification is received
 * @returns Subscription that should be removed when no longer needed
 */
export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
): Notifications.Subscription {
  return Notifications.addNotificationReceivedListener(callback);
}

/**
 * Add a listener for when a user taps on a notification
 * @param callback Function to call when a notification is interacted with
 * @returns Subscription that should be removed when no longer needed
 */
export function addNotificationResponseListener(
  callback: (response: Notifications.NotificationResponse) => void
): Notifications.Subscription {
  return Notifications.addNotificationResponseReceivedListener(callback);
}

/**
 * Get the notification that was used to open the app (if any)
 * This is useful for handling deep links when the app was not running
 */
export async function getLastNotificationResponse(): Promise<Notifications.NotificationResponse | null> {
  return Notifications.getLastNotificationResponseAsync();
}

/**
 * Set the badge count on the app icon
 * @param count The number to display on the badge (0 to clear)
 */
export async function setBadgeCount(count: number): Promise<void> {
  await Notifications.setBadgeCountAsync(count);
}

/**
 * Clear the badge count on the app icon
 */
export async function clearBadgeCount(): Promise<void> {
  await setBadgeCount(0);
}

/**
 * Get the current badge count
 */
export async function getBadgeCount(): Promise<number> {
  return Notifications.getBadgeCountAsync();
}

/**
 * Schedule a local notification (useful for testing)
 * @param title The notification title
 * @param body The notification body
 * @param data Optional data to include
 * @param seconds Seconds to wait before showing (default 1)
 */
export async function scheduleLocalNotification(
  title: string,
  body: string,
  data?: PushNotificationData,
  seconds: number = 1
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });
}

/**
 * Cancel all scheduled local notifications
 */
export async function cancelAllScheduledNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export const pushNotificationService = {
  requestPermissions: requestNotificationPermissions,
  getToken: getExpoPushToken,
  registerToken: registerPushTokenWithBackend,
  removeToken: removePushTokenFromBackend,
  initialize: initializePushNotifications,
  handleNavigation: handleNotificationNavigation,
  addReceivedListener: addNotificationReceivedListener,
  addResponseListener: addNotificationResponseListener,
  getLastResponse: getLastNotificationResponse,
  setBadge: setBadgeCount,
  clearBadge: clearBadgeCount,
  getBadge: getBadgeCount,
  scheduleLocal: scheduleLocalNotification,
  cancelAllScheduled: cancelAllScheduledNotifications,
};
