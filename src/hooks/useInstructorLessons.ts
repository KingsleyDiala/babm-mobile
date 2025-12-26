/**
 * useInstructorLessons Hook
 * Fetches and manages instructor lessons (training appointments)
 */

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO, isToday, isTomorrow, isThisWeek, startOfDay, endOfDay } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { instructorApi, type InstructorAppointment } from "@/api/instructor.api";
import { useAuth } from "./useAuth";
import { instructorQueryKeys } from "./useInstructorProfile";
import { getCurrentLocale } from "@/i18n";

interface UseInstructorLessonsOptions {
  /** Start date filter (ISO string) */
  start?: string;
  /** End date filter (ISO string) */
  end?: string;
  /** Filter by student ID */
  studentId?: string;
  /** Limit number of results */
  limit?: number;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseInstructorLessonsResult {
  /** All lessons */
  lessons: InstructorAppointment[];
  /** Today's lessons */
  todayLessons: InstructorAppointment[];
  /** Upcoming lessons (excluding today) */
  upcomingLessons: InstructorAppointment[];
  /** Past lessons */
  pastLessons: InstructorAppointment[];
  /** Total count */
  total: number;
  /** Today's lessons count */
  todayCount: number;
  /** Upcoming count */
  upcomingCount: number;
  /** Completed today count */
  completedTodayCount: number;
  /** Remaining today count */
  remainingTodayCount: number;
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Get next lesson */
  nextLesson: InstructorAppointment | null;
  /** Format lesson date for display */
  formatLessonDate: (lesson: InstructorAppointment) => string;
  /** Format lesson time for display */
  formatLessonTime: (lesson: InstructorAppointment) => string;
  /** Get lesson type label */
  getLessonTypeLabel: (type: string) => string;
  /** Get lesson status color */
  getLessonStatusColor: (status: string) => string;
  /** Check if lesson is happening now */
  isLessonNow: (lesson: InstructorAppointment) => boolean;
  /** Get lessons grouped by date */
  groupedLessons: Record<string, InstructorAppointment[]>;
  /** Get dates that have lessons (for calendar) */
  lessonDates: Set<string>;
}

/**
 * Hook to fetch and manage instructor lessons
 * Uses useAuth to get instructor ID automatically
 */
export function useInstructorLessons(
  options: UseInstructorLessonsOptions = {}
): UseInstructorLessonsResult {
  const { user } = useAuth();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const instructorId = user?.entityId || "";
  const { start, end, studentId, limit, enabled = true } = options;

  // Fetch lessons
  const query = useQuery({
    queryKey: [...instructorQueryKeys.appointments(instructorId), start, end, studentId, limit],
    queryFn: () =>
      instructorApi.getAppointments(instructorId, {
        start,
        end,
        student_id: studentId,
        limit,
      }),
    enabled: enabled && !!instructorId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Memoized lesson lists
  const lessons = useMemo(() => query.data || [], [query.data]);

  // Today's lessons
  const todayLessons = useMemo(() => {
    const today = new Date();
    const todayStart = startOfDay(today);
    const todayEnd = endOfDay(today);

    return lessons
      .filter((lesson) => {
        const lessonDate = parseISO(lesson.start);
        return lessonDate >= todayStart && lessonDate <= todayEnd;
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }, [lessons]);

  // Completed today
  const completedTodayCount = useMemo(
    () => todayLessons.filter((l) => l.status === "COMPLETED").length,
    [todayLessons]
  );

  // Remaining today (not completed or cancelled)
  const remainingTodayCount = useMemo(
    () => todayLessons.filter((l) => l.status !== "COMPLETED" && l.status !== "CANCELLED").length,
    [todayLessons]
  );

  // Upcoming lessons (future, excluding today)
  const upcomingLessons = useMemo(() => {
    const today = endOfDay(new Date());

    return lessons
      .filter((lesson) => {
        const lessonDate = parseISO(lesson.start);
        return lessonDate > today && lesson.status !== "CANCELLED";
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }, [lessons]);

  // Past lessons
  const pastLessons = useMemo(() => {
    const today = startOfDay(new Date());

    return lessons
      .filter((lesson) => {
        const lessonDate = parseISO(lesson.start);
        return lessonDate < today;
      })
      .sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime());
  }, [lessons]);

  // Next lesson (first non-completed lesson today or future)
  const nextLesson = useMemo(() => {
    const now = new Date();
    const allUpcoming = [...todayLessons, ...upcomingLessons].filter(
      (l) => l.status !== "COMPLETED" && l.status !== "CANCELLED" && parseISO(l.start) >= now
    );
    return allUpcoming[0] ?? null;
  }, [todayLessons, upcomingLessons]);

  // Group lessons by date
  const groupedLessons = useMemo(() => {
    const groups: Record<string, InstructorAppointment[]> = {};

    lessons.forEach((lesson) => {
      const lessonDate = parseISO(lesson.start);
      const isTodayLesson = isToday(lessonDate);
      const isTomorrowLesson = isTomorrow(lessonDate);

      let dateLabel: string;
      if (isTodayLesson) {
        dateLabel = locale === "de" ? "Heute" : "Today";
      } else if (isTomorrowLesson) {
        dateLabel = locale === "de" ? "Morgen" : "Tomorrow";
      } else if (isThisWeek(lessonDate)) {
        dateLabel = format(lessonDate, "EEEE", { locale: dateLocale });
      } else {
        dateLabel = format(lessonDate, "EEEE, d. MMMM", { locale: dateLocale });
      }

      const existingGroup = groups[dateLabel];
      if (existingGroup) {
        existingGroup.push(lesson);
      } else {
        groups[dateLabel] = [lesson];
      }
    });

    // Sort lessons within each group by time
    Object.keys(groups).forEach((key) => {
      const group = groups[key];
      if (group) {
        group.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
      }
    });

    return groups;
  }, [lessons, locale, dateLocale]);

  // Dates that have lessons (for calendar dots)
  const lessonDates = useMemo(() => {
    const dates = new Set<string>();
    lessons.forEach((lesson) => {
      const date = parseISO(lesson.start);
      dates.add(`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`);
    });
    return dates;
  }, [lessons]);

  // Format lesson date for display
  const formatLessonDate = useCallback(
    (lesson: InstructorAppointment) => {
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
  const formatLessonTime = useCallback((lesson: InstructorAppointment) => {
    const start = parseISO(lesson.start);
    const end = parseISO(lesson.end);
    return `${format(start, "HH:mm")} - ${format(end, "HH:mm")}`;
  }, []);

  // Get lesson type label (German)
  const getLessonTypeLabel = useCallback((type: string) => {
    const typeLabels: Record<string, string> = {
      NORMAL: "Normale Fahrstunde",
      HIGHWAY: "Autobahnfahrt",
      OVERLAND: "Überlandfahrt",
      NIGHT: "Nachtfahrt",
      SPECIAL: "Sonderfahrt",
      EXAM: "Prüfungsvorbereitung",
      FIRST: "Erste Fahrstunde",
      PARKING: "Einparken",
      CITY: "Stadtfahrt",
      BASIC: "Grundfahrübungen",
    };
    return typeLabels[type.toUpperCase()] || type;
  }, []);

  // Get lesson status color
  const getLessonStatusColor = useCallback((status: string) => {
    const statusColors: Record<string, string> = {
      PLANNED: "#FF9500",
      CONFIRMED: "#16A085",
      PENDING: "#F39C12",
      IN_PROGRESS: "#3498DB",
      COMPLETED: "#2ECC71",
      CANCELLED: "#E74C3C",
      NO_SHOW: "#95A5A6",
    };
    return statusColors[status.toUpperCase()] || "#757575";
  }, []);

  // Check if lesson is happening now
  const isLessonNow = useCallback((lesson: InstructorAppointment) => {
    const now = new Date();
    const start = parseISO(lesson.start);
    const end = parseISO(lesson.end);
    return now >= start && now <= end;
  }, []);

  return {
    lessons,
    todayLessons,
    upcomingLessons,
    pastLessons,
    total: lessons.length,
    todayCount: todayLessons.length,
    upcomingCount: upcomingLessons.length,
    completedTodayCount,
    remainingTodayCount,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
    nextLesson,
    formatLessonDate,
    formatLessonTime,
    getLessonTypeLabel,
    getLessonStatusColor,
    isLessonNow,
    groupedLessons,
    lessonDates,
  };
}

export default useInstructorLessons;
