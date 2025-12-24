/**
 * API Layer - Central export
 */

export { apiClient, isApiError, getErrorMessage, type ApiError } from "./client";
export { tokenManager, type StoredUserData } from "./token-manager";
export { instructorApi, getInstructorProfile, updateInstructorProfile } from "./instructor.api";
