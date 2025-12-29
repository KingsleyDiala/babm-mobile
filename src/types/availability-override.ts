/**
 * Availability Override Types
 *
 * Types for instructor daily availability exceptions (blocks and additions).
 * Instructors can block days (vacation, sick leave, etc.) or add extra
 * availability outside their normal schedule.
 *
 * @module types/availability-override
 */

import type {
  WithId,
  WithTimestamps,
  ISODateString,
  TimeString,
  MutationResponse,
  DeleteResponse,
} from "./base";

// ============================================
// ENUMS & CONSTANTS
// ============================================

/**
 * Override type - determines if this is a block or addition
 * @enum
 * - BLOCK: Instructor is not available on this day/time
 * - ADDITION: Instructor has extra availability outside normal schedule
 */
export type OverrideType = "BLOCK" | "ADDITION";

/**
 * Block reason enum - matches backend Prisma enum
 * Categorized by type of block for different handling in UI
 */
export type BlockReason =
  // Full day blocking reasons (no lessons at all)
  | "VACATION"
  | "SICK_LEAVE"
  | "PERSONAL_DAY"
  | "TRAINING"
  | "PUBLIC_HOLIDAY"
  // Time slot blocking reasons (partial day blocks)
  | "LUNCH_BREAK"
  | "APPOINTMENT"
  | "BREAK"
  // Schedule adjustment reasons (partial day availability changes)
  | "LATE_START"
  | "EARLY_FINISH"
  // Lesson type restriction reasons (full day, but restricts lesson types)
  | "VEHICLE_UNAVAILABLE"
  | "THEORY_ONLY"
  // Generic/custom reason
  | "OTHER";

/**
 * Category of a block reason for UI handling
 */
export type BlockReasonCategory =
  | "full_day"
  | "time_slot"
  | "schedule_adjustment"
  | "lesson_restriction";

// ============================================
// REASON CATEGORY ARRAYS
// ============================================

/**
 * Full day blocking reasons - no lessons at all
 * UI: Show as unavailable day marker
 */
export const FULL_DAY_BLOCK_REASONS: readonly BlockReason[] = [
  "VACATION",
  "SICK_LEAVE",
  "PERSONAL_DAY",
  "TRAINING",
  "PUBLIC_HOLIDAY",
  "OTHER",
] as const;

/**
 * Time slot block reasons - partial day blocks
 * UI: Show as time range blocked
 */
export const TIME_SLOT_BLOCK_REASONS: readonly BlockReason[] = [
  "LUNCH_BREAK",
  "APPOINTMENT",
  "BREAK",
] as const;

/**
 * Schedule adjustment reasons - require time range
 * UI: Show as modified working hours
 */
export const SCHEDULE_ADJUSTMENT_REASONS: readonly BlockReason[] = [
  "LATE_START",
  "EARLY_FINISH",
] as const;

/**
 * Lesson type restriction reasons - full day, but allows some lesson types
 * UI: Show as partial availability with type restrictions
 */
export const LESSON_TYPE_RESTRICTION_REASONS: readonly BlockReason[] = [
  "VEHICLE_UNAVAILABLE",
  "THEORY_ONLY",
] as const;

// ============================================
// REASON CATEGORY FUNCTIONS
// ============================================

/**
 * Check if a block reason indicates a full day block (no lessons allowed)
 * @param reason - The block reason to check
 * @returns True if this is a full day block reason
 */
export function isFullDayBlockReason(reason: BlockReason | undefined): boolean {
  return reason !== undefined && (FULL_DAY_BLOCK_REASONS as readonly string[]).includes(reason);
}

/**
 * Check if a block reason indicates a time slot (partial day) block
 * @param reason - The block reason to check
 * @returns True if this is a time slot block reason
 */
export function isTimeSlotBlockReason(reason: BlockReason | undefined): boolean {
  return reason !== undefined && (TIME_SLOT_BLOCK_REASONS as readonly string[]).includes(reason);
}

