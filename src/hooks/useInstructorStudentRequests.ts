/**
 * useInstructorStudentRequests Hook
 * Fetches and manages student transfer requests for instructors
 *
 * Features:
 * - Fetches available students to request
 * - Manages incoming and outgoing requests
 * - Provides request counts for badges
 * - Handles approve, reject, cancel, and create mutations
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useAuth } from "./useAuth";
import {
  getAvailableStudents,
  createStudentRequest,
  getIncomingStudentRequests,
  getOutgoingStudentRequests,
  getStudentRequestCounts,
  approveStudentRequest,
  rejectStudentRequest,
  cancelStudentRequest,
  type AvailableStudent,
  type StudentInstructorRequest,
  type StudentInstructorRequestStatus,
  type CreateStudentRequestInput,
  type RejectStudentRequestInput,
  type StudentRequestCounts,
} from "@/api/student-request.api";

// ============================================================
// Query Keys
// ============================================================

export const studentRequestQueryKeys = {
  all: ["studentRequests"] as const,
  available: (instructorId: string, search?: string) =>
    [...studentRequestQueryKeys.all, "available", instructorId, search] as const,
  incoming: (instructorId: string, status?: StudentInstructorRequestStatus) =>
    [...studentRequestQueryKeys.all, "incoming", instructorId, status] as const,
  outgoing: (instructorId: string, status?: StudentInstructorRequestStatus) =>
    [...studentRequestQueryKeys.all, "outgoing", instructorId, status] as const,
  counts: (instructorId: string) =>
    [...studentRequestQueryKeys.all, "counts", instructorId] as const,
};

// ============================================================
// Types
// ============================================================

/** Configuration options for available students */
interface UseAvailableStudentsOptions {
  /** Search query */
  search?: string;
  /** Whether to enable the query */
  enabled?: boolean;
}

/** Configuration options for requests */
interface UseStudentRequestsOptions {
  /** Status filter */
  status?: StudentInstructorRequestStatus;
  /** Whether to enable the query */
  enabled?: boolean;
}

/** Return type for available students hook */
interface UseAvailableStudentsResult {
  /** List of available students */
  students: AvailableStudent[];
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching (includes background refresh) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch data */
  refetch: () => Promise<void>;
}

/** Return type for incoming/outgoing requests hook */
interface UseStudentRequestsResult {
  /** List of requests */
  requests: StudentInstructorRequest[];
  /** Total count */
  total: number;
  /** Counts by status */
  counts: Record<StudentInstructorRequestStatus, number>;
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch data */
  refetch: () => Promise<void>;
}

/** Return type for request counts hook */
interface UseStudentRequestCountsResult {
  /** Request counts */
  counts: StudentRequestCounts | null;
  /** Pending incoming count (for badge) */
  pendingIncoming: number;
  /** Pending outgoing count (for badge) */
  pendingOutgoing: number;
  /** Total pending count */
  totalPending: number;
  /** Whether loading */
  isLoading: boolean;
  /** Refetch data */
  refetch: () => Promise<void>;
}

/** Return type for mutations hook */
interface UseStudentRequestMutationsResult {
  /** Create a new student request */
  create: (data: CreateStudentRequestInput) => Promise<StudentInstructorRequest>;
  /** Whether creating */
  isCreating: boolean;
  /** Approve a request */
  approve: (requestId: string) => Promise<StudentInstructorRequest>;
  /** Whether approving */
  isApproving: boolean;
  /** Reject a request */
  reject: (requestId: string, data: RejectStudentRequestInput) => Promise<StudentInstructorRequest>;
  /** Whether rejecting */
  isRejecting: boolean;
  /** Cancel a request */
  cancel: (requestId: string) => Promise<StudentInstructorRequest>;
  /** Whether cancelling */
  isCancelling: boolean;
}

// ============================================================
// Constants
// ============================================================

/** Stale time for queries (2 minutes - data is fresh, no refetch needed) */
const STALE_TIME = 2 * 60 * 1000;

/** Garbage collection time (10 minutes - keep in cache for quick navigation) */
const GC_TIME = 10 * 60 * 1000;

/** Default counts */
const DEFAULT_STATUS_COUNTS: Record<StudentInstructorRequestStatus, number> = {
  PENDING: 0,
  APPROVED: 0,
  REJECTED: 0,
  CANCELLED: 0,
  ESCALATED: 0,
};

// ============================================================
// Hooks
// ============================================================

/**
 * Hook for fetching available students to request
 */
