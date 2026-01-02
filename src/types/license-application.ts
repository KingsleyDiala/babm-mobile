/**
 * License Application Types for Mobile App
 *
 * Types for managing TÜV license applications and exam eligibility
 * Used for checking if students can book exams
 *
 * @module types/license-application
 */

// ============================================
// ENUMS & STATUS TYPES
// ============================================

/**
 * License application status
 * Matches backend ApplicationStatus enum
 */
export type ApplicationStatus =
  | "NOT_STARTED"
  | "DOCUMENTS_PENDING"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "EXPIRED";

/**
 * Exam type for eligibility check
 */
export type ExamType = "THEORY" | "PRACTICAL";

// ============================================
// EXAM ELIGIBILITY TYPES
// ============================================

/**
 * Individual eligibility check result
 */
export interface EligibilityCheck {
  /** Whether this check passed */
  passed: boolean;
  /** Optional message explaining why it failed */
  message?: string;
}

/**
 * All eligibility checks performed for exam booking
 */
export interface ExamEligibilityChecks {
  /** Age requirement check (must meet exam_min_age) */
  ageCheck: EligibilityCheck;
  /** Compliance documents check (First Aid, Eye Test, etc.) */
  complianceCheck: EligibilityCheck;
  /** Prerequisites check (required prior licenses) */
  prerequisiteCheck: EligibilityCheck;
  /** Duplicate booking check (no pending exam for same class/type) */
  duplicateCheck: EligibilityCheck;
  /** License application status check (must be approved and not expired) */
  applicationCheck: EligibilityCheck;
  /** Training progress check (must have completed required training) */
  trainingProgressCheck: EligibilityCheck;
  /** Document signature check (required documents must be signed) */
  documentSignatureCheck: EligibilityCheck;
}

/**
 * Result of exam eligibility check
 * Returned from /students/:studentId/exam-eligibility/:classId endpoint
 */
export interface ExamEligibilityResult {
  /** Whether the student can book this exam */
  canBook: boolean;
  /** Array of localized reasons why booking is blocked */
  reasons: string[];
  /** Detailed check results */
  checks: ExamEligibilityChecks;
}

// ============================================
// EXPIRED APPLICATIONS & REAPPLY
// ============================================

/**
 * Expired application response from API
 * Used for showing which classes need reapplication
 */
export interface ExpiredApplication {
  id: string;
  student_id: string;
  class_id: string;
  class_name: string;
  status: string;
  submission_date: string | null;
  approval_date: string | null;
  expiry_date: string | null;
  created_at: string;
  /** Whether the student can reapply for this class */
  can_reapply: boolean;
}

/**
 * Reapply eligibility check response
 */
export interface ReapplyEligibility {
  /** Whether the student is eligible to reapply */
  eligible: boolean;
  class_id: string;
  class_name: string;
  /** ID of the expired application (if any) */
  expired_application_id: string | null;
  expiry_date: string | null;
  /** Whether a new application already exists for this class */
  has_new_application: boolean;
  /** Reason if not eligible */
  reason?: string;
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for license application data
 */
export const licenseApplicationQueryKeys = {
  all: ["licenseApplication"] as const,
  examEligibility: (studentId: string, classId: string, examType: ExamType) =>
    [...licenseApplicationQueryKeys.all, "examEligibility", studentId, classId, examType] as const,
  expiredApplications: (studentId: string) =>
    [...licenseApplicationQueryKeys.all, "expired", studentId] as const,
  reapplyEligibility: (studentId: string, classId: string) =>
    [...licenseApplicationQueryKeys.all, "reapplyEligibility", studentId, classId] as const,
};
