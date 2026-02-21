/**
 * Calendar Sync State Atoms
 * Jotai atoms for calendar sync settings and state
 *
 * Note: These atoms store user-agnostic runtime state.
 * User-specific settings are managed via calendarSyncService with userId-based storage keys.
 */

import { atom } from "jotai";

/**
 * Whether calendar sync is enabled for the current user
 * Loaded from user-specific storage on login
 */
export const calendarSyncEnabledAtom = atom<boolean>(false);

/**
 * Whether user has been prompted for calendar permissions
 * This is device-level, not user-specific
 */
export const calendarPermissionPromptedAtom = atom<boolean>(false);

/**
 * Last sync timestamp (ISO string)
 * Loaded from user-specific storage on login
 */
export const lastCalendarSyncAtom = atom<string | null>(null);

/**
 * Sync in progress flag (not persisted)
 */
export const calendarSyncingAtom = atom<boolean>(false);

/**
 * Number of synced events (not persisted)
 */
export const syncedEventsCountAtom = atom<number>(0);
