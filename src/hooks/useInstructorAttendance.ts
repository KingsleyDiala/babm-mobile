/**
 * useInstructorAttendance Hook
 * Manages lesson attendance for instructors: list, status updates, signing, bulk actions
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import {
  getAttendancesByLesson,
  updateAttendanceStatus,
  signAttendance,
  bulkUpdateAttendances,
  bulkSignAttendances,
  type AttendanceRecord,
  type AttendanceStatus,
  type BulkUpdateItem,
} from "@/api/attendance.api";

// Query keys
export const attendanceQueryKeys = {
  all: ["attendance"] as const,
  byLesson: (lessonId: string) => ["attendance", "lesson", lessonId] as const,
};

interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  excused: number;
  pending: number;
  signed: number;
  unsigned: number;
  signaturePercent: number;
}

interface UseInstructorAttendanceResult {
  attendances: AttendanceRecord[];
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  refetch: () => void;
  summary: AttendanceSummary;
  // Mutations
  updateStatus: (attendanceId: string, status: AttendanceStatus) => Promise<void>;
  isUpdatingStatus: boolean;
  sign: (attendanceId: string, signatureBase64: string) => Promise<void>;
  isSigning: boolean;
  bulkUpdate: (updates: BulkUpdateItem[]) => Promise<void>;
  isBulkUpdating: boolean;
  bulkSign: (studentIds: string[], signatureBase64: string) => Promise<void>;
  isBulkSigning: boolean;
}

export function useInstructorAttendance(lessonId: string): UseInstructorAttendanceResult {
  const queryClient = useQueryClient();

  const queryKey = attendanceQueryKeys.byLesson(lessonId);

  // Fetch attendances for the lesson
  const query = useQuery({
    queryKey,
    queryFn: () => getAttendancesByLesson(lessonId),
    enabled: !!lessonId,
    staleTime: 30_000,
  });

  const attendances = useMemo(() => query.data ?? [], [query.data]);

  // Compute summary
  const summary = useMemo<AttendanceSummary>(() => {
    const total = attendances.length;
    const present = attendances.filter((a) => a.status === "PRESENT").length;
    const absent = attendances.filter((a) => a.status === "ABSENT").length;
    const excused = attendances.filter((a) => a.status === "EXCUSED").length;
    const pending = attendances.filter((a) => a.status === "PENDING").length;
    const signed = attendances.filter((a) => a.signature_id !== null).length;
    const unsigned = total - signed;
    const signaturePercent = total > 0 ? Math.round((signed / total) * 100) : 0;

    return { total, present, absent, excused, pending, signed, unsigned, signaturePercent };
  }, [attendances]);

  // Update single status
  const updateStatusMutation = useMutation({
    mutationFn: ({ attendanceId, status }: { attendanceId: string; status: AttendanceStatus }) =>
      updateAttendanceStatus(attendanceId, status),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const updateStatus = useCallback(
    async (attendanceId: string, status: AttendanceStatus) => {
      await updateStatusMutation.mutateAsync({ attendanceId, status });
    },
    [updateStatusMutation]
  );

  // Sign single attendance
  const signMutation = useMutation({
    mutationFn: ({
      attendanceId,
      signatureBase64,
    }: {
      attendanceId: string;
      signatureBase64: string;
    }) => signAttendance(attendanceId, signatureBase64),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const sign = useCallback(
    async (attendanceId: string, signatureBase64: string) => {
      await signMutation.mutateAsync({ attendanceId, signatureBase64 });
    },
    [signMutation]
  );

  // Bulk update statuses
  const bulkUpdateMutation = useMutation({
    mutationFn: (updates: BulkUpdateItem[]) => bulkUpdateAttendances(lessonId, updates),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const bulkUpdate = useCallback(
    async (updates: BulkUpdateItem[]) => {
      await bulkUpdateMutation.mutateAsync(updates);
    },
    [bulkUpdateMutation]
  );

  // Bulk sign
  const bulkSignMutation = useMutation({
    mutationFn: ({
      studentIds,
      signatureBase64,
    }: {
      studentIds: string[];
      signatureBase64: string;
    }) => bulkSignAttendances(lessonId, studentIds, signatureBase64),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const bulkSign = useCallback(
    async (studentIds: string[], signatureBase64: string) => {
      await bulkSignMutation.mutateAsync({ studentIds, signatureBase64 });
    },
    [bulkSignMutation]
  );

  return {
    attendances,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
    summary,
    updateStatus,
    isUpdatingStatus: updateStatusMutation.isPending,
    sign,
    isSigning: signMutation.isPending,
    bulkUpdate,
    isBulkUpdating: bulkUpdateMutation.isPending,
    bulkSign,
    isBulkSigning: bulkSignMutation.isPending,
  };
}
