/**
 * Hook for managing ADK topic ratings (instructor)
 */

import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createRatings,
  getAppointmentRatings,
  getAdkCurriculum,
  updateRating,
  deleteRating,
  type CreateRatingsInput,
  type AdkTopicRating,
  type AdkCurriculumTopic,
} from "@/api/adk.api";
import { adkQueryKeys } from "./useAdkProgress";

const STALE_TIME = 5 * 60 * 1000;

interface UseAdkRatingOptions {
  appointmentId: string;
  enabled?: boolean;
}

export function useAdkRating({ appointmentId, enabled = true }: UseAdkRatingOptions) {
  const queryClient = useQueryClient();

  // Fetch existing ratings for this appointment
  const ratingsQuery = useQuery({
    queryKey: adkQueryKeys.appointmentRatings(appointmentId),
    queryFn: async () => {
      const response = await getAppointmentRatings(appointmentId);
      return response.data.data;
    },
    enabled: enabled && !!appointmentId,
    staleTime: STALE_TIME,
  });

  // Create batch ratings
  const createMutation = useMutation({
    mutationFn: (data: CreateRatingsInput) => createRatings(appointmentId, data),
    onSuccess: (_data, variables) => {
      // Invalidate appointment ratings and student progress
      queryClient.invalidateQueries({
        queryKey: adkQueryKeys.appointmentRatings(appointmentId),
      });
      queryClient.invalidateQueries({
        queryKey: adkQueryKeys.progress(variables.studentId, variables.classId),
      });
      queryClient.invalidateQueries({
        queryKey: adkQueryKeys.grundfahraufgaben(variables.studentId, variables.classId),
      });
    },
  });

  // Update a single rating
  const updateMutation = useMutation({
    mutationFn: ({
      ratingId,
      data,
    }: {
      ratingId: string;
      data: { rating?: number; note?: string };
    }) => updateRating(ratingId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adkQueryKeys.appointmentRatings(appointmentId),
      });
      queryClient.invalidateQueries({ queryKey: adkQueryKeys.all });
    },
  });

  // Delete a single rating
  const deleteMutation = useMutation({
    mutationFn: (ratingId: string) => deleteRating(ratingId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adkQueryKeys.appointmentRatings(appointmentId),
      });
      queryClient.invalidateQueries({ queryKey: adkQueryKeys.all });
    },
  });

  const submitRatings = useCallback(
    async (data: CreateRatingsInput) => {
      await createMutation.mutateAsync(data);
    },
    [createMutation]
  );

  const editRating = useCallback(
    async (ratingId: string, data: { rating?: number; note?: string }) => {
      await updateMutation.mutateAsync({ ratingId, data });
    },
    [updateMutation]
  );

  const removeRating = useCallback(
    async (ratingId: string) => {
      await deleteMutation.mutateAsync(ratingId);
    },
    [deleteMutation]
  );

  return {
    ratings: (ratingsQuery.data ?? []) as AdkTopicRating[],
    isLoading: ratingsQuery.isLoading,
    submitRatings,
    isSubmitting: createMutation.isPending,
    editRating,
    isEditing: updateMutation.isPending,
    removeRating,
    isDeleting: deleteMutation.isPending,
  };
}

interface UseAdkCurriculumOptions {
  classId?: string;
  enabled?: boolean;
}

export function useAdkCurriculum({ classId, enabled = true }: UseAdkCurriculumOptions = {}) {
  const curriculumQuery = useQuery({
    queryKey: adkQueryKeys.curriculum(classId),
    queryFn: async () => {
      const response = await getAdkCurriculum(classId);
      // Backend returns topics grouped by stage: Record<string, Topic[]>
      // Flatten into a single array for the UI
      const grouped = response.data.data;
      if (Array.isArray(grouped)) return grouped;
      return Object.values(grouped).flat();
    },
    enabled,
    staleTime: STALE_TIME,
  });

  return {
    curriculum: (curriculumQuery.data ?? []) as AdkCurriculumTopic[],
    isLoading: curriculumQuery.isLoading,
    error: curriculumQuery.error as Error | null,
  };
}
