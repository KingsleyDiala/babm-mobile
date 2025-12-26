/**
 * Network Status Hook
 * Provides reactive network connectivity status throughout the app
 */

import { useEffect } from "react";
import { useAtom } from "jotai";
import { onlineManager } from "@tanstack/react-query";
import {
  networkStatusAtom,
  subscribeToNetworkChanges,
  getCurrentNetworkStatus,
} from "@/services/offline/network-status";
import { syncPendingMutations, mutationQueue } from "@/services/offline";
import { logger } from "@/utils/logger";

/**
 * Hook for accessing and reacting to network status changes
 */
export function useNetworkStatus() {
  const [networkStatus, setNetworkStatus] = useAtom(networkStatusAtom);

  useEffect(() => {
    // Get initial status
    getCurrentNetworkStatus().then(setNetworkStatus);

    // Subscribe to changes
    const unsubscribe = subscribeToNetworkChanges((status) => {
      setNetworkStatus(status);
    });

    return () => unsubscribe();
  }, [setNetworkStatus]);

  const isOnline = networkStatus.isConnected && networkStatus.isInternetReachable !== false;

  return {
    /** Whether device is online (connected and internet reachable) */
    isOnline,
    /** Whether device has any network connection */
    isConnected: networkStatus.isConnected,
    /** Whether internet is reachable (null = unknown) */
    isInternetReachable: networkStatus.isInternetReachable,
    /** Network connection type (wifi, cellular, etc.) */
    connectionType: networkStatus.type,
    /** Full network status object */
    status: networkStatus,
  };
}

/**
 * Hook that automatically syncs pending mutations when coming back online
 */
export function useAutoSync() {
  const { isOnline } = useNetworkStatus();

  useEffect(() => {
    if (!isOnline) {
      return;
    }

    // Only sync if there are pending mutations
    if (!mutationQueue.hasPending()) {
      return;
    }

    logger.info("Network restored, starting auto-sync");

    syncPendingMutations()
      .then((result) => {
        if (result.synced > 0) {
          logger.info(`Auto-sync completed: ${result.synced} items synced`);
        }
        if (result.failed > 0) {
          logger.warn(`Auto-sync had failures: ${result.failed} items failed`);
        }
      })
      .catch((error) => {
        logger.error("Auto-sync failed", { error });
      });
  }, [isOnline]);
}

/**
 * Hook to get pending mutation count
 */
export function usePendingMutationsCount(): number {
  // Re-render when online status changes (which triggers sync)
  useNetworkStatus();
  return mutationQueue.count();
}

/**
 * Hook to check TanStack Query's online manager status
 */
export function useQueryOnlineStatus(): boolean {
  const { isOnline } = useNetworkStatus();

  // Keep in sync with network status
  useEffect(() => {
    const currentStatus = onlineManager.isOnline();
    if (currentStatus !== isOnline) {
      onlineManager.setOnline(isOnline);
    }
  }, [isOnline]);

  return onlineManager.isOnline();
}
