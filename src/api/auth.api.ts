/**
 * Auth API
 * Authentication-related API calls
 */

import { apiClient } from "./client";

/**
 * Logout from the server
 * Clears server-side session for the current device
 */
export async function logoutFromServer(): Promise<void> {
  try {
    await apiClient.post("/accounts/logout");
  } catch (error) {
    // Log but don't throw - logout should complete locally even if server fails
    console.warn("Server logout failed:", error);
  }
}

/**
 * Logout from all devices
 * Clears all server-side sessions for the user (requires authentication)
 */
export async function logoutAllDevices(): Promise<void> {
  await apiClient.post("/accounts/logout-all");
}

export const authApi = {
  logout: logoutFromServer,
  logoutAll: logoutAllDevices,
};
