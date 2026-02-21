/**
 * useInstructorAdminRequests Hook
 * Fetches and manages admin-initiated appointment requests for instructors
 *
 * Features:
 * - Fetches admin requests requiring instructor approval
 * - Provides count for badge display
 * - Provides approve/reject mutations
 * - Cache invalidation on mutations
 */

import { useCallback, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  getAdminRequestsForInstructor,
  getAdminRequestsCountForInstructor,
  approveAdminRequestAsInstructor,
  rejectAdminRequestAsInstructor,
  type AdminRequest,
} from "@/api/booking.api";
import { instructorAdminRequestQueryKeys } from "@/types/booking";

// ============================================================
// Types
// ============================================================

/** Configuration options for the hook */
export interface UseInstructorAdminRequestsOptions {
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
}

/** Return type with admin request management capabilities */
export interface UseInstructorAdminRequestsReturn {
  /** List of admin requests */
  requests: AdminRequest[];
  /** Total count of pending requests */
  count: number;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching data (includes background refetch) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch data */
  refetch: () => Promise<void>;
  /** Approve an admin request by ID */
  approve: (requestId: string, notes?: string) => Promise<void>;
  /** Reject an admin request by ID */
  reject: (requestId: string, reason?: string) => Promise<void>;
  /** Whether an approve mutation is in progress */
  isApproving: boolean;
  /** Whether a reject mutation is in progress */
  isRejecting: boolean;
  /** The ID of the request currently being processed */
  processingRequestId: string | null;
}

// ============================================================
// Constants
// ============================================================

/** Stale time for queries (2 minutes - data is fresh, no refetch needed) */
const STALE_TIME = 2 * 60 * 1000;

/** Garbage collection time (10 minutes - keep in cache for quick navigation) */
const GC_TIME = 10 * 60 * 1000;

/**
 * Hook for fetching and managing instructor admin requests
 *
 * @example
 * ```tsx
 * const { requests, count, isLoading, approve, reject } = useInstructorAdminRequests();
 *
 * // Approve a request
 * await approve("request-123", "Looks good!");
 *
 * // Reject a request
 * await reject("request-123", "Time doesn't work for me");
 * ```
 */
export function useInstructorAdminRequests(
  options: UseInstructorAdminRequestsOptions = {}
): UseInstructorAdminRequestsReturn {
  const { enabled = true } = options;
  const queryClient = useQueryClient();
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);

  // Fetch admin requests
  // Uses stale-while-revalidate: show cached data immediately, refetch in background
  const requestsQuery = useQuery({
    queryKey: instructorAdminRequestQueryKeys.list(),
    queryFn: () => getAdminRequestsForInstructor(),
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  // Fetch count separately for efficient badge updates
  const countQuery = useQuery({
    queryKey: instructorAdminRequestQueryKeys.count(),
    queryFn: async () => {
      const result = await getAdminRequestsCountForInstructor();
      return result.count;
    },
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: 0,
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: ({ requestId, notes }: { requestId: string; notes?: string }) =>
      approveAdminRequestAsInstructor(requestId, notes),
    onSuccess: () => {
      // Invalidate all instructor admin request queries
      queryClient.invalidateQueries({ queryKey: instructorAdminRequestQueryKeys.all });
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: ({ requestId, reason }: { requestId: string; reason?: string }) =>
      rejectAdminRequestAsInstructor(requestId, reason),
    onSuccess: () => {
      // Invalidate all instructor admin request queries
      queryClient.invalidateQueries({ queryKey: instructorAdminRequestQueryKeys.all });
    },
  });

  // Extract requests array with stable reference
  const requests = useMemo(() => requestsQuery.data?.data ?? [], [requestsQuery.data]);

  // Extract count with stable reference
  const count = countQuery.data ?? requestsQuery.data?.count ?? 0;

  // Stable refetch function
  const refetch = useCallback(async () => {
    await Promise.all([requestsQuery.refetch(), countQuery.refetch()]);
  }, [requestsQuery, countQuery]);

  // Stable approve function
  const approve = useCallback(
    async (requestId: string, notes?: string) => {
      setProcessingRequestId(requestId);
      try {
        await approveMutation.mutateAsync({ requestId, notes });
      } finally {
        setProcessingRequestId(null);
      }
    },
    [approveMutation]
  );

  // Stable reject function
  const reject = useCallback(
    async (requestId: string, reason?: string) => {
      setProcessingRequestId(requestId);
      try {
        await rejectMutation.mutateAsync({ requestId, reason });
      } finally {
        setProcessingRequestId(null);
      }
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
    processingRequestId,
  };
}

export default useInstructorAdminRequests;
