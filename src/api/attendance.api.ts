/**
 * Attendance API
 * Endpoints for managing lesson attendance (instructor + student)
 */

import { apiClient } from "./client";

// =============================================================================
// Types
// =============================================================================

export type AttendanceStatus = "PRESENT" | "ABSENT" | "EXCUSED" | "PENDING";

export interface AttendanceRecord {
  id: string;
  lesson_id: string;
  student_id: string;
  status: AttendanceStatus;
  signed_at: string | null;
  signature_id: string | null;
  progress_counted: boolean;
  created_at: string;
  updated_at: string;
  student?: {
    id: string;
    first_name: string;
    last_name: string;
    avatar_url?: string | null;
  };
}

export interface QrTokenResponse {
  token: string;
  lessonId: string;
  expiresInMs: number;
}

export interface BulkUpdateItem {
  attendanceId: string;
  status: AttendanceStatus;
}

// =============================================================================
// Instructor Endpoints
// =============================================================================

/**
 * Get all attendances for a lesson (instructor view)
 */
export async function getAttendancesByLesson(lessonId: string): Promise<AttendanceRecord[]> {
  const response = await apiClient.get(`/fahrschule/lessons/${lessonId}/attendances`);
  return response.data.data;
}

/**
 * Update a single attendance status
 */
export async function updateAttendanceStatus(
  attendanceId: string,
  status: AttendanceStatus
): Promise<AttendanceRecord> {
  const response = await apiClient.patch(`/fahrschule/attendances/${attendanceId}`, { status });
  return response.data.data;
}

/**
 * Sign a single attendance with instructor signature
 */
export async function signAttendance(
  attendanceId: string,
  signatureBase64: string
): Promise<AttendanceRecord> {
  const formData = new FormData();

  // Convert base64 to blob for upload
  const base64Data = signatureBase64.includes(",")
    ? (signatureBase64.split(",")[1] as string)
    : signatureBase64;

  formData.append("signature", {
    uri: `data:image/png;base64,${base64Data}`,
    type: "image/png",
    name: "signature.png",
  } as unknown as Blob);

  const response = await apiClient.post(`/fahrschule/attendances/${attendanceId}/sign`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
}

/**
 * Bulk update attendance statuses
 */
export async function bulkUpdateAttendances(
  lessonId: string,
  updates: BulkUpdateItem[]
): Promise<AttendanceRecord[]> {
  const response = await apiClient.patch(`/fahrschule/lessons/${lessonId}/attendances/bulk`, {
    updates,
  });
  return response.data.data;
}

/**
 * Bulk sign attendances with instructor signature
 */
export async function bulkSignAttendances(
  lessonId: string,
  studentIds: string[],
  signatureBase64: string
): Promise<AttendanceRecord[]> {
  const formData = new FormData();

  const base64Data = signatureBase64.includes(",")
    ? (signatureBase64.split(",")[1] as string)
    : signatureBase64;

  formData.append("signature", {
    uri: `data:image/png;base64,${base64Data}`,
    type: "image/png",
    name: "signature.png",
  } as unknown as Blob);

  formData.append("studentIds", JSON.stringify(studentIds));

  const response = await apiClient.post(
    `/fahrschule/lessons/${lessonId}/attendances/bulk-sign`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
}

// =============================================================================
// QR Token Endpoints
// =============================================================================

/**
 * Get a rotating QR attendance token (instructor only)
 */
export async function getQrAttendanceToken(lessonId: string): Promise<QrTokenResponse> {
  const response = await apiClient.get(`/fahrschule/lessons/${lessonId}/qr-token`);
  return response.data.data;
}

// =============================================================================
// Student Self-Sign Endpoint
// =============================================================================

/**
 * Student self-sign attendance after scanning QR code
 */
export async function studentSelfSign(
  lessonId: string,
  qrToken: string,
  signatureBase64: string
): Promise<AttendanceRecord> {
  const response = await apiClient.post(`/fahrschule/lessons/${lessonId}/student-self-sign`, {
    qrToken,
    signatureBase64,
  });
  return response.data.data;
}
