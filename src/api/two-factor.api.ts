/**
 * Two-Factor Authentication API
 * 2FA setup, verification, and management API calls
 */

import { apiClient } from "./client";

// =============================================================================
// Types
// =============================================================================

/**
 * 2FA method type
 */
export type TwoFactorMethod = "TOTP" | "EMAIL";

/**
 * 2FA status response
 */
export interface TwoFactorStatus {
  enabled: boolean;
  method: TwoFactorMethod | null;
  verifiedAt: string | null;
  backupCodesRemaining: number;
}

/**
 * 2FA setup initialization response
 */
export interface TwoFactorSetupResponse {
  qrCodeDataUrl: string;
  manualEntryKey: string;
}

/**
 * 2FA enable response with backup codes
 */
export interface TwoFactorEnableResponse {
  message: string;
  data: {
    backupCodes: string[];
  };
}

/**
 * 2FA verification response (during login)
 */
export interface TwoFactorVerifyResponse {
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
    account: {
      id: string;
      email: string;
      entity_type: string;
      entity_id: string;
    };
    backupCodesRemaining?: number;
  };
}

/**
 * Email OTP send response
 */
export interface SendEmailOtpResponse {
  message: string;
  data: {
    expiresAt: string;
  };
}

/**
 * Backup codes regeneration response
 */
export interface RegenerateBackupCodesResponse {
  message: string;
  data: {
    backupCodes: string[];
  };
}

// =============================================================================
// API Functions - Setup
// =============================================================================

/**
 * Initialize 2FA setup
 * Returns QR code and manual entry key for authenticator app
 * Requires: Full authentication
 */
export async function initTwoFactorSetup(): Promise<TwoFactorSetupResponse> {
  const response = await apiClient.post<{ message: string; data: TwoFactorSetupResponse }>(
    "/2fa/setup/init"
  );
  return response.data.data;
}

/**
 * Verify TOTP code and enable 2FA
 * Returns backup codes on success
 * Requires: Full authentication
 */
export async function verifyAndEnableTwoFactor(code: string): Promise<TwoFactorEnableResponse> {
  const response = await apiClient.post<TwoFactorEnableResponse>("/2fa/setup/verify", { code });
  return response.data;
}

// =============================================================================
// API Functions - Verification (during login)
// =============================================================================

/**
 * Verify TOTP code during login
 * Requires: Partial token (from login response)
 */
export async function verifyTotpCode(
  code: string,
  partialToken: string
): Promise<TwoFactorVerifyResponse> {
  const response = await apiClient.post<TwoFactorVerifyResponse>(
    "/2fa/verify",
    { code },
    {
      headers: {
        Authorization: `Bearer ${partialToken}`,
      },
    }
  );
  return response.data;
}

/**
 * Verify backup code during login
 * Requires: Partial token (from login response)
 */
export async function verifyBackupCode(
  code: string,
  partialToken: string
): Promise<TwoFactorVerifyResponse> {
  const response = await apiClient.post<TwoFactorVerifyResponse>(
    "/2fa/backup/verify",
    { code },
    {
      headers: {
        Authorization: `Bearer ${partialToken}`,
      },
    }
  );
  return response.data;
}

/**
 * Send email OTP for 2FA verification
 * Requires: Partial token (from login response)
 */
export async function sendEmailOtp(partialToken: string): Promise<SendEmailOtpResponse> {
  const response = await apiClient.post<SendEmailOtpResponse>(
    "/2fa/email/send",
    {},
    {
      headers: {
        Authorization: `Bearer ${partialToken}`,
      },
    }
  );
  return response.data;
}

/**
 * Verify email OTP during login
 * Requires: Partial token (from login response)
 */
export async function verifyEmailOtp(
  code: string,
  partialToken: string
): Promise<TwoFactorVerifyResponse> {
  const response = await apiClient.post<TwoFactorVerifyResponse>(
    "/2fa/email/verify",
    { code },
    {
      headers: {
        Authorization: `Bearer ${partialToken}`,
      },
    }
  );
  return response.data;
}

// =============================================================================
// API Functions - Forced Setup (during login enforcement)
// =============================================================================

/**
 * Initialize 2FA setup with partial token (enforcement flow)
 * Used when admin requires 2FA and user hasn't set it up yet
 * Requires: Partial token (from login response)
 */
export async function initTwoFactorSetupWithPartialToken(
  partialToken: string
): Promise<TwoFactorSetupResponse> {
  const response = await apiClient.post<{ message: string; data: TwoFactorSetupResponse }>(
    "/2fa/setup/init",
    {},
    {
      headers: {
        Authorization: `Bearer ${partialToken}`,
      },
    }
  );
  return response.data.data;
}

/**
 * Verify TOTP code and enable 2FA with partial token (enforcement flow)
 * Returns backup codes on success
 * Requires: Partial token (from login response)
 */
export async function verifyAndEnableTwoFactorWithPartialToken(
  code: string,
  partialToken: string
): Promise<TwoFactorEnableResponse> {
  const response = await apiClient.post<TwoFactorEnableResponse>(
    "/2fa/setup/verify",
    { code },
    {
      headers: {
        Authorization: `Bearer ${partialToken}`,
      },
    }
  );
  return response.data;
}

// =============================================================================
// API Functions - Management
// =============================================================================

/**
 * Get 2FA status for current account
 * Requires: Full authentication
 */
export async function getTwoFactorStatus(): Promise<TwoFactorStatus> {
  const response = await apiClient.get<{ data: TwoFactorStatus }>("/2fa/status");
  return response.data.data;
}

/**
 * Regenerate backup codes
 * Requires: Full authentication + current TOTP code
 */
export async function regenerateBackupCodes(code: string): Promise<RegenerateBackupCodesResponse> {
  const response = await apiClient.post<RegenerateBackupCodesResponse>("/2fa/backup/regenerate", {
    code,
  });
  return response.data;
}

/**
 * Disable 2FA
 * Requires: Full authentication + password + TOTP code
 */
export async function disableTwoFactor(
  password: string,
  code: string
): Promise<{ message: string }> {
  const response = await apiClient.post<{ message: string }>("/2fa/disable", {
    password,
    code,
  });
  return response.data;
}

// =============================================================================
// API Object Export
// =============================================================================

export const twoFactorApi = {
  // Setup
  initSetup: initTwoFactorSetup,
  verifyAndEnable: verifyAndEnableTwoFactor,

  // Forced setup (enforcement flow with partial token)
  initSetupWithPartialToken: initTwoFactorSetupWithPartialToken,
  verifyAndEnableWithPartialToken: verifyAndEnableTwoFactorWithPartialToken,

  // Verification (login)
  verifyTotp: verifyTotpCode,
  verifyBackup: verifyBackupCode,
  sendEmailOtp,
  verifyEmailOtp,

  // Management
  getStatus: getTwoFactorStatus,
  regenerateBackupCodes,
  disable: disableTwoFactor,
};
