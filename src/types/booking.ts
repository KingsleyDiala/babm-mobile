/**
 * Booking TypeScript types for mobile app
 *
 * Types for the booking system including:
 * - Booking requests (student-initiated)
 * - Lesson offers (instructor-initiated)
 * - Available slots and pricing
 * - Student and instructor lessons
 *
 * @module types/booking
 */

import type {
  WithId,
  InstructorReference,
  StudentReference,
  ClassReference,
  VehicleReference,
  ISODateTimeString,
  TimeString,
} from "./base";
import type { LessonType, BookingRequestStatus, SlotStatus } from "./common";
import type { BlockReason } from "./availability-override";

// Re-export common types for convenience
export type { LessonType, BookingRequestStatus, SlotStatus, BlockReason };

// ============================================
// REJECTION REASONS
// ============================================

/**
 * Rejection reason enum values
 * Matches the backend RejectionReason Prisma enum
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
 * Rejection reason option for UI selection
 */
export interface RejectionReasonOption {
  /** The enum value to send to backend */
  value: RejectionReasonEnum;
  /** Display label (localized) */
  label: string;
  /** Whether custom reason text is required */
  requiresCustomReason: boolean;
}

/**
 * All rejection reason options with German labels
 * Used in instructor rejection flow
 */
export const REJECTION_REASON_OPTIONS: readonly RejectionReasonOption[] = [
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
] as const;

/**
 * Get rejection reason label by enum value
 * @param value - The rejection reason enum value
 * @returns The German label or the value itself if not found
 */
