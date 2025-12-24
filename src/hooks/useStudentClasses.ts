/**
 * useStudentClasses Hook
 * Fetches student's enrolled classes with training progress
 */

import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

import { getStudentClasses, getErrorMessage } from "@/api";
import type { Class } from "@/types/instructor";
import type { TrainingProgress } from "@/types/student";
import { useAuth } from "./useAuth";

// Query keys
export const studentClassesQueryKeys = {
  all: ["student", "classes"] as const,
  list: (id: string) => [...studentClassesQueryKeys.all, id] as const,
};

export type StudentClassWithProgress = Class & { progress?: TrainingProgress };

export interface UseStudentClassesReturn {
  /** List of enrolled classes with progress */
  classes: StudentClassWithProgress[];
  /** Whether classes are loading */
  isLoading: boolean;
  /** Whether classes are being refetched */
  isRefetching: boolean;
  /** Error message if fetch failed */
  error: string | null;
  /** Whether there was an error */
  isError: boolean;
  /** Refetch classes data */
  refetch: () => void;
  /** Total number of classes */
  totalClasses: number;
  /** Number of active classes */
  activeClasses: number;
  /** Overall progress percentage across all classes */
  overallProgress: number;
}

/**
 * Hook for fetching student's enrolled classes with progress
 *
 * @example
 * ```tsx
 * function StudentClassesScreen() {
 *   const { classes, isLoading, overallProgress } = useStudentClasses();
 *
 *   if (isLoading) return <LoadingSpinner />;
 *
 *   return (
 *     <View>
 *       <Text>Overall Progress: {overallProgress}%</Text>
 *       {classes.map(cls => (
 *         <ClassCard key={cls.id} class={cls} progress={cls.progress} />
 *       ))}
 *     </View>
 *   );
 * }
 * ```
 */
export function useStudentClasses(): UseStudentClassesReturn {
  const { user } = useAuth();
  const studentId = user?.entityId;

  const {
    data: classes = [],
    isLoading,
    isRefetching,
    error: queryError,
    isError,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: studentClassesQueryKeys.list(studentId || ""),
    queryFn: async () => {
      if (!studentId) {
        throw new Error("No student ID available");
      }
      return await getStudentClasses(studentId);
    },
    enabled: !!studentId,
    retry: 2,
    staleTime: 5 * 60 * 1000,
  });

  const refetch = useCallback(() => {
    refetchQuery();
  }, [refetchQuery]);

  // Derived values
  const totalClasses = classes.length;
  const activeClasses = classes.filter((cls) => cls.is_active).length;

  // Calculate overall progress
  const overallProgress = (() => {
    const classesWithProgress = classes.filter((cls) => cls.progress);
    if (classesWithProgress.length === 0) return 0;

    const totalRequired = classesWithProgress.reduce(
      (acc, cls) => acc + (cls.progress?.mandatory_hours || 0),
      0
    );
    const totalCompleted = classesWithProgress.reduce(
      (acc, cls) => acc + (cls.progress?.completed_hours || 0),
      0
    );

    if (totalRequired === 0) return 0;
    return Math.round((totalCompleted / totalRequired) * 100);
  })();

  const error = queryError ? getErrorMessage(queryError) : null;

  return {
    classes,
    isLoading,
    isRefetching,
    error,
    isError,
    refetch,
    totalClasses,
    activeClasses,
    overallProgress,
  };
}

export default useStudentClasses;
