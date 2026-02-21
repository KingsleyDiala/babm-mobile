/**
 * useAvailableSlots Hook
 * Fetches and manages available time slots for an instructor
 */

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { addDays, format, startOfDay } from "date-fns";

import { bookingApi } from "@/api/booking.api";
import {
  bookingQueryKeys,
  type GetAvailableSlotsResponse,
  type BlockReason,
  type LessonTypeRestriction,
  type AvailableDay,
} from "@/types/booking";

// ============================================================
// Types
// ============================================================

export interface UseAvailableSlotsOptions {
  /** Instructor ID to fetch slots for */
  instructorId: string;
  /** Number of days to fetch (default: 14) */
  days?: number;
  /** Start date (default: today) */
  startDate?: Date;
  /** Whether to enable the query */
  enabled?: boolean;
}

/** Booking settings extracted from the response */
export interface BookingSettings {
  slotDurationMins: number;
  bookingWindowDays: number;
  minNoticeHours: number;
  autoApprove: boolean;
  requestExpiryHours: number;
}

/** Block reason information */
export interface BlockReasonInfo {
  reason?: BlockReason;
  text?: string;
}

export interface UseAvailableSlotsReturn {
  /** Available slots data grouped by day */
  data: GetAvailableSlotsResponse | undefined;
  /** Whether the query is loading */
  isLoading: boolean;
  /** Whether the query is fetching */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => Promise<void>;
  /** Settings from the response */
  settings: BookingSettings | null;
  /** All days with their slots */
  days: AvailableDay[];
  /** Get available count for a specific date */
  getAvailableCountForDate: (date: string) => number;
  /** Check if a date is blocked */
  isDateBlocked: (date: string) => boolean;
  /** Get block reason for a blocked date */
  getBlockReason: (date: string) => BlockReasonInfo | null;
  /** Get lesson type restriction for a date (if any) */
  getLessonTypeRestriction: (date: string) => LessonTypeRestriction | null;
  /** Check if a lesson type is allowed on a specific date */
  isLessonTypeAllowed: (date: string, lessonType: string) => boolean;
}

// ============================================================
// Constants
// ============================================================

/** Stale time for the query (2 minutes) */
const STALE_TIME = 1000 * 60 * 2;

/** Cache time for the query (5 minutes) */
const GC_TIME = 1000 * 60 * 5;

// ============================================================
// Hook
// ============================================================

/**
 * Hook to fetch available time slots for an instructor
 * Used in the booking wizard datetime selection step
 *
 * @example
 * ```tsx
 * const { days, isDateBlocked, getAvailableCountForDate } = useAvailableSlots({
 *   instructorId: 'instructor-123',
 *   days: 14,
 * });
 * ```
 */
export function useAvailableSlots({
  instructorId,
  days = 14,
  startDate = new Date(),
  enabled = true,
}: UseAvailableSlotsOptions): UseAvailableSlotsReturn {
  // Calculate date range - memoized to prevent query key changes
  const { start, end } = useMemo(() => {
    const startDay = startOfDay(startDate);
    return {
      start: format(startDay, "yyyy-MM-dd"),
      end: format(addDays(startDay, days - 1), "yyyy-MM-dd"),
    };
  }, [startDate, days]);

  const query = useQuery({
    queryKey: bookingQueryKeys.availableSlots(instructorId, start, end),
    queryFn: () => bookingApi.getAvailableSlots(instructorId, start, end),
    enabled: enabled && !!instructorId,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  // Memoize days array to prevent re-renders
  const daysData = useMemo<AvailableDay[]>(() => query.data?.data ?? [], [query.data?.data]);

  // Create a lookup map for O(1) access by date
  const daysByDate = useMemo(() => {
    const map = new Map<string, AvailableDay>();
    daysData.forEach((day) => {
      map.set(day.date, day);
    });
    return map;
  }, [daysData]);

  // Helper to get available count for a specific date
  const getAvailableCountForDate = useCallback(
    (date: string): number => {
      const day = daysByDate.get(date);
      return day?.available_count ?? 0;
    },
    [daysByDate]
  );

  // Helper to check if a date is blocked
  const isDateBlocked = useCallback(
    (date: string): boolean => {
      const day = daysByDate.get(date);
      return day?.is_blocked ?? false;
    },
    [daysByDate]
  );

  // Helper to get block reason for a blocked date
  const getBlockReason = useCallback(
    (date: string): BlockReasonInfo | null => {
      const day = daysByDate.get(date);
      if (!day?.is_blocked) return null;
      return {
        reason: day.block_reason,
        text: day.block_reason_text,
      };
    },
    [daysByDate]
  );

  // Helper to get lesson type restriction for a date
  const getLessonTypeRestriction = useCallback(
    (date: string): LessonTypeRestriction | null => {
      const day = daysByDate.get(date);
      return day?.lesson_type_restriction ?? null;
    },
    [daysByDate]
  );

  // Helper to check if a lesson type is allowed on a specific date
  const isLessonTypeAllowed = useCallback(
    (date: string, lessonType: string): boolean => {
      const restriction = getLessonTypeRestriction(date);
      if (!restriction) return true; // No restriction means all types allowed
      // Check if the lesson type is in the blocked list
      return !restriction.blocked_lesson_types.includes(lessonType);
    },
    [getLessonTypeRestriction]
  );

  // Extract and memoize settings
  const settings = useMemo<BookingSettings | null>(() => {
    const s = query.data?.settings;
    if (!s) return null;
    return {
      slotDurationMins: s.slot_duration_mins,
      bookingWindowDays: s.booking_window_days,
      minNoticeHours: s.min_notice_hours,
      autoApprove: s.auto_approve,
      requestExpiryHours: s.request_expiry_hours,
    };
  }, [query.data?.settings]);

  // Stable refetch function
  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch,
    settings,
    days: daysData,
    getAvailableCountForDate,
    isDateBlocked,
    getBlockReason,
    getLessonTypeRestriction,
    isLessonTypeAllowed,
  };
}
