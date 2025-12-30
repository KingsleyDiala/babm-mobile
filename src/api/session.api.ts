/**
 * Session API
 * Active sessions management API calls
 */

import { apiClient } from "./client";

// =============================================================================
// Types
// =============================================================================

/**
 * Active session information with device details
 */
export interface ActiveSession {
  /** Session ID */
  id: string;
  /** Device ID associated with this session */
  device_id: string;
  /** Device name (e.g., "iPhone 15 Pro", "Desktop") */
  device: string;
  /** Browser name (e.g., "Safari", "Chrome") */
  browser: string;
  /** Operating system (e.g., "iOS 17.2", "Windows 11") */
  os: string;
  /** Location string (e.g., "Berlin, Germany") */
  location: string;
  /** IP address */
  ip_address: string;
  /** Session creation timestamp (ISO string) */
  created_at: string;
  /** Last activity timestamp (ISO string) */
  last_active_at: string;
  /** Whether this is the current session */
  is_current: boolean;
}

/**
 * Response from GET /accounts/sessions
 */
export interface ActiveSessionsResponse {
  success: boolean;
  message: string;
  data: {
    sessions: ActiveSession[];
    total: number;
  };
}

/**
 * Response from DELETE /accounts/sessions/:sessionId
 */
export interface RevokeSessionResponse {
  success: boolean;
  message: string;
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * Get all active sessions for the current user
 * Returns sessions with device info and indicates which is the current session
 */
export async function getActiveSessions(): Promise<ActiveSessionsResponse["data"]> {
  const response = await apiClient.get<ActiveSessionsResponse>("/accounts/sessions");
  return response.data.data;
}

/**
 * Revoke (end) a specific session
 * Cannot revoke the current session - use logout instead
 * @param sessionId - ID of the session to revoke
 */
export async function revokeSession(sessionId: string): Promise<RevokeSessionResponse> {
  const response = await apiClient.delete<RevokeSessionResponse>(`/accounts/sessions/${sessionId}`);
  return response.data;
}

/**
 * Session API object for convenient imports
 */
export const sessionApi = {
  getActiveSessions,
  revokeSession,
};
