/**
 * Availability Override API
 *
 * Handles CRUD operations for instructor availability overrides.
 * Overrides allow instructors to block time slots or add extra availability
 * on specific dates, overriding their regular weekly schedule.
 *
 * @module api/availability-override
 */

import { apiClient } from "./client";
import { routes, type ApiResponse, type DateRangeParams } from "./types";
import type {
  AvailabilityOverride,
  CreateOverrideInput,
  BulkCreateOverrideInput,
  UpdateOverrideInput,
  GetOverridesResponse,
  OverrideMutationResponse,
  BulkCreateOverrideResponse,
  DeleteOverrideResponse,
  ConflictCheckResponse,
} from "@/types/availability-override";

// ============================================
// TYPES
// ============================================

/**
 * Appointment conflict information returned during conflict checks.
 */
interface ConflictAppointment {
  /** Appointment ID */
  id: string;
  /** Student's full name */
  studentName: string;
  /** Start time (ISO string) */
  startTime: string;
  /** End time (ISO string) */
  endTime: string;
  /** Appointment type (e.g., NORMAL, SPECIAL) */
  type: string;
}

/**
 * Pending request conflict information.
 */
interface ConflictPendingRequest {
  /** Request ID */
  id: string;
  /** Student's full name */
  studentName: string;
  /** Requested start time (ISO string) */
  startTime: string;
  /** Requested end time (ISO string) */
  endTime: string;
}

/**
 * Response from time slot conflict check endpoint.
 * Returns detailed conflict information for a specific time slot.
 */