export function getRejectionReasonLabel(value: RejectionReasonEnum): string {
  return REJECTION_REASON_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

/**
 * Check if a rejection reason requires custom text
 * @param value - The rejection reason enum value
 * @returns True if custom reason text is required
 */
export function rejectionRequiresCustomReason(value: RejectionReasonEnum): boolean {
  return value === "OTHER";
}

// ============================================
// AVAILABLE SLOTS
// ============================================

/**
 * Available time slot for booking
 * Represents a single bookable time slot on a given day
 */
export interface AvailableSlot {
  /** Time in HH:mm format */
  time: TimeString;
  /** Whether the slot is available for booking */
  available: boolean;
  /** Reason for slot status */
  reason?: "available" | "booked" | "pending_request" | "blocked";
}

/**
 * Lesson type restriction for a day
 * Applied when vehicle is unavailable or instructor is theory-only
 */
export interface LessonTypeRestriction {
  /** Type of restriction */
  type: "VEHICLE_UNAVAILABLE" | "THEORY_ONLY";
  /** Lesson types that ARE allowed */
  allowed_lesson_types: string[];
  /** Lesson types that are blocked */
  blocked_lesson_types: string[];
}

/**
 * Day with available slots
 * Contains all slots and metadata for a single day
 */
export interface AvailableDay {
  /** Date in ISO format (YYYY-MM-DD) */
  date: string;
  /** Localized day name (e.g., "Montag") */
  day_name: string;
  /** Whether the entire day is blocked */
  is_blocked: boolean;
  /** Reason for block when is_blocked is true */
  block_reason?: BlockReason;
  /** Custom text for OTHER reason */
  block_reason_text?: string;
  /** Available time slots for this day */
  slots: AvailableSlot[];
  /** Count of available slots */
  available_count: number;
  /** Optional lesson type restriction */
  lesson_type_restriction?: LessonTypeRestriction;
}

/**
 * Response from get available slots endpoint
 * Used in the booking wizard
 */
export interface GetAvailableSlotsResponse {
  /** Instructor ID these slots belong to */
  instructor_id: string;
  /** Array of days with their available slots */
  data: AvailableDay[];
  /** Booking settings from instructor/school */
  settings: {
    /** Duration of each slot in minutes */
    slot_duration_mins: number;
    /** How many days in advance students can book */
    booking_window_days: number;
    /** Minimum notice required (hours before lesson) */
    min_notice_hours: number;
    /** Whether bookings are auto-approved */
    auto_approve: boolean;
    /** Hours until booking request expires */
    request_expiry_hours: number;
  };
}

// ============================================
// BOOKING REQUEST (Student-initiated)
// ============================================

/**
 * Create booking request payload (from student)
 */
export interface CreateBookingRequestInput {
  /** Target instructor ID */
  instructor_id: string;
  /** Class/license type ID */
  class_id: string;
  /** Product/entry type ID from price list (required) */
  product_id: string;
  /** Lesson type for display purposes */
  lesson_type?: LessonType;
  /** Requested start datetime (ISO format) */
  requested_start: ISODateTimeString;
  /** Requested end datetime (ISO format) */
  requested_end: ISODateTimeString;
  /** Calculated price */
  price: number;
  /** Optional pickup location */
  pickup_location?: string;
  /** Optional notes from student */
  notes?: string;
}

/**
 * Booking request as seen by the student
 */
export interface BookingRequest extends WithId {
  student_id: string;
  instructor_id: string;
  lesson_type: LessonType;
  requested_start: ISODateTimeString;
  requested_end: ISODateTimeString;
  pickup_location?: string;
  notes?: string;
  status: BookingRequestStatus;
  rejection_reason_enum?: string;
  rejection_reason?: string;
  expires_at: ISODateTimeString;
  created_at: ISODateTimeString;
  updated_at?: ISODateTimeString;
  instructor?: InstructorReference;
  class?: ClassReference;
}

/**
 * Response for getting student's booking requests
 */
export interface GetBookingRequestsResponse {
  data: BookingRequest[];
  total: number;
  pending_count: number;
}

/**
 * Booking request as seen by the instructor (includes student info)
 */
export interface InstructorBookingRequest extends WithId {
  student_id: string;
  instructor_id: string;
  lesson_type: LessonType;
  requested_start: ISODateTimeString;
  requested_end: ISODateTimeString;
  pickup_location?: string;
  notes?: string;
  status: BookingRequestStatus;
  price?: number;
  expires_at: ISODateTimeString;
  created_at: ISODateTimeString;
  updated_at?: ISODateTimeString;
  /** Structured rejection reason (if rejected) */
  rejection_reason_enum?: RejectionReasonEnum;
  /** Custom rejection text for OTHER or additional details */
  rejection_reason?: string;
  /** Instructor's internal notes */
  instructor_notes?: string;
  /** Approved lesson type (if different from requested) */
  approved_lesson_type?: LessonType;
  /** Assigned vehicle ID */
  vehicle_id?: string;
  /** Student information */
  student: StudentReference & { telephone?: string };
  /** Class information */
  class?: ClassReference;
  /** Vehicle information (if assigned) */
  vehicle?: VehicleReference;
}

/**
 * Response for instructor's booking requests list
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
 * Input for approving a booking request
 */
export interface ApproveBookingRequestInput {
  /** Approved start time (if different from requested) */
  approved_start?: ISODateTimeString;
  /** Approved end time (if different from requested) */
  approved_end?: ISODateTimeString;
  /** Approved lesson type (if different from requested) */
  approved_lesson_type?: LessonType;
  /** Vehicle to use for the lesson */
  vehicle_id?: string;
  /** Pickup location */
  pickup_location?: string;
  /** Notes for the student */
  instructor_notes?: string;
}

/**
 * Input for rejecting a booking request
 */
export interface RejectBookingRequestInput {
  /** Structured rejection reason (required) */
  rejection_reason_enum: RejectionReasonEnum;
  /** Custom text (required when rejection_reason_enum is "OTHER") */
  rejection_reason?: string;
}

// ============================================
// LESSON OFFERS (Instructor-initiated)
// ============================================

/**
 * Who initiated the booking request
 */
export type BookingRequestInitiator = "STUDENT" | "INSTRUCTOR";

/**
 * Input for creating a lesson offer (from instructor)
 */
export interface CreateLessonOfferInput {
  /** Target student ID */
  student_id: string;
  /** Class/license type ID */
  class_id: string;
  /** Product/entry type ID from price list (required) */
  product_id: string;
  /** Lesson type for display */
  lesson_type?: LessonType;
  /** Offered start datetime */
  requested_start: ISODateTimeString;
  /** Offered end datetime */
  requested_end: ISODateTimeString;
  /** Calculated price */
  price: number;
  /** Pickup location */
  pickup_location?: string;
  /** Notes for the student */
  notes?: string;
  /** Vehicle ID */
  vehicle_id?: string;
}

/**
 * Lesson offer as seen by the student
 */
export interface LessonOffer extends WithId {
  student_id: string;
  instructor_id: string;
  lesson_type: LessonType;
  requested_start: ISODateTimeString;
  requested_end: ISODateTimeString;
  pickup_location?: string;
  notes?: string;
  status: BookingRequestStatus;
  price?: number;
  expires_at: ISODateTimeString;
  created_at: ISODateTimeString;
  updated_at?: ISODateTimeString;
  initiated_by: BookingRequestInitiator;
  /** Instructor who made the offer */
  instructor: InstructorReference;
  /** Class for this offer */
  class?: ClassReference;
  /** Vehicle assigned */
  vehicle?: Pick<VehicleReference, "id" | "name">;
  /** Product/price list entry */
  product?: {
    id: string;
    name: string;
  };
}

/**
 * Response for student's lesson offers
 */
export interface GetStudentLessonOffersResponse {
  success: boolean;
  data: LessonOffer[];
  count: number;
}

/**
 * Input for declining a lesson offer
 */
export interface DeclineLessonOfferInput {
  /** Optional reason for declining */
  reason?: string;
}

/**
 * Lesson offer as seen by the instructor
 */
export interface InstructorLessonOffer extends WithId {
  student_id: string;
  instructor_id: string;
  lesson_type: LessonType;
  requested_start: ISODateTimeString;
  requested_end: ISODateTimeString;
  pickup_location?: string;
  notes?: string;
  status: BookingRequestStatus;
  price?: number;
  expires_at: ISODateTimeString;
  created_at: ISODateTimeString;
  updated_at?: ISODateTimeString;
  initiated_by: BookingRequestInitiator;
  /** Student who received the offer */
  student: StudentReference & { telephone: string };
  /** Instructor (self) */
  instructor: InstructorReference;
  /** Class for this offer */
  class?: ClassReference;
  /** Vehicle assigned */
  vehicle?: VehicleReference;
  /** Product details */
  product?: {
    id: string;
    name: string;
    category?: string;
  };
}

/**
 * Response for instructor's lesson offers list
 */
export interface GetInstructorLessonOffersResponse {
  success: boolean;
  data: InstructorLessonOffer[];
  total: number;
  counts: {
    pending: number;
    approved: number;
    rejected: number;
    expired: number;
  };
}

// ============================================
// STUDENT LESSONS (Confirmed appointments)
// ============================================

/** Status of a training appointment */
export type StudentLessonStatus = "PLANNED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

/**
 * Student lesson (confirmed training appointment)
 */
export interface StudentLesson extends WithId {
  type: LessonType;
  status: StudentLessonStatus;
  start: ISODateTimeString;
  end: ISODateTimeString;
  duration_minutes: number;
  instructor: InstructorReference | null;
  class: ClassReference | null;
  vehicle: VehicleReference | null;
  pickup_location: string | null;
  notes: string | null;
  price: number | null;
  /** Whether the lesson can be cancelled without fee */
  can_cancel_free: boolean;
  /** Whether the lesson is in the past */
  is_past: boolean;
  /** Associated booking request (if any) */
  booking_request?: {
    id: string;
    status: string;
  } | null;
  /** Cancellation request (if any) */
  cancellation_request?: {
    id: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    requested_at: ISODateTimeString;
  } | null;
  /** Associated invoice (if any) */
  invoice?: {
    id: string;
    invoice_number: string;
    status: string;
    total_amount: string;
    issue_date: string;
  } | null;
  /** Rating for this lesson (if already rated) */
  rating?: {
    id: string;
    rating: number;
    feedback: string | null;
    created_at: string;
  } | null;
}

/**
 * Theory lesson attendance status
 */
export type TheoryAttendanceStatus = "PENDING" | "PRESENT" | "ABSENT" | "EXCUSED";

/**
 * Theory lesson status
 */
export type TheoryLessonStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "RESCHEDULED";

/**
 * Student theory lesson (from LessonAttendance)
 */
export interface StudentTheoryLesson extends WithId {
  description: string | null;
  start: ISODateTimeString;
  end: ISODateTimeString;
  status: TheoryLessonStatus;
  instructor: InstructorReference | null;
  class: ClassReference | null;
  /** Theory chapters covered in this lesson */
  chapters: Array<{
    id: string;
    name: string;
    description: string | null;
  }>;
  /** Student's attendance status */
  attendance_status: TheoryAttendanceStatus;
  /** When student signed attendance */
  signed_at: string | null;
  /** Whether the lesson is in the past */
  is_past: boolean;
  /** Whether this counts toward progress */
  progress_counted: boolean;
}

// ============================================
// API RESPONSES - LESSONS
// ============================================

/**
 * Raw API response for student lessons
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
 * Normalized response for student lessons
 */
export interface GetStudentLessonsResponse {
  data: StudentLesson[];
  total: number;
  upcoming_count: number;
  past_count: number;
}

/**
 * Raw API response for theory lessons
 */
export interface GetStudentTheoryLessonsApiResponse {
  success: boolean;
  data: StudentTheoryLesson[];
  meta: {
    total: number;
    upcoming_count: number;
    past_count: number;
    completed_count: number;
    page: number;
    limit: number;
  };
}

/**
 * Normalized response for theory lessons
 */
export interface GetStudentTheoryLessonsResponse {
  data: StudentTheoryLesson[];
  total: number;
  upcoming_count: number;
  past_count: number;
  completed_count: number;
}

/**
 * Single theory lesson detail response
 */
export interface GetStudentTheoryLessonDetailApiResponse {
  success: boolean;
  data: StudentTheoryLesson;
}

// ============================================
// CANCELLATION
// ============================================

/**
 * Input for creating a cancellation request
 */
export interface CreateCancellationRequestInput {
  /** Appointment ID to cancel */
  appointment_id: string;
  /** Reason for cancellation */
  reason: string;
}

/**
 * Result of a cancellation request
 */
export interface CancellationRequestResult {
  success: boolean;
  /** Whether it was auto-cancelled (within free cancellation window) */
  auto_cancelled: boolean;
  /** ID of the cancellation request (if not auto-cancelled) */
  cancellation_request_id?: string;
  message: string;
}

// ============================================
// BOOKING WIZARD STATE
// ============================================

/**
 * Lesson type option for wizard selection
 */
export interface LessonTypeOption {
  type: LessonType;
  label: string;
  description: string;
  /** Lucide icon name */
  icon: string;
  /** Price multiplier (e.g., 1.2 for special trips) */
  priceMultiplier?: number;
}

/**
 * Time slot option for wizard selection
 */
export interface TimeSlotOption {
  id: string;
  time: TimeString;
  endTime: TimeString;
  available: boolean;
  status: SlotStatus;
}

/**
 * Selected booking data for confirmation screen
 */
export interface BookingConfirmationData {
  lessonType: LessonType;
  lessonTypeLabel: string;
  instructor: {
    id: string;
    name: string;
    image?: string;
  };
  /** Formatted date string */
  date: string;
  /** Formatted time range */
  time: string;
  pickupLocation?: string;
  notes?: string;
  price: number;
}

// ============================================
// LESSON TYPE OPTIONS
// ============================================

/**
 * All lesson type options with German labels
 * Used in booking wizard lesson type selection
 */
export const LESSON_TYPE_OPTIONS: readonly LessonTypeOption[] = [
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
] as const;

/** Valid lesson type enum values for validation */
const VALID_LESSON_TYPES: readonly LessonType[] = [
  "NORMAL",
  "HIGHWAY",
  "OVERLAND",
  "NIGHT",
  "SPECIAL",
  "EXAM",
  "THEORY",
] as const;

/**
 * Get lesson type option by type
 * @param type - The lesson type
 * @returns The option or undefined if not found
 */
export function getLessonTypeOption(type: LessonType): LessonTypeOption | undefined {
  return LESSON_TYPE_OPTIONS.find((option) => option.type === type);
}

/**
 * Get lesson type label (static German)
 * @deprecated Use getLocalizedLessonTypeLabel for proper i18n support
 * @param type - The lesson type
 * @returns The German label
 */
export function getLessonTypeLabel(type: LessonType): string {
  return getLessonTypeOption(type)?.label ?? type;
}

/**
 * Get localized lesson type label using translation function
 * Handles both enum values (HIGHWAY) and product names (Autobahnfahrt)
 *
 * @param type - The lesson type (enum value or product name from API)
 * @param t - Translation function from useTranslation hook
 * @returns Localized label for the lesson type
 */
export function getLocalizedLessonTypeLabel(
  type: LessonType | string,
  t: (key: string) => string
): string {
  // Check if it's a valid enum value
  if ((VALID_LESSON_TYPES as readonly string[]).includes(type)) {
    const translated = t(`lessonTypes.${type}`);
    // Check if translation exists (not returning the key itself)
    if (translated && !translated.startsWith("lessonTypes.")) {
      return translated;
    }
  }
  // If not a valid enum or translation not found, return as-is
  // (likely already a localized product name from the API)
  return type;
}

/**
 * Check if a string is a valid lesson type
 * @param type - String to check
 * @returns True if it's a valid LessonType
 */
export function isValidLessonType(type: string): type is LessonType {
  return (VALID_LESSON_TYPES as readonly string[]).includes(type);
}

// ============================================
// PRICING
// ============================================

/**
 * Calculate price request payload (for student)
 */
export interface CalculatePriceInput {
  /** Direct lookup by entry type ID (preferred) */
  product_id?: string;
  /** @deprecated Use product_id instead */
  lesson_type?: LessonType;
  /** Duration in minutes */
  duration_minutes: number;
  /** Class ID (uses first class if not provided) */
  class_id?: string;
}

/**
 * Calculate price request payload (for instructor calculating for student)
 */
export interface CalculatePriceForStudentInput extends CalculatePriceInput {
  /** Student ID to calculate price for (required) */
  student_id: string;
}

/**
 * Price breakdown response from API
 */
export interface PriceBreakdown {
  /** Price per training unit (usually 45 mins) */
  unit_price: number;
  /** Total calculated price */
  total_price: number;
  /** Duration in minutes */
  duration_minutes: number;
  /** Number of training units */
  training_units: number;
  /** Minutes per training unit (usually 45) */
  mins_per_unit: number;
  /** Lesson type info */
  lesson_type: {
    id: string;
    name: string;
    category: string;
  };
  /** Class info */
  class: ClassReference;
  /** Price list info */
  price_list: {
    id: string;
    name: string;
  };
  /** Tax rate if applicable */
  tax_rate?: {
    rate: number;
    description: string;
  };
  /** Cancellation policy */
  cancellation_policy?: {
    free_cancellation_hours: number;
    late_cancellation_fee_percentage: number;
  };
}

/**
 * Student booking info response
 * Includes eligibility based on restrictions and document status
 */
export interface StudentBookingInfo {
  student_id: string;
  student_name: string;
  /** Whether admin has restricted booking */
  booking_restricted: boolean;
  restriction_reason?: string | null;
  /** Classes available for booking */
  available_classes: ClassReference[];
  /** Active price list */
  price_list?: {
    id: string;
    name: string;
  } | null;
  /** Whether all required documents are signed */
  documents_signed: boolean;
  /** List of missing document names */
  missing_documents?: string[];
  /** Localized message about missing documents */
  missing_documents_message?: string;
  /** Combined eligibility (restrictions + documents) */
  can_book: boolean;
  /** Reason why booking is not allowed */
  cannot_book_reason?: string;
}

/**
 * Available lesson type from price list
 * The name is already localized based on request language
 */
export interface AvailableLessonTypeFromApi {
  /** Product/entry type ID */
  id: string;
  /** Localized name (based on request language) */
  name: string;
  /** German name (always available) */
  name_de?: string;
  /** English translation (if available) */
  name_en?: string | null;
  /** Category: PRACTICE, SPECIAL_TRIP, THEORY, etc. */
  category: string;
  /** TrainingHoursType this lesson maps to (e.g. PRACTICAL, SPECIAL_HIGHWAY) */
  training_type?: string | null;
  /** Price per training unit */
  price_per_unit: number;
}

/**
 * Selected product for booking
 */
export interface SelectedProduct {
  /** Product/entry type ID */
  id: string;
  /** Display name */
  name: string;
  /** Category */
  category: string;
  /** Price per unit */
  pricePerUnit: number;
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for booking data
 */
export const bookingQueryKeys = {
  all: ["booking"] as const,

  /** Available slots for an instructor and date range */
  availableSlots: (instructorId: string, startDate: string, endDate: string) =>
    [...bookingQueryKeys.all, "slots", instructorId, startDate, endDate] as const,

  /** Student's booking requests */
  bookingRequests: (studentId: string) => [...bookingQueryKeys.all, "requests", studentId] as const,

  /** Student's practical lessons */
  studentLessons: (studentId: string, status?: string, lessonType?: string, classId?: string) =>
    [...bookingQueryKeys.all, "lessons", studentId, status, lessonType, classId] as const,

  /** Student's theory lessons */
  studentTheoryLessons: (studentId: string, status?: string, classId?: string) =>
    [...bookingQueryKeys.all, "theory-lessons", studentId, status, classId] as const,

  /** Single lesson detail */
  lessonDetail: (lessonId: string) => [...bookingQueryKeys.all, "lesson", lessonId] as const,
};

/**
 * React Query keys for lesson offers (student view)
 */
export const lessonOfferQueryKeys = {
  all: ["lessonOffers"] as const,
  list: () => [...lessonOfferQueryKeys.all, "list"] as const,
  count: () => [...lessonOfferQueryKeys.all, "count"] as const,
  detail: (id: string) => [...lessonOfferQueryKeys.all, "detail", id] as const,
};

/**
 * React Query keys for instructor lesson offers
 */
export const instructorLessonOfferQueryKeys = {
  all: ["instructorLessonOffers"] as const,
  list: (status?: string) => [...instructorLessonOfferQueryKeys.all, "list", status] as const,
};

/**
 * React Query keys for student reschedule requests
 */
export const rescheduleQueryKeys = {
  all: ["rescheduleRequests"] as const,
  list: () => [...rescheduleQueryKeys.all, "list"] as const,
  count: () => [...rescheduleQueryKeys.all, "count"] as const,
  detail: (id: string) => [...rescheduleQueryKeys.all, "detail", id] as const,
};

/**
 * React Query keys for instructor reschedule requests
 */
export const instructorRescheduleQueryKeys = {
  all: ["instructorRescheduleRequests"] as const,
  list: (status?: string) => [...instructorRescheduleQueryKeys.all, "list", status] as const,
  count: () => [...instructorRescheduleQueryKeys.all, "count"] as const,
};

/**
 * React Query keys for admin-initiated appointment requests (instructor view)
 */
export const instructorAdminRequestQueryKeys = {
  all: ["instructorAdminRequests"] as const,
  list: () => [...instructorAdminRequestQueryKeys.all, "list"] as const,
  count: () => [...instructorAdminRequestQueryKeys.all, "count"] as const,
  detail: (id: string) => [...instructorAdminRequestQueryKeys.all, "detail", id] as const,
};

/**
 * React Query keys for admin-initiated appointment requests (student view)
 */
export const studentAdminRequestQueryKeys = {
  all: ["studentAdminRequests"] as const,
  list: () => [...studentAdminRequestQueryKeys.all, "list"] as const,
  count: () => [...studentAdminRequestQueryKeys.all, "count"] as const,
  detail: (id: string) => [...studentAdminRequestQueryKeys.all, "detail", id] as const,
};
