/**
 * useAuth Hook
 * Centralized authentication state and actions
 * Provides clean interface for auth operations across the app
 */

import { useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";

import {
  isAuthenticatedAtom,
  authUserAtom,
  authLoadingAtom,
  authErrorAtom,
  userTypePreferenceAtom,
  biometricEnabledAtom,
  setAuthUserAtom,
  setAuthLoadingAtom,
  setAuthErrorAtom,
  clearAuthAtom,
  type AuthUser,
} from "@/store";
import { tokenManager, logoutFromServer } from "@/api";
import { removePushTokenFromBackend } from "@/services/push-notification";
import { calendarSyncService } from "@/services/calendar-sync";
import { notificationPreferencesStorage } from "@/services/notification-preferences-storage";
import { biometricService } from "@/services/biometric-auth";
import { resetBiometricState } from "@/services/biometric-state";
import { logger } from "@/utils/logger";
import type { UserType, AccountRole } from "@/types";

/**
 * Perform all local logout cleanup (no API calls).
 * Clears calendar sync, notification preferences, biometric settings, and tokens.
 * Used by both manual logout and forced logout (session revoked by admin).
 */
export async function performLocalLogoutCleanup(): Promise<void> {
  calendarSyncService.clearStateOnLogout();
  await notificationPreferencesStorage.clear();
  await biometricService.setEnabled(false).catch(() => {});
  resetBiometricState();
  await tokenManager.clearAll();
}

/**
 * Permission check helpers based on user role
 */
function createPermissions(role: AccountRole | undefined) {
  const isAdmin = role === "USER"; // USER role represents admin/staff in EntityType
  const isInstructor = role === "INSTRUCTOR";
  const isStudent = role === "STUDENT";

  return {
    /** Check if user can view students */
    canViewStudents: () => isAdmin || isInstructor,
    /** Check if user can manage bookings */
    canManageBookings: () => isAdmin || isInstructor,
    /** Check if user can approve requests */
    canApproveRequests: () => isInstructor,
    /** Check if user can create lessons */
    canCreateLessons: () => isAdmin || isInstructor,
    /** Check if user can view progress */
    canViewProgress: () => true,
    /** Check if user is an admin */
    isAdmin: () => isAdmin,
    /** Check if user is an instructor */
    isInstructor: () => isInstructor,
    /** Check if user is a student */
    isStudent: () => isStudent,
  };
}

export interface UseAuthReturn {
  /** Current authenticated user */
  user: AuthUser | null;
  /** Whether user is authenticated */
  isAuthenticated: boolean;
  /** Whether auth state is loading */
  isLoading: boolean;
  /** Current auth error message */
  error: string | null;
  /** User type preference (student/instructor) */
  userType: UserType | null;
  /** Whether biometric auth is enabled */
  biometricEnabled: boolean;
  /** Permission check helpers */
  can: ReturnType<typeof createPermissions>;
  /** Set authenticated user */
  setUser: (user: AuthUser | null) => void;
  /** Set loading state */
  setLoading: (loading: boolean) => void;
  /** Set error state */
  setError: (error: string | null) => void;
  /** Clear auth state (logout) */
  logout: () => Promise<void>;
  /** Get user's full name */
  fullName: string;
  /** Get user's initials */
  initials: string;
}

/**
 * Hook for accessing and managing authentication state
 *
 * @example
 * ```tsx
 * function ProfileScreen() {
 *   const { user, can, logout, fullName } = useAuth();
 *
 *   return (
 *     <View>
 *       <Text>Welcome, {fullName}</Text>
 *       {can.isInstructor() && <InstructorTools />}
 *       <Button onPress={logout} title="Logout" />
 *     </View>
 *   );
 * }
 * ```
 */
export function useAuth(): UseAuthReturn {
  // Read-only state
  const isAuthenticated = useAtomValue(isAuthenticatedAtom);
  const user = useAtomValue(authUserAtom);
  const isLoading = useAtomValue(authLoadingAtom);
  const error = useAtomValue(authErrorAtom);
  const userType = useAtomValue(userTypePreferenceAtom);
  const biometricEnabled = useAtomValue(biometricEnabledAtom);

  // Write actions
  const setUserAction = useSetAtom(setAuthUserAtom);
  const setLoadingAction = useSetAtom(setAuthLoadingAtom);
  const setErrorAction = useSetAtom(setAuthErrorAtom);
  const clearAuthAction = useSetAtom(clearAuthAtom);

  // Create permission helpers
  const can = createPermissions(user?.role);

  // Derived values
  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : "";
  const initials = user
    ? `${user.firstName?.charAt(0) || ""}${user.lastName?.charAt(0) || ""}`.toUpperCase()
    : "";

  // Memoized actions
  const setUser = useCallback(
    (newUser: AuthUser | null) => {
      setUserAction(newUser);
    },
    [setUserAction]
  );

  const setLoading = useCallback(
    (loading: boolean) => {
      setLoadingAction(loading);
    },
    [setLoadingAction]
  );

  const setError = useCallback(
    (err: string | null) => {
      setErrorAction(err);
    },
    [setErrorAction]
  );

  const logout = useCallback(async () => {
    logger.auth("Logout initiated");
    // Clear auth state IMMEDIATELY for instant UI feedback.
    // This triggers AuthGuard → navigation to login without waiting for network I/O.
    clearAuthAction();

    // Backend cleanup runs in the background — tokens still exist in secure store
    // so API calls can still authenticate until performLocalLogoutCleanup() clears them.
    Promise.all([
      removePushTokenFromBackend().catch((err) => {
        logger.warn("Failed to remove push token during logout", { context: { error: err } });
      }),
      logoutFromServer().catch(() => {
        // If the API call fails (e.g., 401 from revoked session), that's OK
      }),
    ])
      .then(() => performLocalLogoutCleanup())
      .catch((err) => {
        logger.warn("Logout cleanup error", { context: { error: err } });
        // Ensure tokens are cleared even if something fails
        return tokenManager.clearAll();
      })
      .finally(() => {
        logger.auth("Logout cleanup completed");
      });
  }, [clearAuthAction]);

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    userType,
    biometricEnabled,
    can,
    setUser,
    setLoading,
    setError,
    logout,
    fullName,
    initials,
  };
}

export default useAuth;
