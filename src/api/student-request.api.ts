/**
 * Student Request API
 * Handles instructor-student assignment request API calls
 */

import { apiClient } from "./client";

// ============================================================
// Types
// ============================================================

/**
 * Student request reason enum values
 */
export type StudentRequestReason =
  | "SCHEDULE_CONFLICT"
  | "STUDENT_PREFERENCE"
  | "LANGUAGE_BARRIER"
  | "TEACHING_STYLE"
  | "LOCATION_PROXIMITY"
  | "AVAILABILITY"
  | "SPECIALIZATION"
  | "OTHER";

/**
 * Student request rejection reason enum values
 */
export type StudentRequestRejection =
  | "WORKLOAD_FULL"
  | "SCHEDULE_CONFLICT"
  | "CLASS_MISMATCH"
  | "STUDENT_NOT_READY"
  | "PERSONAL_REASONS"
  | "OTHER";

/**
 * Student request status enum values
 */
export type StudentInstructorRequestStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "ESCALATED";

/**
 * Available student for instructor to request
 */
export interface AvailableStudent {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  // Note: telephone removed for privacy - not needed in UI
  image?: { url: string } | null;
  status?: string | null;
  current_instructor?: {
    id: string;
    first_name: string;
    last_name: string;
  } | null;
  classes?: Array<{
    id: string;
    name: string;
  }>;
  /** Whether current instructor already has a pending request for this student */
  has_own_pending_request?: boolean;
  /** Whether another instructor has a pending request for this student */
  has_other_pending_request?: boolean;
  /** The instructor who has a pending request (if any, and it's not the current instructor) */
  pending_request_instructor?: {
    id: string;
    first_name: string;
    last_name: string;
  } | null;
}

/**
 * Student instructor request
 */
export interface StudentInstructorRequest {
  id: string;
  student_id: string;
  requesting_instructor_id: string;
  current_instructor_id: string | null;
  reason: StudentRequestReason;
  reason_text: string | null;
  status: StudentInstructorRequestStatus;
  responded_by: string | null;
  responded_at: string | null;
  rejection_reason: StudentRequestRejection | null;
  rejection_text: string | null;
  escalated_at: string | null;
  escalation_reason: string | null;
  created_at: string;
  updated_at: string;
  student: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    telephone: string | null;
    image?: { url: string } | null;
    classes?: Array<{ id: string; name: string }>;
  };
  requesting_instructor: {
    id: string;
    first_name: string;
    last_name: string;
    image?: { url: string } | null;
  };
  current_instructor?: {
    id: string;
    first_name: string;
    last_name: string;
    image?: { url: string } | null;
  } | null;
}

/**
 * Create student request input
 */
export interface CreateStudentRequestInput {
  student_id: string;
  reason: StudentRequestReason;
  reason_text?: string;
}

/**
 * Reject student request input
 */
export interface RejectStudentRequestInput {
  rejection_reason: StudentRequestRejection;
  rejection_text?: string;
}

/**
 * Student request counts
 */
export interface StudentRequestCounts {
  incoming: {
    pending: number;
    total: number;
  };
  outgoing: {
    pending: number;
    total: number;
  };
}

/**
 * Student request list response
 */
export interface StudentRequestListResponse {
  data: StudentInstructorRequest[];
  total: number;
  counts: Record<StudentInstructorRequestStatus, number>;
}

// ============================================================
// API Response Types
// ============================================================

/** Standard API response wrapper */
interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

/** List response with total and counts */
interface ApiListResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  counts: Record<StudentInstructorRequestStatus, number>;
}

// ============================================================
// API Functions
// ============================================================

/**
 * Get available students for instructor to request
 * @param instructorId - Instructor ID
 * @param search - Optional search query
 * @returns List of available students
 */
export const getAvailableStudents = async (
  instructorId: string,
  search?: string
): Promise<AvailableStudent[]> => {
  const response = await apiClient.get<ApiResponse<AvailableStudent[]>>(
    `/fahrschule/instructors/${instructorId}/available-students`,
    { params: search ? { search } : undefined }
  );
  return response.data.data;
};

