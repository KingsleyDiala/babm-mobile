/**
 * useNotifications Hook
 * Fetches and manages notifications with TanStack Query
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  isToday,
  isYesterday,
  differenceInMinutes,
  differenceInHours,
  differenceInDays,
  parseISO,
  format,
} from "date-fns";
import { de } from "date-fns/locale";

import { notificationApi } from "@/api/notification.api";
import type {
  Notification,
  NotificationFilters,
  NotificationType,
  GetNotificationsResponse,
} from "@/types/notification";
import { useTranslation } from "@/i18n";
import { dashboardQueryKeys } from "./useInstructorDashboard";

// Query keys
export const notificationQueryKeys = {
  all: ["notifications"] as const,
  list: (filters?: NotificationFilters) => [...notificationQueryKeys.all, "list", filters] as const,
  unreadCount: () => [...notificationQueryKeys.all, "unreadCount"] as const,
  stats: () => [...notificationQueryKeys.all, "stats"] as const,
  detail: (id: string) => [...notificationQueryKeys.all, "detail", id] as const,
};

interface UseNotificationsOptions {
  /** Filter by read status */
  isRead?: boolean;
  /** Filter by type */
  type?: NotificationType;
  /** Number of items per page */
  limit?: number;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseNotificationsResult {
  /** All notifications (flattened from pages) */
  notifications: Notification[];
  /** Unread notifications */
  unreadNotifications: Notification[];
  /** Read notifications */
  readNotifications: Notification[];
  /** Total count */
  total: number;
  /** Unread count */
  unreadCount: number;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching more data */
  isFetching: boolean;
  /** Whether fetching next page */
  isFetchingNextPage: boolean;
  /** Whether there are more pages */
  hasNextPage: boolean;
  /** Error if any */
  error: Error | null;
  /** Fetch next page */
  fetchNextPage: () => void;
  /** Refetch all data */
  refetch: () => void;
  /** Mark notification as read */
  markAsRead: (id: string) => Promise<void>;
  /** Mark all as read */
  markAllAsRead: () => Promise<void>;
  /** Archive notification */
  archive: (id: string) => Promise<void>;
  /** Delete notification */
  deleteNotification: (id: string) => Promise<void>;
  /** Is marking as read */
  isMarkingAsRead: boolean;
  /** Is marking all as read */
  isMarkingAllAsRead: boolean;
  /** Is archiving */
  isArchiving: boolean;
  /** Is deleting */
  isDeleting: boolean;
  /** Format relative time for notification */
  formatRelativeTime: (notification: Notification) => string;
  /** Get notifications grouped by date */
  groupedNotifications: { title: string; data: Notification[] }[];
}

/**
 * Empty response for error fallback
 */
const EMPTY_RESPONSE: GetNotificationsResponse = {
  notifications: [],
  unreadCount: 0,
  totalCount: 0,
  page: 1,
  pageSize: 20,
  totalPages: 0,
};

/**
 * Hook to fetch and manage notifications
 */
