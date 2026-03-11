/**
 * useRegulatoryStatus Hook
 * Fetches regulatory exam readiness status for a student's class
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { getRegulatoryStatus } from "@/api/regulatory.api";
import type { RegulatoryStatus } from "@/api/regulatory.api";

export interface UseRegulatoryStatusOptions {
  studentId: string;
  classId: string;
  enabled?: boolean;
}

export const regulatoryStatusQueryKeys = {
  all: ["regulatory", "status"] as const,
  byStudentClass: (studentId: string, classId: string) =>
    [...regulatoryStatusQueryKeys.all, studentId, classId] as const,
};

export function useRegulatoryStatus(options: UseRegulatoryStatusOptions) {
  const { studentId, classId, enabled = true } = options;

  const query = useQuery({
    queryKey: regulatoryStatusQueryKeys.byStudentClass(studentId, classId),
    queryFn: async () => {
      const response = await getRegulatoryStatus(studentId, classId);
      return response.data.data;
    },
    enabled: enabled && !!studentId && !!classId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const status = useMemo<RegulatoryStatus | null>(() => query.data ?? null, [query.data]);

  // Simple boolean access - no need for useMemo
  const isTheoryReady = status?.theoryEligibility?.eligible ?? false;
  const isPracticalReady = status?.practicalEligibility?.eligible ?? false;

  const grundstoffProgress = useMemo(() => {
    if (!status?.grundstoff) return { completed: 0, required: 0, percentage: 0 };
    const { completedCount, requiredCount } = status.grundstoff;
    return {
      completed: completedCount,
      required: requiredCount,
      percentage: requiredCount > 0 ? Math.round((completedCount / requiredCount) * 100) : 100,
    };
  }, [status]);

  return {
    status,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    isTheoryReady,
    isPracticalReady,
    grundstoffProgress,
    // Return query.refetch directly - stable reference from TanStack Query
    refetch: query.refetch,
  };
}
