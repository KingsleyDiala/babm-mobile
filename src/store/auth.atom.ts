/**
 * Authentication State Atoms
 * Jotai atoms for managing auth state
 */

import { atom } from "jotai";
import { atomWithStorage, createJSONStorage } from "jotai/utils";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { UserType, AccountRole } from "@/types";

// User data interface
export interface AuthUser {
  /** Account ID (for authentication) */
  id: string;
  /** Entity ID - the actual instructor/student ID for fetching profile data */
  entityId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: AccountRole;
  userType: UserType;
  profileImage?: string;
  phone?: string;
  onboardingCompletedAt?: string | null;
}

// Auth state interface
export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  error: string | null;
}

// Initial state
const initialAuthState: AuthState = {
  isAuthenticated: false,
  isLoading: true,
  user: null,
  error: null,
};

// Custom storage for jotai persistence
const userTypeStorage = createJSONStorage<UserType | null>(() => AsyncStorage);
const booleanStorage = createJSONStorage<boolean>(() => AsyncStorage);

// Core auth state atom
export const authStateAtom = atom<AuthState>(initialAuthState);

// Derived atoms for easy access
export const isAuthenticatedAtom = atom((get) => get(authStateAtom).isAuthenticated);
export const authUserAtom = atom((get) => get(authStateAtom).user);
export const authLoadingAtom = atom((get) => get(authStateAtom).isLoading);
export const authErrorAtom = atom((get) => get(authStateAtom).error);

// User type preference (persisted) - remembers last selected user type
export const userTypePreferenceAtom = atomWithStorage<UserType | null>(
  "user-type-preference",
  null,
  userTypeStorage
);

// Biometric enabled preference (persisted)
export const biometricEnabledAtom = atomWithStorage<boolean>(
  "biometric-enabled",
  false,
  booleanStorage
);

// Biometric lock state (in-memory only — survives component remounts but not app restarts)
// This MUST be a Jotai atom (not useState) because the BiometricLockOverlay component
// can remount during Face ID dialog transitions (active→inactive), which resets useState.
export const biometricLockedAtom = atom<boolean>(false);

// Action atoms for updating auth state
export const setAuthUserAtom = atom(null, (get, set, user: AuthUser | null) => {
  const currentState = get(authStateAtom);
  set(authStateAtom, {
    ...currentState,
    user,
    isAuthenticated: user !== null,
    isLoading: false,
    error: null,
  });
  if (user) {
    set(userTypePreferenceAtom, user.userType);
  }
});

export const setAuthLoadingAtom = atom(null, (get, set, isLoading: boolean) => {
  const currentState = get(authStateAtom);
  set(authStateAtom, {
    ...currentState,
    isLoading,
  });
});

export const setAuthErrorAtom = atom(null, (get, set, error: string | null) => {
  const currentState = get(authStateAtom);
  set(authStateAtom, {
    ...currentState,
    error,
    isLoading: false,
  });
});

export const clearAuthAtom = atom(null, (_, set) => {
  set(authStateAtom, {
    ...initialAuthState,
    isLoading: false,
  });
  set(biometricLockedAtom, false);
  // NOTE: We intentionally keep userTypePreferenceAtom so user is redirected
  // to the correct login screen (student/instructor) after logout
});
