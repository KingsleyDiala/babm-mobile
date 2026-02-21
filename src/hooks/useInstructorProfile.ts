/**
 * useInstructorProfile Hook
 * Manages instructor profile data fetching and updates
 */

import * as Haptics from "expo-haptics";

import { getInstructorProfile, updateInstructorProfile } from "@/api";
import type { Instructor, UpdateInstructorInput } from "@/types/instructor";
import { useAuth } from "./useAuth";
import { useProfileQuery } from "./useProfileQuery";

// Query keys for React Query cache management
export const instructorQueryKeys = {
  all: ["instructor"] as const,
  profile: (id: string) => [...instructorQueryKeys.all, "profile", id] as const,
  availability: (id: string) => [...instructorQueryKeys.all, "availability", id] as const,
  appointments: (id: string) => [...instructorQueryKeys.all, "appointments", id] as const,
};

export interface UseInstructorProfileReturn {
  /** Instructor profile data */
  profile: Instructor | undefined;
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
  updateProfile: (data: UpdateInstructorInput) => Promise<void>;
  /** Whether update is in progress */
  isUpdating: boolean;
  /** Update error message */
  updateError: string | null;
  /** Instructor full name */
  fullName: string;
  /** Number of students */
  studentCount: number;
  /** Number of vehicles */
  vehicleCount: number;
}

/**
 * Hook for managing instructor profile data
 *
 * @example
 * ```tsx
 * function InstructorProfileScreen() {
 *   const {
 *     profile,
 *     isLoading,
 *     updateProfile,
 *     isUpdating,
 *     refetch
 *   } = useInstructorProfile();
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
 *       <Text>{profile?.first_name} {profile?.last_name}</Text>
 *       <Text>Students: {studentCount}</Text>
 *       <Button onPress={handleUpdate} loading={isUpdating} />
 *     </View>
 *   );
 * }
 * ```
 */
export function useInstructorProfile(): UseInstructorProfileReturn {
  const { user } = useAuth();

  // Get instructor ID from authenticated user
  // Use entityId (the actual instructor ID) instead of id (account ID)
  const instructorId = user?.entityId;

  // Use shared profile query hook with haptic feedback on success
  const {
    profile,
    isLoading,
    isRefetching,
    error,
    isError,
    refetch,
    updateProfile,
    isUpdating,
    updateError,
  } = useProfileQuery<Instructor, UpdateInstructorInput>({
    queryKey: instructorQueryKeys.profile(instructorId || ""),
    queryFn: async () => {
      if (!instructorId) {
        throw new Error("No instructor ID available");
      }
      return await getInstructorProfile(instructorId);
    },
    mutationFn: async (data: UpdateInstructorInput) => {
      if (!instructorId) {
        throw new Error("No instructor ID available");
      }
      return await updateInstructorProfile(instructorId, data);
    },
    enabled: !!instructorId, // Only run query if we have an instructor ID
    onMutationSuccess: () => {
      // Haptic feedback on success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  // Derived values
  const fullName = profile ? `${profile.first_name} ${profile.last_name}`.trim() : "";
  const studentCount = profile?.students?.length || 0;
  const vehicleCount = profile?.vehicles?.length || 0;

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
    studentCount,
    vehicleCount,
  };
}

export default useInstructorProfile;
