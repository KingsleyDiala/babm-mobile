/**
 * useLeaveRequests Hook
 * Fetches and manages leave requests for instructors
 *
 * Features:
 * - Fetches leave requests with status filter
 * - Provides annual leave balance query
 * - Create and cancel mutations with cache invalidation
 * - Separate balance query for efficient badge updates
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  getMyLeaveRequests,
  getMyLeaveBalance,
  createLeaveRequest,
  updateLeaveRequest,
  cancelLeaveRequest,
  deleteLeaveRequest,
} from "@/api/leave-request.api";
import {
  leaveRequestQueryKeys,
  type LeaveRequest,
  type LeaveBalance,
  type LeaveRequestStatus,
  type CreateLeaveRequestInput,
  type UpdateLeaveRequestInput,
} from "@/types/leave-request";

/** Configuration options for the hook */
interface UseLeaveRequestsOptions {
  /** Whether to enable queries (default: true) */
  enabled?: boolean;
  /** Filter by status */
  status?: LeaveRequestStatus;
}

/** Return type with full leave request management capabilities */
interface UseLeaveRequestsResult {
  /** List of leave requests */
  requests: LeaveRequest[];
  /** Total count */
  total: number;
  /** Leave balance for current year */
  balance: LeaveBalance | null;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether loading balance */
  isLoadingBalance: boolean;
  /** Whether fetching data (includes background refetch) */
  isFetching: boolean;
  /** Whether showing placeholder data from a previous query key (e.g. during filter switch) */
  isPlaceholderData: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch all data */
  refetch: () => Promise<void>;
  /** Create a new leave request */
  create: (data: CreateLeaveRequestInput) => Promise<string>;
  /** Update a pending leave request */
  update: (requestId: string, data: UpdateLeaveRequestInput) => Promise<string>;
  /** Cancel a pending leave request by ID */
  cancel: (requestId: string) => Promise<string>;
  /** Delete a cancelled leave request by ID */
  deleteRequest: (requestId: string) => Promise<string>;
  /** Whether a create mutation is in progress */
  isCreating: boolean;
  /** Whether an update mutation is in progress */
  isUpdating: boolean;
  /** Whether a cancel mutation is in progress */
  isCancelling: boolean;
  /** Whether a delete mutation is in progress */
  isDeleting: boolean;
}

/** Stale time for queries (2 minutes) */
const STALE_TIME = 2 * 60 * 1000;

/** Garbage collection time (10 minutes) */
const GC_TIME = 10 * 60 * 1000;

/**
 * Hook for fetching and managing instructor leave requests
 *
 * @example
 * ```tsx
 * const { requests, balance, create, cancel, isCreating } = useLeaveRequests();
 *
 * // Create a new request
 * await create({ leave_type: "VACATION", start_date: "2026-04-01", end_date: "2026-04-05" });
 *
 * // Cancel a pending request
 * await cancel(request.id);
 * ```
 */
export function useLeaveRequests(options: UseLeaveRequestsOptions = {}): UseLeaveRequestsResult {
  const { enabled = true, status } = options;
  const queryClient = useQueryClient();

  // Fetch leave requests list
  const requestsQuery = useQuery({
    queryKey: leaveRequestQueryKeys.list(status),
    queryFn: () => getMyLeaveRequests({ status }),
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  // Fetch leave balance for current year
  const balanceQuery = useQuery({
    queryKey: leaveRequestQueryKeys.balance(),
    queryFn: () => getMyLeaveBalance(),
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  // Cache invalidation helper
  const invalidateQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: leaveRequestQueryKeys.all });
  }, [queryClient]);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: createLeaveRequest,
    onSuccess: invalidateQueries,
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLeaveRequestInput }) =>
      updateLeaveRequest(id, data),
    onSuccess: invalidateQueries,
  });

  // Cancel mutation
  const cancelMutation = useMutation({
    mutationFn: cancelLeaveRequest,
    onSuccess: invalidateQueries,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: deleteLeaveRequest,
    onSuccess: invalidateQueries,
  });

  // Extract requests array with stable reference
  const requests = useMemo(() => requestsQuery.data?.data ?? [], [requestsQuery.data]);

  // Total count
  const total = requestsQuery.data?.total ?? 0;

  // Balance data
  const balance = balanceQuery.data ?? null;

  // Stable refetch function
  const refetch = useCallback(async () => {
    await Promise.all([requestsQuery.refetch(), balanceQuery.refetch()]);
  }, [requestsQuery, balanceQuery]);

  // Stable create function — returns the API message
  const create = useCallback(
    async (data: CreateLeaveRequestInput): Promise<string> => {
      const result = await createMutation.mutateAsync(data);
      return result.message;
    },
    [createMutation]
  );

  // Stable update function — returns the API message
  const update = useCallback(
    async (requestId: string, data: UpdateLeaveRequestInput): Promise<string> => {
      const result = await updateMutation.mutateAsync({ id: requestId, data });
      return result.message;
    },
    [updateMutation]
  );

  // Stable cancel function — returns the API message
  const cancel = useCallback(
    async (requestId: string): Promise<string> => {
      const result = await cancelMutation.mutateAsync(requestId);
      return result.message;
    },
    [cancelMutation]
  );

  // Stable delete function — returns the API message
  const deleteRequestFn = useCallback(
    async (requestId: string): Promise<string> => {
      const result = await deleteMutation.mutateAsync(requestId);
      return result.message;
    },
    [deleteMutation]
  );

  return {
    requests,
    total,
    balance,
    isLoading: requestsQuery.isLoading,
    isLoadingBalance: balanceQuery.isLoading,
    isFetching: requestsQuery.isFetching,
    isPlaceholderData: requestsQuery.isPlaceholderData,
    error: requestsQuery.error as Error | null,
    refetch,
    create,
    update,
    cancel,
    deleteRequest: deleteRequestFn,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isCancelling: cancelMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

/**
 * Hook to get just the leave balance (for badges/profile display)
 */
export function useLeaveBalance(
  year?: number,
  enabled = true
): {
  balance: LeaveBalance | null;
  isLoading: boolean;
  refetch: () => void;
} {
  const query = useQuery({
    queryKey: leaveRequestQueryKeys.balance(year),
    queryFn: () => getMyLeaveBalance(year),
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  return {
    balance: query.data ?? null,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

export default useLeaveRequests;
