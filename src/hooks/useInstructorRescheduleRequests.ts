/**
 * useInstructorRescheduleRequests Hook
 * Fetches and manages reschedule requests created by the instructor
 *
 * Features:
 * - Fetches reschedule requests the instructor has sent to students
 * - Provides withdraw mutation with cache invalidation
 * - Separate count query for efficient badge updates
 * - Status filtering (pending, approved, rejected, all)
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  getInstructorRescheduleRequests,
  getInstructorRescheduleRequestsCount,
  type RescheduleRequest,
} from "@/api/booking.api";
import { withdrawRescheduleRequest } from "@/api/instructor.api";
import { instructorRescheduleQueryKeys, bookingQueryKeys } from "@/types/booking";

/** Status filter options for reschedule requests */
export type RescheduleRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "all";

/** Configuration options for the hook */
interface UseInstructorRescheduleRequestsOptions {
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
  /** Filter by status (default: undefined = fetch all) */
  status?: RescheduleRequestStatus;
}

/** Return type with full reschedule request management capabilities */
interface UseInstructorRescheduleRequestsResult {
  /** List of reschedule requests */
  requests: RescheduleRequest[];
  /** Total count of requests (matching current filter) */
  count: number;
  /** Count of pending requests (for badges) */
  pendingCount: number;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching data (includes background refetch) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch all data */
  refetch: () => Promise<void>;
  /** Withdraw a reschedule request by ID */
  withdraw: (requestId: string) => Promise<void>;
  /** Whether a withdraw mutation is in progress */
  isWithdrawing: boolean;
}

/** Stale time for queries (30 seconds) */
const STALE_TIME = 30_000;

/** Garbage collection time (5 minutes) - keep data in cache for quick access */
const GC_TIME = 5 * 60 * 1000;

/**
 * Hook for fetching and managing instructor reschedule requests
 *
 * @example
 * ```tsx
 * const { requests, withdraw, isWithdrawing, pendingCount } = useInstructorRescheduleRequests();
 *
 * // Show pending count in badge
 * <Badge count={pendingCount} />
 *
 * // Withdraw a request
 * await withdraw(request.id);
 * ```
 */
export function useInstructorRescheduleRequests(
  options: UseInstructorRescheduleRequestsOptions = {}
): UseInstructorRescheduleRequestsResult {
  const { enabled = true, status } = options;
  const queryClient = useQueryClient();

  // Fetch reschedule requests list
  // Uses keepPreviousData to show existing data while refetching in background
  const requestsQuery = useQuery({
    queryKey: instructorRescheduleQueryKeys.list(status),
    queryFn: () => getInstructorRescheduleRequests(status),
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
    refetchOnMount: "always",
  });

  // Fetch pending count separately for efficient badge updates
  const countQuery = useQuery({
    queryKey: instructorRescheduleQueryKeys.count(),
    queryFn: async () => {
      const response = await getInstructorRescheduleRequestsCount();
      return response.count;
    },
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: 0,
  });

  // Cache invalidation helper
  const invalidateRescheduleQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: instructorRescheduleQueryKeys.all });
    queryClient.invalidateQueries({ queryKey: bookingQueryKeys.all });
  }, [queryClient]);

  // Withdraw mutation
  const withdrawMutation = useMutation({
    mutationFn: withdrawRescheduleRequest,
    onSuccess: invalidateRescheduleQueries,
  });

  // Extract requests array with stable reference
  const requests = useMemo(() => requestsQuery.data?.data ?? [], [requestsQuery.data]);

  // Count from list response
  const count = requestsQuery.data?.count ?? 0;

  // Pending count from dedicated query
  const pendingCount = countQuery.data ?? 0;

  // Stable refetch function
  const refetch = useCallback(async () => {
    await Promise.all([requestsQuery.refetch(), countQuery.refetch()]);
  }, [requestsQuery, countQuery]);

  // Stable withdraw function
  const withdraw = useCallback(
    async (requestId: string) => {
      await withdrawMutation.mutateAsync(requestId);
    },
    [withdrawMutation]
  );

  return {
    requests,
    count,
    pendingCount,
    isLoading: requestsQuery.isLoading,
    isFetching: requestsQuery.isFetching,
    error: requestsQuery.error as Error | null,
    refetch,
    withdraw,
    isWithdrawing: withdrawMutation.isPending,
  };
}

/**
 * Hook to get just the count of pending reschedule requests (for badges)
 */
export function useInstructorRescheduleRequestsCount(enabled = true): {
  count: number;
  isLoading: boolean;
  refetch: () => void;
} {
  const query = useQuery({
    queryKey: instructorRescheduleQueryKeys.count(),
    queryFn: async () => {
      const response = await getInstructorRescheduleRequestsCount();
      return response.count;
    },
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: 0,
  });

  return {
    count: query.data ?? 0,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

export default useInstructorRescheduleRequests;
