/**
 * useAvailability Hook
 * Manages instructor availability data and updates
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import * as Haptics from "expo-haptics";

import { updateInstructorProfile } from "@/api";
import { useInstructorProfile, instructorQueryKeys } from "./useInstructorProfile";
import { useAuth } from "./useAuth";
import { getErrorMessage } from "@/api";
import { Day } from "@/types/instructor";
import type { Availability } from "@/types/instructor";

// All days in order (Monday to Sunday)
const ALL_DAYS: Day[] = [
  Day.MONDAY,
  Day.TUESDAY,
  Day.WEDNESDAY,
  Day.THURSDAY,
  Day.FRIDAY,
  Day.SATURDAY,
  Day.SUNDAY,
];

export interface AvailabilityByDay {
  day: Day;
  availability: Availability | null;
}

export interface UseAvailabilityReturn {
  /** Availability organized by day */
  availabilityByDay: AvailabilityByDay[];
  /** Whether data is loading */
  isLoading: boolean;
  /** Whether data is being refetched */
  isRefetching: boolean;
  /** Error message if fetch failed */
  error: string | null;
  /** Refetch availability data */
  refetch: () => void;
  /** Update a single day's availability */
  updateDayAvailability: (
    availabilityId: string,
    data: {
      from_time: string;
      till_time: string;
      is_available: boolean;
    }
  ) => Promise<void>;
  /** Whether update is in progress */
  isUpdating: boolean;
  /** Update error message */
  updateError: string | null;
}

/**
 * Hook for managing instructor availability data
 *
 * @example
 * ```tsx
 * function AvailabilityScreen() {
 *   const {
 *     availabilityByDay,
 *     isLoading,
 *     updateDayAvailability,
 *     isUpdating,
 *   } = useAvailability();
 *
 *   const handleUpdate = async (id: string) => {
 *     await updateDayAvailability(id, {
 *       from_time: "09:00",
 *       till_time: "17:00",
 *       is_available: true,
 *     });
 *   };
 *
 *   return (
 *     <View>
 *       {availabilityByDay.map(({ day, availability }) => (
 *         <DayRow key={day} day={day} availability={availability} />
 *       ))}
 *     </View>
 *   );
 * }
 * ```
 */
export function useAvailability(): UseAvailabilityReturn {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const instructorId = user?.entityId;

  // Get availability from instructor profile
  const { profile, isLoading, isRefetching, error: profileError, refetch } = useInstructorProfile();

  // Organize availability by day
  const availabilityByDay = useMemo((): AvailabilityByDay[] => {
    const availabilityMap = new Map<Day, Availability>();

    if (profile?.availability) {
      profile.availability.forEach((slot) => {
        // Only include non-deleted slots
        if (!slot.deleted_at) {
          availabilityMap.set(slot.day, slot);
        }
      });
    }

    // Return all days, with availability if exists
    return ALL_DAYS.map((day) => ({
      day,
      availability: availabilityMap.get(day) || null,
    }));
  }, [profile?.availability]);

  // Update availability mutation
  const {
    mutateAsync: updateMutation,
    isPending: isUpdating,
    error: mutationError,
  } = useMutation({
    mutationFn: async (params: {
      availabilityId: string;
      from_time: string;
      till_time: string;
      is_available: boolean;
    }) => {
      if (!instructorId) {
        throw new Error("No instructor ID available");
      }
      // Update availability through instructor profile update
      return await updateInstructorProfile(instructorId, {
        availability: [
          {
            id: params.availabilityId,
            from_time: params.from_time,
            till_time: params.till_time,
            is_available: params.is_available,
          },
        ],
      });
    },
    onSuccess: () => {
      // Haptic feedback on success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Invalidate instructor profile to refetch fresh data
      queryClient.invalidateQueries({
        queryKey: instructorQueryKeys.profile(instructorId || ""),
      });
    },
  });

  const updateDayAvailability = useCallback(
    async (
      availabilityId: string,
      data: { from_time: string; till_time: string; is_available: boolean }
    ) => {
      await updateMutation({
        availabilityId,
        ...data,
      });
    },
    [updateMutation]
  );

  return {
    availabilityByDay,
    isLoading,
    isRefetching,
    error: profileError,
    refetch,
    updateDayAvailability,
    isUpdating,
    updateError: mutationError ? getErrorMessage(mutationError) : null,
  };
}

export default useAvailability;
