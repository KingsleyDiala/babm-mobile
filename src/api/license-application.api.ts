/**
 * License Application API
 *
 * API functions for license application management and exam eligibility.
 * Used for checking if students can book exams based on TÜV application status.
 *
 * @module api/license-application
 */

import { apiClient } from "./client";
import type {
  ExamType,
  ExamEligibilityResult,
  ExpiredApplication,
  ReapplyEligibility,
} from "@/types/license-application";

/**
 * Standard API response wrapper
 */
interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

/**
 * License application API namespace
 */
export const licenseApplicationApi = {
  /**
   * Check exam eligibility for a specific class and exam type.
   *
   * This performs comprehensive checks including:
   * - Age validation (must meet exam_min_age)
   * - Compliance documents (First Aid, Eye Test, Biometric Photo)
   * - Prerequisites (required prior licenses)
   * - Duplicate booking check (no pending exam for same class/type)
   * - License application status (must be approved and not expired)
   * - Training progress (must have completed required training)
   * - Document signature check (required documents must be signed)
   *
   * @param studentId - The student's ID
   * @param classId - The license class ID
   * @param examType - The exam type (THEORY or PRACTICAL)
   * @returns ExamEligibilityResult with canBook status and reasons
   *
   * @example
   * ```typescript
   * const eligibility = await licenseApplicationApi.checkExamEligibility(
   *   studentId,
   *   classId,
   *   'PRACTICAL'
   * );
   *
   * if (!eligibility.canBook) {
   *   console.log('Cannot book exam:', eligibility.reasons.join(', '));
   *   // Check specific failed checks
   *   if (!eligibility.checks.applicationCheck.passed) {
   *     console.log('Application issue:', eligibility.checks.applicationCheck.message);
   *   }
   * }
   * ```
   */
  checkExamEligibility: async (
    studentId: string,
    classId: string,
    examType: ExamType
  ): Promise<ExamEligibilityResult> => {
    const response = await apiClient.get<ApiResponse<ExamEligibilityResult>>(
      `/fahrschule/students/${studentId}/exam-eligibility/${classId}`,
      { params: { examType } }
    );
    return response.data.data;
  },

  /**
   * Get all expired license applications for a student.
   * Used to show which classes need reapplication.
   *
   * @param studentId - The student's ID
   * @returns Array of expired applications with reapply eligibility
   *
   * @example
   * ```typescript
   * const expired = await licenseApplicationApi.getExpiredApplications(studentId);
   * const reapplyable = expired.filter(app => app.can_reapply);
   * ```
   */
  getExpiredApplications: async (studentId: string): Promise<ExpiredApplication[]> => {
    const response = await apiClient.get<ApiResponse<ExpiredApplication[]>>(
      `/fahrschule/students/${studentId}/expired-applications`
    );
    return response.data.data ?? [];
  },

  /**
   * Check if a student can reapply for a specific class.
   *
   * @param studentId - The student's ID
   * @param classId - The license class ID
   * @returns Reapply eligibility status
   *
   * @example
   * ```typescript
   * const eligibility = await licenseApplicationApi.checkReapplyEligibility(
   *   studentId,
   *   classId
   * );
   *
   * if (eligibility.eligible) {
   *   // Show reapply button
   * } else {
   *   console.log('Cannot reapply:', eligibility.reason);
   * }
   * ```
   */
  checkReapplyEligibility: async (
    studentId: string,
    classId: string
  ): Promise<ReapplyEligibility> => {
    const response = await apiClient.get<ApiResponse<ReapplyEligibility>>(
      `/fahrschule/students/${studentId}/reapply-eligibility/${classId}`
    );
    return response.data.data;
  },
};

// Export individual functions for convenience
export const { checkExamEligibility, getExpiredApplications, checkReapplyEligibility } =
  licenseApplicationApi;

export default licenseApplicationApi;
