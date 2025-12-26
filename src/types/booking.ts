/**
 * Booking TypeScript types for mobile app
 * Based on backend booking system and API responses
 */

import type { LessonType, BookingRequestStatus, SlotStatus } from "./common";

// Re-export for convenience
export type { LessonType, BookingRequestStatus, SlotStatus };

// ============================================
// AVAILABLE SLOTS
// ============================================

/**
 * Available time slot for booking
 */
export interface AvailableSlot {
  time: string; // HH:mm format
  available: boolean;
  reason?: "available" | "booked" | "pending_request" | "blocked";
}

/**
 * Day with available slots
 */
export interface AvailableDay {
  date: string; // ISO date string (yyyy-MM-dd)
  day_name: string;
  is_blocked: boolean;
  slots: AvailableSlot[];
  available_count: number;
}

/**
 * Get available slots response
 */
export interface GetAvailableSlotsResponse {
  instructor_id: string;
  data: AvailableDay[];
  settings: {
    slot_duration_mins: number;
    booking_window_days: number;
    min_notice_hours: number;
  };
}

// ============================================
// BOOKING REQUEST
// ============================================

/**
 * Create booking request payload
 */
export interface CreateBookingRequestInput {
  instructor_id: string;
  class_id: string;
  lesson_type: LessonType;
  requested_start: string; // ISO datetime
  requested_end: string; // ISO datetime
  price: number;
  pickup_location?: string;
  notes?: string;
  product_id?: string;
}

/**
 * Booking request response
 */
export interface BookingRequest {
  id: string;
  student_id: string;
  instructor_id: string;
  lesson_type: LessonType;
  requested_start: string;
  requested_end: string;
  pickup_location?: string;
  notes?: string;
  status: BookingRequestStatus;
  expires_at: string;
  created_at: string;
  updated_at?: string;
  instructor?: {
    id: string;
    first_name: string;
    last_name: string;
    image?: { url: string };
  };
  class?: {
    id: string;
    name: string;
  };
}

/**
 * Get booking requests response
 */
export interface GetBookingRequestsResponse {
  data: BookingRequest[];
  total: number;
  pending_count: number;
}

/**
 * Instructor booking request (with student info)
 */
export interface InstructorBookingRequest {
  id: string;
  student_id: string;
  instructor_id: string;
  lesson_type: LessonType;
  requested_start: string;
  requested_end: string;
  pickup_location?: string;
  notes?: string;
  status: BookingRequestStatus;
  price?: number;
  expires_at: string;
  created_at: string;
  updated_at?: string;
  rejection_reason?: string;
  instructor_notes?: string;
  approved_lesson_type?: LessonType;
  vehicle_id?: string;
  student: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    telephone?: string;
    image?: { url: string };
  };
  class?: {
    id: string;
    name: string;
  };
}

/**
 * Get instructor booking requests response
 */
