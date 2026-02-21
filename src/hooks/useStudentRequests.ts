/**
 * useStudentRequests Hook
 * Manages student booking requests with TanStack Query
 * Provides filtered data and cancellation functionality
 */

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useMemo } from "react";
import * as Haptics from "expo-haptics";

import { useAuth } from "./useAuth";
import { bookingApi } from "@/api/booking.api";
import { bookingQueryKeys, type BookingRequest, type BookingRequestStatus } from "@/types/booking";

// Query keys for student requests
export const studentRequestsKeys = {
  all: ["studentRequests"] as const,
  list: (studentId: string) => [...studentRequestsKeys.all, "list", studentId] as const,
};

interface UseStudentRequestsOptions {
  enabled?: boolean;
}

/**
 * Hook for fetching and managing student booking requests
 */
export function useStudentRequests(options: UseStudentRequestsOptions = {}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const studentId = user?.entityId || "";

  // Fetch all booking requests
  // Uses stale-while-revalidate: show cached data immediately, refetch in background
  const {
    data: requestsData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: bookingQueryKeys.bookingRequests(studentId),
    queryFn: () => bookingApi.getBookingRequests({ student_id: studentId }),
    enabled: !!studentId && options.enabled !== false,
    staleTime: 2 * 60 * 1000, // 2 minutes - data is fresh, no refetch needed
    gcTime: 10 * 60 * 1000, // 10 minutes - keep in cache for quick navigation
    placeholderData: keepPreviousData, // Show cached data while refetching
  });

  // Cancel mutation
  const cancelMutation = useMutation({
    mutationFn: (requestId: string) => bookingApi.cancelBookingRequest(requestId),
    onSuccess: () => {
      // Haptic feedback on success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Invalidate requests to refresh the list
      queryClient.invalidateQueries({ queryKey: bookingQueryKeys.bookingRequests(studentId) });
    },
  });

  // Extract requests from response - memoized to prevent unnecessary re-renders
  const requests = useMemo<BookingRequest[]>(() => requestsData?.data || [], [requestsData?.data]);

  // Filter helpers with memoization
  const pendingRequests = useMemo(() => requests.filter((r) => r.status === "PENDING"), [requests]);

  const approvedRequests = useMemo(
    () => requests.filter((r) => r.status === "APPROVED"),
    [requests]
  );

  const rejectedRequests = useMemo(
    () => requests.filter((r) => r.status === "REJECTED"),
    [requests]
  );

  const expiredRequests = useMemo(() => requests.filter((r) => r.status === "EXPIRED"), [requests]);

  const cancelledRequests = useMemo(
    () => requests.filter((r) => r.status === "CANCELLED"),
    [requests]
  );

  // Get requests by status
  const getRequestsByStatus = (status: BookingRequestStatus): BookingRequest[] => {
    switch (status) {
      case "PENDING":
        return pendingRequests;
      case "APPROVED":
        return approvedRequests;
      case "REJECTED":
        return rejectedRequests;
      case "EXPIRED":
        return expiredRequests;
      case "CANCELLED":
        return cancelledRequests;
      default:
        return [];
    }
  };

  return {
    // Data
    requests,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    expiredRequests,
    cancelledRequests,
    getRequestsByStatus,
    pendingCount: pendingRequests.length,
    total: requests.length,

    // State
    isLoading,
    isError,
    error,
    isFetching,

    // Actions
    refetch,
    cancel: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,
    cancelError: cancelMutation.error,
  };
}

export default useStudentRequests;
