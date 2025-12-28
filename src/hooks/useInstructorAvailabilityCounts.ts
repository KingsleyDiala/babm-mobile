/**
 * useInstructorAvailabilityCounts Hook
 * Fetches available slots count for multiple instructors
 */

import { useQueries } from "@tanstack/react-query";
import { format, addDays } from "date-fns";

import { bookingApi } from "@/api/booking.api";

interface UseInstructorAvailabilityCountsOptions {
  /** Array of instructor IDs to fetch counts for */
  instructorIds: string[];
  /** Number of days to look ahead (default: 7) */
  daysAhead?: number;
  /** Whether to enable the queries */
  enabled?: boolean;
}

interface UseInstructorAvailabilityCountsResult {
  /** Map of instructor ID to available slots count */
  availabilityCounts: Map<string, number>;
  /** Whether any query is loading */
  isLoading: boolean;
  /** Get count for a specific instructor */
  getCount: (instructorId: string) => number | undefined;
}

/**
 * Hook to fetch available slots count for multiple instructors
 * Uses parallel queries to fetch data efficiently
 */
export function useInstructorAvailabilityCounts({
  instructorIds,
  daysAhead = 7,
  enabled = true,
}: UseInstructorAvailabilityCountsOptions): UseInstructorAvailabilityCountsResult {
  const today = new Date();
  const startDate = format(today, "yyyy-MM-dd");
  const endDate = format(addDays(today, daysAhead), "yyyy-MM-dd");

  // Create parallel queries for each instructor
  const queries = useQueries({
    queries: instructorIds.map((instructorId) => ({
      queryKey: ["instructor-availability-count", instructorId, startDate, endDate],
      queryFn: async () => {
        const response = await bookingApi.getAvailableSlots(instructorId, startDate, endDate);
        // Count total available slots across all days
        const totalAvailable = response.data.reduce((sum, day) => {
          if (day.is_blocked) return sum;
          const availableSlots = day.slots?.filter((slot) => slot.available).length ?? 0;
          return sum + availableSlots;
        }, 0);
        return { instructorId, count: totalAvailable };
      },
      enabled: enabled && instructorIds.length > 0,
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    })),
  });

  // Build the counts map
  const availabilityCounts = new Map<string, number>();
  queries.forEach((query) => {
    if (query.data) {
      availabilityCounts.set(query.data.instructorId, query.data.count);
    }
  });

  const isLoading = queries.some((query) => query.isLoading);

  const getCount = (instructorId: string): number | undefined => {
    return availabilityCounts.get(instructorId);
  };

  return {
    availabilityCounts,
    isLoading,
    getCount,
  };
}
