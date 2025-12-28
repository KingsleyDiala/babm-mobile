/**
 * useStudentLessons Hook
 * Fetches and manages student lessons (training appointments)
 */

import { useCallback, useMemo } from "react";
import { Alert } from "react-native";
import { useMutation, useQuery, useQueryClient, UseMutationResult } from "@tanstack/react-query";
import { format, parseISO, isToday, isTomorrow, isThisWeek } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { bookingApi } from "@/api/booking.api";
import { useAuth } from "./useAuth";
import {
  bookingQueryKeys,
  getLessonTypeLabel as getTypeLabelOriginal,
  type StudentLesson,
  type CreateCancellationRequestInput,
  type CancellationRequestResult,
} from "@/types/booking";
import type { LessonType } from "@/types/common";
import { useTranslation, getCurrentLocale } from "@/i18n";

// Wrapper that accepts string and casts to LessonType
const getLessonTypeLabel = (type: string): string => getTypeLabelOriginal(type as LessonType);

interface UseStudentLessonsOptions {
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
  /** Upcoming lessons only */
  upcomingLessons: StudentLesson[];
  /** Past lessons only */
  pastLessons: StudentLesson[];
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
  /** Format lesson date for display */
  formatLessonDate: (lesson: StudentLesson) => string;
  /** Format lesson time for display */
  formatLessonTime: (lesson: StudentLesson) => string;
  /** Get lesson type label */
  getLessonTypeLabel: (type: string) => string;
  /** Get lesson status color */
  getLessonStatusColor: (status: string) => string;
}

/**
 * Hook to fetch and manage student lessons
 * Uses useAuth to get student ID automatically
 */
export function useStudentLessons(options: UseStudentLessonsOptions = {}): UseStudentLessonsResult {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const studentId = user?.entityId || "";
  const { status = "all", lessonType, page = 1, limit = 50, enabled = true } = options;

  // Fetch lessons
  const query = useQuery({
    queryKey: bookingQueryKeys.studentLessons(studentId, status, lessonType),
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

  // Memoized lesson lists
  const lessons = useMemo(() => query.data?.data || [], [query.data?.data]);

  // Upcoming lessons: soonest first (ascending by date)
  const upcomingLessons = useMemo(
    () =>
      lessons
        .filter((lesson) => !lesson.is_past && lesson.status !== "CANCELLED")
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()),
    [lessons]
  );

  // Past lessons: most recent first (descending by date)
  const pastLessons = useMemo(
    () =>
      lessons
        .filter((lesson) => lesson.is_past)
        .sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime()),
    [lessons]
  );

  // Get the next upcoming lesson (already sorted, first one is soonest)
  const nextLesson = useMemo(() => upcomingLessons[0] ?? null, [upcomingLessons]);

  // Format lesson date for display
  const formatLessonDate = useCallback(
    (lesson: StudentLesson) => {
      const date = parseISO(lesson.start);

      if (isToday(date)) {
        return locale === "de" ? "Heute" : "Today";
      }
      if (isTomorrow(date)) {
        return locale === "de" ? "Morgen" : "Tomorrow";
      }
      if (isThisWeek(date)) {
        return format(date, "EEEE", { locale: dateLocale });
      }

      return format(date, "EEE, dd. MMM", { locale: dateLocale });
    },
    [locale, dateLocale]
  );

  // Format lesson time for display
  const formatLessonTime = useCallback((lesson: StudentLesson) => {
    const start = parseISO(lesson.start);
    const end = parseISO(lesson.end);
    return `${format(start, "HH:mm")} - ${format(end, "HH:mm")}`;
  }, []);

  // Get lesson status color
  const getLessonStatusColor = useCallback((status: string) => {
    const statusColors: Record<string, string> = {
      PLANNED: "#FF9500", // warning/orange
      CONFIRMED: "#2ECC71", // success/green
      IN_PROGRESS: "#3498DB", // info/blue
      COMPLETED: "#2ECC71", // success/green
      CANCELLED: "#E74C3C", // error/red
      NO_SHOW: "#95A5A6", // gray
    };

    return statusColors[status.toUpperCase()] || "#757575";
  }, []);

  return {
    lessons,
    upcomingLessons,
    pastLessons,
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
    formatLessonDate,
    formatLessonTime,
    getLessonTypeLabel,
    getLessonStatusColor,
  };
}

/**
 * Hook to fetch a single lesson detail
 * Uses useAuth to get student ID automatically
 */
export function useStudentLessonDetail(lessonId: string | undefined, enabled = true) {
  const { user } = useAuth();
  const studentId = user?.entityId || "";

  const query = useQuery({
    queryKey: bookingQueryKeys.lessonDetail(lessonId || ""),
    queryFn: () => bookingApi.getStudentLesson(studentId, lessonId || ""),
    enabled: enabled && !!studentId && !!lessonId,
    staleTime: 1000 * 60 * 2,
  });

  return {
    lesson: query.data || null,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}

export default useStudentLessons;
