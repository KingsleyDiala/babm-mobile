/**
 * useStudentInstructors Hook
 * Fetches student's assigned instructors
 */

import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

import { getStudentInstructors, getErrorMessage } from "@/api";
import type { StudentInstructor } from "@/types/student";
import { useAuth } from "./useAuth";

// Query keys
export const studentInstructorsQueryKeys = {
  all: ["student", "instructors"] as const,
  list: (id: string) => [...studentInstructorsQueryKeys.all, id] as const,
};

export interface UseStudentInstructorsReturn {
  /** List of assigned instructors */
  instructors: StudentInstructor[];
  /** Whether instructors are loading */
  isLoading: boolean;
  /** Whether instructors are being refetched */
  isRefetching: boolean;
  /** Error message if fetch failed */
  error: string | null;
  /** Whether there was an error */
  isError: boolean;
  /** Refetch instructors data */
  refetch: () => void;
  /** Total number of instructors */
  totalInstructors: number;
  /** Primary instructor (first in list) */
  primaryInstructor: StudentInstructor | null;
}

/**
 * Hook for fetching student's assigned instructors
 *
 * @example
 * ```tsx
 * function StudentInstructorsScreen() {
 *   const { instructors, isLoading, primaryInstructor } = useStudentInstructors();
 *
 *   if (isLoading) return <LoadingSpinner />;
 *
 *   return (
 *     <View>
 *       {primaryInstructor && (
 *         <Text>Primary: {primaryInstructor.first_name}</Text>
 *       )}
 *       {instructors.map(instructor => (
 *         <InstructorCard key={instructor.id} instructor={instructor} />
 *       ))}
 *     </View>
 *   );
 * }
 * ```
 */
export function useStudentInstructors(): UseStudentInstructorsReturn {
  const { user } = useAuth();
  const studentId = user?.entityId;

  const {
    data: instructors = [],
    isLoading,
    isRefetching,
    error: queryError,
    isError,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: studentInstructorsQueryKeys.list(studentId || ""),
    queryFn: async () => {
      if (!studentId) {
        throw new Error("No student ID available");
      }
      return await getStudentInstructors(studentId);
    },
    enabled: !!studentId,
    retry: 2,
    staleTime: 5 * 60 * 1000,
  });

  const refetch = useCallback(() => {
    refetchQuery();
  }, [refetchQuery]);

  // Derived values
  const totalInstructors = instructors.length;
  const primaryInstructor: StudentInstructor | null =
    instructors.length > 0 && instructors[0] ? instructors[0] : null;

  const error = queryError ? getErrorMessage(queryError) : null;

  return {
    instructors,
    isLoading,
    isRefetching,
    error,
    isError,
    refetch,
    totalInstructors,
    primaryInstructor,
  };
}

export default useStudentInstructors;
