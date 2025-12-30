/**
 * useLessonRating Hook
 * Manages lesson rating functionality for students
 *
 * Features:
 * - Fetches most recent unrated lesson
 * - Submit rating mutation with validation
 * - Skip rating mutation (Later button)
 * - Cache invalidation on mutations
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import {
  getUnratedLesson,
  createRating,
  skipRating,
  ratingQueryKeys,
  type UnratedLesson,
  type CreateRatingInput,
} from "@/api";
import { useAuth } from "./useAuth";

// ============================================================
// Types
// ============================================================

/** Return type with rating management capabilities */
export interface UseLessonRatingReturn {
  /** The unrated lesson (null if none) */
  unratedLesson: UnratedLesson | null;
  /** Whether there's an unrated lesson to show */
  hasUnratedLesson: boolean;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching data (includes background refetch) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch data */
  refetch: () => Promise<void>;
  /** Submit a rating */
  submitRating: (input: Omit<CreateRatingInput, "appointment_id">) => Promise<void>;
  /** Whether a submit mutation is in progress */
  isSubmitting: boolean;
  /** Skip rating (Later button) */
  skipRating: () => Promise<void>;
  /** Whether a skip mutation is in progress */
  isSkipping: boolean;
}

// ============================================================
// Constants
// ============================================================

/** Stale time for queries (1 minute) */
const STALE_TIME = 60_000;

/** Garbage collection time (5 minutes) */
const GC_TIME = 5 * 60 * 1000;

// ============================================================
// Hook
// ============================================================

/**
 * Hook for managing lesson ratings
 *
 * @example
 * ```tsx
 * const { unratedLesson, hasUnratedLesson, submitRating, skipRating, isSubmitting } = useLessonRating();
 *
 * if (hasUnratedLesson) {
 *   return (
 *     <LessonRatingSheet
 *       lesson={unratedLesson}
 *       onSubmit={(rating, feedback) => submitRating({ rating, feedback })}
 *       onSkip={skipRating}
 *       isSubmitting={isSubmitting}
 *     />
 *   );
 * }
 * ```
 */
export function useLessonRating(): UseLessonRatingReturn {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const studentId = user?.entityId;

  // Fetch unrated lesson
  const unratedQuery = useQuery({
    queryKey: ratingQueryKeys.unrated(studentId ?? ""),
    queryFn: () => getUnratedLesson(studentId ?? ""),
    enabled: !!studentId && user?.role === "STUDENT",
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  // Submit rating mutation
  const submitMutation = useMutation({
    mutationFn: createRating,
    onSuccess: () => {
      // Invalidate unrated lesson query to refresh
      queryClient.invalidateQueries({ queryKey: ratingQueryKeys.unrated(studentId ?? "") });
    },
  });

  // Skip rating mutation
  const skipMutation = useMutation({
    mutationFn: skipRating,
    onSuccess: () => {
      // Invalidate unrated lesson query - next app open will fetch fresh data
      queryClient.invalidateQueries({ queryKey: ratingQueryKeys.unrated(studentId ?? "") });
    },
  });

  // Extract unrated lesson with stable reference
  const unratedLesson = useMemo(() => unratedQuery.data ?? null, [unratedQuery.data]);

  // Check if there's an unrated lesson
  const hasUnratedLesson = unratedLesson !== null;

  // Stable refetch function
  const refetch = useCallback(async () => {
    await unratedQuery.refetch();
  }, [unratedQuery]);

  // Stable submit function
  const handleSubmitRating = useCallback(
    async (input: Omit<CreateRatingInput, "appointment_id">) => {
      if (!unratedLesson) {
        throw new Error("No unrated lesson to rate");
      }
      await submitMutation.mutateAsync({
        appointment_id: unratedLesson.id,
        rating: input.rating,
        feedback: input.feedback,
      });
    },
    [unratedLesson, submitMutation]
  );

  // Stable skip function
  const handleSkipRating = useCallback(async () => {
    if (!unratedLesson) {
      throw new Error("No unrated lesson to skip");
    }
    await skipMutation.mutateAsync({
      appointment_id: unratedLesson.id,
    });
  }, [unratedLesson, skipMutation]);

  return {
    unratedLesson,
    hasUnratedLesson,
    isLoading: unratedQuery.isLoading,
    isFetching: unratedQuery.isFetching,
    error: unratedQuery.error as Error | null,
    refetch,
    submitRating: handleSubmitRating,
    isSubmitting: submitMutation.isPending,
    skipRating: handleSkipRating,
    isSkipping: skipMutation.isPending,
  };
}

export default useLessonRating;
