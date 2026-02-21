/**
 * Custom Hooks - Central export
 */

// Legacy theme hook (deprecated - use useThemeMode from @/providers instead)
export { useTheme, type UseThemeReturn } from "./useTheme";
// Re-export themePreferenceAtom from styles where it's defined
export { themePreferenceAtom } from "@/styles";

// Auth hook
export { useAuth, type UseAuthReturn } from "./useAuth";

// Shared profile query hook (generic)
export { useProfileQuery } from "./useProfileQuery";

// Animation hooks
export { useStaggeredAnimation } from "./useStaggeredAnimation";
export { useScreenEntryAnimation } from "./useScreenEntryAnimation";

// Icon colors hook (for Lucide icons and programmatic color access)
export { useIconColors, type IconColors } from "./useIconColors";

// Instructor profile hook
export {
  useInstructorProfile,
  instructorQueryKeys,
  type UseInstructorProfileReturn,
} from "./useInstructorProfile";

// Student hooks
export {
  useStudentProfile,
  studentProfileQueryKeys,
  type UseStudentProfileReturn,
} from "./useStudentProfile";
export {
  useStudentClasses,
  studentClassesQueryKeys,
  type UseStudentClassesReturn,
  type StudentClassWithProgress,
} from "./useStudentClasses";
export {
  useStudentInstructors,
  studentInstructorsQueryKeys,
  type UseStudentInstructorsReturn,
} from "./useStudentInstructors";
export {
  useStudentClassesProgress,
  studentClassesProgressQueryKeys,
  type ClassTrainingBreakdown,
  type UseStudentClassesProgressOptions,
  type UseStudentClassesProgressReturn,
} from "./useStudentClassesProgress";
export {
  useStudentProgress,
  type UseStudentProgressReturn,
  type SkillStatus,
  type SkillProgress,
  type Milestone,
  type FocusArea,
  type MilestoneIconType,
} from "./useStudentProgress";

// Navigation hooks
export { useNestedStackOptions } from "./useNestedStackOptions";

// Clipboard hook
export {
  useCopyToClipboard,
  type UseCopyToClipboardOptions,
  type UseCopyToClipboardReturn,
} from "./useCopyToClipboard";

// Availability hooks
export {
  useAvailability,
  type AvailabilityByDay,
  type UseAvailabilityReturn,
} from "./useAvailability";
export {
  useAvailabilityOverrides,
  overrideQueryKeys,
  type UseAvailabilityOverridesOptions,
  type UseAvailabilityOverridesReturn,
} from "./useAvailabilityOverrides";

// Debounce press hook (prevents double-tap issues)
export {
  useDebouncePress,
  debouncePress,
  type UseDebounceOptions,
  type UseDebounceReturn,
} from "./useDebouncePress";

// Booking hooks
export { useAvailableSlots } from "./useAvailableSlots";
export { useBookingRequest } from "./useBookingRequest";
export { usePriceCalculation } from "./usePriceCalculation";
export {
  useStudentBookingEligibility,
  bookingEligibilityQueryKeys,
  type BookingBlockReasonType,
  type UseStudentBookingEligibilityOptions,
  type UseStudentBookingEligibilityReturn,
} from "./useStudentBookingEligibility";
export {
  useAvailableLessonTypes,
  availableLessonTypesQueryKeys,
  type UseAvailableLessonTypesOptions,
  type UseAvailableLessonTypesReturn,
} from "./useAvailableLessonTypes";
export {
  useAvailableLessonTypesForStudent,
  instructorLessonTypesQueryKeys,
  type UseAvailableLessonTypesForStudentOptions,
  type UseAvailableLessonTypesForStudentReturn,
} from "./useAvailableLessonTypesForStudent";
export { useInstructorAvailabilityCounts } from "./useInstructorAvailabilityCounts";
export { useStudentLessons, useStudentLessonDetail } from "./useStudentLessons";
export { useStudentRequests, studentRequestsKeys } from "./useStudentRequests";

// Instructor hooks
export { useInstructorLessons } from "./useInstructorLessons";
export { useInstructorStudents, instructorStudentsQueryKey } from "./useInstructorStudents";
export { useInstructorRequests } from "./useInstructorRequests";
export { useInstructorDashboard, dashboardQueryKeys } from "./useInstructorDashboard";

// Push notification hooks
export {
  usePushNotifications,
  type UsePushNotificationsOptions,
  type UsePushNotificationsReturn,
} from "./usePushNotifications";

// Notification hooks
export { useNotifications, notificationQueryKeys } from "./useNotifications";
export {
  useNotificationPreferences,
  notificationPreferenceKeys,
  type UseNotificationPreferencesReturn,
} from "./useNotificationPreferences";

// Calendar sync hook
export { useCalendarSync, type UseCalendarSyncReturn } from "./useCalendarSync";

// Biometric authentication hook
export { useBiometricAuth, type UseBiometricAuthReturn } from "./useBiometricAuth";

// Session management hook
export {
  useActiveSessions,
  sessionQueryKeys,
  type UseActiveSessionsReturn,
} from "./useActiveSessions";

