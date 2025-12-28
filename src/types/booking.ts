/**
 * Booking TypeScript types for mobile app
 * Based on backend booking system and API responses
 */

import type { LessonType, BookingRequestStatus, SlotStatus } from "./common";

// Re-export for convenience
export type { LessonType, BookingRequestStatus, SlotStatus };

// ============================================
// REJECTION REASONS
// ============================================

/**
 * Rejection reason enum values
 * These match the backend RejectionReason Prisma enum
 */
export type RejectionReasonEnum =
  | "NOT_AVAILABLE"
  | "CHOOSE_DIFFERENT_TIME"
  | "VEHICLE_NOT_AVAILABLE"
  | "OTHER_PRIORITY"
  | "STUDENT_NOT_READY"
  | "WEATHER_CONDITIONS"
  | "PERSONAL_REASONS"
  | "OTHER";

/**
 * Rejection reason option for UI
 */
export interface RejectionReasonOption {
  value: RejectionReasonEnum;
  label: string;
  requiresCustomReason: boolean;
}

/**
 * All rejection reason options (German labels)
 */
export const REJECTION_REASON_OPTIONS: RejectionReasonOption[] = [
  { value: "NOT_AVAILABLE", label: "Ich bin nicht verfügbar", requiresCustomReason: false },
  {
    value: "CHOOSE_DIFFERENT_TIME",
    label: "Anderen Zeitpunkt wählen",
    requiresCustomReason: false,
  },
  { value: "VEHICLE_NOT_AVAILABLE", label: "Kein Fahrzeug verfügbar", requiresCustomReason: false },
  { value: "OTHER_PRIORITY", label: "Anderer Termin hat Vorrang", requiresCustomReason: false },
  { value: "STUDENT_NOT_READY", label: "Schüler noch nicht bereit", requiresCustomReason: false },
  {
    value: "WEATHER_CONDITIONS",
    label: "Schlechte Wetterbedingungen",
    requiresCustomReason: false,
  },
  { value: "PERSONAL_REASONS", label: "Persönliche Gründe", requiresCustomReason: false },
  { value: "OTHER", label: "Anderer Grund", requiresCustomReason: true },
];

/**
 * Get rejection reason label by enum value
 */
export const getRejectionReasonLabel = (value: RejectionReasonEnum): string =>
  REJECTION_REASON_OPTIONS.find((option) => option.value === value)?.label || value;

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
 * Block reason enum - matches backend Prisma enum
 */
export type BlockReason =
  | "VACATION"
  | "SICK_LEAVE"
  | "PERSONAL_DAY"
  | "TRAINING"
  | "PUBLIC_HOLIDAY"
  | "OTHER";

/**
 * Day with available slots
 */
