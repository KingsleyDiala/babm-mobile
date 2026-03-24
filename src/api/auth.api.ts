/**
 * Auth API
 * Authentication-related API calls
 */

import { apiClient } from "./client";
import { logger } from "@/utils/logger";

interface ChangePasswordParams {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface ChangePasswordResponse {
  message: string;
}

/**
 * Change user password
 * Requires current password verification
 * On success, all sessions are revoked and user must re-login
 */
export async function changePassword(
  params: ChangePasswordParams
): Promise<ChangePasswordResponse> {
  const response = await apiClient.post<ChangePasswordResponse>("/accounts/change-password", {
    current_password: params.currentPassword,
    new_password: params.newPassword,
    confirm_password: params.confirmPassword,
  });
  return response.data;
}

/**
 * Logout from the server
 * Clears server-side session for the current device
 */
export async function logoutFromServer(): Promise<void> {
  try {
    await apiClient.post("/accounts/logout");
  } catch (error) {
    // Log but don't throw - logout should complete locally even if server fails
    logger.warn("Server logout failed", { context: { error } });
  }
}

/**
 * Logout from all devices
 * Clears all server-side sessions for the user (requires authentication)
 */
export async function logoutAllDevices(): Promise<void> {
  await apiClient.post("/accounts/logout-all");
}

interface RequestAccountDeletionParams {
  reason?: string;
}

interface RequestAccountDeletionResponse {
  success: boolean;
  message: string;
  data?: {
    emailsSent: number;
    notificationsCreated: number;
  };
}

/**
 * Request account deletion
 * Sends a request to the driving school to delete the account
 * Admins will be notified via email and in-app notification
 */
export async function requestAccountDeletion(
  params?: RequestAccountDeletionParams
): Promise<RequestAccountDeletionResponse> {
  const response = await apiClient.post<RequestAccountDeletionResponse>(
    "/accounts/request-deletion",
    { reason: params?.reason }
  );
  return response.data;
}

export interface DeletionRequestStatus {
  hasActiveRequest: boolean;
  requestDate: string | null;
  reason: string | null;
}

/**
 * Get the status of the user's deletion request
 */
export async function getDeletionRequestStatus(): Promise<DeletionRequestStatus> {
  const response = await apiClient.get<{ data: DeletionRequestStatus }>(
    "/accounts/deletion-request-status"
  );
  return response.data.data;
}

/**
 * Cancel an active deletion request
 */
export async function cancelDeletionRequest(): Promise<{ message: string }> {
  const response = await apiClient.post<{ message: string }>("/accounts/cancel-deletion-request");
  return response.data;
}

/**
 * Request a GDPR data export (Art. 15/20)
 * Generates a JSON file with all personal data and sends it via email
 */
export async function requestDataExport(): Promise<{ message: string }> {
  const response = await apiClient.post<{ message: string }>("/accounts/request-data-export");
  return response.data;
}

/**
 * Mark onboarding as completed for the current account
 * Calls PATCH /accounts/onboarding/complete-wizard
 */
export async function completeOnboardingWizard(): Promise<{ message: string }> {
  const response = await apiClient.patch<{ success: boolean; message: string }>(
    "/accounts/onboarding/complete-wizard"
  );
  return response.data;
}

/**
 * Request a 6-digit password reset code via email
 */
export async function requestPasswordResetCode(email: string): Promise<{ message: string }> {
  const response = await apiClient.post<{ message: string }>(
    "/accounts/password-reset/request-code",
    { email }
  );
  return response.data;
}

/**
 * Verify the 6-digit password reset code
 * Returns a reset token for the final password reset step
 */
export async function verifyPasswordResetCode(
  email: string,
  code: string
): Promise<{ resetToken: string }> {
  const response = await apiClient.post<{ data: { resetToken: string } }>(
    "/accounts/password-reset/verify-code",
    { email, code }
  );
  return response.data.data;
}

/**
 * Confirm password reset with token and new password
 */
export async function confirmPasswordReset(
  token: string,
  newPassword: string
): Promise<{ message: string }> {
  const response = await apiClient.post<{ message: string }>("/accounts/password-reset/confirm", {
    token,
    new_password: newPassword,
  });
  return response.data;
}

export const authApi = {
  changePassword,
  logout: logoutFromServer,
  logoutAll: logoutAllDevices,
  requestAccountDeletion,
  getDeletionRequestStatus,
  cancelDeletionRequest,
  requestDataExport,
  completeOnboardingWizard,
  requestPasswordResetCode,
  verifyPasswordResetCode,
  confirmPasswordReset,
};
