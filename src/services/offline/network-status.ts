/**
 * Network Status Service
 * Detects and tracks network connectivity changes
 */

import { atom } from "jotai";

/**
 * Network connection types
 */
export type NetworkType =
  | "unknown"
  | "none"
  | "wifi"
  | "cellular"
  | "bluetooth"
  | "ethernet"
  | "wimax"
  | "vpn"
  | "other";

/**
 * Network status state
 */
export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  type: NetworkType;
}

/**
 * Initial network status (assume online)
 */
const initialNetworkStatus: NetworkStatus = {
  isConnected: true,
  isInternetReachable: true,
  type: "unknown",
};

/**
 * Jotai atom for reactive network status
 */
export const networkStatusAtom = atom<NetworkStatus>(initialNetworkStatus);

// Cache NetInfo availability status
let netInfoChecked = false;
let netInfoAvailable = false;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cachedNetInfo: any = null;

/**
 * Check if NetInfo native module is actually working
 * This is async because we need to test the module
 */
async function checkNetInfoAvailability(): Promise<boolean> {
  if (netInfoChecked) {
    return netInfoAvailable;
  }

  netInfoChecked = true;
  try {
    const NetInfo = require("@react-native-community/netinfo").default;
    // Actually test if the native module works
    await NetInfo.fetch();
    cachedNetInfo = NetInfo;
    netInfoAvailable = true;
    return true;
  } catch {
    netInfoAvailable = false;
    return false;
  }
}

/**
 * Get NetInfo module if available (synchronous, uses cached result)
 * Must call checkNetInfoAvailability() first or will return null on first call
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getNetInfo(): any {
  if (!netInfoAvailable) return null;
  return cachedNetInfo;
}

// Start checking NetInfo availability immediately
checkNetInfoAvailability().catch(() => {
  // Silently ignore - netInfoAvailable will be false
});

/**
 * Convert NetInfo state to our NetworkStatus type
 */
function parseNetInfoState(state: {
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
  type: string;
}): NetworkStatus {
  return {
    isConnected: state.isConnected ?? false,
    isInternetReachable: state.isInternetReachable,
    type: state.type as NetworkType,
  };
}

/**
 * Subscribe to network status changes
 * Note: In Expo Go, this is a no-op and the callback won't be called
 */
export function subscribeToNetworkChanges(
  onStatusChange: (status: NetworkStatus) => void
): () => void {
  const NetInfo = getNetInfo();
  if (!NetInfo) {
    // In Expo Go, return a no-op unsubscribe
    return () => {};
  }

  const unsubscribe = NetInfo.addEventListener(
    (state: { isConnected: boolean | null; isInternetReachable: boolean | null; type: string }) => {
      onStatusChange(parseNetInfoState(state));
    }
  );

  return unsubscribe;
}

/**
 * Get current network status (one-time check)
 */
export async function getCurrentNetworkStatus(): Promise<NetworkStatus> {
  const NetInfo = getNetInfo();
  if (!NetInfo) {
    // In Expo Go, assume online
    return initialNetworkStatus;
  }

  const state = await NetInfo.fetch();
  return parseNetInfoState(state);
}

/**
 * Check if device is online (connected and internet reachable)
 */
export async function isOnline(): Promise<boolean> {
  const status = await getCurrentNetworkStatus();
  return status.isConnected && status.isInternetReachable !== false;
}

/**
 * Check if connection is metered (cellular data)
 */
export async function isMeteredConnection(): Promise<boolean> {
  const NetInfo = getNetInfo();
  if (!NetInfo) {
    return false;
  }

  const state = await NetInfo.fetch();
  return state.type === "cellular";
}
