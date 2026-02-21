/**
 * Cache Configuration
 * Defines persistence policies for different query types
 */

import type { QueryKey } from "@tanstack/react-query";

export interface CachePolicy {
  /** Maximum age in milliseconds before data is considered stale offline */
  maxAge: number;
  /** Whether to persist this query type */
  persist: boolean;
  /** Priority for cache eviction (higher = keep longer) */
  priority: number;
}

/**
 * Cache policies per data type
 * Priority levels: 100 = critical, 70-90 = important, 50 = medium, 20 = low
 */
export const CACHE_POLICIES: Record<string, CachePolicy> = {
  // Critical - essential for offline use
  auth: { maxAge: 7 * 24 * 60 * 60 * 1000, persist: true, priority: 100 }, // 7 days
  students: { maxAge: 24 * 60 * 60 * 1000, persist: true, priority: 95 }, // 24 hours
  instructors: { maxAge: 24 * 60 * 60 * 1000, persist: true, priority: 95 }, // 24 hours

  // High priority - frequently accessed
  appointments: { maxAge: 4 * 60 * 60 * 1000, persist: true, priority: 90 }, // 4 hours
  bookingRequests: { maxAge: 2 * 60 * 60 * 1000, persist: true, priority: 85 }, // 2 hours
  changeRequests: { maxAge: 2 * 60 * 60 * 1000, persist: true, priority: 80 }, // 2 hours

  // Medium priority - useful but less critical
  documents: { maxAge: 4 * 60 * 60 * 1000, persist: true, priority: 70 }, // 4 hours

  // Low priority - short-lived or real-time
  notifications: { maxAge: 30 * 60 * 1000, persist: true, priority: 50 }, // 30 minutes
};

/**
 * Default policy for unknown query types
 */
const DEFAULT_POLICY: CachePolicy = {
  maxAge: 60 * 60 * 1000, // 1 hour
  persist: false,
  priority: 0,
};

/**
 * Get cache policy for a query key
 */
export function getCachePolicy(queryKey: QueryKey): CachePolicy {
  if (!Array.isArray(queryKey) || queryKey.length === 0) {
    return DEFAULT_POLICY;
  }

  const keyString = String(queryKey[0]);
  return CACHE_POLICIES[keyString] || DEFAULT_POLICY;
}

/**
 * Check if a query should be persisted
 */
export function shouldPersistQuery(queryKey: QueryKey): boolean {
  return getCachePolicy(queryKey).persist;
}

/**
 * Check if cached data is still valid
 */
export function isCacheValid(queryKey: QueryKey, dataUpdatedAt: number): boolean {
  const policy = getCachePolicy(queryKey);
  const age = Date.now() - dataUpdatedAt;
  return age < policy.maxAge;
}
