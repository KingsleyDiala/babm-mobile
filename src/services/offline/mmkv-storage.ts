/**
 * MMKV Storage Configuration
 * Fast, synchronous key-value storage for query cache persistence
 *
 * NOTE: MMKV requires native modules and won't work in Expo Go.
 * A fallback in-memory storage is used when native modules aren't available.
 */

/**
 * Storage interface matching MMKV's API
 */
interface StorageInterface {
  getString(key: string): string | undefined;
  set(key: string, value: string | number | boolean): void;
  remove(key: string): boolean;
  getAllKeys(): string[];
  clearAll(): void;
}

/**
 * In-memory fallback storage for Expo Go
 */
function createMemoryStorage(): StorageInterface {
  const store = new Map<string, string>();

  return {
    getString: (key: string) => store.get(key),
    set: (key: string, value: string | number | boolean) => {
      store.set(key, String(value));
    },
    remove: (key: string) => store.delete(key),
    getAllKeys: () => Array.from(store.keys()),
    clearAll: () => store.clear(),
  };
}

// Track if we're using fallback storage
let usingFallbackStorage = false;

/**
 * Create storage instance - uses MMKV in dev builds, memory in Expo Go
 * Uses try-catch to detect native module availability (more reliable than Constants.appOwnership)
 */
function createStorage(id: string): StorageInterface {
  try {
    // Try to use MMKV - will throw if native modules aren't available
    const { createMMKV } = require("react-native-mmkv");
    return createMMKV({ id });
  } catch {
    // Native modules not available (Expo Go) - use in-memory storage
    usingFallbackStorage = true;
    if (__DEV__) {
      console.warn(`[Offline] Using in-memory storage for "${id}" (native modules unavailable)`);
    }
    return createMemoryStorage();
  }
}

// Main storage for query cache
export const queryStorage: StorageInterface = createStorage("babm-query-cache");

// Separate storage for offline mutation queue
export const mutationStorage: StorageInterface = createStorage("babm-mutation-queue");

// Storage for network/sync metadata
export const metaStorage: StorageInterface = createStorage("babm-offline-meta");

/** Whether running with fallback storage (limited offline support) */
export const isRunningInExpoGo = usingFallbackStorage;

/**
 * Storage adapter compatible with TanStack Query sync persister
 */
export const mmkvStorageAdapter = {
  getItem: (key: string): string | null => {
    const value = queryStorage.getString(key);
    return value ?? null;
  },
  setItem: (key: string, value: string): void => {
    queryStorage.set(key, value);
  },
  removeItem: (key: string): void => {
    queryStorage.remove(key);
  },
};

/**
 * Clear all offline storage
 */
export function clearAllOfflineStorage(): void {
  queryStorage.clearAll();
  mutationStorage.clearAll();
  metaStorage.clearAll();
}

/**
 * Get storage statistics
 */
export function getStorageStats(): {
  queryCache: { keys: number };
  mutationQueue: { keys: number };
  meta: { keys: number };
} {
  return {
    queryCache: { keys: queryStorage.getAllKeys().length },
    mutationQueue: { keys: mutationStorage.getAllKeys().length },
    meta: { keys: metaStorage.getAllKeys().length },
  };
}
