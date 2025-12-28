/**
 * Offline-Aware Mutation Hook
 * Automatically queues mutations when offline for later sync
 */

import { useMutation, UseMutationOptions, UseMutationResult } from "@tanstack/react-query";
import { useNetworkStatus } from "./useNetworkStatus";
import { mutationQueue, MutationMethod } from "@/services/offline";
import * as Haptics from "expo-haptics";

/**
 * Options for offline-aware mutations
 */
interface OfflineMutationOptions<TData, TVariables> {
  /** API endpoint for offline queueing */
  endpoint: string;
  /** HTTP method */
  method: MutationMethod;
  /** Mutation function to execute when online */
  mutationFn: (variables: TVariables) => Promise<TData>;
  /** Entity type for cache invalidation (e.g., "appointments") */
  entityType: string;
  /** Function to extract entity ID from variables */
  getEntityId?: (variables: TVariables) => string | undefined;
  /** Human-readable description for the mutation */
  getDescription?: (variables: TVariables) => string;
  /** Max retries when syncing offline mutations */
  maxRetries?: number;
  /** Whether to show toast when queued offline */
  showOfflineToast?: boolean;
  /** Optimistic update function */
  onOptimisticUpdate?: (variables: TVariables) => void;
  /** Rollback function if optimistic update fails */
  onRollback?: (variables: TVariables) => void;
  /** Original mutation options */
  onSuccess?: UseMutationOptions<TData, Error, TVariables>["onSuccess"];
  onError?: UseMutationOptions<TData, Error, TVariables>["onError"];
}

/**
 * Return type for offline mutation hook
 */
type UseOfflineMutationReturn<TData, TVariables> = UseMutationResult<TData, Error, TVariables> & {
  /** Whether this mutation was queued for offline sync */
  isQueuedOffline: boolean;
};

/**
 * Hook for mutations that work offline
 *
 * When online: executes mutation normally
 * When offline: queues mutation for later sync
 *
 * @example
 * const cancelLesson = useOfflineMutation({
 *   endpoint: `/api/lessons/${lessonId}/cancel`,
 *   method: "POST",
 *   mutationFn: (data) => lessonApi.cancel(lessonId, data),
 *   entityType: "appointments",
 *   getEntityId: () => lessonId,
 *   getDescription: () => "Lesson cancellation",
 * });
 */
export function useOfflineMutation<TData, TVariables>(
  options: OfflineMutationOptions<TData, TVariables>
): UseOfflineMutationReturn<TData, TVariables> {
  const { isOnline } = useNetworkStatus();

  let isQueuedOffline = false;

  const mutation = useMutation({
    mutationFn: async (variables: TVariables) => {
      if (isOnline) {
        // Online - execute normally
        return options.mutationFn(variables);
      }

      // Offline - queue mutation for later
      mutationQueue.add({
        endpoint: options.endpoint,
        method: options.method,
        data: variables,
        entityType: options.entityType,
        entityId: options.getEntityId?.(variables),
        description: options.getDescription?.(variables),
        maxRetries: options.maxRetries ?? 3,
      });

      isQueuedOffline = true;

      // Apply optimistic update if provided
      if (options.onOptimisticUpdate) {
        options.onOptimisticUpdate(variables);
      }

      // Haptic feedback for offline queue
      if (options.showOfflineToast !== false) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }

      // Return mock success for offline
      return { success: true, offline: true } as unknown as TData;
    },
    onError: (_error: Error, variables: TVariables) => {
      // Rollback optimistic update on error
      if (options.onRollback) {
        options.onRollback(variables);
      }
    },
  });

  return {
    ...mutation,
    isQueuedOffline,
  };
}

/**
 * Simple wrapper for mutations that should just fail when offline
 * (no queueing, haptic error feedback)
 */
export function useOnlineMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: Omit<UseMutationOptions<TData, Error, TVariables>, "mutationFn">
): UseMutationResult<TData, Error, TVariables> {
  const { isOnline } = useNetworkStatus();

  return useMutation({
    ...options,
    mutationFn: async (variables: TVariables) => {
      if (!isOnline) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        throw new Error("No internet connection");
      }

      return mutationFn(variables);
    },
  });
}
