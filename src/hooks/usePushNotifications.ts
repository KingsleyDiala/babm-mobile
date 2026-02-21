/**
 * usePushNotifications Hook
 * Manages push notification state and registration
 */

import { useEffect, useCallback, useRef, useState } from "react";
import * as Notifications from "expo-notifications";
import { AppState, AppStateStatus } from "react-native";
import {
  pushNotificationService,
  handleNotificationNavigation,
  type PushNotificationData,
} from "@/services/push-notification";

interface UsePushNotificationsOptions {
  /** Whether to automatically register for push notifications */
  autoRegister?: boolean;
  /** Callback when a notification is received while the app is in foreground */
  onNotificationReceived?: (notification: Notifications.Notification) => void;
  /** Callback when user taps on a notification */
  onNotificationResponse?: (response: Notifications.NotificationResponse) => void;
}

interface UsePushNotificationsReturn {
  /** The Expo push token (null if not registered) */
  pushToken: string | null;
  /** Whether push notifications are enabled */
  isEnabled: boolean;
  /** Whether registration is in progress */
  isLoading: boolean;
  /** Any error that occurred during registration */
  error: string | null;
  /** Register for push notifications */
  registerForPushNotifications: () => Promise<boolean>;
  /** Unregister from push notifications */
  unregisterFromPushNotifications: () => Promise<void>;
  /** Request notification permissions */
  requestPermissions: () => Promise<boolean>;
}

export function usePushNotifications(
  options: UsePushNotificationsOptions = {}
): UsePushNotificationsReturn {
  const { autoRegister = false, onNotificationReceived, onNotificationResponse } = options;

  const [pushToken, setPushToken] = useState<string | null>(null);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep track of subscriptions
  const notificationReceivedSubscription = useRef<Notifications.Subscription | null>(null);
  const notificationResponseSubscription = useRef<Notifications.Subscription | null>(null);
  const appStateSubscription = useRef<ReturnType<typeof AppState.addEventListener> | null>(null);

  // Request permissions
  const requestPermissions = useCallback(async (): Promise<boolean> => {
    try {
      const granted = await pushNotificationService.requestPermissions();
      setIsEnabled(granted);
      return granted;
    } catch {
      return false;
    }
  }, []);

  // Register for push notifications
  const registerForPushNotifications = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      // Initialize and get token
      const token = await pushNotificationService.initialize();

      if (!token) {
        setError("Could not get push token");
        setIsLoading(false);
        return false;
      }

      // Register with backend
      const registered = await pushNotificationService.registerToken(token);

      if (!registered) {
        setError("Could not register push token with server");
        setIsLoading(false);
        return false;
      }

      setPushToken(token);
      setIsEnabled(true);
      setIsLoading(false);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      setIsLoading(false);
      return false;
    }
  }, []);

  // Unregister from push notifications
  const unregisterFromPushNotifications = useCallback(async (): Promise<void> => {
    try {
      await pushNotificationService.removeToken();
      setPushToken(null);
    } catch {
      // Error already logged in pushNotificationService
    }
  }, []);

  // Handle notification received in foreground
  const handleNotificationReceived = useCallback(
    (notification: Notifications.Notification) => {
      // Notification receipt logged in service layer

      if (onNotificationReceived) {
        onNotificationReceived(notification);
      }
    },
    [onNotificationReceived]
  );

  // Handle notification response (user tapped on notification)
  const handleNotificationResponseReceived = useCallback(
    (response: Notifications.NotificationResponse) => {
      // Notification tap logged in service layer

      const data = response.notification.request.content.data as PushNotificationData;

      // Handle navigation if screen is specified
      if (data?.screen) {
        handleNotificationNavigation(data);
      }

      if (onNotificationResponse) {
        onNotificationResponse(response);
      }
    },
    [onNotificationResponse]
  );

  // Handle app state changes to refresh token
  const handleAppStateChange = useCallback(
    async (nextAppState: AppStateStatus) => {
      if (nextAppState === "active" && pushToken) {
        // Re-register token when app comes to foreground
        // This handles cases where token might have changed
        try {
          const newToken = await pushNotificationService.getToken();
          if (newToken && newToken !== pushToken) {
            await pushNotificationService.registerToken(newToken);
            setPushToken(newToken);
          }
        } catch {
          // Error already logged in service - not critical for app functionality
        }
      }
    },
    [pushToken]
  );

  // Set up notification listeners
  useEffect(() => {
    // Add notification received listener
    notificationReceivedSubscription.current = pushNotificationService.addReceivedListener(
      handleNotificationReceived
    );

    // Add notification response listener
    notificationResponseSubscription.current = pushNotificationService.addResponseListener(
      handleNotificationResponseReceived
    );

    // Add app state listener
    appStateSubscription.current = AppState.addEventListener("change", handleAppStateChange);

    // Check for notification that opened the app
    pushNotificationService.getLastResponse().then((response) => {
      if (response) {
        const data = response.notification.request.content.data as PushNotificationData;
        if (data?.screen) {
          // Small delay to ensure navigation is ready
          setTimeout(() => {
            handleNotificationNavigation(data);
          }, 1000);
        }
      }
    });

    // Clean up on unmount
    return () => {
      if (notificationReceivedSubscription.current) {
        notificationReceivedSubscription.current.remove();
      }
      if (notificationResponseSubscription.current) {
        notificationResponseSubscription.current.remove();
      }
      if (appStateSubscription.current) {
        appStateSubscription.current.remove();
      }
    };
  }, [handleNotificationReceived, handleNotificationResponseReceived, handleAppStateChange]);

  // Auto-register on mount if enabled
  useEffect(() => {
    if (autoRegister) {
      registerForPushNotifications();
    }
  }, [autoRegister, registerForPushNotifications]);

  return {
    pushToken,
    isEnabled,
    isLoading,
    error,
    registerForPushNotifications,
    unregisterFromPushNotifications,
    requestPermissions,
  };
}

export type { UsePushNotificationsReturn, UsePushNotificationsOptions };
