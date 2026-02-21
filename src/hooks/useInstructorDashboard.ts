/**
 * useInstructorDashboard Hook
 * Aggregates dashboard statistics for the instructor home screen
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { parseISO, startOfWeek, endOfWeek, differenceInMinutes } from "date-fns";

import { useAuth } from "./useAuth";
import { instructorQueryKeys } from "./useInstructorProfile";
import {
  instructorApi,
  type InstructorAppointment,
  getStudentRequestCounts,
} from "@/api/instructor.api";
import { getPendingRequestsCount } from "@/api/booking.api";
import { apiClient } from "@/api/client";

interface DashboardStats {
  /** Number of all pending requests (booking requests + student transfer requests) */
  pendingRequestsCount: number;
  /** Number of active students */
  activeStudentsCount: number;
  /** Total teaching hours this week */
  weeklyHours: number;
  /** Total teaching hours last week (for comparison) */
  lastWeekHours: number;
  /** Weekly hours trend (positive = more, negative = less) */
  weeklyHoursTrend: number;
  /** Number of unread notifications */
  unreadNotificationsCount: number;
}

interface UseInstructorDashboardResult {
  /** Dashboard statistics */
  stats: DashboardStats;
  /** Whether data is loading */
  isLoading: boolean;
  /** Whether any query is fetching */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch all data */
  refetch: () => void;
  /** Whether pending requests count is loading */
  isPendingRequestsLoading: boolean;
  /** Whether students count is loading */
  isStudentsLoading: boolean;
  /** Whether hours data is loading */
  isHoursLoading: boolean;
  /** Whether notifications count is loading */
  isNotificationsLoading: boolean;
  /** Whether student requests count is loading */
  isStudentRequestsLoading: boolean;
}

// Query keys for dashboard
export const dashboardQueryKeys = {
  all: ["instructorDashboard"] as const,
  pendingRequests: () => [...dashboardQueryKeys.all, "pendingRequests"] as const,
  weeklyAppointments: (instructorId: string, start: string, end: string) =>
    [...dashboardQueryKeys.all, "weeklyAppointments", instructorId, start, end] as const,
  students: (instructorId: string) =>
    [...dashboardQueryKeys.all, "students", instructorId] as const,
  notifications: () => [...dashboardQueryKeys.all, "notifications"] as const,
  studentRequests: (instructorId: string) =>
    [...dashboardQueryKeys.all, "studentRequests", instructorId] as const,
};

/**
 * Calculate total hours from appointments
 */
function calculateTotalHours(appointments: InstructorAppointment[]): number {
  return appointments.reduce((total, apt) => {
    const start = parseISO(apt.start);
    const end = parseISO(apt.end);
    const minutes = differenceInMinutes(end, start);
    return total + minutes / 60;
  }, 0);
}

/**
 * Hook to fetch aggregated dashboard statistics
 */
