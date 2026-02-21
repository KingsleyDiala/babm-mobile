/**
 * useInstructorRequests Hook
 * Manages instructor booking requests with TanStack Query
 */

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useAuth } from "./useAuth";
import { dashboardQueryKeys } from "./useInstructorDashboard";
import {
  getInstructorBookingRequests,
  getPendingRequestsCount,
  approveBookingRequest,
  rejectBookingRequest,
} from "@/api/booking.api";
import type {
  InstructorBookingRequest,
  ApproveBookingRequestInput,
  RejectBookingRequestInput,
} from "@/types/booking";

// Query keys
export const instructorRequestsKeys = {
  all: ["instructorRequests"] as const,
  list: (instructorId: string, status?: string) =>
    [...instructorRequestsKeys.all, "list", instructorId, status] as const,
  pendingCount: (instructorId: string) =>
    [...instructorRequestsKeys.all, "pendingCount", instructorId] as const,
};

interface UseInstructorRequestsOptions {
  status?: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "CANCELLED";
  enabled?: boolean;
}

/**
 * Hook for fetching and managing instructor booking requests
 */
export function useInstructorRequests(options: UseInstructorRequestsOptions = {}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const instructorId = user?.entityId || "";

  // Fetch booking requests
  // Uses keepPreviousData to show existing data while refetching in background
  const {
    data: requestsData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: instructorRequestsKeys.list(instructorId, options.status),
    queryFn: () => getInstructorBookingRequests(instructorId, { status: options.status }),
    enabled: !!instructorId && options.enabled !== false,
    staleTime: 30_000, // 30 seconds - data considered fresh
    gcTime: 5 * 60 * 1000, // 5 minutes - keep in cache for quick access
    placeholderData: keepPreviousData, // Show existing data while fetching new
    refetchOnMount: "always", // Always check for updates on mount
  });

  // Fetch pending count
  const { data: pendingCountData } = useQuery({
    queryKey: instructorRequestsKeys.pendingCount(instructorId),
    queryFn: getPendingRequestsCount,
    enabled: !!instructorId && options.enabled !== false,
    staleTime: 30_000,
    gcTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: ({ requestId, data }: { requestId: string; data: ApproveBookingRequestInput }) =>
      approveBookingRequest(requestId, data),
    onSuccess: () => {
      // Haptic feedback on success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Invalidate all request queries to refresh the list
      queryClient.invalidateQueries({ queryKey: instructorRequestsKeys.all });
      // Invalidate dashboard stats for real-time update on home screen
      queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.pendingRequests() });
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: ({ requestId, data }: { requestId: string; data: RejectBookingRequestInput }) =>
      rejectBookingRequest(requestId, data),
    onSuccess: () => {
      // Haptic feedback on success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: instructorRequestsKeys.all });
      // Invalidate dashboard stats for real-time update on home screen
      queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.pendingRequests() });
    },
  });

  // Extract requests from response
  const requests: InstructorBookingRequest[] = requestsData?.data || [];
  const pendingCount = pendingCountData?.count || 0;

  // Filter helpers
  const pendingRequests = requests.filter((r) => r.status === "PENDING");
  const approvedRequests = requests.filter((r) => r.status === "APPROVED");
  const rejectedRequests = requests.filter((r) => r.status === "REJECTED");
  const expiredRequests = requests.filter((r) => r.status === "EXPIRED");

  return {
    // Data
    requests,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    expiredRequests,
    pendingCount,
    total: requestsData?.pagination?.total || 0,

    // State
    isLoading,
    isError,
    error,
    isFetching,

    // Actions
    refetch,
    approve: approveMutation.mutateAsync,
    reject: rejectMutation.mutateAsync,
    isApproving: approveMutation.isPending,
    isRejecting: rejectMutation.isPending,
    approveError: approveMutation.error,
    rejectError: rejectMutation.error,
  };
}

export default useInstructorRequests;
