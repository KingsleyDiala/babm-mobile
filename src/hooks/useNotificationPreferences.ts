/**
 * useNotificationPreferences Hook
 * Fetches and manages user notification preferences with TanStack Query
 * Uses AsyncStorage for instant UI display on screen navigation
 * Supports push, email, and SMS channels
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getNotificationPreferences,
  updateNotificationPreferences,
  DEFAULT_PREFERENCES,
  type NotificationPreferences,
  type NotificationPreferencesUpdate,
  type NotificationChannel,
  type ChannelPreferences,
} from "@/api/notification-preferences.api";
import { useAuth } from "./useAuth";
import { logger } from "@/utils/logger";
import { notificationPreferencesStorage } from "@/services/notification-preferences-storage";

// ============================================================
// Query Keys
// ============================================================

export const notificationPreferenceKeys = {
  all: ["notificationPreferences"] as const,
  detail: () => [...notificationPreferenceKeys.all, "detail"] as const,
};

// ============================================================
// Types
// ============================================================

export interface UseNotificationPreferencesReturn {
  /** Current preferences (with defaults if not loaded) */
  preferences: NotificationPreferences;
  /** Whether the query is loading (no cached or local data) */
  isLoading: boolean;
  /** Whether the query is fetching (includes background refresh) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch preferences */
  refetch: () => Promise<void>;
  /** Update preferences with nested structure */
  updatePreferences: (prefs: NotificationPreferencesUpdate) => Promise<void>;
  /** Update a specific channel preference */
  updateChannelPreference: (
    channel: NotificationChannel,
    key: keyof ChannelPreferences,
    value: boolean
  ) => Promise<void>;
  /** Toggle a master channel switch */
  toggleMasterChannel: (channel: NotificationChannel) => Promise<void>;
  /** Whether an update is in progress */
  isUpdating: boolean;
  /** Whether we have data (from cache or local storage) */
  hasData: boolean;
}

// ============================================================
// Constants
// ============================================================

/** Stale time for the query (5 minutes) */
const STALE_TIME = 1000 * 60 * 5;

/** Cache time for the query (30 minutes) */
const GC_TIME = 1000 * 60 * 30;

// ============================================================
// Helpers
// ============================================================

/**
 * Deep merge preferences update into existing preferences
 */
function mergePreferences(
  existing: NotificationPreferences,
  update: NotificationPreferencesUpdate
): NotificationPreferences {
  return {
    pushEnabled: update.pushEnabled ?? existing.pushEnabled,
    emailEnabled: update.emailEnabled ?? existing.emailEnabled,
    smsEnabled: update.smsEnabled ?? existing.smsEnabled,
    push: {
      ...existing.push,
      ...update.push,
    },
    email: {
      ...existing.email,
      ...update.email,
    },
    sms: {
      ...existing.sms,
      ...update.sms,
    },
  };
}

// ============================================================
// Hook
// ============================================================

/**
 * Hook for managing notification preferences
 * Uses local storage for instant UI display, synced with backend
 *
 * @example
 * ```tsx
 * const {
 *   preferences,
 *   updateChannelPreference,
 *   toggleMasterChannel,
 *   hasData,
 * } = useNotificationPreferences();
 *
 * // Show skeleton if no data available
 * if (!hasData) return <Skeleton />;
 *
 * // Toggle push channel for a specific notification type
 * await updateChannelPreference("push", "upcomingLessons", false);
 *
 * // Toggle email master switch
 * await toggleMasterChannel("email");
 * ```
 */