export interface AvailableDay {
  date: string; // ISO date string (yyyy-MM-dd)
  day_name: string;
  is_blocked: boolean;
  block_reason?: BlockReason; // Reason for block when is_blocked is true
  block_reason_text?: string; // Custom text for OTHER reason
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
    auto_approve: boolean;
    request_expiry_hours: number;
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
  product_id: string; // Required - entry type ID from price list
  lesson_type?: LessonType; // Optional - for display purposes
  requested_start: string; // ISO datetime
  requested_end: string; // ISO datetime
  price: number;
  pickup_location?: string;
  notes?: string;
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
  rejection_reason_enum?: RejectionReasonEnum; // Structured rejection reason
  rejection_reason?: string; // Custom text for OTHER or additional details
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
  vehicle?: {
    id: string;
    name: string;
    license_plate?: string;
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
 * Reject booking request input (updated with enum)
 */
export interface RejectBookingRequestInput {
  rejection_reason_enum: RejectionReasonEnum;
  rejection_reason?: string; // Required when rejection_reason_enum is "OTHER"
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
    image?: {
      id: string;
      url: string;
    } | null;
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
  studentLessons: (studentId: string, status?: string, lessonType?: string) =>
    [...bookingQueryKeys.all, "lessons", studentId, status, lessonType] as const,
  theoryLessons: (studentId: string) =>
    [...bookingQueryKeys.all, "lessons", studentId, "all", "THEORY"] as const,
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
  {
    type: "THEORY",
    label: "Theorieunterricht",
    description: "Theoretische Fahrstunde",
    icon: "book-open",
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

// ============================================
// PRICING
// ============================================

/**
 * Calculate price request payload (Student)
 * Use product_id for reliable price lookup (preferred)
 */
export interface CalculatePriceInput {
  product_id?: string; // Direct lookup by entry type ID (preferred)
  lesson_type?: LessonType; // Deprecated fallback - use product_id instead
  duration_minutes: number;
  class_id?: string; // Optional - uses first class if not provided
}

/**
 * Calculate price request payload (Instructor)
 * Allows instructors to calculate price for a specific student
 */
export interface CalculatePriceForStudentInput {
  student_id: string; // Required - the student to calculate price for
  product_id?: string; // Direct lookup by entry type ID (preferred)
  lesson_type?: LessonType; // Deprecated fallback - use product_id instead
  duration_minutes: number;
  class_id?: string; // Optional - uses first class if not provided
}

/**
 * Price breakdown response from API
 */
export interface PriceBreakdown {
  unit_price: number; // Price per training unit (usually 45 mins)
  total_price: number; // Total calculated price
  duration_minutes: number;
  training_units: number; // How many 45-min units this represents
  mins_per_unit: number; // Minutes per training unit (usually 45)
  lesson_type: {
    id: string;
    name: string;
    category: string;
  };
  class: {
    id: string;
    name: string;
  };
  price_list: {
    id: string;
    name: string;
  };
  tax_rate?: {
    rate: number;
    description: string;
  };
  cancellation_policy?: {
    free_cancellation_hours: number;
    late_cancellation_fee_percentage: number;
  };
}

/**
 * Student booking info response
 */
export interface StudentBookingInfo {
  student_id: string;
  student_name: string;
  booking_restricted: boolean;
  restriction_reason?: string | null;
  available_classes: Array<{
    id: string;
    name: string;
  }>;
  price_list?: {
    id: string;
    name: string;
  } | null;
}

/**
 * Available lesson type from price list (returned by API)
 * The `name` field is already localized based on the request language
 */
export interface AvailableLessonTypeFromApi {
  id: string; // This is the product_id / entry_type_id
  name: string; // Localized name based on request language (name_en for English, name for German)
  name_de?: string; // Always the German name for reference
  name_en?: string | null; // English translation if available
  category: string; // PRACTICE, SPECIAL_TRIP, THEORY, etc.
  price_per_unit: number;
}

/**
 * Selected product for booking (includes product_id and display info)
 */
export interface SelectedProduct {
  id: string; // product_id / entry_type_id
  name: string;
  category: string;
  pricePerUnit: number;
}

// ============================================
// LESSON OFFERS (Instructor-initiated)
// ============================================

/**
 * Who initiated the booking request
 */
export type BookingRequestInitiator = "STUDENT" | "INSTRUCTOR";

/**
 * Create lesson offer input (from instructor)
 */
export interface CreateLessonOfferInput {
  student_id: string;
  class_id: string;
  product_id: string; // Required - entry type ID from price list
  lesson_type?: LessonType; // Optional - for display purposes
  requested_start: string; // ISO datetime
  requested_end: string; // ISO datetime
  price: number;
  pickup_location?: string;
  notes?: string;
  vehicle_id?: string;
}

/**
 * Lesson offer (instructor-initiated booking request for student)
 */
export interface LessonOffer {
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
  initiated_by: BookingRequestInitiator;
  instructor: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    image?: { url: string } | null;
  };
  class?: {
    id: string;
    name: string;
  };
  vehicle?: {
    id: string;
    name: string;
  };
  product?: {
    id: string;
    name: string;
  };
}

/**
 * Get student lesson offers response
 */
export interface GetStudentLessonOffersResponse {
  success: boolean;
  data: LessonOffer[];
  count: number;
}

/**
 * Decline lesson offer input
 */
export interface DeclineLessonOfferInput {
  reason?: string;
}

/**
 * React Query keys for lesson offers
 */
export const lessonOfferQueryKeys = {
  all: ["lessonOffers"] as const,
  list: () => [...lessonOfferQueryKeys.all, "list"] as const,
  count: () => [...lessonOfferQueryKeys.all, "count"] as const,
  detail: (id: string) => [...lessonOfferQueryKeys.all, "detail", id] as const,
};
