/**
 * TanStack Query Client Configuration
 * Configured for offline-first support with MMKV persistence
 */

import { QueryClient, onlineManager } from "@tanstack/react-query";

/**
 * Setup network status tracking with NetInfo
 * Deferred to avoid crashes in Expo Go where native modules aren't available
 */
function setupNetworkStatusTracking(): void {
  try {
    const NetInfo = require("@react-native-community/netinfo").default;
    // Test if the native module actually works by calling fetch
    NetInfo.fetch()
      .then(() => {
        // Native module works, set up the event listener
        onlineManager.setEventListener((setOnline) => {
          return NetInfo.addEventListener(
            (state: { isConnected: boolean | null; isInternetReachable: boolean | null }) => {
              const isOnline = state.isConnected === true && state.isInternetReachable !== false;
              setOnline(isOnline);
            }
          );
        });
      })
      .catch(() => {
        // Native module failed
        if (__DEV__) {
          console.warn("[QueryClient] NetInfo native module unavailable, assuming online status");
        }
      });
  } catch {
    // Module couldn't be loaded
    if (__DEV__) {
      console.warn("[QueryClient] NetInfo not available, assuming online status");
    }
  }
}

// Initialize network tracking (safe to call in Expo Go)
setupNetworkStatusTracking();

/**
 * Create and configure the QueryClient
 * Optimized for offline-first mobile experience
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Stale time: data is considered fresh for 30 seconds
      staleTime: 30 * 1000,
      // Cache time: extended to 24 hours for offline support
      gcTime: 24 * 60 * 60 * 1000,
      // Retry failed requests up to 3 times
      retry: 3,
      // Retry delay with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Refetch on window focus (useful for stale data)
      refetchOnWindowFocus: true,
      // Refetch when coming back online
      refetchOnReconnect: "always",
      // Offline-first: use cached data while fetching
      networkMode: "offlineFirst",
    },
    mutations: {
      // Retry mutations once on failure
      retry: 1,
      // Offline-first: allow mutations to be queued
      networkMode: "offlineFirst",
    },
  },
});

/**
 * Query key factory for consistent key management
 */
export const queryKeys = {
  // Auth
  auth: {
    all: ["auth"] as const,
    user: () => [...queryKeys.auth.all, "user"] as const,
    session: () => [...queryKeys.auth.all, "session"] as const,
  },

  // Students
  students: {
    all: ["students"] as const,
    lists: () => [...queryKeys.students.all, "list"] as const,
    list: (filters: Record<string, unknown>) => [...queryKeys.students.lists(), filters] as const,
    details: () => [...queryKeys.students.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.students.details(), id] as const,
    progress: (id: string) => [...queryKeys.students.detail(id), "progress"] as const,
  },

  // Instructors
  instructors: {
    all: ["instructors"] as const,
    lists: () => [...queryKeys.instructors.all, "list"] as const,
    list: (filters: Record<string, unknown>) =>
      [...queryKeys.instructors.lists(), filters] as const,
    details: () => [...queryKeys.instructors.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.instructors.details(), id] as const,
    availability: (id: string) => [...queryKeys.instructors.detail(id), "availability"] as const,
    slots: (id: string, dateRange?: { start: string; end: string }) =>
      [...queryKeys.instructors.detail(id), "slots", dateRange] as const,
  },

  // Appointments
  appointments: {
    all: ["appointments"] as const,
    lists: () => [...queryKeys.appointments.all, "list"] as const,
    list: (filters: Record<string, unknown>) =>
      [...queryKeys.appointments.lists(), filters] as const,
    details: () => [...queryKeys.appointments.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.appointments.details(), id] as const,
    upcoming: () => [...queryKeys.appointments.all, "upcoming"] as const,
    past: () => [...queryKeys.appointments.all, "past"] as const,
  },

  // Booking Requests
  bookingRequests: {
    all: ["bookingRequests"] as const,
    lists: () => [...queryKeys.bookingRequests.all, "list"] as const,
    list: (filters: Record<string, unknown>) =>
      [...queryKeys.bookingRequests.lists(), filters] as const,
    details: () => [...queryKeys.bookingRequests.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.bookingRequests.details(), id] as const,
    pending: () => [...queryKeys.bookingRequests.all, "pending"] as const,
  },

  // Change Requests
  changeRequests: {
    all: ["changeRequests"] as const,
    lists: () => [...queryKeys.changeRequests.all, "list"] as const,
    list: (filters: Record<string, unknown>) =>
      [...queryKeys.changeRequests.lists(), filters] as const,
    pending: () => [...queryKeys.changeRequests.all, "pending"] as const,
  },

  // Documents
  documents: {
    all: ["documents"] as const,
    lists: () => [...queryKeys.documents.all, "list"] as const,
    list: (filters: Record<string, unknown>) => [...queryKeys.documents.lists(), filters] as const,
  },

  // Notifications
  notifications: {
    all: ["notifications"] as const,
    lists: () => [...queryKeys.notifications.all, "list"] as const,
    unread: () => [...queryKeys.notifications.all, "unread"] as const,
    count: () => [...queryKeys.notifications.all, "count"] as const,
  },
} as const;

export default queryClient;
