/**
 * API Layer - Central export
 */

export {
  apiClient,
  isApiError,
  isRateLimitError,
  getRateLimitRetryAfter,
  getErrorMessage,
  setOnSessionExpired,
  type ApiError,
} from "./client";
export { tokenManager, type StoredUserData } from "./token-manager";
export {
  instructorApi,
  getInstructorProfile,
  updateInstructorProfile,
  updateInstructorProfileImage,
  getInstructorSuccessRate,
  type ImagePickerFile,
  type InstructorSuccessRateResponse,
} from "./instructor.api";
export {
  authApi,
  changePassword,
  logoutFromServer,
  logoutAllDevices,
  completeOnboardingWizard,
} from "./auth.api";
export {
  sessionApi,
  getActiveSessions,
  revokeSession,
  type ActiveSession,
  type ActiveSessionsResponse,
} from "./session.api";
export {
  studentApi,
  getStudentProfile,
  updateStudentProfile,
  updateStudentProfileImage,
  getStudentInstructors,
  getStudentClasses,
} from "./student.api";
export {
  availabilityOverrideApi,
  getOverrides,
  getOverrideById,
  createOverride,
  updateOverride,
  deleteOverride,
} from "./availability-override.api";
export {
  studentRequestApi,
  getAvailableStudents,
  createStudentRequest,
  getIncomingStudentRequests,
  getOutgoingStudentRequests,
  getStudentRequestCounts,
  approveStudentRequest,
  rejectStudentRequest,
  cancelStudentRequest,
  type StudentRequestReason,
  type StudentRequestRejection,
  type StudentInstructorRequestStatus,
  type AvailableStudent,
  type StudentInstructorRequest,
  type CreateStudentRequestInput,
  type RejectStudentRequestInput,
  type StudentRequestCounts,
  type StudentRequestListResponse,
} from "./student-request.api";
export {
  complianceDocumentApi,
  getStudentComplianceDocuments,
  createComplianceDocument,
  updateComplianceDocument,
  deleteComplianceDocument,
  uploadComplianceDocumentFile,
  reuploadComplianceDocument,
  getComplianceDocumentFileUrl,
} from "./compliance-document.api";
export {
  vehicleApi,
  getInstructorVehicles,
  getVehicleById,
  getVehicleAppointments,
  checkVehicleAvailability,
  type VehicleWithAppointments,
  type VehicleAppointment,
  type VehicleAvailabilityResponse,
  type VehicleAppointmentsParams,
} from "./vehicle.api";
export {
  companySettingsApi,
  getCompanySettings,
  type CompanySettings,
  type CompanySettingsFile,
} from "./company-settings.api";
export {
  ratingApi,
  getUnratedLesson,
  createRating,
  skipRating,
  getInstructorRatingSummary,
  ratingQueryKeys,
  type UnratedLesson,
  type CreateRatingInput,
  type LessonRating,
  type InstructorRatingSummary,
} from "./rating.api";
export {
  licenseApplicationApi,
  checkExamEligibility,
  getExpiredApplications,
  checkReapplyEligibility,
} from "./license-application.api";
export {
  invoiceApi,
  getStudentInvoices,
  getInvoicePdfUrl,
  getInvoicePdfBlob,
  getStudentInvoiceCount,
} from "./invoice.api";
export {
  stripeApi,
  getStripeConfig,
  getPublishableKey,
  getTerminalConnectionToken,
  getTerminalConfig,
  listTerminalLocations,
  createTerminalPaymentIntent,
  captureTerminalPayment,
  cancelTerminalPayment,
  createPaymentIntent,
  getPaymentIntent,
  cancelPaymentIntent,
  getOrCreateStudentCustomer,
  getOrCreateBenefactorCustomer,
  getStudentCustomer,
  getPaymentMethods,
  createPayNowLink,
  getCheckoutSession,
} from "./stripe.api";
export {
  issueReportApi,
  createIssueReport,
  getIssueReport,
  getIssueReports,
} from "./issue-report.api";
export { fileApi, uploadFile, type PickedFile, type UploadedFile } from "./file.api";
export {
  couponApi,
  validateCoupon,
  type ValidateCouponRequest,
  type ValidateCouponResponse,
  type CouponData,
} from "./coupon.api";
export { mobileRestrictionsApi } from "./instructor-mobile-restrictions.api";
export { updateUserProfileImage } from "./user.api";
export {
  getGrundstoffStatus,
  getTheoryEligibility,
  getPracticalEligibility,
  getRegulatoryStatus,
  getClassInclusions,
  getB197Status,
  getDClassRequirements,
  getTrainingCompletion,
  type GrundstoffStatus,
  type TheoryEligibility,
  type PracticalEligibility,
  type RegulatoryStatus,
  type ClassInclusions,
  type B197Status,
  type DClassRequirements,
  type TrainingCompletion,
} from "./regulatory.api";
