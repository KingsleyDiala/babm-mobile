/**
 * Date Helper Utilities
 * Common date formatting and calculation functions
 */

import { differenceInHours, differenceInMinutes, parseISO, isWithinInterval } from "date-fns";

type TranslationFn = (key: string, options?: Record<string, string | number>) => string;

/**
 * Format time remaining until expiry in a human-readable format
 * @param expiresAt - ISO date string of expiry time
 * @param t - Translation function
 * @returns Localized string like "2 hours remaining", "30 minutes remaining", etc.
 */
export function formatTimeRemaining(expiresAt: string, t: TranslationFn): string {
  const now = new Date();
  const expires = parseISO(expiresAt);
  const hoursRemaining = differenceInHours(expires, now);
  const minutesRemaining = differenceInMinutes(expires, now);

  if (minutesRemaining <= 0) {
    return t("student.offers.expired");
  }

  if (hoursRemaining < 1) {
    return t("student.offers.minutesRemaining", { count: minutesRemaining });
  }

  if (hoursRemaining < 24) {
    return t("student.offers.hoursRemaining", { count: hoursRemaining });
  }

  const daysRemaining = Math.floor(hoursRemaining / 24);
  return t("student.offers.daysRemaining", { count: daysRemaining });
}

/**
 * Check if an expiry time is within the urgent threshold (default 2 hours)
 * @param expiresAt - ISO date string of expiry time
 * @param thresholdHours - Hours threshold for urgent status (default: 2)
 * @returns true if expiring within threshold
 */
export function isExpiringSoon(expiresAt: string, thresholdHours = 2): boolean {
  return differenceInHours(parseISO(expiresAt), new Date()) < thresholdHours;
}

/**
 * Check if a lesson/appointment is currently ongoing
 * @param start - ISO date string of lesson start time
 * @param end - ISO date string of lesson end time
 * @returns true if current time is within the lesson's start and end time
 */
export function isLessonOngoing(start: string, end: string): boolean {
  const now = new Date();
  const startDate = parseISO(start);
  const endDate = parseISO(end);

  return isWithinInterval(now, { start: startDate, end: endDate });
}

/**
 * Check if a lesson/appointment is currently ongoing (with Date objects)
 * @param start - Start date of lesson
 * @param end - End date of lesson
 * @returns true if current time is within the lesson's start and end time
 */
export function isLessonOngoingDates(start: Date, end: Date): boolean {
  const now = new Date();
  return isWithinInterval(now, { start, end });
}
