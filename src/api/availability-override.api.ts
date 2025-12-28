/**
 * Availability Override API
 * Handles CRUD operations for instructor availability overrides
 */

import { apiClient } from "./client";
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

/**
 * Get availability overrides for an instructor within a date range
 * Default: next 30 days
 * @param instructorId - Instructor ID
 * @param params - Optional date filters
 * @returns List of overrides
 */
export const getOverrides = async (
  instructorId: string,
  params?: { start_date?: string; end_date?: string }
): Promise<GetOverridesResponse> => {
  const response = await apiClient.get<GetOverridesResponse>(
    `/fahrschule/instructors/${instructorId}/availability-overrides`,
    { params }
  );
  return response.data;
};

/**
 * Get a single override by ID
 * @param instructorId - Instructor ID
 * @param overrideId - Override ID
 * @returns Single override
 */
export const getOverrideById = async (
  instructorId: string,
  overrideId: string
): Promise<{ success: boolean; data: AvailabilityOverride }> => {
  const response = await apiClient.get<{ success: boolean; data: AvailabilityOverride }>(
    `/fahrschule/instructors/${instructorId}/availability-overrides/${overrideId}`
  );
  return response.data;
};

/**
 * Create a new override (BLOCK or ADDITION)
 * @param instructorId - Instructor ID
 * @param data - Override data
 * @returns Created override
 */
export const createOverride = async (
  instructorId: string,
  data: CreateOverrideInput
): Promise<OverrideMutationResponse> => {
  const response = await apiClient.post<OverrideMutationResponse>(
    `/fahrschule/instructors/${instructorId}/availability-overrides`,
    data
  );
  return response.data;
};

/**
 * Bulk create overrides for multiple dates
 * @param instructorId - Instructor ID
 * @param data - Bulk override data (dates array + shared config)
 * @returns Created overrides and any failures
 */
export const createBulkOverrides = async (
  instructorId: string,
  data: BulkCreateOverrideInput
): Promise<BulkCreateOverrideResponse> => {
  const response = await apiClient.post<BulkCreateOverrideResponse>(
    `/fahrschule/instructors/${instructorId}/availability-overrides/bulk`,
    data
  );
  return response.data;
};

/**
 * Update an existing override
 * @param instructorId - Instructor ID
 * @param overrideId - Override ID
 * @param data - Fields to update
 * @returns Updated override
 */
export const updateOverride = async (
  instructorId: string,
  overrideId: string,
  data: UpdateOverrideInput
): Promise<OverrideMutationResponse> => {
  const response = await apiClient.patch<OverrideMutationResponse>(
    `/fahrschule/instructors/${instructorId}/availability-overrides/${overrideId}`,
    data
  );
  return response.data;
};

/**
 * Delete an override (soft delete)
 * @param instructorId - Instructor ID
 * @param overrideId - Override ID
 * @returns Success message
 */
export const deleteOverride = async (
  instructorId: string,
  overrideId: string
): Promise<DeleteOverrideResponse> => {
  const response = await apiClient.delete<DeleteOverrideResponse>(
    `/fahrschule/instructors/${instructorId}/availability-overrides/${overrideId}`
  );
  return response.data;
};

/**
 * Check for conflicts (existing appointments and pending requests) on specified dates
 * @param instructorId - Instructor ID
 * @param dates - Array of ISO date strings to check
 * @returns Conflict information
 */
export const checkConflicts = async (
  instructorId: string,
  dates: string[]
): Promise<ConflictCheckResponse> => {
  const response = await apiClient.post<ConflictCheckResponse>(
    `/fahrschule/instructors/${instructorId}/availability-overrides/check-conflicts`,
    { dates }
  );
  return response.data;
};

// Export all as named object for convenience
export const availabilityOverrideApi = {
  getOverrides,
  getOverrideById,
  createOverride,
  createBulkOverrides,
  updateOverride,
  deleteOverride,
  checkConflicts,
};
