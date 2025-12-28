/**
 * Date Helper Utilities
 * Common date formatting and calculation functions
 */

import { differenceInHours, differenceInMinutes, parseISO } from "date-fns";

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
