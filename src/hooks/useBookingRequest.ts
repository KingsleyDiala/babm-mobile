/**
 * useBookingRequest Hook
 * Manages booking request creation and listing
 */

import { Alert } from "react-native";
import { useMutation, useQuery, useQueryClient, UseMutationResult } from "@tanstack/react-query";
import { useAtom, useSetAtom } from "jotai";

import { bookingApi } from "@/api/booking.api";
import {
  bookingQueryKeys,
  type CreateBookingRequestInput,
  type BookingRequest,
} from "@/types/booking";
import { bookingStateAtom, setBookingStepAtom } from "@/store/booking.atom";
import { useTranslation } from "@/i18n";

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
  /** Submit the current booking from wizard state */
  submitBooking: () => Promise<void>;
  /** Whether submission is in progress */
  isSubmitting: boolean;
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
  const setStep = useSetAtom(setBookingStepAtom);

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

      // Move to success step - no dialog needed, success screen handles UI
      setStep("success");
    },
    onError: (error: ApiError) => {
      Alert.alert(
        t("common.error"),
        error.response?.data?.message || error.message || t("booking.requestFailed")
      );
    },
  });

  // Cancel booking mutation
  const cancelMutation = useMutation({
    mutationFn: (requestId: string) => bookingApi.cancelBookingRequest(requestId),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: bookingQueryKeys.bookingRequests(studentId) });
      Alert.alert(t("booking.cancelled"), response.message);
    },
    onError: (error: ApiError) => {
      Alert.alert(t("common.error"), error.response?.data?.message || error.message);
    },
  });

  // Submit booking from wizard state
  // Errors are handled silently with Alert dialogs - no exceptions thrown
  const submitBooking = async () => {
    const { product, lessonType, instructor, slot, pickupLocation, notes } = bookingState;

    // Validate required fields - prefer product but allow lessonType fallback
    if ((!product && !lessonType) || !instructor || !slot) {
      Alert.alert(t("common.error"), t("booking.incompleteData"));
      return;
    }

    if (!classId) {
      Alert.alert(t("common.error"), t("booking.noClassAssigned"));
      return;
    }

    // Build datetime from slot data
    const requestedStart = `${slot.date}T${slot.startTime}:00`;
    const requestedEnd = `${slot.date}T${slot.endTime}:00`;

    // Calculate price based on number of slots selected
    const numberOfSlots =
      slot.selectedTimes.length || Math.ceil(slot.durationMins / DEFAULT_SLOT_DURATION_MINS);
    const price = numberOfSlots * basePricePerSlot;

    try {
      await createMutation.mutateAsync({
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
    } catch {
      // Error is already handled by mutation onError callback
      // Silently catch to prevent unhandled rejection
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
  };
}
