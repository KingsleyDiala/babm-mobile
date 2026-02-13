/**
 * useInstructorTheoryLessons Hook
 * Fetches instructor's theory lessons from the Lesson table
 *
 * Performance optimization:
 * - Fetches ALL lessons once and caches aggressively (5min stale, 15min gc)
 * - Upcoming/past filtering is done client-side for instant tab switching
 * - Uses keepPreviousData for smooth transitions
 */

import { useCallback, useMemo } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { format, parseISO, isToday, isTomorrow, isThisWeek, differenceInMinutes } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { getInstructorTheoryLessons, type InstructorTheoryLesson } from "@/api/instructor.api";
import { useAuth } from "./useAuth";
import { getCurrentLocale } from "@/i18n";

interface UseInstructorTheoryLessonsOptions {
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseInstructorTheoryLessonsResult {
  /** All theory lessons */
  lessons: InstructorTheoryLesson[];
  /** Upcoming lessons only (soonest first) */
  upcomingLessons: InstructorTheoryLesson[];
  /** Past lessons only (most recent first) */
  pastLessons: InstructorTheoryLesson[];
  /** Total count */
  total: number;
  /** Upcoming count */
  upcomingCount: number;
  /** Past count */
  pastCount: number;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching (including background refetch) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Format lesson date for display */
  formatLessonDate: (lesson: InstructorTheoryLesson) => string;
  /** Format lesson time for display */
  formatLessonTime: (lesson: InstructorTheoryLesson) => string;
  /** Calculate lesson duration in minutes */
  getLessonDuration: (lesson: InstructorTheoryLesson) => number;
}

// Cache times for theory lessons (don't change frequently)
const STALE_TIME = 1000 * 60 * 5; // 5 minutes - data considered fresh
const GC_TIME = 1000 * 60 * 15; // 15 minutes - keep in cache after becoming unused

/**
 * Hook to fetch and manage instructor theory lessons
 * Uses useAuth to get instructor ID automatically
 */
export function useInstructorTheoryLessons(
  options: UseInstructorTheoryLessonsOptions = {}
): UseInstructorTheoryLessonsResult {
  const { user } = useAuth();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const instructorId = user?.entityId || "";
  const { enabled = true } = options;

  // Fetch ALL theory lessons once for client-side filtering
  const query = useQuery({
    queryKey: ["instructorTheoryLessons", instructorId],
    queryFn: () =>
      getInstructorTheoryLessons(instructorId, {
        status: "all",
        limit: 200,
      }),
    enabled: enabled && !!instructorId,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  const allLessons = useMemo(() => query.data?.data || [], [query.data?.data]);

  // Upcoming lessons: soonest first (ascending by date)
  const upcomingLessons = useMemo(
    () =>
      allLessons
        .filter((lesson) => !lesson.is_past && lesson.status !== "CANCELLED")
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()),
    [allLessons]
  );

  // Past lessons: most recent first (descending by date)
  const pastLessons = useMemo(
    () =>
      allLessons
        .filter((lesson) => lesson.is_past)
        .sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime()),
    [allLessons]
  );

  // Format lesson date for display
  const formatLessonDate = useCallback(
    (lesson: InstructorTheoryLesson) => {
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
  const formatLessonTime = useCallback((lesson: InstructorTheoryLesson) => {
    const start = parseISO(lesson.start);
    const end = parseISO(lesson.end);
    return `${format(start, "HH:mm")} - ${format(end, "HH:mm")}`;
  }, []);

  // Calculate lesson duration in minutes
  const getLessonDuration = useCallback((lesson: InstructorTheoryLesson) => {
    return differenceInMinutes(parseISO(lesson.end), parseISO(lesson.start));
  }, []);

  return {
    lessons: allLessons,
    upcomingLessons,
    pastLessons,
    total: allLessons.length,
    upcomingCount: upcomingLessons.length,
    pastCount: pastLessons.length,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
    formatLessonDate,
    formatLessonTime,
    getLessonDuration,
  };
}

export default useInstructorTheoryLessons;
