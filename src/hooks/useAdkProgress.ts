/**
 * Hook for fetching student ADK progress data
 */

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  getStudentProgress,
  getGrundfahraufgaben,
  getAdkSettings,
  type StudentAdkProgress,
  type GrundfahraufgabenChecklist,
  type AdkSettings,
} from "@/api/adk.api";

// Query keys
export const adkQueryKeys = {
  all: ["adk"] as const,
  settings: () => [...adkQueryKeys.all, "settings"] as const,
  progress: (studentId: string, classId: string) =>
    [...adkQueryKeys.all, "progress", studentId, classId] as const,
  grundfahraufgaben: (studentId: string, classId: string) =>
    [...adkQueryKeys.all, "gfa", studentId, classId] as const,
  curriculum: (classId?: string) => [...adkQueryKeys.all, "curriculum", classId] as const,
  appointmentRatings: (appointmentId: string) =>
    [...adkQueryKeys.all, "ratings", appointmentId] as const,
};

const STALE_TIME = 5 * 60 * 1000; // 5 minutes
const GC_TIME = 10 * 60 * 1000; // 10 minutes

interface UseAdkProgressOptions {
  studentId: string;
  classId: string;
  enabled?: boolean;
}

interface UseAdkProgressResult {
  progress: StudentAdkProgress | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useAdkProgress({
  studentId,
  classId,
  enabled = true,
}: UseAdkProgressOptions): UseAdkProgressResult {
  const progressQuery = useQuery({
    queryKey: adkQueryKeys.progress(studentId, classId),
    queryFn: async () => {
      const response = await getStudentProgress(studentId, classId);
      return response.data.data;
    },
    enabled: enabled && !!studentId && !!classId,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  const refetch = useCallback(async () => {
    await progressQuery.refetch();
  }, [progressQuery]);

  return {
    progress: progressQuery.data,
    isLoading: progressQuery.isLoading,
    error: progressQuery.error as Error | null,
    refetch,
  };
}

interface UseGrundfahraufgabenResult {
  checklist: GrundfahraufgabenChecklist | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useGrundfahraufgaben({
  studentId,
  classId,
  enabled = true,
}: UseAdkProgressOptions): UseGrundfahraufgabenResult {
  const gfaQuery = useQuery({
    queryKey: adkQueryKeys.grundfahraufgaben(studentId, classId),
    queryFn: async () => {
      const response = await getGrundfahraufgaben(studentId, classId);
      return response.data.data;
    },
    enabled: enabled && !!studentId && !!classId,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  const refetch = useCallback(async () => {
    await gfaQuery.refetch();
  }, [gfaQuery]);

  return {
    checklist: gfaQuery.data,
    isLoading: gfaQuery.isLoading,
    error: gfaQuery.error as Error | null,
    refetch,
  };
}

export function useAdkSettings(enabled = true) {
  const settingsQuery = useQuery({
    queryKey: adkQueryKeys.settings(),
    queryFn: async () => {
      const response = await getAdkSettings();
      return response.data.data;
    },
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  return {
    settings: settingsQuery.data as AdkSettings | undefined,
    isLoading: settingsQuery.isLoading,
    error: settingsQuery.error as Error | null,
  };
}
