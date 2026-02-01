/**
 * useAuth Hook
 * Centralized authentication state and actions
 * Provides clean interface for auth operations across the app
 */

import { useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";
import { router } from "expo-router";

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
    try {
      logger.auth("Logout initiated");
      // Remove push token from backend first (before clearing auth)
      await removePushTokenFromBackend().catch((err) => {
        logger.warn("Failed to remove push token during logout", { context: { error: err } });
      });
      // Clear calendar sync in-memory state (user settings are preserved for re-login)
      calendarSyncService.clearStateOnLogout();
      // Clear notification preferences from local storage (so next user doesn't see previous settings)
      await notificationPreferencesStorage.clear();
      // Clear biometric settings (each user should explicitly enable)
      await biometricService.setEnabled(false);
      resetBiometricState();
      // Call API to clear server session
      await logoutFromServer();
      // Clear tokens from secure storage
      await tokenManager.clearAll();
      // Clear auth state
      clearAuthAction();
      logger.auth("Logout completed successfully");
      // Navigate to root - auth state change will trigger re-render and
      // index screen's useEffect will redirect to login
      // Use dismissAll to clear nested stacks, then replace to root
      if (router.canDismiss()) {
        router.dismissAll();
      }
      router.replace("/");
    } catch (err) {
      logger.error("Logout error", err);
      // Still clear state even if token/API clear fails
      await notificationPreferencesStorage.clear();
      // Still clear biometric settings even on error
      await biometricService.setEnabled(false).catch(() => {});
      resetBiometricState();
      clearAuthAction();
      // Navigate to root
      if (router.canDismiss()) {
        router.dismissAll();
      }
      router.replace("/");
    }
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
