/**
 * Offline-Aware Mutation Hook
 * Automatically queues mutations when offline for later sync
 */

import { useMutation, UseMutationOptions, UseMutationResult } from "@tanstack/react-query";
import { useNetworkStatus } from "./useNetworkStatus";
import { mutationQueue, MutationMethod } from "@/services/offline";
import { useTranslation } from "@/i18n";
import Toast from "react-native-toast-message";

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
  const { t } = useTranslation();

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

      // Show offline toast
      if (options.showOfflineToast !== false) {
        Toast.show({
          type: "info",
          text1: t("offline.queuedForSync"),
          text2: t("offline.willSyncWhenOnline"),
          position: "bottom",
        });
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
 * (no queueing, shows error toast)
 */
export function useOnlineMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: Omit<UseMutationOptions<TData, Error, TVariables>, "mutationFn">
): UseMutationResult<TData, Error, TVariables> {
  const { isOnline } = useNetworkStatus();
  const { t } = useTranslation();

  return useMutation({
    ...options,
    mutationFn: async (variables: TVariables) => {
      if (!isOnline) {
        Toast.show({
          type: "error",
          text1: t("offline.actionRequiresInternet"),
          text2: t("offline.pleaseConnectAndTryAgain"),
          position: "bottom",
        });
        throw new Error("No internet connection");
      }

      return mutationFn(variables);
    },
  });
}
