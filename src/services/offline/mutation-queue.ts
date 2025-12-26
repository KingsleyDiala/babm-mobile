/**
 * Offline Mutation Queue
 * Stores mutations for later sync when device comes back online
 */

import { mutationStorage } from "./mmkv-storage";
import { logger } from "@/utils/logger";

/**
 * HTTP methods supported for offline mutations
 */
export type MutationMethod = "POST" | "PATCH" | "PUT" | "DELETE";

/**
 * Queued mutation structure
 */
export interface QueuedMutation {
  id: string;
  timestamp: number;
  endpoint: string;
  method: MutationMethod;
  data: unknown;
  retryCount: number;
  maxRetries: number;
  /** Entity type for cache invalidation (e.g., "appointments", "bookingRequests") */
  entityType: string;
  /** Entity ID for specific cache invalidation */
  entityId?: string;
  /** Human-readable description for UI */
  description?: string;
}

const QUEUE_KEY = "mutation_queue";

/**
 * Generate a unique ID for mutations
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Offline mutation queue manager
 */
export const mutationQueue = {
  /**
   * Add a mutation to the queue
   */
  add(mutation: Omit<QueuedMutation, "id" | "timestamp" | "retryCount">): string {
    const id = generateId();
    const queue = this.getAll();

    const newMutation: QueuedMutation = {
      ...mutation,
      id,
      timestamp: Date.now(),
      retryCount: 0,
    };

    queue.push(newMutation);
    mutationStorage.set(QUEUE_KEY, JSON.stringify(queue));

    logger.info("Mutation queued for offline sync", {
      context: {
        id,
        endpoint: mutation.endpoint,
        method: mutation.method,
      },
    });

    return id;
  },

  /**
   * Get all queued mutations
   */
  getAll(): QueuedMutation[] {
    try {
      const data = mutationStorage.getString(QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  /**
   * Get mutations sorted by timestamp (oldest first)
   */
  getSorted(): QueuedMutation[] {
    return [...this.getAll()].sort((a, b) => a.timestamp - b.timestamp);
  },

  /**
   * Get a specific mutation by ID
   */
  get(id: string): QueuedMutation | undefined {
    return this.getAll().find((m) => m.id === id);
  },

  /**
   * Remove a mutation from the queue
   */
  remove(id: string): void {
    const queue = this.getAll().filter((m) => m.id !== id);
    mutationStorage.set(QUEUE_KEY, JSON.stringify(queue));
    logger.info("Mutation removed from queue", { context: { id } });
  },

  /**
   * Increment retry count for a mutation
   */
  incrementRetry(id: string): void {
    const queue = this.getAll().map((m) =>
      m.id === id ? { ...m, retryCount: m.retryCount + 1 } : m
    );
    mutationStorage.set(QUEUE_KEY, JSON.stringify(queue));
  },

  /**
   * Clear all queued mutations
   */
  clear(): void {
    mutationStorage.remove(QUEUE_KEY);
    logger.info("Mutation queue cleared");
  },

  /**
   * Get count of pending mutations
   */
  count(): number {
    return this.getAll().length;
  },

  /**
   * Check if queue has pending mutations
   */
  hasPending(): boolean {
    return this.count() > 0;
  },

  /**
   * Get mutations grouped by entity type
   */
  getByEntityType(entityType: string): QueuedMutation[] {
    return this.getAll().filter((m) => m.entityType === entityType);
  },

  /**
   * Get human-readable summary of pending changes
   */
  getSummary(): { total: number; byType: Record<string, number> } {
    const mutations = this.getAll();
    const byType: Record<string, number> = {};

    for (const mutation of mutations) {
      byType[mutation.entityType] = (byType[mutation.entityType] || 0) + 1;
    }

    return {
      total: mutations.length,
      byType,
    };
  },
};
