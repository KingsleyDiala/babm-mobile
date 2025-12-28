/**
 * useAvailableSlots Hook
 * Fetches and manages available time slots for an instructor
 */

import { useQuery } from "@tanstack/react-query";
import { addDays, format, startOfDay } from "date-fns";

import { bookingApi } from "@/api/booking.api";
import {
  bookingQueryKeys,
  type GetAvailableSlotsResponse,
  type BlockReason,
} from "@/types/booking";

interface UseAvailableSlotsOptions {
  /** Instructor ID to fetch slots for */
  instructorId: string;
  /** Number of days to fetch (default: 14) */
  days?: number;
  /** Start date (default: today) */
  startDate?: Date;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseAvailableSlotsResult {
  /** Available slots data grouped by day */
  data: GetAvailableSlotsResponse | undefined;
  /** Whether the query is loading */
  isLoading: boolean;
  /** Whether the query is fetching */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Settings from the response */
  settings: {
    slotDurationMins: number;
    bookingWindowDays: number;
    minNoticeHours: number;
    autoApprove: boolean;
    requestExpiryHours: number;
  } | null;
  /** All days with their slots */
  days: GetAvailableSlotsResponse["data"];
  /** Get available count for a specific date */
  getAvailableCountForDate: (date: string) => number;
  /** Check if a date is blocked */
  isDateBlocked: (date: string) => boolean;
  /** Get block reason for a blocked date */
  getBlockReason: (date: string) => { reason?: BlockReason; text?: string } | null;
}

/**
 * Hook to fetch available time slots for an instructor
 * Used in the booking wizard datetime selection step
 */
export function useAvailableSlots({
  instructorId,
  days = 14,
  startDate = new Date(),
  enabled = true,
}: UseAvailableSlotsOptions): UseAvailableSlotsResult {
  // Calculate date range
  const start = format(startOfDay(startDate), "yyyy-MM-dd");
  const end = format(addDays(startOfDay(startDate), days - 1), "yyyy-MM-dd");

  const query = useQuery({
    queryKey: bookingQueryKeys.availableSlots(instructorId, start, end),
    queryFn: () => bookingApi.getAvailableSlots(instructorId, start, end),
    enabled: enabled && !!instructorId,
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5, // 5 minutes (formerly cacheTime)
  });

  // Helper to get available count for a specific date
  const getAvailableCountForDate = (date: string): number => {
    const day = query.data?.data?.find((d) => d.date === date);
    return day?.available_count || 0;
  };

  // Helper to check if a date is blocked
  const isDateBlocked = (date: string): boolean => {
    const day = query.data?.data?.find((d) => d.date === date);
    return day?.is_blocked || false;
  };

  // Helper to get block reason for a blocked date
  const getBlockReason = (date: string): { reason?: BlockReason; text?: string } | null => {
    const day = query.data?.data?.find((d) => d.date === date);
    if (!day?.is_blocked) return null;
    return {
      reason: day.block_reason,
      text: day.block_reason_text,
    };
  };

  // Extract settings
  const settings = query.data?.settings
    ? {
        slotDurationMins: query.data.settings.slot_duration_mins,
        bookingWindowDays: query.data.settings.booking_window_days,
        minNoticeHours: query.data.settings.min_notice_hours,
        autoApprove: query.data.settings.auto_approve,
        requestExpiryHours: query.data.settings.request_expiry_hours,
      }
    : null;

  return {
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
    settings,
    days: query.data?.data || [],
    getAvailableCountForDate,
    isDateBlocked,
    getBlockReason,
  };
}
