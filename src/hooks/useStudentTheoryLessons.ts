/**
 * useStudentTheoryLessons Hook
 * Fetches student's theory lessons from the TrainingCourse/Lesson system
 * These are different from driving lessons (TrainingAppointment)
 */

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO, isToday, isTomorrow, isThisWeek } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { bookingApi } from "@/api/booking.api";
import { useAuth } from "./useAuth";
import { bookingQueryKeys, type StudentTheoryLesson } from "@/types/booking";
import { getCurrentLocale } from "@/i18n";

interface UseStudentTheoryLessonsOptions {
  /** Filter by status (upcoming, past, all) */
  status?: "upcoming" | "past" | "all";
  /** Filter by class ID */
  classId?: string;
  /** Page number */
  page?: number;
  /** Items per page */
  limit?: number;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseStudentTheoryLessonsResult {
  /** All theory lessons */
  lessons: StudentTheoryLesson[];
  /** Upcoming lessons only */
  upcomingLessons: StudentTheoryLesson[];
  /** Past lessons only */
  pastLessons: StudentTheoryLesson[];
  /** Total count */
  total: number;
  /** Upcoming count */
  upcomingCount: number;
  /** Past count */
  pastCount: number;
  /** Completed (attended) count */
  completedCount: number;
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Format lesson date for display */
  formatLessonDate: (lesson: StudentTheoryLesson) => string;
  /** Format lesson time for display */
  formatLessonTime: (lesson: StudentTheoryLesson) => string;
  /** Get attendance status label */
  getAttendanceStatusLabel: (status: string) => string;
  /** Get attendance status color */
  getAttendanceStatusColor: (status: string) => string;
}

/**
 * Hook to fetch and manage student theory lessons
 * Uses useAuth to get student ID automatically
 */
export function useStudentTheoryLessons(
  options: UseStudentTheoryLessonsOptions = {}
): UseStudentTheoryLessonsResult {
  const { user } = useAuth();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const studentId = user?.entityId || "";
  const { status = "all", classId, page = 1, limit = 50, enabled = true } = options;

  // Fetch theory lessons
  const query = useQuery({
    queryKey: bookingQueryKeys.studentTheoryLessons(studentId, status, classId),
    queryFn: () =>
      bookingApi.getStudentTheoryLessons(studentId, {
        status,
        class_id: classId,
        page,
        limit,
      }),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 2, // 2 minutes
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

  // Format lesson date for display
  const formatLessonDate = useCallback(
    (lesson: StudentTheoryLesson) => {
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
  const formatLessonTime = useCallback((lesson: StudentTheoryLesson) => {
    const start = parseISO(lesson.start);
    const end = parseISO(lesson.end);
    return `${format(start, "HH:mm")} - ${format(end, "HH:mm")}`;
  }, []);

  // Get attendance status label
  const getAttendanceStatusLabel = useCallback(
    (status: string) => {
      const labels: Record<string, Record<string, string>> = {
        de: {
          PENDING: "Ausstehend",
          PRESENT: "Anwesend",
          ABSENT: "Abwesend",
          EXCUSED: "Entschuldigt",
        },
        en: {
          PENDING: "Pending",
          PRESENT: "Present",
          ABSENT: "Absent",
          EXCUSED: "Excused",
        },
      };
      return labels[locale]?.[status] || status;
    },
    [locale]
  );

  // Get attendance status color
  const getAttendanceStatusColor = useCallback((status: string) => {
    const statusColors: Record<string, string> = {
      PENDING: "#FF9500", // warning/orange
      PRESENT: "#2ECC71", // success/green
      ABSENT: "#E74C3C", // error/red
      EXCUSED: "#3498DB", // info/blue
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
    completedCount: query.data?.completed_count || 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
    formatLessonDate,
    formatLessonTime,
    getAttendanceStatusLabel,
    getAttendanceStatusColor,
  };
}

export default useStudentTheoryLessons;
