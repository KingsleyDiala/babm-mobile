/**
 * useStudentRescheduleRequests Hook
 * Fetches and manages reschedule requests for students
 *
 * Features:
 * - Fetches pending reschedule requests from instructors
 * - Provides approve/reject mutations with cache invalidation
 * - Separate count query for efficient badge updates
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  getStudentRescheduleRequests,
  getStudentRescheduleRequestsCount,
  approveRescheduleRequest,
  rejectRescheduleRequest,
  type RescheduleRequest,
} from "@/api/booking.api";
import { rescheduleQueryKeys, bookingQueryKeys } from "@/types/booking";

/** Configuration options for the hook */
interface UseStudentRescheduleRequestsOptions {
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
}

/** Return type with full reschedule request management capabilities */
interface UseStudentRescheduleRequestsResult {
  /** List of pending reschedule requests */
  requests: RescheduleRequest[];
  /** Total count of pending requests */
  count: number;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching data (includes background refetch) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch all data */
  refetch: () => Promise<void>;
  /** Approve a reschedule request by ID */
  approve: (requestId: string) => Promise<void>;
  /** Reject a reschedule request with optional reason */
  reject: (requestId: string, reason?: string) => Promise<void>;
  /** Whether an approve mutation is in progress */
  isApproving: boolean;
  /** Whether a reject mutation is in progress */
  isRejecting: boolean;
}

/** Stale time for queries (2 minutes - data is fresh, no refetch needed) */
const STALE_TIME = 2 * 60 * 1000;

/** Garbage collection time (10 minutes - keep in cache for quick navigation) */
const GC_TIME = 10 * 60 * 1000;

/**
 * Hook for fetching and managing student reschedule requests
 *
 * @example
 * ```tsx
 * const { requests, approve, reject, isApproving } = useStudentRescheduleRequests();
 *
 * // Approve a request
 * await approve(request.id);
 *
 * // Reject with reason
 * await reject(request.id, "I can't make the new time");
 * ```
 */
export function useStudentRescheduleRequests(
  options: UseStudentRescheduleRequestsOptions = {}
): UseStudentRescheduleRequestsResult {
  const { enabled = true } = options;
  const queryClient = useQueryClient();

  // Fetch reschedule requests list
  // Uses stale-while-revalidate: show cached data immediately, refetch in background
  const requestsQuery = useQuery({
    queryKey: rescheduleQueryKeys.list(),
    queryFn: getStudentRescheduleRequests,
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  // Fetch count separately for efficient badge updates
  const countQuery = useQuery({
    queryKey: rescheduleQueryKeys.count(),
    queryFn: async () => {
      const response = await getStudentRescheduleRequestsCount();
      return response.count;
    },
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: 0,
  });

  // Cache invalidation helper
  const invalidateRescheduleQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: rescheduleQueryKeys.all });
    queryClient.invalidateQueries({ queryKey: bookingQueryKeys.all });
  }, [queryClient]);

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: approveRescheduleRequest,
    onSuccess: invalidateRescheduleQueries,
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: ({ requestId, reason }: { requestId: string; reason?: string }) =>
      rejectRescheduleRequest(requestId, reason),
    onSuccess: invalidateRescheduleQueries,
  });

  // Extract requests array with stable reference
  const requests = useMemo(() => requestsQuery.data?.data ?? [], [requestsQuery.data]);

  // Count from dedicated query or fall back to list count
  const count = countQuery.data ?? requestsQuery.data?.count ?? 0;

  // Stable refetch function
  const refetch = useCallback(async () => {
    await Promise.all([requestsQuery.refetch(), countQuery.refetch()]);
  }, [requestsQuery, countQuery]);

  // Stable approve function
  const approve = useCallback(
    async (requestId: string) => {
      await approveMutation.mutateAsync(requestId);
    },
    [approveMutation]
  );

  // Stable reject function
  const reject = useCallback(
    async (requestId: string, reason?: string) => {
      await rejectMutation.mutateAsync({ requestId, reason });
    },
    [rejectMutation]
  );

  return {
    requests,
    count,
    isLoading: requestsQuery.isLoading,
    isFetching: requestsQuery.isFetching,
    error: requestsQuery.error as Error | null,
    refetch,
    approve,
    reject,
    isApproving: approveMutation.isPending,
    isRejecting: rejectMutation.isPending,
  };
}

/**
 * Hook to get just the count of pending reschedule requests (for badges)
 */
export function useStudentRescheduleRequestsCount(enabled = true): {
  count: number;
  isLoading: boolean;
  refetch: () => void;
} {
  const query = useQuery({
    queryKey: rescheduleQueryKeys.count(),
    queryFn: async () => {
      const response = await getStudentRescheduleRequestsCount();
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

export default useStudentRescheduleRequests;
