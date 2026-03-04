/**
 * Leave Request API
 * Handles vacation/leave request API calls for instructors
 */

import { apiClient } from "./client";
import type {
  LeaveRequest,
  LeaveBalance,
  LeaveRequestStatus,
  CreateLeaveRequestInput,
  UpdateLeaveRequestInput,
} from "@/types/leave-request";

// ============================================================
// API Response Types
// ============================================================

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface ApiListResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  limit: number;
}

// ============================================================
// API Functions
// ============================================================

/**
 * Create a new leave request
 * @param data - Leave request data
 * @returns Created leave request
 */
export const createLeaveRequest = async (
  data: CreateLeaveRequestInput
): Promise<{ request: LeaveRequest; message: string }> => {
  const response = await apiClient.post<ApiResponse<LeaveRequest>>(
    "/fahrschule/leave-requests",
    data
  );
  return { request: response.data.data, message: response.data.message || "" };
};

/**
 * Update a pending leave request
 * @param requestId - Leave request ID
 * @param data - Updated leave request data
 * @returns Updated leave request
 */
export const updateLeaveRequest = async (
  requestId: string,
  data: UpdateLeaveRequestInput
): Promise<{ request: LeaveRequest; message: string }> => {
  const response = await apiClient.patch<ApiResponse<LeaveRequest>>(
    `/fahrschule/leave-requests/${requestId}/update`,
    data
  );
  return { request: response.data.data, message: response.data.message || "" };
};

/**
 * Get my leave requests
 * @param params - Optional filters
 * @returns Paginated leave requests
 */
export const getMyLeaveRequests = async (params?: {
  status?: LeaveRequestStatus;
  page?: number;
  limit?: number;
}): Promise<{ data: LeaveRequest[]; total: number }> => {
  const response = await apiClient.get<ApiListResponse<LeaveRequest>>(
    "/fahrschule/leave-requests/my",
    { params }
  );
  return { data: response.data.data, total: response.data.total };
};

/**
 * Get my leave balance for a year
 * @param year - Calendar year (defaults to current year on server)
 * @returns Leave balance info
 */
export const getMyLeaveBalance = async (year?: number): Promise<LeaveBalance> => {
  const response = await apiClient.get<ApiResponse<LeaveBalance>>(
    "/fahrschule/leave-requests/my/balance",
    { params: year ? { year } : undefined }
  );
  return response.data.data;
};

/**
 * Cancel a pending leave request
 * @param requestId - Leave request ID
 * @returns Updated leave request
 */
export const cancelLeaveRequest = async (
  requestId: string
): Promise<{ request: LeaveRequest; message: string }> => {
  const response = await apiClient.patch<ApiResponse<LeaveRequest>>(
    `/fahrschule/leave-requests/${requestId}/cancel`
  );
  return { request: response.data.data, message: response.data.message || "" };
};

/**
 * Delete a cancelled leave request (soft delete)
 * @param requestId - Leave request ID
 * @returns Success message
 */
export const deleteLeaveRequest = async (requestId: string): Promise<{ message: string }> => {
  const response = await apiClient.delete<{ success: boolean; message?: string }>(
    `/fahrschule/leave-requests/${requestId}`
  );
  return { message: response.data.message || "" };
};

// ============================================================
// API Object
// ============================================================

export const leaveRequestApi = {
  createLeaveRequest,
  updateLeaveRequest,
  getMyLeaveRequests,
  getMyLeaveBalance,
  cancelLeaveRequest,
  deleteLeaveRequest,
};
