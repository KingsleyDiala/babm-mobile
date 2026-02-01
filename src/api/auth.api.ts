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

export const authApi = {
  changePassword,
  logout: logoutFromServer,
  logoutAll: logoutAllDevices,
  requestAccountDeletion,
};
