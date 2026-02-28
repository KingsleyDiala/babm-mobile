/**
 * useCalendarSync Hook
 * Manages calendar sync state and operations
 * Settings are persisted per-user so they survive logout/re-login
 */

import { useCallback, useEffect, useRef } from "react";
import { Linking } from "react-native";
import { useAtom, useSetAtom } from "jotai";
import * as Haptics from "expo-haptics";
import React from "react";

import {
  calendarSyncEnabledAtom,
  calendarPermissionPromptedAtom,
  lastCalendarSyncAtom,
  calendarSyncingAtom,
  syncedEventsCountAtom,
} from "@/store/calendar-sync.atom";
import { calendarSyncService } from "@/services/calendar-sync";
import { useAuth } from "./useAuth";
import { useStudentLessons } from "./useStudentLessons";
import { useInstructorLessons } from "./useInstructorLessons";
import { useTranslation } from "@/i18n";
import { logger } from "@/utils/logger";
import { useConfirmation } from "./useConfirmation";
import { useFeedback } from "./useFeedback";

export interface UseCalendarSyncReturn {
  /** Whether calendar sync is enabled */
  isEnabled: boolean;
  /** Whether sync is in progress */
  isSyncing: boolean;
  /** Last sync timestamp (ISO string) */
  lastSync: string | null;
  /** Number of synced events */
  syncedCount: number;
  /** Enable calendar sync (requests permissions if needed) */
  enableSync: () => Promise<boolean>;
  /** Disable calendar sync (shows choice dialog) */
  disableSync: () => Promise<void>;
  /** Manually trigger a sync */
  syncNow: () => Promise<void>;
  /** Check if calendar permissions are granted */
  hasPermissions: () => Promise<boolean>;
  /** Modal components — must be rendered in your screen's JSX */
  CalendarSyncModals: React.FC;
}

/**
 * Hook for managing calendar sync
 *
 * @example
 * const { isEnabled, enableSync, disableSync, syncNow } = useCalendarSync();
 *
 * // In a toggle switch
 * <Switch
 *   value={isEnabled}
 *   onValueChange={(value) => value ? enableSync() : disableSync()}
 * />
 */
