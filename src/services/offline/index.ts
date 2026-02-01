/**
 * Offline Support Services
 * Central export for all offline-related functionality
 */

// Storage
export {
  queryStorage,
  mutationStorage,
  metaStorage,
  mmkvStorageAdapter,
  clearAllOfflineStorage,
  getStorageStats,
} from "./mmkv-storage";

// Cache Configuration
export {
  type CachePolicy,
  CACHE_POLICIES,
  getCachePolicy,
  shouldPersistQuery,
  isCacheValid,
} from "./cache-config";

// Query Persistence
export {
  queryPersister,
  persistOptions,
  getPersistedCacheInfo,
  isQueryCacheHydrated,
  onQueryCacheHydrated,
  notifyHydrationComplete,
} from "./query-persister";

// Network Status
export {
  type NetworkStatus,
  type NetworkType,
  networkStatusAtom,
  subscribeToNetworkChanges,
  getCurrentNetworkStatus,
  isOnline,
  isMeteredConnection,
} from "./network-status";

// Mutation Queue
export { type MutationMethod, type QueuedMutation, mutationQueue } from "./mutation-queue";

// Sync Manager
export {
  type SyncResult,
  type SyncStatus,
  getSyncStatus,
  syncPendingMutations,
  retryFailedMutations,
  clearSyncHistory,
} from "./sync-manager";
