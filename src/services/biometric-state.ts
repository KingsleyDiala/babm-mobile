/**
 * Biometric State Manager
 * Manages cold start state for biometric authentication
 *
 * This is separated from the hook to avoid require cycles between
 * useAuth and useBiometricAuth.
 */

// Module-level flag to ensure cold start biometric check only runs once across all hook instances
// This prevents double-prompting when multiple components use useBiometricAuth
let hasCheckedColdStartGlobal = false;

/**
 * Check if cold start biometric has been checked
 */
export function hasCheckedColdStart(): boolean {
  return hasCheckedColdStartGlobal;
}

/**
 * Mark cold start biometric as checked
 */
export function markColdStartChecked(): void {
  hasCheckedColdStartGlobal = true;
}

/**
 * Reset biometric state on logout
 * Clears the cold start flag so next login session can properly prompt for biometric
 * Called from useAuth.logout()
 */
export function resetBiometricState(): void {
  hasCheckedColdStartGlobal = false;
}
