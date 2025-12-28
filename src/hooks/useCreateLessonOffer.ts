/**
 * useCreateLessonOffer Hook
 * Manages creating lesson offers from instructor to student
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { createLessonOffer } from "@/api/booking.api";
import { dashboardQueryKeys } from "./useInstructorDashboard";
import type { CreateLessonOfferInput, LessonOffer } from "@/types/booking";

interface UseCreateLessonOfferResult {
  /** Create a lesson offer */
  createOffer: (data: CreateLessonOfferInput) => Promise<LessonOffer>;
  /** Whether the mutation is pending */
  isPending: boolean;
  /** Whether the mutation succeeded */
  isSuccess: boolean;
  /** Whether the mutation failed */
  isError: boolean;
  /** Error if any */
  error: Error | null;
  /** Reset mutation state */
  reset: () => void;
}

/**
 * Hook for creating lesson offers from instructor to student
 */
export function useCreateLessonOffer(): UseCreateLessonOfferResult {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (data: CreateLessonOfferInput) => {
      const response = await createLessonOffer(data);
      return response.data;
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Invalidate instructor dashboard to refresh stats
      queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  return {
    createOffer: mutation.mutateAsync,
    isPending: mutation.isPending,
    isSuccess: mutation.isSuccess,
    isError: mutation.isError,
    error: mutation.error as Error | null,
    reset: mutation.reset,
  };
}

export default useCreateLessonOffer;
