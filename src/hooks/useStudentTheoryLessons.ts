/**
 * useStudentTheoryLessons Hook
 * Fetches student's theory lessons from the TrainingCourse/Lesson system
 * These are different from driving lessons (TrainingAppointment)
 *
 * Performance optimization:
 * - Fetches ALL lessons once and caches aggressively (5min stale, 15min gc)
 * - Class filtering is done client-side for instant switching
 * - Uses keepPreviousData for smooth transitions
 */

import { useCallback, useMemo } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { format, parseISO, isToday, isTomorrow, isThisWeek } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { bookingApi } from "@/api/booking.api";
import { useAuth } from "./useAuth";
import { bookingQueryKeys, type StudentTheoryLesson } from "@/types/booking";
import { getCurrentLocale } from "@/i18n";

interface UseStudentTheoryLessonsOptions {
  /** Filter by status (upcoming, past, all) */
  status?: "upcoming" | "past" | "all";
  /** Filter by class ID (client-side filtering for instant switching) */
  classId?: string;
  /** Page number */
  page?: number;
  /** Items per page */
  limit?: number;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseStudentTheoryLessonsResult {
  /** All theory lessons (filtered by classId if provided) */
  lessons: StudentTheoryLesson[];
  /** Upcoming lessons only */
  upcomingLessons: StudentTheoryLesson[];
  /** Past lessons only */
  pastLessons: StudentTheoryLesson[];
  /** Total count (filtered) */
  total: number;
  /** Upcoming count */
  upcomingCount: number;
  /** Past count */
  pastCount: number;
  /** Completed (attended) count */
  completedCount: number;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching (including background refetch) */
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

// Cache times for theory lessons (don't change frequently)
const STALE_TIME = 1000 * 60 * 5; // 5 minutes - data considered fresh
const GC_TIME = 1000 * 60 * 15; // 15 minutes - keep in cache after becoming unused

/**
 * Hook to fetch and manage student theory lessons
 * Uses useAuth to get student ID automatically
 *
 * Optimization: Fetches ALL lessons once, then filters client-side by classId.
 * This makes class switching instant without additional API calls.
 */
export function useStudentTheoryLessons(
  options: UseStudentTheoryLessonsOptions = {}
): UseStudentTheoryLessonsResult {
  const { user } = useAuth();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const studentId = user?.entityId || "";
  const { status = "all", classId, page = 1, limit = 100, enabled = true } = options;

  // Fetch ALL theory lessons (without classId filter) for client-side filtering
  // This allows instant class switching without new API calls
  const query = useQuery({
    // Query key doesn't include classId - we fetch all and filter client-side
    queryKey: bookingQueryKeys.studentTheoryLessons(studentId, status),
    queryFn: () =>
      bookingApi.getStudentTheoryLessons(studentId, {
        status,
        // Don't pass class_id - we want ALL lessons for client-side filtering
        page,
        limit,
      }),
    enabled: enabled && !!studentId,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    // Keep showing previous data while refetching for smooth UX
    placeholderData: keepPreviousData,
  });

  // Raw lessons from API (unfiltered)
  const allLessons = useMemo(() => query.data?.data || [], [query.data?.data]);

  // Apply client-side class filter for instant switching
  const lessons = useMemo(() => {
    if (!classId) return allLessons;
    return allLessons.filter((lesson) => lesson.class?.id === classId);
  }, [allLessons, classId]);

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

  // Calculate completed count from filtered lessons
  const completedCount = useMemo(
    () => lessons.filter((lesson) => lesson.attendance_status === "PRESENT").length,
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
    // Use locally computed counts from filtered lessons for accurate numbers
    total: lessons.length,
    upcomingCount: upcomingLessons.length,
    pastCount: pastLessons.length,
    completedCount,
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
