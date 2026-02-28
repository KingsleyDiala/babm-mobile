/**
 * Calendar Sync Service
 * Manages syncing lessons to device calendar with change detection
 */

import * as Calendar from "expo-calendar";
import * as Localization from "expo-localization";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { logger } from "@/utils/logger";
import { t } from "@/i18n";
import type { StudentLesson } from "@/types/booking";
import type { InstructorAppointment } from "@/api/instructor.api";
import type { AvailabilityOverride, BlockReason } from "@/types/availability-override";

// Storage key prefixes (user-specific keys are generated dynamically)
const CALENDAR_ID_KEY = "ba-fahrschule-calendar-id";
const SYNCED_EVENTS_KEY_PREFIX = "ba-fahrschule-synced-events";
const CALENDAR_SYNC_ENABLED_KEY_PREFIX = "calendar-sync-enabled";
const LAST_CALENDAR_SYNC_KEY_PREFIX = "last-calendar-sync";

// Batch size for parallel calendar operations
const SYNC_BATCH_SIZE = 10;

/**
 * User-specific settings stored in AsyncStorage
 */
interface UserCalendarSettings {
  enabled: boolean;
  lastSync: string | null;
}

// Calendar metadata
const CALENDAR_NAME = "BA Fahrschule";
const CALENDAR_COLOR = "#003D82"; // Brand color

/**
 * Synced event record for change detection
 */
interface SyncedEvent {
  lessonId: string;
  eventId: string;
  hash: string;
}

/**
 * Unified lesson data for calendar sync
 */
interface LessonData {
  id: string;
  type: string;
  start: string;
  end: string;
  status: string;
  instructor?: {
    first_name: string;
    last_name: string;
  } | null;
  student?: {
    first_name: string;
    last_name: string;
  } | null;
  pickup_location?: string | null;
  notes?: string | null;
  vehicle?: {
    name?: string;
    license_plate?: string | null;
  } | null;
  class?: {
    name: string;
  } | null;
}

/**
 * Get device timezone with fallback to Europe/Berlin
 */
function getDeviceTimezone(): string {
  try {
    const calendars = Localization.getCalendars();
    const tz = calendars[0]?.timeZone;
    if (tz) return tz;
  } catch {
    // Fallback below
  }
  return "Europe/Berlin";
}

/**
 * Calendar Sync Service
 */
class CalendarSyncService {
  private calendarId: string | null = null;
  private syncedEvents: Map<string, SyncedEvent> = new Map();
  private isInitialized = false;
  private currentUserId: string | null = null;

  /**
   * Get user-specific storage keys
   */
  private getStorageKeys(userId: string) {
    return {
      syncedEvents: `${SYNCED_EVENTS_KEY_PREFIX}-${userId}`,
      enabled: `${CALENDAR_SYNC_ENABLED_KEY_PREFIX}-${userId}`,
      lastSync: `${LAST_CALENDAR_SYNC_KEY_PREFIX}-${userId}`,
    };
  }

  /**
   * Set the current user ID for user-specific storage
   * Call this when user logs in
   */
  setCurrentUser(userId: string | null): void {
    if (this.currentUserId !== userId) {
      // User changed, reset in-memory state
      this.syncedEvents.clear();
      this.isInitialized = false;
      this.currentUserId = userId;
      logger.info("Calendar sync user changed", { context: { userId } });
    }
  }

  /**
   * Get the current user ID
   */
  getCurrentUserId(): string | null {
    return this.currentUserId;
  }

  /**
   * Load user-specific settings from storage
   */
  async loadUserSettings(userId: string): Promise<UserCalendarSettings> {
    try {
      const keys = this.getStorageKeys(userId);
      const results = await AsyncStorage.multiGet([keys.enabled, keys.lastSync]);

      const enabledValue = results[0]?.[1];
      const lastSyncValue = results[1]?.[1];

      return {
        enabled: enabledValue === "true",
        lastSync: lastSyncValue || null,
      };
    } catch (error) {
      logger.error("Failed to load user calendar settings", error);
      return { enabled: false, lastSync: null };
    }
  }

