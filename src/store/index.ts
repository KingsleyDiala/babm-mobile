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
  biometricLockedAtom,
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
export {
  languagePreferenceAtom,
  setLanguageAtom,
  tabBarStyleAtom,
  type TabBarStyle,
} from "./settings.atom";

// Calendar sync atoms
export {
  calendarSyncEnabledAtom,
  calendarPermissionPromptedAtom,
  lastCalendarSyncAtom,
  calendarSyncingAtom,
  syncedEventsCountAtom,
} from "./calendar-sync.atom";

// Theme atom (from styles/ThemeProvider)
export { themePreferenceAtom } from "@/styles";