export function useNotificationPreferences(): UseNotificationPreferencesReturn {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();

  // Local storage state - loaded immediately on mount
  const [localPreferences, setLocalPreferences] = useState<NotificationPreferences | null>(null);
  const [localLoaded, setLocalLoaded] = useState(false);

  // Load from local storage on mount
  useEffect(() => {
    let mounted = true;
    notificationPreferencesStorage.get().then((stored) => {
      if (mounted) {
        setLocalPreferences(stored);
        setLocalLoaded(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Query for fetching preferences from backend
  const query = useQuery({
    queryKey: notificationPreferenceKeys.detail(),
    queryFn: async () => {
      const prefs = await getNotificationPreferences();
      // Save to local storage when we get fresh data
      await notificationPreferencesStorage.save(prefs);
      return prefs;
    },
    enabled: isAuthenticated,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    // Use local storage as initial data if available
    initialData: localPreferences ?? undefined,
    initialDataUpdatedAt: localPreferences ? Date.now() - STALE_TIME - 1 : undefined,
  });

  // Update local preferences when query data changes
  useEffect(() => {
    if (query.data) {
      setLocalPreferences(query.data);
    }
  }, [query.data]);

  // Mutation for updating preferences
  const mutation = useMutation({
    mutationFn: updateNotificationPreferences,
    onMutate: async (newPreferences) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: notificationPreferenceKeys.detail() });

      // Snapshot the previous value
      const previousPreferences = queryClient.getQueryData<NotificationPreferences>(
        notificationPreferenceKeys.detail()
      );

      // Calculate new preferences with deep merge
      const basePreferences = previousPreferences ?? localPreferences ?? DEFAULT_PREFERENCES;
      const updatedPreferences = mergePreferences(basePreferences, newPreferences);

      // Optimistically update the cache
      queryClient.setQueryData<NotificationPreferences>(
        notificationPreferenceKeys.detail(),
        updatedPreferences
      );

      // Also update local state immediately to prevent flicker
      setLocalPreferences(updatedPreferences);

      // Save to local storage optimistically
      await notificationPreferencesStorage.save(updatedPreferences);

      return { previousPreferences };
    },
    onError: async (error, _variables, context) => {
      // Rollback on error
      if (context?.previousPreferences) {
        queryClient.setQueryData(notificationPreferenceKeys.detail(), context.previousPreferences);
        setLocalPreferences(context.previousPreferences);
        await notificationPreferencesStorage.save(context.previousPreferences);
      }
      logger.error("Failed to update notification preferences", { context: { error } });
    },
    onSuccess: async (data) => {
      // Update local storage with confirmed server data
      await notificationPreferencesStorage.save(data);

      // Update query cache with server response (in case it differs from optimistic)
      queryClient.setQueryData<NotificationPreferences>(notificationPreferenceKeys.detail(), data);
    },
  });

  // Determine current preferences - prefer query data, fall back to local
  const preferences = useMemo<NotificationPreferences>(() => {
    return query.data ?? localPreferences ?? DEFAULT_PREFERENCES;
  }, [query.data, localPreferences]);

  // Has data if we have query data OR local storage data
  const hasData = query.data !== undefined || localPreferences !== null;

  // Only show loading if we don't have any data at all
  const isLoading = !localLoaded || (!hasData && query.isLoading);

  // Update preferences with nested structure
  const updatePreferences = useCallback(
    async (prefs: NotificationPreferencesUpdate) => {
      await mutation.mutateAsync(prefs);
    },
    [mutation]
  );

  // Update a specific channel preference
  const updateChannelPreference = useCallback(
    async (channel: NotificationChannel, key: keyof ChannelPreferences, value: boolean) => {
      const update: NotificationPreferencesUpdate = {
        [channel]: { [key]: value },
      };
      await mutation.mutateAsync(update);
    },
    [mutation]
  );

  // Toggle a master channel switch
  const toggleMasterChannel = useCallback(
    async (channel: NotificationChannel) => {
      const masterKey = `${channel}Enabled` as keyof Pick<
        NotificationPreferencesUpdate,
        "pushEnabled" | "emailEnabled" | "smsEnabled"
      >;
      const currentValue = preferences[masterKey];
      await mutation.mutateAsync({ [masterKey]: !currentValue });
    },
    [mutation, preferences]
  );

  // Stable refetch function
  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    preferences,
    isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch,
    updatePreferences,
    updateChannelPreference,
    toggleMasterChannel,
    isUpdating: mutation.isPending,
    hasData,
  };
}

export default useNotificationPreferences;
