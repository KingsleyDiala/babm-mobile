/**
 * useBookingRequest Hook
 * Manages booking request creation and listing
 */

import React from "react";
import { useMutation, useQuery, useQueryClient, UseMutationResult } from "@tanstack/react-query";
import { useAtom } from "jotai";

import { bookingApi } from "@/api/booking.api";
import {
  bookingQueryKeys,
  type CreateBookingRequestInput,
  type BookingRequest,
} from "@/types/booking";
import { bookingStateAtom } from "@/store/booking.atom";
import { useTranslation } from "@/i18n";
import { useFeedback } from "./useFeedback";

/** Default slot duration in minutes */
const DEFAULT_SLOT_DURATION_MINS = 45;

/** Default price per slot in EUR */
const DEFAULT_PRICE_PER_SLOT = 50;

/** API error with response data */
type ApiError = Error & { response?: { data?: { message?: string } } };

interface UseBookingRequestOptions {
  /** Student ID */
  studentId: string;
  /** Class ID for the booking (required for submission) */
  classId?: string;
  /** Base price per slot in EUR */
  basePricePerSlot?: number;
  /** Status filter for listing */
  status?: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "CANCELLED";
  /** Whether to enable listing query */
  enableList?: boolean;
}

type CreateBookingMutation = UseMutationResult<
  { data: BookingRequest; message: string },
  Error,
  CreateBookingRequestInput
>;

type CancelBookingMutation = UseMutationResult<{ message: string }, Error, string>;

interface UseBookingRequestResult {
  /** Booking requests list */
  requests: ReturnType<typeof useQuery>["data"];
  /** Whether list is loading */
  isLoading: boolean;
  /** List error */
  error: Error | null;
  /** Refetch list */
  refetch: () => void;
  /** Pending count */
  pendingCount: number;
  /** Create booking mutation */
  createBooking: CreateBookingMutation;
  /** Cancel booking mutation */
  cancelBooking: CancelBookingMutation;
  /** Submit the current booking from wizard state, returns created request or null */
  submitBooking: () => Promise<BookingRequest | null>;
  /** Whether submission is in progress */
  isSubmitting: boolean;
  /** Feedback modal component - render this in your component's JSX */
  FeedbackModalComponent: React.FC;
}

/**
 * Hook to manage booking requests
 * Handles creation, listing, and cancellation
 */
export function useBookingRequest({
  studentId,
  classId,
  basePricePerSlot = DEFAULT_PRICE_PER_SLOT,
  status,
  enableList = false,
}: UseBookingRequestOptions): UseBookingRequestResult {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [bookingState] = useAtom(bookingStateAtom);
  const { showError, showSuccess, FeedbackModalComponent } = useFeedback();

  // List booking requests
  const listQuery = useQuery({
    queryKey: bookingQueryKeys.bookingRequests(studentId),
    queryFn: () => bookingApi.getBookingRequests({ student_id: studentId, status }),
    enabled: enableList && !!studentId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Create booking mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateBookingRequestInput) => bookingApi.createBookingRequest(data),
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: bookingQueryKeys.bookingRequests(studentId) });
      queryClient.invalidateQueries({ queryKey: bookingQueryKeys.studentLessons(studentId) });
    },
    onError: (error: ApiError) => {
      showError({
        title: t("common.error"),
        message: error.response?.data?.message || error.message || t("booking.requestFailed"),
      });
    },
  });

  // Cancel booking mutation
  const cancelMutation = useMutation({
    mutationFn: (requestId: string) => bookingApi.cancelBookingRequest(requestId),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: bookingQueryKeys.bookingRequests(studentId) });
      showSuccess({ title: t("booking.cancelled"), message: response.message });
    },
    onError: (error: ApiError) => {
      showError({
        title: t("common.error"),
        message: error.response?.data?.message || error.message,
      });
    },
  });

  // Submit booking from wizard state
  // Returns the created BookingRequest on success, null on failure
  const submitBooking = async (): Promise<BookingRequest | null> => {
    const { product, lessonType, instructor, slot, pickupLocation, notes } = bookingState;

    // Validate required fields - prefer product but allow lessonType fallback
    if ((!product && !lessonType) || !instructor || !slot) {
      showError({ title: t("common.error"), message: t("booking.incompleteData") });
      return null;
    }

    if (!classId) {
      showError({ title: t("common.error"), message: t("booking.noClassAssigned") });
      return null;
    }

    // Build datetime from slot data
    const requestedStart = `${slot.date}T${slot.startTime}:00`;
    const requestedEnd = `${slot.date}T${slot.endTime}:00`;

    // Use the pre-calculated price from booking state (set by usePriceCalculation)
    // Falls back to slot-based calculation if price wasn't calculated
    const price =
      bookingState.price ??
      (slot.selectedTimes.length || Math.ceil(slot.durationMins / DEFAULT_SLOT_DURATION_MINS)) *
        basePricePerSlot;

    try {
      const result = await createMutation.mutateAsync({
        instructor_id: instructor.id,
        class_id: classId,
        product_id: product?.id || "", // Required - use product_id for direct price lookup
        lesson_type: lessonType || undefined, // Optional - for display purposes
        requested_start: requestedStart,
        requested_end: requestedEnd,
        price,
        pickup_location: pickupLocation || undefined,
        notes: notes || undefined,
      });
      return result.data;
    } catch {
      // Error is already handled by mutation onError callback
      return null;
    }
  };

  return {
    requests: listQuery.data,
    isLoading: listQuery.isLoading,
    error: listQuery.error as Error | null,
    refetch: listQuery.refetch,
    pendingCount: listQuery.data?.pending_count || 0,
    createBooking: createMutation,
    cancelBooking: cancelMutation,
    submitBooking,
    isSubmitting: createMutation.isPending,
    FeedbackModalComponent,
  };
}
