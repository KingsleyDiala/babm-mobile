/**
 * useStudentProfile Hook
 * Manages student profile data fetching and updates
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { getStudentProfile, updateStudentProfile, getErrorMessage } from "@/api";
import type { Student, UpdateStudentInput } from "@/types/student";
import { useAuth } from "./useAuth";

// Query keys for React Query cache management
export const studentProfileQueryKeys = {
  all: ["student"] as const,
  profile: (id: string) => [...studentProfileQueryKeys.all, "profile", id] as const,
};

export interface UseStudentProfileReturn {
  /** Student profile data */
  profile: Student | undefined;
  /** Whether profile is loading */
  isLoading: boolean;
  /** Whether profile is being refetched */
  isRefetching: boolean;
  /** Error message if fetch failed */
  error: string | null;
  /** Whether there was an error */
  isError: boolean;
  /** Refetch profile data */
  refetch: () => void;
  /** Update profile mutation */
  updateProfile: (data: UpdateStudentInput) => Promise<void>;
  /** Whether update is in progress */
  isUpdating: boolean;
  /** Update error message */
  updateError: string | null;
  /** Student full name */
  fullName: string;
  /** Number of enrolled classes */
  classCount: number;
  /** Number of assigned instructors */
  instructorCount: number;
  /** Number of upcoming appointments */
  upcomingAppointmentsCount: number;
}

/**
 * Hook for managing student profile data
 *
 * @example
 * ```tsx
 * function StudentProfileScreen() {
 *   const {
 *     profile,
 *     isLoading,
 *     updateProfile,
 *     isUpdating,
 *     refetch,
 *     fullName
 *   } = useStudentProfile();
 *
 *   const handleUpdate = async () => {
 *     await updateProfile({
 *       telephone: "+49 123 456789",
 *       address: "Hauptstraße 1"
 *     });
 *   };
 *
 *   if (isLoading) return <LoadingSpinner />;
 *
 *   return (
 *     <View>
 *       <Text>{fullName}</Text>
 *       <Text>Classes: {classCount}</Text>
 *       <Button onPress={handleUpdate} loading={isUpdating} />
 *     </View>
 *   );
 * }
 * ```
 */
export function useStudentProfile(): UseStudentProfileReturn {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Get student ID from authenticated user
  // Use entityId (the actual student ID) instead of id (account ID)
  const studentId = user?.entityId;

  // Fetch student profile
  const {
    data: profile,
    isLoading,
    isRefetching,
    error: queryError,
    isError,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: studentProfileQueryKeys.profile(studentId || ""),
    queryFn: async () => {
      if (!studentId) {
        throw new Error("No student ID available");
      }
      return await getStudentProfile(studentId);
    },
    enabled: !!studentId, // Only run query if we have a student ID
    retry: 2,
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
  });

  // Update profile mutation
  const {
    mutateAsync: updateProfileMutation,
    isPending: isUpdating,
    error: mutationError,
  } = useMutation({
    mutationFn: async (data: UpdateStudentInput) => {
      if (!studentId) {
        throw new Error("No student ID available");
      }
      return await updateStudentProfile(studentId, data);
    },
    onSuccess: (updatedProfile) => {
      // Update the cache with new profile data
      queryClient.setQueryData(studentProfileQueryKeys.profile(studentId || ""), updatedProfile);
      // Optionally invalidate to refetch from server
      queryClient.invalidateQueries({
        queryKey: studentProfileQueryKeys.profile(studentId || ""),
      });
    },
  });

  // Memoized refetch function
  const refetch = useCallback(() => {
    refetchQuery();
  }, [refetchQuery]);

  // Memoized update function
  const updateProfile = useCallback(
    async (data: UpdateStudentInput) => {
      await updateProfileMutation(data);
    },
    [updateProfileMutation]
  );

  // Derived values
  const fullName = profile ? `${profile.first_name} ${profile.last_name}`.trim() : "";
  const classCount = profile?.classes?.length || 0;
  const instructorCount = profile?.driving_instructors?.length || 0;
  const upcomingAppointmentsCount =
    profile?.appointments?.filter((apt) => new Date(apt.start) > new Date()).length || 0;

  // Extract error messages
  const error = queryError ? getErrorMessage(queryError) : null;
  const updateError = mutationError ? getErrorMessage(mutationError) : null;

  return {
    profile,
    isLoading,
    isRefetching,
    error,
    isError,
    refetch,
    updateProfile,
    isUpdating,
    updateError,
    fullName,
    classCount,
    instructorCount,
    upcomingAppointmentsCount,
  };
}

export default useStudentProfile;