/**
 * Check if a block reason indicates a schedule adjustment
 * @param reason - The block reason to check
 * @returns True if this is a schedule adjustment reason
 */
export function isScheduleAdjustmentReason(reason: BlockReason | undefined): boolean {
  return (
    reason !== undefined && (SCHEDULE_ADJUSTMENT_REASONS as readonly string[]).includes(reason)
  );
}

/**
 * Check if a block reason restricts lesson types instead of fully blocking
 * @param reason - The block reason to check
 * @returns True if this restricts lesson types
 */
export function isLessonTypeRestrictionReason(reason: BlockReason | undefined): boolean {
  return (
    reason !== undefined && (LESSON_TYPE_RESTRICTION_REASONS as readonly string[]).includes(reason)
  );
}

/**
 * Get the category of a block reason for UI handling
 * @param reason - The block reason to categorize
 * @returns The category or null if reason is undefined
 */
export function getBlockReasonCategory(
  reason: BlockReason | undefined
): BlockReasonCategory | null {
  if (reason === undefined) return null;
  if (isFullDayBlockReason(reason)) return "full_day";
  if (isTimeSlotBlockReason(reason)) return "time_slot";
  if (isScheduleAdjustmentReason(reason)) return "schedule_adjustment";
  if (isLessonTypeRestrictionReason(reason)) return "lesson_restriction";
  return null;
}

/**
 * Check if a block reason requires a time range to be specified
 * @param reason - The block reason to check
 * @returns True if from_time and till_time are required
 */
export function requiresTimeRange(reason: BlockReason | undefined): boolean {
  return isTimeSlotBlockReason(reason) || isScheduleAdjustmentReason(reason);
}

/**
 * Check if a block reason requires custom text (OTHER)
 * @param reason - The block reason to check
 * @returns True if the reason field is required
 */
export function requiresCustomReason(reason: BlockReason | undefined): boolean {
  return reason === "OTHER";
}

// ============================================
// OVERRIDE ENTITY
// ============================================

/**
 * Availability override record from backend
 * Represents a single exception to the instructor's normal availability
 */
export interface AvailabilityOverride extends WithId, WithTimestamps {
  /** ID of the instructor this override belongs to */
  instructor_id: string;

  /** Date of the override (YYYY-MM-DD format) */
  date: ISODateString;

  /** Whether this blocks availability or adds extra time */
  type: OverrideType;

  /** Structured reason for BLOCK type (categorized) */
  block_reason?: BlockReason;

  /** Start time for ADDITION or time-range blocks (HH:mm format) */
  from_time?: TimeString;

  /** End time for ADDITION or time-range blocks (HH:mm format) */
  till_time?: TimeString;

  /** Custom text for OTHER reason or additional notes */
  reason?: string;
}

// ============================================
// INPUT PAYLOADS
// ============================================

/**
 * Create override request payload
 * Sent when creating a new availability override
 */
export interface CreateOverrideInput {
  /** Date to override (ISO format: YYYY-MM-DD) */
  date: ISODateString;

  /** Type of override (BLOCK or ADDITION) */
  type: OverrideType;

  /** Block reason (required for BLOCK type) */
  block_reason?: BlockReason;

  /** Start time (required for ADDITION or time-range blocks) */
  from_time?: TimeString;

  /** End time (required for ADDITION or time-range blocks) */
  till_time?: TimeString;

  /** Custom reason text (required when block_reason is OTHER) */
  reason?: string;
}

/**
 * Bulk create override request payload
 * For creating multiple overrides at once (e.g., vacation period)
 */
export interface BulkCreateOverrideInput {
  /** Array of dates to override (ISO format) */
  dates: ISODateString[];

  /** Type of override for all dates */
  type: OverrideType;

  /** Block reason for all dates */
  block_reason?: BlockReason;

  /** Start time for all dates */
  from_time?: TimeString;

  /** End time for all dates */
  till_time?: TimeString;

  /** Custom reason text */
  reason?: string;