export function useNotifications(options: UseNotificationsOptions = {}): UseNotificationsResult {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { isRead, type, limit = 20, enabled = true } = options;

  // Build filters
  const filters: NotificationFilters = useMemo(
    () => ({
      is_read: isRead,
      type,
      pageSize: limit,
      is_archived: false, // Don't show archived by default
    }),
    [isRead, type, limit]
  );

  // Fetch notifications with infinite query
  const notificationsQuery = useInfiniteQuery({
    queryKey: notificationQueryKeys.list(filters),
    queryFn: async ({ pageParam = 1 }): Promise<GetNotificationsResponse> => {
      try {
        return await notificationApi.getNotifications({ ...filters, page: pageParam });
      } catch {
        // Return empty response on error
        return EMPTY_RESPONSE;
      }
    },
    getNextPageParam: (lastPage) => {
      // Handle undefined or malformed lastPage (hydration edge case)
      if (!lastPage || typeof lastPage.page !== "number") {
        return undefined;
      }
      if (lastPage.page < lastPage.totalPages) {
        return lastPage.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
    enabled,
    staleTime: 30000, // 30 seconds
  });

  // Fetch unread count separately (for badge)
  const unreadCountQuery = useQuery({
    queryKey: notificationQueryKeys.unreadCount(),
    queryFn: async (): Promise<number> => {
      try {
        return await notificationApi.getUnreadCount();
      } catch {
        // Return 0 if API fails
        return 0;
      }
    },
    enabled,
    staleTime: 30000,
    // Ensure there's always a value (prevents hydration issues)
    placeholderData: 0,
  });

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: notificationApi.markAsRead,
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all });
      // Also invalidate dashboard notifications count for real-time update
      queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.notifications() });
    },
  });

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: notificationApi.markAllAsRead,
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all });
      // Also invalidate dashboard notifications count for real-time update
      queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.notifications() });
    },
  });

  // Archive mutation
  const archiveMutation = useMutation({
    mutationFn: notificationApi.archiveNotification,
    onSuccess: () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: notificationApi.deleteNotification,
    onSuccess: () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all });
    },
  });

  // Flatten notifications from pages - use 'notifications' not 'data'
  const notifications = useMemo(() => {
    return notificationsQuery.data?.pages.flatMap((page) => page.notifications) || [];
  }, [notificationsQuery.data]);

  // Filter helpers
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.is_read),
    [notifications]
  );

  const readNotifications = useMemo(() => notifications.filter((n) => n.is_read), [notifications]);

  // Get total from first page - use 'totalCount' not 'total'
  const total = notificationsQuery.data?.pages[0]?.totalCount || 0;

  // Prefer unreadCount from the API response if available (it's more accurate for paginated data)
  // The first page response includes unreadCount which accounts for ALL notifications, not just loaded ones
  const apiUnreadCount = notificationsQuery.data?.pages[0]?.unreadCount;
  const unreadCount = apiUnreadCount ?? unreadCountQuery.data ?? unreadNotifications.length;

  // Format relative time
  const formatRelativeTime = useCallback(
    (notification: Notification): string => {
      const date = parseISO(notification.created_at);
      const now = new Date();

      const minutesDiff = differenceInMinutes(now, date);
      if (minutesDiff < 1) {
        return t("instructor.notifications.justNow");
      }
      if (minutesDiff < 60) {
        return t("instructor.notifications.minutesAgo", { count: minutesDiff });
      }

      const hoursDiff = differenceInHours(now, date);
      if (hoursDiff < 24 && isToday(date)) {
        return t("instructor.notifications.hoursAgo", { count: hoursDiff });
      }

      if (isYesterday(date)) {
        return t("instructor.notifications.yesterday");
      }

      const daysDiff = differenceInDays(now, date);
      if (daysDiff < 7) {
        return t("instructor.notifications.daysAgo", { count: daysDiff });
      }

      return format(date, "d. MMM", { locale: de });
    },
    [t]
  );

  // Group notifications by date
  const groupedNotifications = useMemo(() => {
    const groups: Record<string, Notification[]> = {};

    notifications.forEach((notification) => {
      const date = parseISO(notification.created_at);
      let groupKey: string;

      if (isToday(date)) {
        groupKey = t("instructor.notifications.today");
      } else if (isYesterday(date)) {
        groupKey = t("instructor.notifications.yesterday");
      } else {
        groupKey = format(date, "EEEE, d. MMMM", { locale: de });
      }

      const group = groups[groupKey] ?? [];
      group.push(notification);
      groups[groupKey] = group;
    });

    // Convert to array format for SectionList
    return Object.entries(groups).map(([title, data]) => ({
      title,
      data,
    }));
  }, [notifications, t]);

  // Refetch all
  const refetch = useCallback(() => {
    notificationsQuery.refetch();
    unreadCountQuery.refetch();
  }, [notificationsQuery, unreadCountQuery]);

  return {
    notifications,
    unreadNotifications,
    readNotifications,
    total,
    unreadCount,
    isLoading: notificationsQuery.isLoading,
    isFetching: notificationsQuery.isFetching,
    isFetchingNextPage: notificationsQuery.isFetchingNextPage,
    hasNextPage: notificationsQuery.hasNextPage || false,
    error: (notificationsQuery.error as Error) || null,
    fetchNextPage: notificationsQuery.fetchNextPage,
    refetch,
    markAsRead: async (id: string) => {
      await markAsReadMutation.mutateAsync(id);
    },
    markAllAsRead: async () => {
      await markAllAsReadMutation.mutateAsync();
    },
    archive: async (id: string) => {
      await archiveMutation.mutateAsync(id);
    },
    deleteNotification: async (id: string) => {
      await deleteMutation.mutateAsync(id);
    },
    isMarkingAsRead: markAsReadMutation.isPending,
    isMarkingAllAsRead: markAllAsReadMutation.isPending,
    isArchiving: archiveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    formatRelativeTime,
    groupedNotifications,
  };
}

export default useNotifications;