export function useInstructorDashboard(): UseInstructorDashboardResult {
  const { user } = useAuth();
  const instructorId = user?.entityId || "";

  // Calculate week ranges
  const weekRange = useMemo(() => {
    const now = new Date();
    const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 }); // Monday
    const thisWeekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);
    const lastWeekEnd = new Date(thisWeekEnd);
    lastWeekEnd.setDate(lastWeekEnd.getDate() - 7);

    return {
      thisWeek: {
        start: thisWeekStart.toISOString(),
        end: thisWeekEnd.toISOString(),
      },
      lastWeek: {
        start: lastWeekStart.toISOString(),
        end: lastWeekEnd.toISOString(),
      },
    };
  }, []);

  // Fetch pending requests count
  const pendingRequestsQuery = useQuery({
    queryKey: dashboardQueryKeys.pendingRequests(),
    queryFn: getPendingRequestsCount,
    enabled: !!instructorId,
    staleTime: 30000, // 30 seconds
  });

  // Fetch this week's appointments for hours calculation
  const thisWeekAppointmentsQuery = useQuery({
    queryKey: dashboardQueryKeys.weeklyAppointments(
      instructorId,
      weekRange.thisWeek.start,
      weekRange.thisWeek.end
    ),
    queryFn: () =>
      instructorApi.getAppointments(instructorId, {
        start: weekRange.thisWeek.start,
        end: weekRange.thisWeek.end,
      }),
    enabled: !!instructorId,
    staleTime: 60000, // 1 minute
  });

  // Fetch last week's appointments for comparison
  const lastWeekAppointmentsQuery = useQuery({
    queryKey: dashboardQueryKeys.weeklyAppointments(
      instructorId,
      weekRange.lastWeek.start,
      weekRange.lastWeek.end
    ),
    queryFn: () =>
      instructorApi.getAppointments(instructorId, {
        start: weekRange.lastWeek.start,
        end: weekRange.lastWeek.end,
      }),
    enabled: !!instructorId,
    staleTime: 60000, // 1 minute
  });

  // Fetch students count
  const studentsQuery = useQuery({
    queryKey: [...instructorQueryKeys.all, "students", instructorId],
    queryFn: () => instructorApi.getStudents(instructorId),
    enabled: !!instructorId,
    staleTime: 300000, // 5 minutes
  });

  // Fetch unread notifications count
  const notificationsQuery = useQuery({
    queryKey: dashboardQueryKeys.notifications(),
    queryFn: async (): Promise<number> => {
      try {
        const response = await apiClient.get<{ data: { unread_count: number } }>(
          "/notifications/unread-count"
        );
        return response.data?.data?.unread_count ?? 0;
      } catch {
        // Return 0 if endpoint doesn't exist yet or fails
        return 0;
      }
    },
    enabled: !!instructorId,
    staleTime: 30000, // 30 seconds
    // Ensure there's always a value (prevents hydration issues)
    placeholderData: 0,
  });

  // Fetch student transfer request counts (incoming requests for your students)
  const studentRequestsQuery = useQuery({
    queryKey: dashboardQueryKeys.studentRequests(instructorId),
    queryFn: () => getStudentRequestCounts(instructorId),
    enabled: !!instructorId,
    staleTime: 30000, // 30 seconds
    // Ensure there's always a value
    placeholderData: { incoming: { pending: 0, total: 0 }, outgoing: { pending: 0, total: 0 } },
  });

  // Calculate stats
  const stats = useMemo((): DashboardStats => {
    const thisWeekAppointments = thisWeekAppointmentsQuery.data || [];
    const lastWeekAppointments = lastWeekAppointmentsQuery.data || [];

    // Filter only completed or scheduled appointments (not cancelled)
    const validThisWeek = thisWeekAppointments.filter((apt) => apt.status !== "CANCELLED");
    const validLastWeek = lastWeekAppointments.filter((apt) => apt.status !== "CANCELLED");

    const weeklyHours = calculateTotalHours(validThisWeek);
    const lastWeekHours = calculateTotalHours(validLastWeek);

    // Calculate active students (those with status "Aktiv" or similar)
    const students = studentsQuery.data || [];
    const activeStudentsCount = students.filter(
      (s) => !s.status || s.status.toLowerCase() === "aktiv" || s.status.toLowerCase() === "active"
    ).length;

    // Combine booking requests + student transfer requests
    const bookingRequestsCount = pendingRequestsQuery.data?.count || 0;
    const studentTransferRequestsCount = studentRequestsQuery.data?.incoming?.pending || 0;

    return {
      pendingRequestsCount: bookingRequestsCount + studentTransferRequestsCount,
      activeStudentsCount,
      weeklyHours: Math.round(weeklyHours * 10) / 10, // Round to 1 decimal
      lastWeekHours: Math.round(lastWeekHours * 10) / 10,
      weeklyHoursTrend: Math.round((weeklyHours - lastWeekHours) * 10) / 10,
      unreadNotificationsCount: notificationsQuery.data || 0,
    };
  }, [
    pendingRequestsQuery.data,
    thisWeekAppointmentsQuery.data,
    lastWeekAppointmentsQuery.data,
    studentsQuery.data,
    notificationsQuery.data,
    studentRequestsQuery.data,
  ]);

  // Combined loading state
  const isLoading =
    pendingRequestsQuery.isLoading ||
    thisWeekAppointmentsQuery.isLoading ||
    studentsQuery.isLoading;

  const isFetching =
    pendingRequestsQuery.isFetching ||
    thisWeekAppointmentsQuery.isFetching ||
    lastWeekAppointmentsQuery.isFetching ||
    studentsQuery.isFetching ||
    notificationsQuery.isFetching ||
    studentRequestsQuery.isFetching;

  // Refetch all
  const refetch = () => {
    pendingRequestsQuery.refetch();
    thisWeekAppointmentsQuery.refetch();
    lastWeekAppointmentsQuery.refetch();
    studentsQuery.refetch();
    notificationsQuery.refetch();
    studentRequestsQuery.refetch();
  };

  return {
    stats,
    isLoading,
    isFetching,
    error:
      (pendingRequestsQuery.error as Error) ||
      (thisWeekAppointmentsQuery.error as Error) ||
      (studentsQuery.error as Error) ||
      null,
    refetch,
    isPendingRequestsLoading: pendingRequestsQuery.isLoading,
    isStudentsLoading: studentsQuery.isLoading,
    isHoursLoading: thisWeekAppointmentsQuery.isLoading,
    isNotificationsLoading: notificationsQuery.isLoading,
    isStudentRequestsLoading: studentRequestsQuery.isLoading,
  };
}

export default useInstructorDashboard;
