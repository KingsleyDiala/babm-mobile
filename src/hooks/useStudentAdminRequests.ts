/**
 * useStudentAdminRequests Hook
 * Fetches and manages admin-initiated appointment requests for students
 *
 * Features:
 * - Fetches admin requests requiring student approval
 * - Provides count for badge display
 * - Provides approve/reject mutations
 * - Cache invalidation on mutations
 */

import { useCallback, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  getAdminRequestsForStudent,
  getAdminRequestsCountForStudent,
  approveAdminRequestAsStudent,
  rejectAdminRequestAsStudent,
  type AdminRequest,
} from "@/api/booking.api";
import { studentAdminRequestQueryKeys } from "@/types/booking";

// ============================================================
// Types
// ============================================================

/** Configuration options for the hook */
export interface UseStudentAdminRequestsOptions {
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
}

/** Return type with admin request management capabilities */
export interface UseStudentAdminRequestsReturn {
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
 * Hook for fetching and managing student admin requests
 *
 * @example
 * ```tsx
 * const { requests, count, isLoading, approve, reject } = useStudentAdminRequests();
 *
 * // Approve a request
 * await approve("request-123", "Looks good!");
 *
 * // Reject a request
 * await reject("request-123", "Time doesn't work for me");
 * ```
 */
export function useStudentAdminRequests(
  options: UseStudentAdminRequestsOptions = {}
): UseStudentAdminRequestsReturn {
  const { enabled = true } = options;
  const queryClient = useQueryClient();
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);

  // Fetch admin requests
  // Uses stale-while-revalidate: show cached data immediately, refetch in background
  const requestsQuery = useQuery({
    queryKey: studentAdminRequestQueryKeys.list(),
    queryFn: () => getAdminRequestsForStudent(),
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  // Fetch count separately for efficient badge updates
  const countQuery = useQuery({
    queryKey: studentAdminRequestQueryKeys.count(),
    queryFn: async () => {
      const result = await getAdminRequestsCountForStudent();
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
      approveAdminRequestAsStudent(requestId, notes),
    onSuccess: () => {
      // Invalidate all student admin request queries
      queryClient.invalidateQueries({ queryKey: studentAdminRequestQueryKeys.all });
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: ({ requestId, reason }: { requestId: string; reason?: string }) =>
      rejectAdminRequestAsStudent(requestId, reason),
    onSuccess: () => {
      // Invalidate all student admin request queries
      queryClient.invalidateQueries({ queryKey: studentAdminRequestQueryKeys.all });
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

export default useStudentAdminRequests;