export function useAvailableStudents(
  options: UseAvailableStudentsOptions = {}
): UseAvailableStudentsResult {
  const { search, enabled = true } = options;
  const { user } = useAuth();
  const instructorId = user?.entityId ?? "";

  const query = useQuery({
    queryKey: studentRequestQueryKeys.available(instructorId, search),
    queryFn: () => getAvailableStudents(instructorId, search),
    enabled: enabled && !!instructorId,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  const students = useMemo(() => query.data ?? [], [query.data]);

  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    students,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch,
  };
}

/**
 * Hook for fetching incoming student requests (as current instructor)
 */
export function useIncomingStudentRequests(
  options: UseStudentRequestsOptions = {}
): UseStudentRequestsResult {
  const { status, enabled = true } = options;
  const { user } = useAuth();
  const instructorId = user?.entityId ?? "";

  const query = useQuery({
    queryKey: studentRequestQueryKeys.incoming(instructorId, status),
    queryFn: () => getIncomingStudentRequests(instructorId, status),
    enabled: enabled && !!instructorId,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  const requests = useMemo(() => query.data?.data ?? [], [query.data]);
  const total = query.data?.total ?? 0;
  const counts = useMemo(() => query.data?.counts ?? DEFAULT_STATUS_COUNTS, [query.data]);

  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    requests,
    total,
    counts,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch,
  };
}

/**
 * Hook for fetching outgoing student requests (made by instructor)
 */
export function useOutgoingStudentRequests(
  options: UseStudentRequestsOptions = {}
): UseStudentRequestsResult {
  const { status, enabled = true } = options;
  const { user } = useAuth();
  const instructorId = user?.entityId ?? "";

  const query = useQuery({
    queryKey: studentRequestQueryKeys.outgoing(instructorId, status),
    queryFn: () => getOutgoingStudentRequests(instructorId, status),
    enabled: enabled && !!instructorId,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  const requests = useMemo(() => query.data?.data ?? [], [query.data]);
  const total = query.data?.total ?? 0;
  const counts = useMemo(() => query.data?.counts ?? DEFAULT_STATUS_COUNTS, [query.data]);

  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    requests,
    total,
    counts,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch,
  };
}

/**
 * Hook for fetching student request counts (for badges)
 */
export function useStudentRequestCounts(enabled = true): UseStudentRequestCountsResult {
  const { user } = useAuth();
  const instructorId = user?.entityId ?? "";

  const query = useQuery({
    queryKey: studentRequestQueryKeys.counts(instructorId),
    queryFn: () => getStudentRequestCounts(instructorId),
    enabled: enabled && !!instructorId,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  const counts = query.data ?? null;
  const pendingIncoming = counts?.incoming?.pending ?? 0;
  const pendingOutgoing = counts?.outgoing?.pending ?? 0;

  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    counts,
    pendingIncoming,
    pendingOutgoing,
    totalPending: pendingIncoming + pendingOutgoing,
    isLoading: query.isLoading,
    refetch,
  };
}

/**
 * Hook for student request mutations
 */
export function useStudentRequestMutations(): UseStudentRequestMutationsResult {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const instructorId = user?.entityId ?? "";

  // Invalidate all student request queries
  const invalidateQueries = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: studentRequestQueryKeys.all,
    });
  }, [queryClient]);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateStudentRequestInput) => createStudentRequest(instructorId, data),
    onSuccess: invalidateQueries,
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: (requestId: string) => approveStudentRequest(instructorId, requestId),
    onSuccess: invalidateQueries,
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: ({ requestId, data }: { requestId: string; data: RejectStudentRequestInput }) =>
      rejectStudentRequest(instructorId, requestId, data),
    onSuccess: invalidateQueries,
  });

  // Cancel mutation
  const cancelMutation = useMutation({
    mutationFn: (requestId: string) => cancelStudentRequest(instructorId, requestId),
    onSuccess: invalidateQueries,
  });

  // Stable callbacks
  const create = useCallback(
    async (data: CreateStudentRequestInput) => {
      return createMutation.mutateAsync(data);
    },
    [createMutation]
  );

  const approve = useCallback(
    async (requestId: string) => {
      return approveMutation.mutateAsync(requestId);
    },
    [approveMutation]
  );

  const reject = useCallback(
    async (requestId: string, data: RejectStudentRequestInput) => {
      return rejectMutation.mutateAsync({ requestId, data });
    },
    [rejectMutation]
  );

  const cancel = useCallback(
    async (requestId: string) => {
      return cancelMutation.mutateAsync(requestId);
    },
    [cancelMutation]
  );

  return {
    create,
    isCreating: createMutation.isPending,
    approve,
    isApproving: approveMutation.isPending,
    reject,
    isRejecting: rejectMutation.isPending,
    cancel,
    isCancelling: cancelMutation.isPending,
  };
}

/**
 * Combined hook for all student request functionality
 */
export function useInstructorStudentRequests() {
  const counts = useStudentRequestCounts();
  const mutations = useStudentRequestMutations();

  return {
    counts,
    mutations,
  };
}

export default useInstructorStudentRequests;
