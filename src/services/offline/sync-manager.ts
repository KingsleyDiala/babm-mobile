/**
 * Sync Manager
 * Handles synchronization of queued mutations when device comes back online
 */

import { apiClient } from "@/api/client";
import { mutationQueue, QueuedMutation } from "./mutation-queue";
import { queryClient } from "@/services/query-client";
import { logger } from "@/utils/logger";

/**
 * Result of a sync operation
 */
export interface SyncResult {
  success: boolean;
  synced: number;
  failed: number;
  errors: Array<{ id: string; error: string }>;
  pendingCount: number;
}

/**
 * Status of the sync manager
 */
export interface SyncStatus {
  isSyncing: boolean;
  lastSyncTime: Date | null;
  lastSyncResult: SyncResult | null;
}

let isSyncing = false;
let lastSyncTime: Date | null = null;
let lastSyncResult: SyncResult | null = null;

/**
 * Get current sync status
 */
export function getSyncStatus(): SyncStatus {
  return {
    isSyncing,
    lastSyncTime,
    lastSyncResult,
  };
}

/**
 * Execute a single mutation
 */
async function executeMutation(mutation: QueuedMutation): Promise<void> {
  switch (mutation.method) {
    case "POST":
      await apiClient.post(mutation.endpoint, mutation.data);
      break;
    case "PATCH":
      await apiClient.patch(mutation.endpoint, mutation.data);
      break;
    case "PUT":
      await apiClient.put(mutation.endpoint, mutation.data);
      break;
    case "DELETE":
      await apiClient.delete(mutation.endpoint);
      break;
  }
}

/**
 * Invalidate queries affected by synced mutations
 */
async function invalidateAffectedQueries(mutations: QueuedMutation[]): Promise<void> {
  const affectedTypes = new Set(mutations.map((m) => m.entityType));

  for (const entityType of affectedTypes) {
    await queryClient.invalidateQueries({ queryKey: [entityType] });
  }
}

/**
 * Sync all pending mutations
 */
export async function syncPendingMutations(): Promise<SyncResult> {
  if (isSyncing) {
    logger.info("Sync already in progress, skipping");
    return {
      success: true,
      synced: 0,
      failed: 0,
      errors: [],
      pendingCount: mutationQueue.count(),
    };
  }

  isSyncing = true;
  const queue = mutationQueue.getSorted();
  const result: SyncResult = {
    success: true,
    synced: 0,
    failed: 0,
    errors: [],
    pendingCount: 0,
  };

  if (queue.length === 0) {
    isSyncing = false;
    return result;
  }

  logger.info(`Starting sync of ${queue.length} pending mutations`);
  const syncedMutations: QueuedMutation[] = [];

  for (const mutation of queue) {
    try {
      await executeMutation(mutation);
      mutationQueue.remove(mutation.id);
      syncedMutations.push(mutation);
      result.synced++;
      logger.info(`Synced mutation ${mutation.id}`, {
        context: {
          endpoint: mutation.endpoint,
          method: mutation.method,
        },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      if (mutation.retryCount < mutation.maxRetries) {
        mutationQueue.incrementRetry(mutation.id);
        logger.warn(`Mutation ${mutation.id} failed, will retry`, {
          context: {
            error: errorMessage,
            retryCount: mutation.retryCount + 1,
            maxRetries: mutation.maxRetries,
          },
        });
      } else {
        // Max retries exceeded, remove from queue
        mutationQueue.remove(mutation.id);
        result.failed++;
        result.errors.push({ id: mutation.id, error: errorMessage });
        logger.error(`Mutation ${mutation.id} failed permanently`, new Error(errorMessage), {
          context: {
            endpoint: mutation.endpoint,
          },
        });
      }
      result.success = false;
    }
  }

  // Invalidate affected queries after successful syncs
  if (syncedMutations.length > 0) {
    await invalidateAffectedQueries(syncedMutations);
  }

  result.pendingCount = mutationQueue.count();
  lastSyncTime = new Date();
  lastSyncResult = result;
  isSyncing = false;

  logger.info("Sync completed", {
    context: {
      synced: result.synced,
      failed: result.failed,
      pending: result.pendingCount,
    },
  });

  return result;
}

/**
 * Retry failed mutations only
 */
export async function retryFailedMutations(): Promise<SyncResult> {
  // Get mutations that have been retried at least once
  const queue = mutationQueue.getAll().filter((m) => m.retryCount > 0);

  if (queue.length === 0) {
    return {
      success: true,
      synced: 0,
      failed: 0,
      errors: [],
      pendingCount: mutationQueue.count(),
    };
  }

  logger.info(`Retrying ${queue.length} failed mutations`);
  return syncPendingMutations();
}

/**
 * Clear sync history
 */
export function clearSyncHistory(): void {
  lastSyncTime = null;
  lastSyncResult = null;
}