// Lesson offer hooks (instructor creates, student accepts/declines)
export { useCreateLessonOffer } from "./useCreateLessonOffer";
export { useStudentLessonOffers, useStudentLessonOffersCount } from "./useStudentLessonOffers";
export { useInstructorLessonOffers } from "./useInstructorLessonOffers";
export {
  useInstructorRescheduleRequests,
  useInstructorRescheduleRequestsCount,
} from "./useInstructorRescheduleRequests";
export {
  useStudentEligibilityForInstructor,
  studentEligibilityQueryKeys,
  type UseStudentEligibilityForInstructorOptions,
  type UseStudentEligibilityForInstructorReturn,
} from "./useStudentEligibilityForInstructor";

// Admin-initiated appointment request hooks
export {
  useInstructorAdminRequests,
  type UseInstructorAdminRequestsOptions,
  type UseInstructorAdminRequestsReturn,
} from "./useInstructorAdminRequests";
export {
  useStudentAdminRequests,
  type UseStudentAdminRequestsOptions,
  type UseStudentAdminRequestsReturn,
} from "./useStudentAdminRequests";

// Document hooks
export { useStudentDocuments, useStudentDocumentStatus } from "./useStudentDocuments";
export {
  useSignDocument,
  signDocumentQueryKeys,
  isMinorByBirthday,
  calculateAge,
  type UseSignDocumentOptions,
  type UseSignDocumentReturn,
} from "./useSignDocument";
export { useStudentComplianceDocuments } from "./useStudentComplianceDocuments";
export { useInstructorStudentDocuments } from "./useInstructorStudentDocuments";

// Student Request hooks (instructor-student assignment)
export {
  useInstructorStudentRequests,
  useAvailableStudents,
  useIncomingStudentRequests,
  useOutgoingStudentRequests,
  useStudentRequestCounts,
  useStudentRequestMutations,
  studentRequestQueryKeys,
} from "./useInstructorStudentRequests";

// Vehicle hooks
export {
  useInstructorVehicles,
  useVehicleDetail,
  useVehicleAvailability,
  vehicleQueryKeys,
  type UseInstructorVehiclesOptions,
  type UseInstructorVehiclesResult,
  type UseVehicleDetailOptions,
  type UseVehicleDetailResult,
  type UseVehicleAvailabilityOptions,
  type UseVehicleAvailabilityResult,
} from "./useInstructorVehicles";

// Two-Factor Authentication hook
export {
  useTwoFactor,
  twoFactorQueryKeys,
  type TwoFactorSetupState,
  type UseTwoFactorReturn,
} from "./useTwoFactor";

// Lesson rating hook
export { useLessonRating, type UseLessonRatingReturn } from "./useLessonRating";

// Exam eligibility hooks (license application status check)
export {
  useExamEligibility,
  useCanBookTheoryExam,
  useCanBookPracticalExam,
  examEligibilityQueryKeys,
  type UseExamEligibilityOptions,
  type UseExamEligibilityReturn,
} from "./useExamEligibility";

// Invoice hooks
export { useStudentInvoices, useStudentInvoiceCounts } from "./useStudentInvoices";

// Instructor student notes hooks
export {
  useInstructorStudentNotes,
  type UseInstructorStudentNotesOptions,
  type UseInstructorStudentNotesReturn,
} from "./useInstructorStudentNotes";

// Company settings hook
export {
  useCompanySettings,
  companySettingsQueryKeys,
  type UseCompanySettingsReturn,
} from "./useCompanySettings";

// Issue report hook
export { useIssueReport } from "./useIssueReport";

// Shake detector hook
export { useShakeDetector, type ShakeDetectorOptions } from "./useShakeDetector";

// Feedback hook
export { useFeedback, type FeedbackOptions, type UseFeedbackReturn } from "./useFeedback";

// Confirmation hook
export {
  useConfirmation,
  type ConfirmationOptions,
  type UseConfirmationReturn,
} from "./useConfirmation";

// Stripe payment hooks
// NOTE: useStripeTerminal is NOT exported here because it requires native modules
// that aren't available in Expo Go. Import it directly when using within StripeTerminalProvider:
// import { useStripeTerminal } from "@/hooks/useStripeTerminal";
export { useStripeEnabled, usePaymentAmountDisplay } from "./useStripeConfig";
export { useRequireStripeEnabled } from "./useRequireStripeEnabled";
export type { TerminalConnectionStatus, PaymentCollectionStatus } from "./useStripeTerminal.types";
export {
  useStudentPaymentMethods,
  usePayableInvoices,
  usePayInvoice,
  useSetupPaymentMethod,
  useSepaSetupPaymentMethod,
  useStudentPayments,
} from "./useStudentPayments";

// Mobile restrictions hook (instructor feature restrictions)
export { useMobileRestrictions, mobileRestrictionsQueryKeys } from "./useMobileRestrictions";

// Onboarding completion hook
export { useCompleteOnboarding } from "./useCompleteOnboarding";
