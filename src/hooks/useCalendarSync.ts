/**
 * useCalendarSync Hook
 * Manages calendar sync state and operations
 * Settings are persisted per-user so they survive logout/re-login
 */

import { useCallback, useEffect, useRef } from "react";
import { Alert, Linking } from "react-native";
import { useAtom, useSetAtom } from "jotai";
import * as Haptics from "expo-haptics";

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

  // Atoms
  const [isEnabled, setIsEnabled] = useAtom(calendarSyncEnabledAtom);
  const setPermissionPrompted = useSetAtom(calendarPermissionPromptedAtom);
  const [lastSync, setLastSync] = useAtom(lastCalendarSyncAtom);
  const [isSyncing, setIsSyncing] = useAtom(calendarSyncingAtom);
  const [syncedCount, setSyncedCount] = useAtom(syncedEventsCountAtom);

  // Track if user settings have been loaded
  const settingsLoadedRef = useRef(false);
  const previousUserIdRef = useRef<string | null>(null);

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
        Alert.alert(t("calendar.permissionDenied"), t("calendar.permissionDeniedMessage"), [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("calendar.openSettings"),
            onPress: () => Linking.openSettings(),
          },
        ]);
        return false;
      }

      // Create calendar
      const calendarId = await calendarSyncService.getOrCreateCalendar();
      if (!calendarId) {
        Alert.alert(t("calendar.error"), t("calendar.createCalendarError"));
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
        setLastSync(newLastSync);
      }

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
      Alert.alert(t("calendar.error"), t("calendar.enableError"));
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
    t,
  ]);

  /**
   * Disable sync with user choice dialog
   */
  const disableSync = useCallback(async (): Promise<void> => {
    const userId = user?.id;

    Alert.alert(t("calendar.disableSync"), t("calendar.disableSyncMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("calendar.keepEvents"),
        onPress: async () => {
          setIsEnabled(false);
          // Persist disabled state
          if (userId) {
            await calendarSyncService.saveUserSettings(userId, { enabled: false });
          }
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          logger.info("Calendar sync disabled, events kept");
        },
      },
      {
        text: t("calendar.deleteEvents"),
        style: "destructive",
        onPress: async () => {
          setIsSyncing(true);
          await calendarSyncService.removeAllEvents();
          setIsEnabled(false);
          setSyncedCount(0);
          // Persist disabled state
          if (userId) {
            await calendarSyncService.saveUserSettings(userId, { enabled: false });
          }
          setIsSyncing(false);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          logger.info("Calendar sync disabled, events deleted");
        },
      },
    ]);
  }, [user?.id, setIsEnabled, setIsSyncing, setSyncedCount, t]);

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
  useEffect(() => {
    if (!isEnabled || isSyncing) return;

    const lessons = isInstructor ? instructorLessons : studentLessons;
    if (!lessons?.length) return;

    const userId = user?.id;

    // Debounce auto-sync
    const timer = setTimeout(async () => {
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
    isSyncing,
    user?.id,
    setSyncedCount,
    setLastSync,
  ]);

  return {
    isEnabled,
    isSyncing,
    lastSync,
    syncedCount,
    enableSync,
    disableSync,
    syncNow,
    hasPermissions,
  };
}

export default useCalendarSync;
