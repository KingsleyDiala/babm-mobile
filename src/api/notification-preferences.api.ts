/**
 * Notification Preferences API
 * API calls for managing user notification preferences
 * Supports push, email, and SMS channels
 */

import { apiClient } from "./client";

// ============================================================
// Types
// ============================================================

/** Notification channel types */
export type NotificationChannel = "push" | "email" | "sms";

/** Per-channel notification preferences */
export interface ChannelPreferences {
  /** 24-hour lesson reminders */
  upcomingLessons: boolean;
  /** Booking approved/rejected notifications */
  lessonConfirmations: boolean;
  /** Cancellation/reschedule notifications */
  scheduleChanges: boolean;
  /** System announcement notifications */
  platformUpdates: boolean;
}

/** Full notification preferences structure */
export interface NotificationPreferences {
  /** Master toggle for push notifications */
  pushEnabled: boolean;
  /** Master toggle for email notifications */
  emailEnabled: boolean;
  /** Master toggle for SMS notifications */
  smsEnabled: boolean;
  /** Push notification preferences */
  push: ChannelPreferences;
  /** Email notification preferences */
  email: ChannelPreferences;
  /** SMS notification preferences */
  sms: ChannelPreferences;
}

/** Partial update for preferences - supports nested partial updates */
export interface NotificationPreferencesUpdate {
  pushEnabled?: boolean;
  emailEnabled?: boolean;
  smsEnabled?: boolean;
  push?: Partial<ChannelPreferences>;
  email?: Partial<ChannelPreferences>;
  sms?: Partial<ChannelPreferences>;
}

/** Response from the API */
interface NotificationPreferencesResponse {
  success: boolean;
  message?: string;
  data: NotificationPreferences;
}

// ============================================================
// Default Preferences
// ============================================================

/** Default preferences (for UI initialization) */
export const DEFAULT_PREFERENCES: NotificationPreferences = {
  pushEnabled: true,
  emailEnabled: true,
  smsEnabled: false,
  push: {
    upcomingLessons: true,
    lessonConfirmations: true,
    scheduleChanges: true,
    platformUpdates: true,
  },
  email: {
    upcomingLessons: true,
    lessonConfirmations: true,
    scheduleChanges: true,
    platformUpdates: true,
  },
  sms: {
    upcomingLessons: false,
    lessonConfirmations: false,
    scheduleChanges: false,
    platformUpdates: false,
  },
};

// ============================================================
// API Functions
// ============================================================

/**
 * Get current notification preferences
 * Returns defaults if no preferences have been set
 */
export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const response = await apiClient.get<NotificationPreferencesResponse>(
    "/accounts/notification-preferences"
  );
  return response.data.data;
}

/**
 * Update notification preferences
 * Supports partial updates - only send the fields you want to change
 */
export async function updateNotificationPreferences(
  preferences: NotificationPreferencesUpdate
): Promise<NotificationPreferences> {
  const response = await apiClient.put<NotificationPreferencesResponse>(
    "/accounts/notification-preferences",
    preferences
  );
  return response.data.data;
}

/**
 * Exported API object for consistency with other API modules
 */
export const notificationPreferencesApi = {
  get: getNotificationPreferences,
  update: updateNotificationPreferences,
};
