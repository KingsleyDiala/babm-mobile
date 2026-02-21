/**
 * useProfileQuery - Shared Profile Query Hook
 * Generic hook for managing profile data with React Query
 * Reduces code duplication across student and instructor profile hooks
 */

import { useQuery, useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useCallback } from "react";
import { getErrorMessage } from "@/api";

interface UseProfileQueryOptions<TProfile, TUpdateInput> {
  /** Query key for React Query cache */
  queryKey: QueryKey;
  /** Function to fetch the profile */
  queryFn: () => Promise<TProfile>;
  /** Function to update the profile */
  mutationFn: (data: TUpdateInput) => Promise<TProfile>;
  /** Whether the query should be enabled */
  enabled: boolean;
  /** Callback on successful mutation */
  onMutationSuccess?: (profile: TProfile) => void;
  /** Stale time in milliseconds (default: 5 minutes) */
  staleTime?: number;
}

interface UseProfileQueryReturn<TProfile, TUpdateInput> {
  /** Profile data */
  profile: TProfile | undefined;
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
  updateProfile: (data: TUpdateInput) => Promise<void>;
  /** Whether update is in progress */
  isUpdating: boolean;
  /** Update error message */
  updateError: string | null;
}

/**
 * Generic hook for profile queries with update mutations
 * Handles caching, refetching, and optimistic updates
 *
 * @example
 * ```tsx
 * const { profile, isLoading, updateProfile } = useProfileQuery({
 *   queryKey: ["student", studentId],
 *   queryFn: () => getStudentProfile(studentId),
 *   mutationFn: (data) => updateStudentProfile(studentId, data),
 *   enabled: !!studentId,
 * });
 * ```
 */
export function useProfileQuery<TProfile, TUpdateInput>({
  queryKey,
  queryFn,
  mutationFn,
  enabled,
  onMutationSuccess,
  staleTime = 5 * 60 * 1000, // 5 minutes default
}: UseProfileQueryOptions<TProfile, TUpdateInput>): UseProfileQueryReturn<TProfile, TUpdateInput> {
  const queryClient = useQueryClient();

  // Fetch profile
  const {
    data: profile,
    isLoading,
    isRefetching,
    error: queryError,
    isError,
    refetch: refetchQuery,
  } = useQuery({
    queryKey,
    queryFn,
    enabled,
    retry: 2,
    staleTime,
  });

  // Update profile mutation
  const {
    mutateAsync: updateProfileMutation,
    isPending: isUpdating,
    error: mutationError,
  } = useMutation({
    mutationFn,
    onSuccess: (updatedProfile) => {
      // Update the cache with new profile data
      queryClient.setQueryData(queryKey, updatedProfile);
      // Optionally invalidate to refetch from server
      queryClient.invalidateQueries({ queryKey });

      // Call custom success handler if provided
      if (onMutationSuccess) {
        onMutationSuccess(updatedProfile);
      }
    },
  });

  // Memoized refetch function
  const refetch = useCallback(() => {
    refetchQuery();
  }, [refetchQuery]);

  // Memoized update function
  const updateProfile = useCallback(
    async (data: TUpdateInput) => {
      await updateProfileMutation(data);
    },
    [updateProfileMutation]
  );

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
  };
}

export default useProfileQuery;