export function useCalendarSync(): UseCalendarSyncReturn {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isInstructor = user?.role === "INSTRUCTOR";

  // Custom modal hooks (replace native Alert)
  const { confirm, ConfirmationModalComponent } = useConfirmation();
  const { showError, showWarning, FeedbackModalComponent } = useFeedback();

  // Atoms
  const [isEnabled, setIsEnabled] = useAtom(calendarSyncEnabledAtom);
  const setPermissionPrompted = useSetAtom(calendarPermissionPromptedAtom);
  const [lastSync, setLastSync] = useAtom(lastCalendarSyncAtom);
  const [isSyncing, setIsSyncing] = useAtom(calendarSyncingAtom);
  const [syncedCount, setSyncedCount] = useAtom(syncedEventsCountAtom);

  // Track if user settings have been loaded
  const settingsLoadedRef = useRef(false);
  const previousUserIdRef = useRef<string | null>(null);

  // Ref to check isSyncing inside effects without adding it as a dependency
  const isSyncingRef = useRef(isSyncing);
  isSyncingRef.current = isSyncing;

  // Load user-specific settings when user changes
  useEffect(() => {
    const userId = user?.id || null;

    // Skip if same user
    if (previousUserIdRef.current === userId && settingsLoadedRef.current) {
      return;
    }

    previousUserIdRef.current = userId;
    calendarSyncService.setCurrentUser(userId);

    if (userId) {
      // Load user-specific settings
      calendarSyncService.loadUserSettings(userId).then((settings) => {
        setIsEnabled(settings.enabled);
        setLastSync(settings.lastSync);
        settingsLoadedRef.current = true;
        logger.info("Loaded calendar sync settings for user", {
          context: { userId, enabled: settings.enabled },
        });
      });
    } else {
      // No user - reset to defaults
      setIsEnabled(false);
      setLastSync(null);
      settingsLoadedRef.current = false;
    }
  }, [user?.id, setIsEnabled, setLastSync]);

  // Get lessons based on user type
  const studentLessonsResult = useStudentLessons({ enabled: !isInstructor && isEnabled });
  const instructorLessonsResult = useInstructorLessons({ enabled: isInstructor && isEnabled });

  const studentLessons = studentLessonsResult.lessons;
  const instructorLessons = instructorLessonsResult.lessons;

  /**
   * Check calendar permissions
   */
  const hasPermissions = useCallback(async (): Promise<boolean> => {
    return calendarSyncService.hasPermissions();
  }, []);

  /**
   * Request permissions and enable sync
   */
  const enableSync = useCallback(async (): Promise<boolean> => {
    if (isSyncing) return false;

    try {
      setIsSyncing(true);

      // Request permissions
      const granted = await calendarSyncService.requestPermissions();
      setPermissionPrompted(true);

      if (!granted) {
        showWarning({
          title: t("calendar.permissionDenied"),
          message: t("calendar.permissionDeniedMessage"),
          buttonText: t("common.cancel"),
          secondaryButtonText: t("calendar.openSettings"),
          onSecondaryPress: () => Linking.openSettings(),
        });
        return false;
      }

      // Create calendar
      const calendarId = await calendarSyncService.getOrCreateCalendar();
      if (!calendarId) {
        showError({
          title: t("calendar.error"),
          message: t("calendar.createCalendarError"),
        });
        return false;
      }

      // Enable sync
      setIsEnabled(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Sync existing lessons
      const lessons = isInstructor ? instructorLessons : studentLessons;
      const newLastSync = new Date().toISOString();
      if (lessons?.length) {
        let count: number;
        if (isInstructor) {
          count = await calendarSyncService.syncInstructorAppointments(instructorLessons || []);
        } else {
          count = await calendarSyncService.syncStudentLessons(studentLessons || []);
        }
        setSyncedCount(count);
      }

      // Always update lastSync — even with no lessons, sync was enabled at this time
      setLastSync(newLastSync);

      // Persist user settings
      if (user?.id) {
        await calendarSyncService.saveUserSettings(user.id, {
          enabled: true,
          lastSync: newLastSync,
        });
      }

      logger.info("Calendar sync enabled", { context: { isInstructor } });
      return true;
    } catch (error) {
      logger.error("Failed to enable calendar sync", error);
      showError({
        title: t("calendar.error"),
        message: t("calendar.enableError"),
      });
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [
    isSyncing,
    isInstructor,
    studentLessons,
    instructorLessons,
    setIsSyncing,
    setPermissionPrompted,
    setIsEnabled,
    setSyncedCount,
    setLastSync,
    user?.id,
    showWarning,
    showError,
    t,
  ]);

  /**
   * Disable sync with two-step confirmation:
   * 1. Confirm disabling sync
   * 2. Ask whether to delete or keep calendar events
   */
  const disableSync = useCallback(async (): Promise<void> => {
    const userId = user?.id;

    // Step 1: Confirm disable
    const shouldDisable = await confirm({
      type: "warning",
      title: t("calendar.disableSync"),
      message: t("calendar.disableSyncMessage"),
      confirmText: t("calendar.confirmDisable"),
    });

    if (!shouldDisable) return;

    // Step 2: Ask about existing events
    const shouldDeleteEvents = await confirm({
      type: "danger",
      title: t("calendar.deleteEventsTitle"),
      message: t("calendar.deleteEventsMessage"),
      confirmText: t("calendar.deleteEvents"),
      cancelText: t("calendar.keepEvents"),
    });

    if (shouldDeleteEvents) {
      // Delete events then disable
      setIsSyncing(true);
      try {
        await calendarSyncService.removeAllEvents();
        setSyncedCount(0);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        logger.info("Calendar sync disabled, events deleted");
      } catch (error) {
        logger.error("Failed to remove calendar events during disable", error);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showError({
          title: t("calendar.error"),
          message: t("calendar.deleteError"),
        });
      } finally {
        // Always disable sync even if deletion partially failed
        setIsEnabled(false);
        if (userId) {
          await calendarSyncService.saveUserSettings(userId, { enabled: false });
        }
        setIsSyncing(false);
      }
    } else {
      // Keep events, just disable sync
      setIsEnabled(false);
      if (userId) {
        await calendarSyncService.saveUserSettings(userId, { enabled: false });
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      logger.info("Calendar sync disabled, events kept");
    }
  }, [user?.id, setIsEnabled, setIsSyncing, setSyncedCount, confirm, showError, t]);

  /**
   * Manual sync trigger
   */
  const syncNow = useCallback(async (): Promise<void> => {
    if (!isEnabled || isSyncing) return;

    const lessons = isInstructor ? instructorLessons : studentLessons;
    if (!lessons?.length) return;

    try {
      setIsSyncing(true);

      let count: number;
      if (isInstructor) {
        count = await calendarSyncService.syncInstructorAppointments(instructorLessons || []);
      } else {
        count = await calendarSyncService.syncStudentLessons(studentLessons || []);
      }

      const newLastSync = new Date().toISOString();
      setSyncedCount(count);
      setLastSync(newLastSync);

      // Persist lastSync timestamp
      if (user?.id) {
        await calendarSyncService.saveUserSettings(user.id, { lastSync: newLastSync });
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      logger.info("Manual calendar sync completed", { context: { count } });
    } catch (error) {
      logger.error("Manual sync failed", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSyncing(false);
    }
  }, [
    isEnabled,
    isSyncing,
    isInstructor,
    studentLessons,
    instructorLessons,
    user?.id,
    setIsSyncing,
    setSyncedCount,
    setLastSync,
  ]);

  // Auto-sync when lessons change and sync is enabled
  // Note: isSyncing is checked via ref to avoid re-triggering this effect
  // when a manual sync or enableSync completes (isSyncing: true → false)
  useEffect(() => {
    if (!isEnabled) return;

    const lessons = isInstructor ? instructorLessons : studentLessons;
    if (!lessons?.length) return;

    const userId = user?.id;

    // Debounce auto-sync
    const timer = setTimeout(async () => {
      // Check ref at execution time to avoid concurrent syncs
      if (isSyncingRef.current) return;

      try {
        let count: number;
        if (isInstructor) {
          count = await calendarSyncService.syncInstructorAppointments(instructorLessons || []);
        } else {
          count = await calendarSyncService.syncStudentLessons(studentLessons || []);
        }

        const newLastSync = new Date().toISOString();
        setSyncedCount(count);
        setLastSync(newLastSync);

        // Persist lastSync timestamp
        if (userId) {
          await calendarSyncService.saveUserSettings(userId, { lastSync: newLastSync });
        }
      } catch (error) {
        logger.error("Auto-sync failed", error);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [
    isEnabled,
    isInstructor,
    studentLessons,
    instructorLessons,
    user?.id,
    setSyncedCount,
    setLastSync,
  ]);

  // Combined modal component for consumers to render
  const CalendarSyncModals: React.FC = useCallback(
    () =>
      React.createElement(
        React.Fragment,
        null,
        React.createElement(ConfirmationModalComponent, null),
        React.createElement(FeedbackModalComponent, null)
      ),
    [ConfirmationModalComponent, FeedbackModalComponent]
  );

  return {
    isEnabled,
    isSyncing,
    lastSync,
    syncedCount,
    enableSync,
    disableSync,
    syncNow,
    hasPermissions,
    CalendarSyncModals,
  };
}

export default useCalendarSync;