/**
 * Create a student request
 * @param instructorId - Instructor ID
 * @param data - Request data
 * @returns Created request
 */
export const createStudentRequest = async (
  instructorId: string,
  data: CreateStudentRequestInput
): Promise<StudentInstructorRequest> => {
  const response = await apiClient.post<ApiResponse<StudentInstructorRequest>>(
    `/fahrschule/instructors/${instructorId}/student-requests`,
    data
  );
  return response.data.data;
};

/**
 * Get incoming student requests (as current instructor)
 * @param instructorId - Instructor ID
 * @param status - Optional status filter
 * @returns List of incoming requests with counts
 */
export const getIncomingStudentRequests = async (
  instructorId: string,
  status?: StudentInstructorRequestStatus | StudentInstructorRequestStatus[]
): Promise<StudentRequestListResponse> => {
  const response = await apiClient.get<ApiListResponse<StudentInstructorRequest>>(
    `/fahrschule/instructors/${instructorId}/student-requests/incoming`,
    { params: status ? { status } : undefined }
  );
  return {
    data: response.data.data,
    total: response.data.total,
    counts: response.data.counts,
  };
};

/**
 * Get outgoing student requests (made by instructor)
 * @param instructorId - Instructor ID
 * @param status - Optional status filter
 * @returns List of outgoing requests with counts
 */
export const getOutgoingStudentRequests = async (
  instructorId: string,
  status?: StudentInstructorRequestStatus | StudentInstructorRequestStatus[]
): Promise<StudentRequestListResponse> => {
  const response = await apiClient.get<ApiListResponse<StudentInstructorRequest>>(
    `/fahrschule/instructors/${instructorId}/student-requests/outgoing`,
    { params: status ? { status } : undefined }
  );
  return {
    data: response.data.data,
    total: response.data.total,
    counts: response.data.counts,
  };
};

/**
 * Get student request counts (for badges)
 * @param instructorId - Instructor ID
 * @returns Request counts
 */
export const getStudentRequestCounts = async (
  instructorId: string
): Promise<StudentRequestCounts> => {
  const response = await apiClient.get<ApiResponse<StudentRequestCounts>>(
    `/fahrschule/instructors/${instructorId}/student-requests/counts`
  );
  return response.data.data;
};

/**
 * Approve a student request (as current instructor)
 * @param instructorId - Instructor ID
 * @param requestId - Request ID
 * @returns Approved request
 */
export const approveStudentRequest = async (
  instructorId: string,
  requestId: string
): Promise<StudentInstructorRequest> => {
  const response = await apiClient.post<ApiResponse<StudentInstructorRequest>>(
    `/fahrschule/instructors/${instructorId}/student-requests/${requestId}/approve`
  );
  return response.data.data;
};

/**
 * Reject a student request (as current instructor)
 * @param instructorId - Instructor ID
 * @param requestId - Request ID
 * @param data - Rejection data
 * @returns Rejected request
 */
export const rejectStudentRequest = async (
  instructorId: string,
  requestId: string,
  data: RejectStudentRequestInput
): Promise<StudentInstructorRequest> => {
  const response = await apiClient.post<ApiResponse<StudentInstructorRequest>>(
    `/fahrschule/instructors/${instructorId}/student-requests/${requestId}/reject`,
    data
  );
  return response.data.data;
};

/**
 * Cancel a student request (as requesting instructor)
 * @param instructorId - Instructor ID
 * @param requestId - Request ID
 * @returns Cancelled request
 */
export const cancelStudentRequest = async (
  instructorId: string,
  requestId: string
): Promise<StudentInstructorRequest> => {
  const response = await apiClient.post<ApiResponse<StudentInstructorRequest>>(
    `/fahrschule/instructors/${instructorId}/student-requests/${requestId}/cancel`
  );
  return response.data.data;
};

// ============================================================
// API Object
// ============================================================

/**
 * Student Request API endpoints object
 */
export const studentRequestApi = {
  getAvailableStudents,
  createStudentRequest,
  getIncomingStudentRequests,
  getOutgoingStudentRequests,
  getStudentRequestCounts,
  approveStudentRequest,
  rejectStudentRequest,
  cancelStudentRequest,
};