export interface TimeSlotConflictResponse {
  success: boolean;
  data: {
    /** Whether any conflicts exist */
    hasConflicts: boolean;
    /** List of conflicting appointments */
    appointments: ConflictAppointment[];
    /** List of conflicting pending requests */
    pendingRequests: ConflictPendingRequest[];
    /** Total number of conflicting appointments */
    totalAppointments: number;
    /** Total number of conflicting pending requests */
    totalPendingRequests: number;
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Build the base route for instructor availability overrides.
 */
const overridesRoute = (instructorId: string): string =>
  routes.fahrschule.instructorResource(instructorId, "availability-overrides");

/**
 * Build the route for a specific override.
 */
const overrideRoute = (instructorId: string, overrideId: string): string =>
  routes.fahrschule.instructorSubResource(instructorId, "availability-overrides", overrideId);

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Retrieves availability overrides for an instructor within a date range.
 * If no date range is provided, returns overrides for the next 30 days.
 *
 * @param instructorId - The instructor's unique identifier
 * @param params - Optional date range filters
 * @returns List of availability overrides with metadata
 *
 * @example
 * ```typescript
 * // Get overrides for next 30 days (default)
 * const overrides = await getOverrides("instructor-123");
 *
 * // Get overrides for specific date range
 * const overrides = await getOverrides("instructor-123", {
 *   start_date: "2024-01-01",
 *   end_date: "2024-01-31"
 * });
 * ```
 */
export async function getOverrides(
  instructorId: string,
  params?: DateRangeParams
): Promise<GetOverridesResponse> {
  const response = await apiClient.get<GetOverridesResponse>(overridesRoute(instructorId), {
    params,
  });
  return response.data;
}

/**
 * Retrieves a single availability override by its ID.
 *
 * @param instructorId - The instructor's unique identifier
 * @param overrideId - The override's unique identifier
 * @returns The availability override details
 *
 * @example
 * ```typescript
 * const override = await getOverrideById("instructor-123", "override-456");
 * console.log(override.data.type); // "BLOCK" or "ADDITION"
 * ```
 */
export async function getOverrideById(
  instructorId: string,
  overrideId: string
): Promise<ApiResponse<AvailabilityOverride>> {
  const response = await apiClient.get<ApiResponse<AvailabilityOverride>>(
    overrideRoute(instructorId, overrideId)
  );
  return response.data;
}

/**
 * Creates a new availability override (BLOCK or ADDITION).
 *
 * - BLOCK: Marks time as unavailable (vacation, sick leave, etc.)
 * - ADDITION: Adds extra availability outside regular schedule
 *
 * @param instructorId - The instructor's unique identifier
 * @param data - Override creation data including date, times, and type
 * @returns The created override with success message
 *
 * @example
 * ```typescript
 * // Block a full day for vacation
 * const result = await createOverride("instructor-123", {
 *   date: "2024-01-15",
 *   type: "BLOCK",
 *   reason: "VACATION",
 *   is_full_day: true
 * });
 *
 * // Add extra evening hours
 * const result = await createOverride("instructor-123", {
 *   date: "2024-01-15",
 *   type: "ADDITION",
 *   from_time: "18:00",
 *   till_time: "20:00"
 * });
 * ```
 */
export async function createOverride(
  instructorId: string,
  data: CreateOverrideInput
): Promise<OverrideMutationResponse> {
  const response = await apiClient.post<OverrideMutationResponse>(
    overridesRoute(instructorId),
    data
  );
  return response.data;
}

/**
 * Creates multiple availability overrides for consecutive dates.
 * Useful for multi-day blocks like vacations or training periods.
 *
 * @param instructorId - The instructor's unique identifier
 * @param data - Bulk creation data with dates array and shared configuration
 * @returns Created overrides and any failures (partial success possible)
 *
 * @example
 * ```typescript
 * // Block multiple days for vacation
 * const result = await createBulkOverrides("instructor-123", {
 *   dates: ["2024-01-15", "2024-01-16", "2024-01-17"],
 *   type: "BLOCK",
 *   reason: "VACATION",
 *   is_full_day: true
 * });
 *
 * if (result.failures.length > 0) {
 *   console.warn("Some dates failed:", result.failures);
 * }
 * ```
 */
export async function createBulkOverrides(
  instructorId: string,
  data: BulkCreateOverrideInput
): Promise<BulkCreateOverrideResponse> {
  const response = await apiClient.post<BulkCreateOverrideResponse>(
    `${overridesRoute(instructorId)}/bulk`,
    data
  );
  return response.data;
}

/**
 * Updates an existing availability override.
 * Only provided fields will be updated.
 *
 * @param instructorId - The instructor's unique identifier
 * @param overrideId - The override's unique identifier
 * @param data - Fields to update
 * @returns The updated override with success message
 *
 * @example
 * ```typescript
 * // Update override reason
 * const result = await updateOverride("instructor-123", "override-456", {
 *   reason: "SICK_LEAVE",
 *   notes: "Doctor's appointment"
 * });
 * ```
 */
export async function updateOverride(
  instructorId: string,
  overrideId: string,
  data: UpdateOverrideInput
): Promise<OverrideMutationResponse> {
  const response = await apiClient.patch<OverrideMutationResponse>(
    overrideRoute(instructorId, overrideId),
    data
  );
  return response.data;
}

/**
 * Deletes an availability override (soft delete).
 * The override will be marked as deleted but retained in the database.
 *
 * @param instructorId - The instructor's unique identifier
 * @param overrideId - The override's unique identifier
 * @returns Success message
 *
 * @example
 * ```typescript
 * await deleteOverride("instructor-123", "override-456");
 * ```
 */
export async function deleteOverride(
  instructorId: string,
  overrideId: string
): Promise<DeleteOverrideResponse> {
  const response = await apiClient.delete<DeleteOverrideResponse>(
    overrideRoute(instructorId, overrideId)
  );
  return response.data;
}

/**
 * Checks for scheduling conflicts on specified dates.
 * Returns existing appointments and pending booking requests
 * that would conflict with a potential block.
 *
 * Use this before creating blocks to warn the instructor
 * about impacted appointments.
 *
 * @param instructorId - The instructor's unique identifier
 * @param dates - Array of ISO date strings to check
 * @returns Conflict information for each date
 *
 * @example
 * ```typescript
 * const conflicts = await checkConflicts("instructor-123", [
 *   "2024-01-15",
 *   "2024-01-16"
 * ]);
 *
 * if (conflicts.data.hasConflicts) {
 *   // Show warning to instructor
 *   console.warn(`${conflicts.data.totalAppointments} appointments affected`);
 * }
 * ```
 */
export async function checkConflicts(
  instructorId: string,
  dates: string[]
): Promise<ConflictCheckResponse> {
  const response = await apiClient.post<ConflictCheckResponse>(
    `${overridesRoute(instructorId)}/check-conflicts`,
    { dates }
  );
  return response.data;
}

/**
 * Checks for conflicts within a specific time slot on a given date.
 * More granular than checkConflicts - useful for partial-day blocks.
 *
 * @param instructorId - The instructor's unique identifier
 * @param date - ISO date string (YYYY-MM-DD)
 * @param fromTime - Start time in HH:mm format
 * @param tillTime - End time in HH:mm format
 * @returns Detailed conflict information for the time slot
 *
 * @example
 * ```typescript
 * const conflicts = await checkTimeSlotConflicts(
 *   "instructor-123",
 *   "2024-01-15",
 *   "14:00",
 *   "16:00"
 * );
 *
 * conflicts.data.appointments.forEach(apt => {
 *   console.log(`Conflict: ${apt.studentName} at ${apt.startTime}`);
 * });
 * ```
 */
export async function checkTimeSlotConflicts(
  instructorId: string,
  date: string,
  fromTime: string,
  tillTime: string
): Promise<TimeSlotConflictResponse> {
  const response = await apiClient.post<TimeSlotConflictResponse>(
    `${overridesRoute(instructorId)}/check-time-slot-conflicts`,
    { date, from_time: fromTime, till_time: tillTime }
  );
  return response.data;
}

// ============================================
// API OBJECT EXPORT
// ============================================

/**
 * Availability Override API endpoints.
 * Provides a namespace for all override-related operations.
 *
 * @example
 * ```typescript
 * import { availabilityOverrideApi } from "@/api";
 *
 * const overrides = await availabilityOverrideApi.getOverrides("instructor-123");
 * ```
 */
export const availabilityOverrideApi = {
  /** Get overrides for an instructor */
  getOverrides,
  /** Get a single override by ID */
  getOverrideById,
  /** Create a new override */
  createOverride,
  /** Create multiple overrides at once */
  createBulkOverrides,
  /** Update an existing override */
  updateOverride,
  /** Delete an override */
  deleteOverride,
  /** Check for conflicts on dates */
  checkConflicts,
  /** Check for conflicts in a time slot */
  checkTimeSlotConflicts,
} as const;
