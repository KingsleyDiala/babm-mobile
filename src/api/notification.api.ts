/**
 * Notification API
 * Handles all notification-related API calls
 */

import { apiClient } from "./client";
import type {
  Notification,
  NotificationFilters,
  GetNotificationsResponse,
  NotificationApiResponse,
  NotificationStats,
  ApiResponse,
} from "@/types/notification";

/**
 * Get paginated list of notifications
 * @param filters - Optional filters (type, priority, is_read, page, pageSize)
 * @returns Paginated notifications with unread count
 */
export const getNotifications = async (
  filters?: NotificationFilters
): Promise<GetNotificationsResponse> => {
  const response = await apiClient.get<ApiResponse<NotificationApiResponse>>("/notifications", {
    params: filters,
  });
  // Backend returns { success, message, data: { notifications, unreadCount, ... } }
  return response.data.data;
};

/**
 * Get unread notification count
 * @returns Unread count
 */
export const getUnreadCount = async (): Promise<number> => {
  const response = await apiClient.get<ApiResponse<{ count: number }>>(
    "/notifications/unread-count"
  );
  // Backend returns { success, message, data: { count } }
  return response.data.data.count;
};

/**
 * Get notification statistics
 * @returns Stats grouped by type and priority
 */
export const getNotificationStats = async (): Promise<NotificationStats> => {
  const response = await apiClient.get<ApiResponse<NotificationStats>>("/notifications/stats");
  return response.data.data;
};

/**
 * Get a single notification by ID
 * @param id - Notification ID
 * @returns Single notification
 */
export const getNotification = async (id: string): Promise<Notification> => {
  const response = await apiClient.get<ApiResponse<Notification>>(`/notifications/${id}`);
  return response.data.data;
};

/**
 * Mark a notification as read
 * @param id - Notification ID
 * @returns Updated notification
 */
export const markAsRead = async (id: string): Promise<Notification> => {
  const response = await apiClient.patch<ApiResponse<Notification>>(`/notifications/${id}/read`);
  return response.data.data;
};

/**
 * Mark all notifications as read
 * @returns Success message with count
 */
export const markAllAsRead = async (): Promise<{ message: string; count: number }> => {
  const response = await apiClient.patch<ApiResponse<{ count: number }>>("/notifications/read-all");
  return { message: response.data.message, count: response.data.data.count };
};

/**
 * Archive a notification
 * @param id - Notification ID
 * @returns Updated notification
 */
export const archiveNotification = async (id: string): Promise<Notification> => {
  const response = await apiClient.patch<ApiResponse<Notification>>(`/notifications/${id}/archive`);
  return response.data.data;
};

/**
 * Delete a notification
 * @param id - Notification ID
 * @returns Success message
 */
export const deleteNotification = async (id: string): Promise<{ message: string }> => {
  const response = await apiClient.delete<{ success: boolean; message: string }>(
    `/notifications/${id}`
  );
  return { message: response.data.message };
};

/**
 * Delete all notifications
 * @returns Success message with count
 */
export const deleteAllNotifications = async (): Promise<{ message: string; count: number }> => {
  const response = await apiClient.delete<ApiResponse<{ count: number }>>("/notifications");
  return { message: response.data.message, count: response.data.data.count };
};

/**
 * Notification API endpoints object
 */
export const notificationApi = {
  getNotifications,
  getUnreadCount,
  getNotificationStats,
  getNotification,
  markAsRead,
  markAllAsRead,
  archiveNotification,
  deleteNotification,
  deleteAllNotifications,
};

export default notificationApi;
