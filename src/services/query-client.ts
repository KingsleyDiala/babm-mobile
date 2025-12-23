/**
 * TanStack Query Client Configuration
 */

import { QueryClient } from "@tanstack/react-query";

/**
 * Create and configure the QueryClient
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Stale time: data is considered fresh for 30 seconds
      staleTime: 30 * 1000,
      // Cache time: unused data is garbage collected after 5 minutes
      gcTime: 5 * 60 * 1000,
      // Retry failed requests up to 3 times
      retry: 3,
      // Retry delay with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Refetch on window focus (useful for stale data)
      refetchOnWindowFocus: true,
      // Don't refetch on reconnect by default
      refetchOnReconnect: true,
      // Network mode
      networkMode: "online",
    },
    mutations: {
      // Retry mutations once on failure
      retry: 1,
      // Network mode
      networkMode: "online",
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
