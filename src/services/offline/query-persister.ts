/**
 * TanStack Query Persister Configuration
 * Enables query cache persistence to MMKV storage
 */

import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { mmkvStorageAdapter } from "./mmkv-storage";
import { shouldPersistQuery } from "./cache-config";
import type { PersistedClient } from "@tanstack/react-query-persist-client";

/**
 * Query persister for TanStack Query
 * Uses MMKV for fast, synchronous storage
 */
export const queryPersister = createSyncStoragePersister({
  storage: mmkvStorageAdapter,
  key: "BABM_QUERY_CACHE",
  // Throttle writes to avoid excessive disk I/O
  throttleTime: 1000,
  serialize: JSON.stringify,
  deserialize: JSON.parse,
});

/**
 * Persistence options for PersistQueryClientProvider
 */
export const persistOptions = {
  persister: queryPersister,
  // Maximum age of persisted cache (24 hours)
  maxAge: 24 * 60 * 60 * 1000,
  // Buster to invalidate old caches on app update
  // v2: Fixed notification query hydration issue
  buster: "v2",
  dehydrateOptions: {
    shouldDehydrateQuery: (query: {
      queryKey: readonly unknown[];
      state: { status: string; data: unknown };
    }) => {
      // Only persist queries that:
      // 1. Are configured for persistence
      // 2. Have successfully resolved (status is 'success')
      // 3. Have actual data (not undefined)
      const shouldPersist = shouldPersistQuery([...query.queryKey]);
      const hasData = query.state.status === "success" && query.state.data !== undefined;
      return shouldPersist && hasData;
    },
  },
};

/**
 * Get persisted cache stats
 */
export function getPersistedCacheInfo(): { queriesCount: number; lastUpdated: Date | null } {
  try {
    const cached = mmkvStorageAdapter.getItem("BABM_QUERY_CACHE");
    if (!cached) {
      return { queriesCount: 0, lastUpdated: null };
    }

    const parsed: PersistedClient = JSON.parse(cached);
    return {
      queriesCount: parsed.clientState?.queries?.length || 0,
      lastUpdated: parsed.timestamp ? new Date(parsed.timestamp) : null,
    };
  } catch {
    return { queriesCount: 0, lastUpdated: null };
  }
}