  /**
   * Save user-specific settings to storage
   */
  async saveUserSettings(userId: string, settings: Partial<UserCalendarSettings>): Promise<void> {
    try {
      const keys = this.getStorageKeys(userId);
      const updates: [string, string][] = [];

      if (settings.enabled !== undefined) {
        updates.push([keys.enabled, String(settings.enabled)]);
      }
      if (settings.lastSync !== undefined) {
        updates.push([keys.lastSync, settings.lastSync || ""]);
      }

      if (updates.length > 0) {
        await AsyncStorage.multiSet(updates);
      }
    } catch (error) {
      logger.error("Failed to save user calendar settings", error);
    }
  }

  /**
   * Request calendar permissions
   */
  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      logger.info("Calendar permissions requested", { context: { status } });
      return status === "granted";
    } catch (error) {
      logger.error("Failed to request calendar permissions", error);
      return false;
    }
  }

  /**
   * Check if calendar permissions are granted
   */
  async hasPermissions(): Promise<boolean> {
    try {
      const { status } = await Calendar.getCalendarPermissionsAsync();
      return status === "granted";
    } catch {
      return false;
    }
  }

  /**
   * Get or create the dedicated app calendar
   */
  async getOrCreateCalendar(): Promise<string | null> {
    try {
      // Check cached ID first
      const cachedId = await AsyncStorage.getItem(CALENDAR_ID_KEY);
      if (cachedId) {
        // Verify calendar still exists
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        if (calendars.find((c) => c.id === cachedId)) {
          this.calendarId = cachedId;
          logger.info("Using existing BA Fahrschule calendar", {
            context: { calendarId: cachedId },
          });
          return cachedId;
        }
      }

      // Create new calendar
      const defaultCalendarSource = await this.getDefaultCalendarSource();

      if (!defaultCalendarSource) {
        logger.error("No calendar source available");
        return null;
      }

      let newCalendarId: string;
      try {
        newCalendarId = await Calendar.createCalendarAsync({
          title: CALENDAR_NAME,
          color: CALENDAR_COLOR,
          entityType: Calendar.EntityTypes.EVENT,
          sourceId: defaultCalendarSource.id,
          source: defaultCalendarSource,
          name: CALENDAR_NAME,
          ownerAccount: "personal",
          accessLevel: Calendar.CalendarAccessLevel.OWNER,
        });
      } catch (createError) {
        // Source may not allow adding calendars — try with a default calendar instead
        // On iOS simulator this is common when no iCloud/local account is configured
        if (Platform.OS === "ios") {
          logger.warn("Calendar creation failed with preferred source, trying default calendar", {
            context: { error: String(createError) },
          });
          const defaultCal = await Calendar.getDefaultCalendarAsync();
          if (defaultCal) {
            // Use the default calendar directly instead of creating a new one
            await AsyncStorage.setItem(CALENDAR_ID_KEY, defaultCal.id);
            this.calendarId = defaultCal.id;
            logger.info("Using default iOS calendar as fallback", {
              context: { calendarId: defaultCal.id },
            });
            return defaultCal.id;
          }
        }
        throw createError;
      }

      await AsyncStorage.setItem(CALENDAR_ID_KEY, newCalendarId);
      this.calendarId = newCalendarId;

      logger.info("Created BA Fahrschule calendar", { context: { calendarId: newCalendarId } });
      return newCalendarId;
    } catch (error) {
      logger.error("Failed to get/create calendar", error);
      return null;
    }
  }

  /**
   * Get default calendar source based on platform
   */
  private async getDefaultCalendarSource(): Promise<Calendar.Source | null> {
    try {
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);

      if (Platform.OS === "ios") {
        // Find a writable calendar source — prefer iCloud (CALDAV), then local
        // Filter for calendars that allow modifications (not subscribed/birthday calendars)
        const writableCalendars = calendars.filter((c) => c.allowsModifications !== false);

        // Prefer iCloud source (CALDAV) for cross-device sync
        const iCloudCalendar = writableCalendars.find(
          (c) => c.source.type === Calendar.SourceType.CALDAV
        );
        if (iCloudCalendar) return iCloudCalendar.source;

        // Fall back to local source
        const localCalendar = writableCalendars.find(
          (c) => c.source.type === Calendar.SourceType.LOCAL
        );
        if (localCalendar) return localCalendar.source;

        // Last resort: any writable calendar's source
        const fallback = writableCalendars[0];
        if (fallback) return fallback.source;

        return null;
      } else {
        // Android: use local account
        const localCalendar = calendars.find(
          (c) => c.accessLevel === Calendar.CalendarAccessLevel.OWNER
        );
        if (localCalendar) {
          return localCalendar.source;
        }
        // Fallback to creating a local source
        return {
          isLocalAccount: true,
          name: CALENDAR_NAME,
          type: Calendar.SourceType.LOCAL,
        } as Calendar.Source;
      }
    } catch (error) {
      logger.error("Failed to get calendar source", error);
      return null;
    }
  }

  /**
   * Generate hash for change detection
   */
  private generateHash(lesson: LessonData): string {
    const data = `${lesson.start}|${lesson.end}|${lesson.type}|${lesson.status}|${lesson.pickup_location || ""}|${lesson.notes || ""}`;
    // Simple hash function
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return hash.toString(16);
  }

  /**
   * Get localized lesson type label using i18n
   */
  private getLessonTypeLabel(type: string): string {
    const key = `lessonTypes.${type}`;
    const translated = t(key);
    // If no translation found, i18n-js returns the key itself
    return translated === key ? type : translated;
  }

  /**
   * Get localized block reason label using i18n
   */
  private getBlockReasonLabel(reason: BlockReason): string {
    const key = `instructor.availability.reasons.${reason}`;
    const translated = t(key);
    return translated === key
      ? t("calendar.eventTitle.blockedGeneric").replace("🚫 ", "")
      : translated;
  }

  /**
   * Convert lesson to calendar event
   */
  private lessonToEvent(lesson: LessonData, isInstructor: boolean): Partial<Calendar.Event> {
    const typeLabel = this.getLessonTypeLabel(lesson.type);

    // Build title based on user type using i18n
    let title: string;
    if (isInstructor && lesson.student) {
      title = t("calendar.eventTitle.instructorLesson", {
        type: typeLabel,
        studentName: `${lesson.student.first_name} ${lesson.student.last_name}`,
      });
    } else if (!isInstructor && lesson.instructor) {
      title = t("calendar.eventTitle.studentLesson", {
        type: typeLabel,
        instructorName: `${lesson.instructor.first_name} ${lesson.instructor.last_name}`,
      });
    } else {
      title = typeLabel;
    }

    // Build notes with details using i18n
    const notesParts: string[] = [];
    if (lesson.class?.name) {
      notesParts.push(t("calendar.eventNotes.class", { name: lesson.class.name }));
    }
    if (lesson.vehicle) {
      const vehicleInfo = [lesson.vehicle.name, lesson.vehicle.license_plate]
        .filter(Boolean)
        .join(" - ");
      if (vehicleInfo) {
        notesParts.push(t("calendar.eventNotes.vehicle", { info: vehicleInfo }));
      }
    }
    if (lesson.notes) {
      notesParts.push(`\n${lesson.notes}`);
    }

    return {
      title,
      startDate: new Date(lesson.start),
      endDate: new Date(lesson.end),
      location: lesson.pickup_location || undefined,
      notes: notesParts.join("\n") || undefined,
      timeZone: getDeviceTimezone(),
      alarms: [{ relativeOffset: -60 }], // 1 hour reminder
    };
  }

  /**
   * Convert StudentLesson to unified format
   */
  private studentLessonToData(lesson: StudentLesson): LessonData {
    return {
      id: lesson.id,
      type: lesson.type,
      start: lesson.start,
      end: lesson.end,
      status: lesson.status,
      instructor: lesson.instructor
        ? { first_name: lesson.instructor.first_name, last_name: lesson.instructor.last_name }
        : null,
      pickup_location: lesson.pickup_location,
      notes: lesson.notes,
      vehicle: lesson.vehicle
        ? { name: lesson.vehicle.name, license_plate: lesson.vehicle.license_plate }
        : null,
      class: lesson.class,
    };
  }

  /**
   * Convert InstructorAppointment to unified format
   */
  private instructorAppointmentToData(appointment: InstructorAppointment): LessonData {
    return {
      id: appointment.id,
      type: appointment.type,
      start: appointment.start,
      end: appointment.end,
      status: appointment.status,
      student: appointment.student
        ? { first_name: appointment.student.first_name, last_name: appointment.student.last_name }
        : null,
      pickup_location: appointment.pickup_location,
      notes: appointment.notes || appointment.instructor_notes,
      vehicle: appointment.vehicle
        ? { name: appointment.vehicle.name, license_plate: appointment.vehicle.license_plate }
        : null,
      class: appointment.class,
    };
  }

  /**
   * Sync a single lesson to calendar (no save — caller batches saves)
   */
  private async syncLessonInternal(lesson: LessonData, isInstructor: boolean): Promise<boolean> {
    try {
      // Only sync planned/future lessons
      if (lesson.status === "CANCELLED" || lesson.status === "NO_SHOW") {
        // Remove if was previously synced
        const existing = this.syncedEvents.get(lesson.id);
        if (existing) {
          try {
            await Calendar.deleteEventAsync(existing.eventId);
          } catch {
            // Event may already be deleted
          }
          this.syncedEvents.delete(lesson.id);
        }
        return true;
      }

      if (!this.calendarId) {
        this.calendarId = await this.getOrCreateCalendar();
        if (!this.calendarId) return false;
      }

      const hash = this.generateHash(lesson);
      const existing = this.syncedEvents.get(lesson.id);

      // Skip if unchanged
      if (existing && existing.hash === hash) {
        return true;
      }

      const eventData = this.lessonToEvent(lesson, isInstructor);

      if (existing) {
        // Update existing event
        await Calendar.updateEventAsync(existing.eventId, eventData);
        this.syncedEvents.set(lesson.id, { ...existing, hash });
      } else {
        // Create new event
        const eventId = await Calendar.createEventAsync(this.calendarId, eventData);
        this.syncedEvents.set(lesson.id, { lessonId: lesson.id, eventId, hash });
      }

      return true;
    } catch (error) {
      logger.error("Failed to sync lesson", error, { context: { lessonId: lesson.id } });
      return false;
    }
  }

  /**
   * Remove orphaned events whose IDs are no longer in the current data set.
   * Only removes lesson events (not override- prefixed ones).
   */
  private async removeOrphanedLessonEvents(currentLessonIds: Set<string>): Promise<number> {
    let removed = 0;
    const orphanedKeys: string[] = [];

    for (const [key] of this.syncedEvents) {
      // Skip override events — they have their own lifecycle
      if (key.startsWith("override-")) continue;
      if (!currentLessonIds.has(key)) {
        orphanedKeys.push(key);
      }
    }

    for (const key of orphanedKeys) {
      const event = this.syncedEvents.get(key);
      if (event) {
        try {
          await Calendar.deleteEventAsync(event.eventId);
        } catch {
          // Event may already be deleted by user
        }
        this.syncedEvents.delete(key);
        removed++;
      }
    }

    if (removed > 0) {
      logger.info(`Removed ${removed} orphaned calendar events`);
    }
    return removed;
  }

  /**
   * Process lessons in batches for better performance
   */
  private async syncLessonsBatched(lessons: LessonData[], isInstructor: boolean): Promise<number> {
    await this.loadSyncedEvents();

    let synced = 0;

    // Process in batches
    for (let i = 0; i < lessons.length; i += SYNC_BATCH_SIZE) {
      const batch = lessons.slice(i, i + SYNC_BATCH_SIZE);
      const results = await Promise.all(
        batch.map((lesson) => this.syncLessonInternal(lesson, isInstructor))
      );
      synced += results.filter(Boolean).length;
    }

    // Remove orphaned events (lessons deleted from backend)
    const currentLessonIds = new Set(lessons.map((l) => l.id));
    await this.removeOrphanedLessonEvents(currentLessonIds);

    // Save once after all operations
    await this.saveSyncedEvents();

    return synced;
  }

  /**
   * Sync multiple student lessons
   */
  async syncStudentLessons(lessons: StudentLesson[]): Promise<number> {
    const lessonData = lessons.map((l) => this.studentLessonToData(l));
    const synced = await this.syncLessonsBatched(lessonData, false);
    logger.info(`Synced ${synced}/${lessons.length} student lessons to calendar`);
    return synced;
  }

  /**
   * Sync multiple instructor appointments
   */
  async syncInstructorAppointments(appointments: InstructorAppointment[]): Promise<number> {
    const lessonData = appointments.map((a) => this.instructorAppointmentToData(a));
    const synced = await this.syncLessonsBatched(lessonData, true);
    logger.info(`Synced ${synced}/${appointments.length} instructor appointments to calendar`);
    return synced;
  }

  /**
   * Generate hash for blocked day change detection
   */
  private generateBlockedDayHash(override: AvailabilityOverride): string {
    const data = `${override.date}|${override.type}|${override.block_reason || ""}|${override.reason || ""}|${override.from_time || ""}|${override.till_time || ""}`;
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return hash.toString(16);
  }

  /**
   * Convert availability override to calendar event
   */
  private overrideToEvent(override: AvailabilityOverride): Partial<Calendar.Event> {
    const date = new Date(override.date);
    const timeZone = getDeviceTimezone();

    if (override.type === "BLOCK") {
      // All-day event for blocked days
      let title: string;
      if (override.block_reason) {
        title = t("calendar.eventTitle.blocked", {
          reason: this.getBlockReasonLabel(override.block_reason),
        });
      } else {
        title = t("calendar.eventTitle.blockedGeneric");
      }

      return {
        title,
        startDate: date,
        endDate: date,
        allDay: true,
        notes: override.reason || undefined,
        timeZone,
      };
    } else {
      // Time-range event for additions
      const fromTimeParts = (override.from_time || "09:00").split(":");
      const tillTimeParts = (override.till_time || "17:00").split(":");
      const fromHour = parseInt(fromTimeParts[0] || "9", 10);
      const fromMin = parseInt(fromTimeParts[1] || "0", 10);
      const tillHour = parseInt(tillTimeParts[0] || "17", 10);
      const tillMin = parseInt(tillTimeParts[1] || "0", 10);

      const startDate = new Date(date);
      startDate.setHours(fromHour, fromMin, 0, 0);

      const endDate = new Date(date);
      endDate.setHours(tillHour, tillMin, 0, 0);

      return {
        title: t("calendar.eventTitle.addition"),
        startDate,
        endDate,
        notes: override.reason || undefined,
        timeZone,
      };
    }
  }

  /**
   * Sync a single availability override to calendar
   */
  async syncAvailabilityOverride(override: AvailabilityOverride): Promise<boolean> {
    try {
      // Skip deleted overrides
      if (override.deleted_at) {
        await this.removeEvent(`override-${override.id}`);
        return true;
      }

      if (!this.calendarId) {
        this.calendarId = await this.getOrCreateCalendar();
        if (!this.calendarId) return false;
      }

      await this.loadSyncedEvents();
      const eventKey = `override-${override.id}`;
      const hash = this.generateBlockedDayHash(override);
      const existing = this.syncedEvents.get(eventKey);

      // Skip if unchanged
      if (existing && existing.hash === hash) {
        return true;
      }

      const eventData = this.overrideToEvent(override);

      if (existing) {
        // Update existing event
        await Calendar.updateEventAsync(existing.eventId, eventData);
        this.syncedEvents.set(eventKey, { ...existing, hash });
        logger.info("Updated calendar event for override", {
          context: { overrideId: override.id },
        });
      } else {
        // Create new event
        const eventId = await Calendar.createEventAsync(this.calendarId, eventData);
        this.syncedEvents.set(eventKey, { lessonId: eventKey, eventId, hash });
        logger.info("Created calendar event for override", {
          context: { overrideId: override.id },
        });
      }

      await this.saveSyncedEvents();
      return true;
    } catch (error) {
      logger.error("Failed to sync availability override", error, {
        context: { overrideId: override.id },
      });
      return false;
    }
  }

  /**
   * Sync multiple availability overrides
   */
  async syncAvailabilityOverrides(overrides: AvailabilityOverride[]): Promise<number> {
    let synced = 0;
    for (const override of overrides) {
      if (await this.syncAvailabilityOverride(override)) {
        synced++;
      }
    }
    logger.info(`Synced ${synced}/${overrides.length} availability overrides to calendar`);
    return synced;
  }

  /**
   * Remove an availability override from calendar
   */
  async removeAvailabilityOverride(overrideId: string): Promise<boolean> {
    return this.removeEvent(`override-${overrideId}`);
  }

  /**
   * Remove a single event from calendar
   */
  async removeEvent(lessonId: string): Promise<boolean> {
    try {
      await this.loadSyncedEvents();
      const existing = this.syncedEvents.get(lessonId);
      if (!existing) return true;

      try {
        await Calendar.deleteEventAsync(existing.eventId);
      } catch {
        // Event may already be deleted
      }

      this.syncedEvents.delete(lessonId);
      await this.saveSyncedEvents();
      logger.info("Removed calendar event", { context: { lessonId } });
      return true;
    } catch (error) {
      logger.error("Failed to remove event", error, { context: { lessonId } });
      return false;
    }
  }

  /**
   * Remove all synced events (when disabling sync)
   * Returns true if all events were removed, false if some failed
   */
  async removeAllEvents(): Promise<boolean> {
    try {
      await this.loadSyncedEvents();

      let failures = 0;
      for (const [, event] of this.syncedEvents) {
        try {
          await Calendar.deleteEventAsync(event.eventId);
        } catch {
          // Event may already be deleted
          failures++;
        }
      }

      this.syncedEvents.clear();
      await this.saveSyncedEvents();

      if (failures > 0) {
        logger.warn(`Removed synced events with ${failures} already-deleted entries`);
      } else {
        logger.info("Removed all synced calendar events");
      }
      return true;
    } catch (error) {
      logger.error("Failed to remove all events", error);
      return false;
    }
  }

  /**
   * Delete the entire app calendar
   */
  async deleteCalendar(): Promise<boolean> {
    try {
      if (!this.calendarId) {
        this.calendarId = await AsyncStorage.getItem(CALENDAR_ID_KEY);
      }

      if (this.calendarId) {
        try {
          await Calendar.deleteCalendarAsync(this.calendarId);
        } catch {
          // Calendar may already be deleted
        }
        await AsyncStorage.removeItem(CALENDAR_ID_KEY);
        this.calendarId = null;
      }

      this.syncedEvents.clear();
      await this.saveSyncedEvents();

      logger.info("Deleted BA Fahrschule calendar");
      return true;
    } catch (error) {
      logger.error("Failed to delete calendar", error);
      return false;
    }
  }

  /**
   * Clear in-memory state on logout
   * User-specific settings are preserved in storage so they persist across re-logins
   * Calendar events are NOT deleted - they remain in the calendar
   */
  clearStateOnLogout(): void {
    // Only reset in-memory state, NOT persisted storage
    // User's calendar events and preferences are preserved
    this.syncedEvents.clear();
    this.isInitialized = false;
    this.currentUserId = null;
    logger.info("Calendar sync in-memory state cleared for logout");
  }

  /**
   * Load synced events from storage (user-specific)
   */
  private async loadSyncedEvents(): Promise<void> {
    if (this.isInitialized) return;

    try {
      const storageKey = this.currentUserId
        ? this.getStorageKeys(this.currentUserId).syncedEvents
        : `${SYNCED_EVENTS_KEY_PREFIX}-anonymous`;

      const data = await AsyncStorage.getItem(storageKey);
      if (data) {
        const events: SyncedEvent[] = JSON.parse(data);
        this.syncedEvents = new Map(events.map((e) => [e.lessonId, e]));
      }
      this.isInitialized = true;
    } catch {
      this.syncedEvents = new Map();
      this.isInitialized = true;
    }
  }

  /**
   * Save synced events to storage (user-specific)
   */
  private async saveSyncedEvents(): Promise<void> {
    const storageKey = this.currentUserId
      ? this.getStorageKeys(this.currentUserId).syncedEvents
      : `${SYNCED_EVENTS_KEY_PREFIX}-anonymous`;

    const data = Array.from(this.syncedEvents.values());
    await AsyncStorage.setItem(storageKey, JSON.stringify(data));
  }

  /**
   * Get sync statistics
   */
  async getSyncStats(): Promise<{ count: number }> {
    await this.loadSyncedEvents();
    return {
      count: this.syncedEvents.size,
    };
  }

  /**
   * Reset the service state (for testing/debugging)
   */
  reset(): void {
    this.calendarId = null;
    this.syncedEvents.clear();
    this.isInitialized = false;
    this.currentUserId = null;
  }
}

export const calendarSyncService = new CalendarSyncService();