  /** Optional recurrence settings */
  recurrence?: {
    /** Number of weeks to repeat (1-12) */
    repeatWeekly: number;
  };
}

/**
 * Update override request payload
 * All fields optional - only provided fields are updated
 */
export interface UpdateOverrideInput {
  date?: ISODateString;
  type?: OverrideType;
  block_reason?: BlockReason;
  from_time?: TimeString;
  till_time?: TimeString;
  reason?: string;
}

// ============================================
// CONFLICT CHECK TYPES
// ============================================

/**
 * Appointment summary for conflict checking
 * Shows which existing appointments would be affected
 */
export interface ConflictAppointmentSummary {
  /** Appointment ID */
  id: string;
  /** Student's display name */
  studentName: string;
  /** Appointment start time (HH:mm) */
  startTime: string;
  /** Appointment end time (HH:mm) */
  endTime: string;
  /** Lesson type */
  type: string;
}

/**
 * Conflict check response data
 * Shows all conflicts that would occur if override is applied
 */
export interface ConflictCheckData {
  /** Whether any conflicts exist */
  hasConflicts: boolean;

  /** Conflicting appointments grouped by date */
  appointments: Array<{
    date: ISODateString;
    count: number;
    details: ConflictAppointmentSummary[];
  }>;

  /** Pending booking requests that would be rejected */
  pendingRequests: Array<{
    date: ISODateString;
    count: number;
    studentNames: string[];
  }>;

  /** Total number of conflicting appointments */
  totalAppointments: number;

  /** Total number of pending requests that would be affected */
  totalPendingRequests: number;
}

// ============================================
// CALENDAR/UI TYPES
// ============================================

/**
 * Overrides grouped by date for calendar display
 * Key is date string (YYYY-MM-DD)
 */
export interface OverridesByDate {
  [dateKey: string]: AvailabilityOverride[];
}

/**
 * Date status for calendar UI rendering
 * Summarizes all overrides for a single date
 */
export interface DateOverrideStatus {
  /** The date being described */
  date: Date;

  /** Whether the day has any blocks */
  isBlocked: boolean;

  /** Whether the day has any additions */
  hasAdditions: boolean;

  /** All overrides for this date */
  overrides: AvailabilityOverride[];
}

// ============================================
// API RESPONSES
// ============================================

/**
 * API response for getting overrides list
 */
export interface GetOverridesResponse {
  success: boolean;
  data: AvailabilityOverride[];
}

/**
 * API response for creating/updating a single override
 */
export type OverrideMutationResponse = MutationResponse<AvailabilityOverride>;

/**
 * API response for deleting an override
 */
export type DeleteOverrideResponse = DeleteResponse;

/**
 * API response for conflict check
 */
export interface ConflictCheckResponse {
  success: boolean;
  data: ConflictCheckData;
}

/**
 * API response for bulk create operation
 */
export interface BulkCreateOverrideResponse {
  success: boolean;
  message: string;
  data: {
    /** Successfully created overrides */
    created: AvailabilityOverride[];
    created_count: number;

    /** Failed creation attempts with error details */
    failed: Array<{
      date: ISODateString;
      error: string;
    }>;
    failed_count: number;

    /** Number of pending requests that were rejected */
    rejected_requests_count: number;

    /** Number of existing additions that were removed */
    deleted_additions_count: number;
  };
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for availability override data
 * Use these for consistent query key management
 */
export const availabilityOverrideQueryKeys = {
  /** Base key for all override queries */
  all: ["availabilityOverrides"] as const,

  /** List of overrides with optional filters */
  list: (instructorId: string, startDate?: string, endDate?: string) =>
    [...availabilityOverrideQueryKeys.all, "list", instructorId, startDate, endDate] as const,

  /** Single override by ID */
  detail: (id: string) => [...availabilityOverrideQueryKeys.all, "detail", id] as const,

  /** Conflict check query */
  conflicts: (dates: string[]) =>
    [...availabilityOverrideQueryKeys.all, "conflicts", ...dates] as const,
};
