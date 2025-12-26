/**
 * useStudentLessons Hook
 * Fetches and manages student lessons (training appointments)
 */

import { Alert } from "react-native";
import { useMutation, useQuery, useQueryClient, UseMutationResult } from "@tanstack/react-query";

import { bookingApi } from "@/api/booking.api";
import {
  bookingQueryKeys,
  type StudentLesson,
  type CreateCancellationRequestInput,
  type CancellationRequestResult,
} from "@/types/booking";
import { useTranslation } from "@/i18n";

interface UseStudentLessonsOptions {
  /** Student ID */
  studentId: string;
  /** Filter by status (upcoming, past, all) */
  status?: "upcoming" | "past" | "all";
  /** Filter by lesson type */
  lessonType?: string;
  /** Page number */
  page?: number;
  /** Items per page */
  limit?: number;
  /** Whether to enable the query */
  enabled?: boolean;
}

type CancellationMutation = UseMutationResult<
  CancellationRequestResult,
  Error,
  CreateCancellationRequestInput
>;

interface UseStudentLessonsResult {
  /** Lessons list */
  lessons: StudentLesson[];
  /** Total count */
  total: number;
  /** Upcoming lessons count */
  upcomingCount: number;
  /** Past lessons count */
  pastCount: number;
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Get next lesson */
  nextLesson: StudentLesson | null;
  /** Request cancellation mutation */
  requestCancellation: CancellationMutation;
  /** Whether cancellation is in progress */
  isCancelling: boolean;
}

/**
 * Hook to fetch and manage student lessons
 * Used for viewing upcoming/past lessons and requesting cancellations
 */
export function useStudentLessons({
  studentId,
  status = "upcoming",
  lessonType,
  page = 1,
  limit = 20,
  enabled = true,
}: UseStudentLessonsOptions): UseStudentLessonsResult {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Fetch lessons
  const query = useQuery({
    queryKey: bookingQueryKeys.studentLessons(studentId, status),
    queryFn: () =>
      bookingApi.getStudentLessons(studentId, {
        status,
        lesson_type: lessonType,
        page,
        limit,
      }),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Request cancellation mutation
  const cancellationMutation = useMutation({
    mutationFn: (data: CreateCancellationRequestInput) =>
      bookingApi.requestLessonCancellation(studentId, data),
    onSuccess: (response) => {
      // Invalidate lessons query to refresh the list
      queryClient.invalidateQueries({ queryKey: bookingQueryKeys.studentLessons(studentId) });

      // Show appropriate message based on result
      if (response.auto_cancelled) {
        Alert.alert(t("booking.lessonCancelled"), response.message);
      } else {
        Alert.alert(t("booking.cancellationRequested"), response.message);
      }
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      Alert.alert(t("common.error"), error.response?.data?.message || error.message);
    },
  });

  // Get the next upcoming lesson
  const nextLesson: StudentLesson | null =
    status === "upcoming" && query.data?.data && query.data.data.length > 0
      ? (query.data.data[0] ?? null)
      : null;

  return {
    lessons: query.data?.data || [],
    total: query.data?.total || 0,
    upcomingCount: query.data?.upcoming_count || 0,
    pastCount: query.data?.past_count || 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
    nextLesson,
    requestCancellation: cancellationMutation,
    isCancelling: cancellationMutation.isPending,
  };
}

/**
 * Hook to fetch a single lesson detail
 */
export function useStudentLessonDetail(studentId: string, lessonId: string, enabled = true) {
  const query = useQuery({
    queryKey: bookingQueryKeys.lessonDetail(lessonId),
    queryFn: () => bookingApi.getStudentLesson(studentId, lessonId),
    enabled: enabled && !!studentId && !!lessonId,
    staleTime: 1000 * 60 * 2,
  });

  return {
    lesson: query.data,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
