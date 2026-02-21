/**
 * Notification Preferences Storage Service
 * Handles local persistence of notification preferences for instant UI display
 * Supports multi-channel preferences (push, email, SMS)
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import type { NotificationPreferences } from "@/api/notification-preferences.api";

const STORAGE_KEY = "@notification_preferences";

/**
 * Get notification preferences from local storage
 * @returns Stored preferences or null if not found
 */
export async function getStoredPreferences(): Promise<NotificationPreferences | null> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

/**
 * Save notification preferences to local storage
 */
export async function savePreferences(preferences: NotificationPreferences): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Silently fail - not critical
  }
}

/**
 * Clear notification preferences from local storage (used on logout)
 */
export async function clearStoredPreferences(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Silently fail
  }
}

export const notificationPreferencesStorage = {
  get: getStoredPreferences,
  save: savePreferences,
  clear: clearStoredPreferences,
};

export default notificationPreferencesStorage;
