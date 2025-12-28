/**
 * API Layer - Central export
 */

export {
  apiClient,
  isApiError,
  isRateLimitError,
  getRateLimitRetryAfter,
  getErrorMessage,
  type ApiError,
} from "./client";
export { tokenManager, type StoredUserData } from "./token-manager";
export { instructorApi, getInstructorProfile, updateInstructorProfile } from "./instructor.api";
export { authApi, changePassword, logoutFromServer, logoutAllDevices } from "./auth.api";
export {
  studentApi,
  getStudentProfile,
  updateStudentProfile,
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
