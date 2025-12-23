/**
 * Jotai Store - Central export
 */

// Auth atoms
export {
  authStateAtom,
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
  type AuthState,
} from "./auth.atom";

// Booking atoms
export {
  bookingStateAtom,
  bookingStepAtom,
  selectedLessonTypeAtom,
  selectedInstructorAtom,
  selectedSlotAtom,
  isBookingCompleteAtom,
  setBookingStepAtom,
  setLessonTypeAtom,
  setInstructorAtom,
  setSlotAtom,
  setBookingDetailsAtom,
  resetBookingAtom,
  prefillBookingAtom,
  type BookingStep,
  type BookingState,
  type SelectedInstructor,
  type SelectedSlot,
} from "./booking.atom";

// Settings atoms
export { languagePreferenceAtom, setLanguageAtom } from "./settings.atom";

// Theme atom (from hooks/useTheme)
export { themePreferenceAtom } from "@/hooks/useTheme";
