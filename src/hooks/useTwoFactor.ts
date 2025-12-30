/**
 * useTwoFactor Hook
 * Manages two-factor authentication setup and status
 *
 * Features:
 * - Fetches 2FA status (enabled, method, backup codes remaining)
 * - Provides setup initialization with QR code
 * - Handles enable/disable mutations
 * - Backup codes regeneration
 */

import { useCallback, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getTwoFactorStatus,
  initTwoFactorSetup,
  verifyAndEnableTwoFactor,
  regenerateBackupCodes,
  disableTwoFactor,
  type TwoFactorStatus,
} from "@/api/two-factor.api";

// ============================================================
// Query Keys
// ============================================================

export const twoFactorQueryKeys = {
  all: ["twoFactor"] as const,
  status: () => [...twoFactorQueryKeys.all, "status"] as const,
  setup: () => [...twoFactorQueryKeys.all, "setup"] as const,
};

// ============================================================
// Types
// ============================================================

/** Setup state for 2FA wizard */
export interface TwoFactorSetupState {
  qrCodeDataUrl: string;
  manualEntryKey: string;
  backupCodes: string[];
  step: "intro" | "qr" | "verify" | "backup" | "complete";
}

/** Return type for the hook */
export interface UseTwoFactorReturn {
  /** 2FA status */
  status: TwoFactorStatus | null;
  /** Whether loading status */
  isLoading: boolean;
  /** Whether fetching (includes background) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch status */
  refetch: () => Promise<void>;

  // Setup
  /** Current setup state */
  setupState: TwoFactorSetupState | null;
  /** Initialize setup (get QR code) */
  initSetup: () => Promise<void>;
  /** Whether init is in progress */
  isInitializing: boolean;
  /** Verify code and enable 2FA */
  verifyAndEnable: (code: string) => Promise<string[]>;
  /** Whether verify is in progress */
  isVerifying: boolean;
  /** Reset setup state */
  resetSetup: () => void;

  // Management
  /** Regenerate backup codes */
  regenerateCodes: (currentCode: string) => Promise<string[]>;
  /** Whether regeneration is in progress */
  isRegenerating: boolean;
  /** Disable 2FA */
  disable: (password: string, code: string) => Promise<void>;
  /** Whether disable is in progress */
  isDisabling: boolean;
}

// ============================================================
// Constants
// ============================================================

const STALE_TIME = 60_000; // 1 minute
const GC_TIME = 5 * 60 * 1000; // 5 minutes

// ============================================================
// Hook
// ============================================================

export function useTwoFactor(): UseTwoFactorReturn {
  const queryClient = useQueryClient();
  const [setupState, setSetupState] = useState<TwoFactorSetupState | null>(null);

  // Fetch 2FA status
  const statusQuery = useQuery({
    queryKey: twoFactorQueryKeys.status(),
    queryFn: getTwoFactorStatus,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  // Initialize setup mutation
  const initMutation = useMutation({
    mutationFn: initTwoFactorSetup,
    onSuccess: (data) => {
      setSetupState({
        qrCodeDataUrl: data.qrCodeDataUrl,
        manualEntryKey: data.manualEntryKey,
        backupCodes: [],
        step: "qr",
      });
    },
  });

  // Verify and enable mutation
  const verifyMutation = useMutation({
    mutationFn: verifyAndEnableTwoFactor,
    onSuccess: (data) => {
      setSetupState((prev) =>
        prev
          ? {
              ...prev,
              backupCodes: data.data.backupCodes,
              step: "backup",
            }
          : null
      );
      // Invalidate status
      queryClient.invalidateQueries({ queryKey: twoFactorQueryKeys.status() });
    },
  });

  // Regenerate backup codes mutation
  const regenerateMutation = useMutation({
    mutationFn: regenerateBackupCodes,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: twoFactorQueryKeys.status() });
    },
  });

  // Disable 2FA mutation
  const disableMutation = useMutation({
    mutationFn: ({ password, code }: { password: string; code: string }) =>
      disableTwoFactor(password, code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: twoFactorQueryKeys.status() });
      setSetupState(null);
    },
  });

  // Refetch status
  const refetch = useCallback(async () => {
    await statusQuery.refetch();
  }, [statusQuery]);

  // Initialize setup
  const initSetup = useCallback(async () => {
    setSetupState({
      qrCodeDataUrl: "",
      manualEntryKey: "",
      backupCodes: [],
      step: "intro",
    });
    await initMutation.mutateAsync();
  }, [initMutation]);

  // Verify and enable
  const verifyAndEnable = useCallback(
    async (code: string): Promise<string[]> => {
      const result = await verifyMutation.mutateAsync(code);
      return result.data.backupCodes;
    },
    [verifyMutation]
  );

  // Reset setup
  const resetSetup = useCallback(() => {
    setSetupState(null);
  }, []);

  // Regenerate codes
  const regenerateCodes = useCallback(
    async (currentCode: string): Promise<string[]> => {
      const result = await regenerateMutation.mutateAsync(currentCode);
      return result.data.backupCodes;
    },
    [regenerateMutation]
  );

  // Disable 2FA
  const disable = useCallback(
    async (password: string, code: string) => {
      await disableMutation.mutateAsync({ password, code });
    },
    [disableMutation]
  );

  return {
    status: statusQuery.data ?? null,
    isLoading: statusQuery.isLoading,
    isFetching: statusQuery.isFetching,
    error: statusQuery.error,
    refetch,

    setupState,
    initSetup,
    isInitializing: initMutation.isPending,
    verifyAndEnable,
    isVerifying: verifyMutation.isPending,
    resetSetup,

    regenerateCodes,
    isRegenerating: regenerateMutation.isPending,
    disable,
    isDisabling: disableMutation.isPending,
  };
}
