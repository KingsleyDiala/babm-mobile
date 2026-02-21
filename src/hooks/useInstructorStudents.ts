/**
 * useInstructorStudents Hook
 * Fetches and manages instructor's students list
 */

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { instructorApi, type InstructorStudent } from "@/api/instructor.api";
import { useAuth } from "./useAuth";
import { instructorQueryKeys } from "./useInstructorProfile";
import { getCurrentLocale } from "@/i18n";

type StudentStatus = "active" | "completed" | "inactive" | "all";

interface UseInstructorStudentsOptions {
  /** Filter by status */
  status?: StudentStatus;
  /** Search query */
  search?: string;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseInstructorStudentsResult {
  /** All students */
  students: InstructorStudent[];
  /** Active students (with upcoming lessons) */
  activeStudents: InstructorStudent[];
  /** Completed students (finished training) */
  completedStudents: InstructorStudent[];
  /** Inactive students (no recent activity) */
  inactiveStudents: InstructorStudent[];
  /** Total count */
  total: number;
  /** Active count */
  activeCount: number;
  /** Completed count */
  completedCount: number;
  /** Inactive count */
  inactiveCount: number;
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Get student full name */
  getStudentName: (student: InstructorStudent) => string;
  /** Format next lesson date */
  formatNextLesson: (student: InstructorStudent) => string | null;
  /** Get student progress percentage */
  getProgressPercentage: (student: InstructorStudent) => number;
  /** Get student status */
  getStudentStatus: (student: InstructorStudent) => StudentStatus;
}

// Query key for students
export const instructorStudentsQueryKey = (instructorId: string) => [
  ...instructorQueryKeys.all,
  "students",
  instructorId,
];

/**
 * Hook to fetch and manage instructor's students
 * Uses useAuth to get instructor ID automatically
 */
export function useInstructorStudents(
  options: UseInstructorStudentsOptions = {}
): UseInstructorStudentsResult {
  const { user } = useAuth();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const instructorId = user?.entityId || "";
  const { status = "all", search = "", enabled = true } = options;

  // Fetch students from instructor profile
  const query = useQuery({
    queryKey: instructorStudentsQueryKey(instructorId),
    queryFn: () => instructorApi.getStudents(instructorId),
    enabled: enabled && !!instructorId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Get student status based on training progress
  const getStudentStatus = useCallback((student: InstructorStudent): StudentStatus => {
    // If completed hours equals or exceeds total hours, student is completed
    if (student.completed_hours && student.total_hours) {
      if (student.completed_hours >= student.total_hours) {
        return "completed";
      }
    }

    // If student has status field
    if (student.status) {
      const statusLower = student.status.toLowerCase();
      if (statusLower === "completed" || statusLower === "graduated") {
        return "completed";
      }
      if (statusLower === "inactive" || statusLower === "paused") {
        return "inactive";
      }
    }

    // Check if student has any upcoming appointments
    if (student.next_appointment) {
      return "active";
    }

    // Default to active
    return "active";
  }, []);

  // Get student full name
  const getStudentName = useCallback((student: InstructorStudent) => {
    return `${student.first_name} ${student.last_name}`.trim();
  }, []);

  // Format next lesson date
  const formatNextLesson = useCallback(
    (student: InstructorStudent): string | null => {
      if (!student.next_appointment) {
        return null;
      }

      const date = parseISO(student.next_appointment.start);
      const dateStr = format(date, "d. MMM", { locale: dateLocale });
      const timeStr = format(date, "HH:mm");
      return `${dateStr}, ${timeStr}`;
    },
    [dateLocale]
  );

  // Get progress percentage
  const getProgressPercentage = useCallback((student: InstructorStudent) => {
    const completed = student.completed_hours || 0;
    const total = student.total_hours || 40; // Default 40 hours
    return Math.min((completed / total) * 100, 100);
  }, []);

  // Memoized student lists
  const students = useMemo(() => {
    let result = query.data || [];

    // Apply search filter
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      result = result.filter((s) => {
        const name = `${s.first_name} ${s.last_name}`.toLowerCase();
        return name.includes(searchLower) || s.email?.toLowerCase().includes(searchLower);
      });
    }

    // Apply status filter
    if (status !== "all") {
      result = result.filter((s) => getStudentStatus(s) === status);
    }

    return result;
  }, [query.data, search, status, getStudentStatus]);

  // Active students
  const activeStudents = useMemo(
    () => (query.data || []).filter((s) => getStudentStatus(s) === "active"),
    [query.data, getStudentStatus]
  );

  // Completed students
  const completedStudents = useMemo(
    () => (query.data || []).filter((s) => getStudentStatus(s) === "completed"),
    [query.data, getStudentStatus]
  );

  // Inactive students
  const inactiveStudents = useMemo(
    () => (query.data || []).filter((s) => getStudentStatus(s) === "inactive"),
    [query.data, getStudentStatus]
  );

  return {
    students,
    activeStudents,
    completedStudents,
    inactiveStudents,
    total: query.data?.length || 0,
    activeCount: activeStudents.length,
    completedCount: completedStudents.length,
    inactiveCount: inactiveStudents.length,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
    getStudentName,
    formatNextLesson,
    getProgressPercentage,
    getStudentStatus,
  };
}

export default useInstructorStudents;