export interface GetInstructorBookingRequestsResponse {
  success: boolean;
  data: InstructorBookingRequest[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

/**
 * Approve booking request input
 */
export interface ApproveBookingRequestInput {
  approved_start?: string;
  approved_end?: string;
  approved_lesson_type?: LessonType;
  vehicle_id?: string;
  pickup_location?: string;
  instructor_notes?: string;
}

/**
 * Reject booking request input
 */
export interface RejectBookingRequestInput {
  reason: string;
}

// ============================================
// STUDENT LESSONS
// ============================================

/**
 * Student lesson (training appointment)
 */
export interface StudentLesson {
  id: string;
  type: LessonType;
  status: "PLANNED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  start: string; // ISO datetime
  end: string; // ISO datetime
  duration_minutes: number;
  instructor: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    telephone: string | null;
  } | null;
  class: {
    id: string;
    name: string;
  } | null;
  vehicle: {
    id: string;
    name: string;
    license_plate: string | null;
  } | null;
  pickup_location: string | null;
  notes: string | null;
  price: number | null;
  can_cancel_free: boolean;
  is_past: boolean;
  booking_request?: {
    id: string;
    status: string;
  } | null;
  cancellation_request?: {
    id: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    requested_at: string;
  } | null;
}

/**
 * Get student lessons API response (raw from backend)
 */
export interface GetStudentLessonsApiResponse {
  success: boolean;
  data: StudentLesson[];
  meta: {
    total: number;
    upcoming_count: number;
    past_count: number;
    page: number;
    limit: number;
  };
}

/**
 * Get student lessons response (normalized)
 */
export interface GetStudentLessonsResponse {
  data: StudentLesson[];
  total: number;
  upcoming_count: number;
  past_count: number;
}

/**
 * Cancellation request input
 */
export interface CreateCancellationRequestInput {
  appointment_id: string;
  reason: string;
}

/**
 * Cancellation request response
 */
export interface CancellationRequestResult {
  success: boolean;
  auto_cancelled: boolean;
  cancellation_request_id?: string;
  message: string;
}

// ============================================
// BOOKING WIZARD STATE
// ============================================

/**
 * Lesson type option for selection
 */
export interface LessonTypeOption {
  type: LessonType;
  label: string;
  description: string;
  icon: string;
  priceMultiplier?: number;
}

/**
 * Time slot for selection
 */
export interface TimeSlotOption {
  id: string;
  time: string; // HH:mm
  endTime: string; // HH:mm (calculated)
  available: boolean;
  status: SlotStatus;
}

/**
 * Selected booking data for confirmation
 */
export interface BookingConfirmationData {
  lessonType: LessonType;
  lessonTypeLabel: string;
  instructor: {
    id: string;
    name: string;
    image?: string;
  };
  date: string; // Formatted date string
  time: string; // Formatted time range
  pickupLocation?: string;
  notes?: string;
  price: number;
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for booking data
 */
export const bookingQueryKeys = {
  all: ["booking"] as const,
  availableSlots: (instructorId: string, startDate: string, endDate: string) =>
    [...bookingQueryKeys.all, "slots", instructorId, startDate, endDate] as const,
  bookingRequests: (studentId: string) => [...bookingQueryKeys.all, "requests", studentId] as const,
  studentLessons: (studentId: string, status?: string) =>
    [...bookingQueryKeys.all, "lessons", studentId, status] as const,
  lessonDetail: (lessonId: string) => [...bookingQueryKeys.all, "lesson", lessonId] as const,
};

// ============================================
// LESSON TYPE OPTIONS (German labels)
// ============================================

export const LESSON_TYPE_OPTIONS: LessonTypeOption[] = [
  {
    type: "NORMAL",
    label: "Normale Fahrstunde",
    description: "Standard 45-Minuten Fahrstunde",
    icon: "car",
  },
  {
    type: "HIGHWAY",
    label: "Autobahn",
    description: "Sonderfahrt auf der Autobahn",
    icon: "route",
    priceMultiplier: 1.2,
  },
  {
    type: "OVERLAND",
    label: "Überland",
    description: "Sonderfahrt auf Landstraßen",
    icon: "map",
    priceMultiplier: 1.2,
  },
  {
    type: "NIGHT",
    label: "Nachtfahrt",
    description: "Fahrstunde bei Dunkelheit",
    icon: "moon",
    priceMultiplier: 1.2,
  },
  {
    type: "SPECIAL",
    label: "Sonderfahrt",
    description: "Spezielle Übungsfahrt",
    icon: "sparkles",
    priceMultiplier: 1.3,
  },
  {
    type: "EXAM",
    label: "Prüfungsvorbereitung",
    description: "Vorbereitung auf die praktische Prüfung",
    icon: "clipboard-check",
    priceMultiplier: 1.5,
  },
];

/**
 * Get lesson type option by type
 */
export const getLessonTypeOption = (type: LessonType): LessonTypeOption | undefined =>
  LESSON_TYPE_OPTIONS.find((option) => option.type === type);

/**
 * Get lesson type label
 */
export const getLessonTypeLabel = (type: LessonType): string =>
  getLessonTypeOption(type)?.label || type;
