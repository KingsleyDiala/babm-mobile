/**
 * useStudentLessons Hook
 * Fetches and manages student lessons (training appointments)
 */

import React from "react";
import { useCallback, useMemo } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { format, parseISO, isToday, isTomorrow, isThisWeek } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { bookingApi } from "@/api/booking.api";
import { useAuth } from "./useAuth";
import {
  bookingQueryKeys,
  type StudentLesson,
  type CreateCancellationRequestInput,
  type CancellationRequestResult,
} from "@/types/booking";
import { useTranslation, getCurrentLocale } from "@/i18n";
import { useFeedback } from "./useFeedback";

// ============================================================
// Types
// ============================================================

/** Status filter options */
export type LessonStatusFilter = "upcoming" | "past" | "all";

export interface UseStudentLessonsOptions {
  /** Filter by status (upcoming, past, all) */
  status?: LessonStatusFilter;
  /** Filter by lesson type */
  lessonType?: string;
  /** Filter by class ID */
  classId?: string;
  /** Page number */
  page?: number;
  /** Items per page */
  limit?: number;
  /** Whether to enable the query */
  enabled?: boolean;
}

/** Cancellation mutation type */
export type CancellationMutation = UseMutationResult<
  CancellationRequestResult,
  Error,
  CreateCancellationRequestInput
>;

/** Lesson status colors mapping */
export type LessonStatus =
  | "PLANNED"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

/** Lesson type enum values */
export type LessonType =
  | "NORMAL"
  | "HIGHWAY"
  | "OVERLAND"
  | "NIGHT"
  | "SPECIAL"
  | "EXAM"
  | "THEORY";

export interface UseStudentLessonsReturn {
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
  refetch: () => Promise<void>;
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
  /** Feedback modal component - render this in your component's JSX */
  FeedbackModalComponent: React.FC;
}

// ============================================================
// Constants
// ============================================================

/** Stale time for the query (2 minutes) */
const STALE_TIME = 1000 * 60 * 2;

/** Status colors for lessons */
const STATUS_COLORS: Record<LessonStatus, string> = {
  PLANNED: "#FF9500", // warning/orange
  CONFIRMED: "#2ECC71", // success/green
  IN_PROGRESS: "#3498DB", // info/blue
  COMPLETED: "#2ECC71", // success/green
  CANCELLED: "#E74C3C", // error/red
  NO_SHOW: "#95A5A6", // gray
};

/** Default status color */
const DEFAULT_STATUS_COLOR = "#757575";

/** Lesson type translation key mapping */
const LESSON_TYPE_KEYS: Record<LessonType, string> = {
  NORMAL: "normal",
  HIGHWAY: "highway",
  OVERLAND: "overland",
  NIGHT: "night",
  SPECIAL: "special",
  EXAM: "exam",
  THEORY: "theory",
};

// ============================================================
// Hook
// ============================================================

/**
 * Hook to fetch and manage student lessons
 * Uses useAuth to get student ID automatically
 *
 * @example
 * ```tsx
 * const { lessons, upcomingLessons, nextLesson, formatLessonDate } = useStudentLessons({
 *   status: 'upcoming',
 * });
 * ```
 */
export function useStudentLessons(options: UseStudentLessonsOptions = {}): UseStudentLessonsReturn {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const locale = getCurrentLocale();
  const { showError, showSuccess, FeedbackModalComponent } = useFeedback();
  const dateLocale = useMemo(() => (locale === "de" ? de : enUS), [locale]);

  const studentId = user?.entityId ?? "";
  const { status = "all", lessonType, classId, page = 1, limit = 50, enabled = true } = options;

  // Fetch lessons
  const query = useQuery({
    queryKey: bookingQueryKeys.studentLessons(studentId, status, lessonType, classId),
    queryFn: () =>
      bookingApi.getStudentLessons(studentId, {
        status,
        lesson_type: lessonType,
        class_id: classId,
        page,
        limit,
      }),
    enabled: enabled && !!studentId,
    staleTime: STALE_TIME,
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
        showSuccess({ title: t("booking.lessonCancelled"), message: response.message });
      } else {
        showSuccess({ title: t("booking.cancellationRequested"), message: response.message });
      }
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      showError({
        title: t("common.error"),
        message: error.response?.data?.message ?? error.message,
      });
    },
  });

  // Memoized lesson lists
  const lessons = useMemo(() => query.data?.data ?? [], [query.data?.data]);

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

  // Memoized counts from query data
  const { total, upcomingCount, pastCount } = useMemo(
    () => ({
      total: query.data?.total ?? 0,
      upcomingCount: query.data?.upcoming_count ?? 0,
      pastCount: query.data?.past_count ?? 0,
    }),
    [query.data?.total, query.data?.upcoming_count, query.data?.past_count]
  );

  // Format lesson date for display
  const formatLessonDate = useCallback(
    (lesson: StudentLesson): string => {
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
  const formatLessonTime = useCallback((lesson: StudentLesson): string => {
    const start = parseISO(lesson.start);
    const end = parseISO(lesson.end);
    return `${format(start, "HH:mm")} - ${format(end, "HH:mm")}`;
  }, []);

  // Get lesson status color
  const getLessonStatusColor = useCallback((status: string): string => {
    const upperStatus = status.toUpperCase() as LessonStatus;
    return STATUS_COLORS[upperStatus] ?? DEFAULT_STATUS_COLOR;
  }, []);

  // Get localized lesson type label
  const getLessonTypeLabel = useCallback(
    (type: string): string => {
      const upperType = type.toUpperCase() as LessonType;
      const key = LESSON_TYPE_KEYS[upperType];

      if (key) {
        return t(`student.booking.lessonTypes.${key}`);
      }

      // Fallback to the raw type if no translation found
      return type;
    },
    [t]
  );

  // Stable refetch function
  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    lessons,
    upcomingLessons,
    pastLessons,
    total,
    upcomingCount,
    pastCount,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch,
    nextLesson,
    requestCancellation: cancellationMutation,
    isCancelling: cancellationMutation.isPending,
    formatLessonDate,
    formatLessonTime,
    getLessonTypeLabel,
    getLessonStatusColor,
    FeedbackModalComponent,
  };
}

// ============================================================
// Lesson Detail Hook
// ============================================================

export interface UseStudentLessonDetailReturn {
  /** Lesson data */
  lesson: StudentLesson | null;
  /** Whether loading */
  isLoading: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => Promise<void>;
}

/**
 * Hook to fetch a single lesson detail
 * Uses useAuth to get student ID automatically
 *
 * @example
 * ```tsx
 * const { lesson, isLoading, error } = useStudentLessonDetail('lesson-123');
 * ```
 */
export function useStudentLessonDetail(
  lessonId: string | undefined,
  enabled = true
): UseStudentLessonDetailReturn {
  const { user } = useAuth();
  const studentId = user?.entityId ?? "";

  const query = useQuery({
    queryKey: bookingQueryKeys.lessonDetail(lessonId ?? ""),
    queryFn: () => bookingApi.getStudentLesson(studentId, lessonId ?? ""),
    enabled: enabled && !!studentId && !!lessonId,
    staleTime: STALE_TIME,
  });

  // Stable refetch function
  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    lesson: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch,
  };
}

export default useStudentLessons;
