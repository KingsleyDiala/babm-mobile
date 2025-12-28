/**
 * Availability Preferences Service
 * Stores user preferences for availability, including recent time selections
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

const RECENT_TIMES_KEY = "@availability_recent_times";
const MAX_RECENT = 3;

export interface RecentTimeRange {
  from: string;
  till: string;
  usedAt: string;
}

/**
 * Get recently used time ranges
 */
export async function getRecentTimes(): Promise<RecentTimeRange[]> {
  try {
    const data = await AsyncStorage.getItem(RECENT_TIMES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

/**
 * Save a time range to recent history
 */
export async function saveTimeRange(from: string, till: string): Promise<void> {
  try {
    const recent = await getRecentTimes();

    // Remove duplicate if exists
    const filtered = recent.filter((r) => !(r.from === from && r.till === till));

    // Add new at beginning
    const updated = [{ from, till, usedAt: new Date().toISOString() }, ...filtered].slice(
      0,
      MAX_RECENT
    );

    await AsyncStorage.setItem(RECENT_TIMES_KEY, JSON.stringify(updated));
  } catch {
    // Silently fail - not critical
  }
}

/**
 * Clear recent time history
 */
export async function clearRecentTimes(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECENT_TIMES_KEY);
  } catch {
    // Silently fail
  }
}

export const AvailabilityPreferences = {
  getRecentTimes,
  saveTimeRange,
  clearRecentTimes,
};

export default AvailabilityPreferences;
