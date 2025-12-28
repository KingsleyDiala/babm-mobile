/**
 * Availability Override Types
 * Types for daily availability exceptions (blocks and additions)
 */

/**
 * Override type - matches backend enum
 */
export type OverrideType = "BLOCK" | "ADDITION";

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
 * Availability override record from backend
 */
export interface AvailabilityOverride {
  id: string;
  instructor_id: string;
  date: string; // ISO date string (YYYY-MM-DD)
  type: OverrideType;
  block_reason?: BlockReason; // Structured reason for BLOCK type
  from_time?: string; // Required for ADDITION type (HH:mm)
  till_time?: string; // Required for ADDITION type (HH:mm)
  reason?: string; // Custom text for OTHER or additional notes
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
}

/**
 * Create override request payload
 */
export interface CreateOverrideInput {
  date: string; // ISO date string
  type: OverrideType;
  block_reason?: BlockReason; // Required for BLOCK type
  from_time?: string; // Required for ADDITION
  till_time?: string; // Required for ADDITION
  reason?: string; // Required when block_reason is OTHER
}

/**
 * Bulk create override request payload
 */
export interface BulkCreateOverrideInput {
  dates: string[]; // Array of ISO date strings
  type: OverrideType;
  block_reason?: BlockReason;
  from_time?: string;
  till_time?: string;
  reason?: string;
  recurrence?: {
    repeatWeekly: number; // 1-12 weeks
  };
}

/**
 * Bulk create response
 */
export interface BulkCreateOverrideResponse {
  success: boolean;
  message: string;
  data: {
    created: AvailabilityOverride[];
    created_count: number;
    failed: { date: string; error: string }[];
    failed_count: number;
    rejected_requests_count: number;
    deleted_additions_count: number;
  };
}

/**
 * Appointment summary for conflict check (used in availability override context)
 */
export interface ConflictAppointmentSummary {
  id: string;
  studentName: string;
  startTime: string;
  endTime: string;
  type: string;
}

/**
 * Conflict check response data
 */
export interface ConflictCheckData {
  hasConflicts: boolean;
  appointments: {
    date: string;
    count: number;
    details: ConflictAppointmentSummary[];
  }[];
  pendingRequests: {
    date: string;
    count: number;
    studentNames: string[];
  }[];
  totalAppointments: number;
  totalPendingRequests: number;
}

/**
 * API response for conflict check
 */
export interface ConflictCheckResponse {
  success: boolean;
  data: ConflictCheckData;
}

/**
 * Update override request payload
 */
export interface UpdateOverrideInput {
  date?: string;
  type?: OverrideType;
  block_reason?: BlockReason;
  from_time?: string;
  till_time?: string;
  reason?: string;
}

/**
 * Overrides grouped by date for calendar display
 */
export interface OverridesByDate {
  [dateKey: string]: AvailabilityOverride[];
}

/**
 * Date status for calendar UI
 */
export interface DateOverrideStatus {
  date: Date;
  isBlocked: boolean;
  hasAdditions: boolean;
  overrides: AvailabilityOverride[];
}

/**
 * API response for getting overrides
 */
export interface GetOverridesResponse {
  success: boolean;
  data: AvailabilityOverride[];
}

/**
 * API response for creating/updating override
 */
export interface OverrideMutationResponse {
  success: boolean;
  message: string;
  data: AvailabilityOverride;
}

/**
 * API response for deleting override
 */
export interface DeleteOverrideResponse {
  success: boolean;
  message: string;
}
