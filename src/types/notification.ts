/**
 * Notification Types
 * Type definitions for the notification system
 */

/**
 * Notification type categories
 */
export type NotificationType =
  | "SYSTEM"
  | "DOCUMENT"
  | "APPOINTMENT"
  | "PAYMENT"
  | "STUDENT"
  | "INSTRUCTOR"
  | "COURSE"
  | "EXAM"
  | "WARNING"
  | "SUCCESS"
  | "ERROR"
  | "INFO"
  | "SECURITY_ALERT";

/**
 * Notification priority levels
 */
export type NotificationPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

/**
 * Notification entity from API
 */
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  entity_type?: string;
  entity_id?: string;
  action_url?: string;
  metadata?: Record<string, unknown>;
  is_read: boolean;
  read_at?: string;
  is_archived: boolean;
  archived_at?: string;
  created_at: string;
  updated_at?: string;
  expires_at?: string;
}

/**
 * Backend notification response (from service)
 */
export interface NotificationApiResponse {
  notifications: Notification[];
  unreadCount: number;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Parsed notification response (for hooks)
 */
export interface GetNotificationsResponse {
  notifications: Notification[];
  unreadCount: number;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Notification filter options
 */
export interface NotificationFilters {
  type?: NotificationType;
  priority?: NotificationPriority;
  is_read?: boolean;
  is_archived?: boolean;
  page?: number;
  pageSize?: number;
}

/**
 * Notification statistics
 */
export interface NotificationStats {
  total: number;
  unread: number;
  byType: Record<string, number>;
  byPriority: Record<string, number>;
}

/**
 * Unread count response from API
 */
export interface UnreadCountResponse {
  success: boolean;
  message: string;
  data: {
    count: number;
  };
}

/**
 * Standard API response wrapper
 */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
