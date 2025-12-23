/**
 * Common TypeScript types used across the app
 */

import type { ReactNode } from "react";
import type { ViewStyle, TextStyle, ImageStyle } from "react-native";

// Generic style type
export type StyleProp<T> = T | T[] | undefined;

// Combined style type
export type AnyStyle = ViewStyle | TextStyle | ImageStyle;

// Children prop type
export interface WithChildren {
  children?: ReactNode;
}

// Test ID prop for testing
export interface WithTestId {
  testID?: string;
}

// Common component props
export interface BaseComponentProps extends WithChildren, WithTestId {
  style?: StyleProp<ViewStyle>;
}

// User types
export type UserType = "student" | "instructor";

// Account roles (from backend)
export type AccountRole =
  | "ADMIN"
  | "SUPER_ADMIN"
  | "DRIVING_INSTRUCTOR"
  | "STUDENT"
  | "DRIVING_SCHOOL_ADMIN"
  | "SECRETARY";

// Lesson types
export type LessonType = "NORMAL" | "NIGHT" | "HIGHWAY" | "OVERLAND" | "SPECIAL" | "EXAM";

// Appointment status
export type AppointmentStatus = "PLANNED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

// Booking request status
export type BookingRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "CANCELLED";

// Change request type
export type ChangeRequestType = "CANCEL" | "RESCHEDULE";

// Change request status
export type ChangeRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

// Slot status
export type SlotStatus = "AVAILABLE" | "PENDING" | "CONFIRMED" | "BLOCKED";

// Platform type
export type Platform = "IOS" | "ANDROID" | "WEB";

// Pagination params
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// Paginated response
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// API response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Form field error
export interface FieldError {
  field: string;
  message: string;
}

// Date range type
export interface DateRange {
  startDate: Date;
  endDate: Date;
}

// Time slot type
export interface TimeSlot {
  startTime: string; // HH:mm format
  endTime: string; // HH:mm format
}
