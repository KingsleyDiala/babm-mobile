/**
 * useExamEligibility Hook
 *
 * Checks if a student is eligible to book an exam for a specific class.
 * Performs comprehensive validation including license application status,
 * training progress, document requirements, and more.
 */

import { useQuery } from "@tanstack/react-query";
import { checkExamEligibility } from "@/api/license-application.api";
import {
  licenseApplicationQueryKeys,
  type ExamType,
  type ExamEligibilityResult,
  type EligibilityCheck,
} from "@/types/license-application";

// ============================================
// OPTIONS & RETURN TYPES
// ============================================

export interface UseExamEligibilityOptions {
  /** Whether to enable the query (default: true when studentId and classId are provided) */
  enabled?: boolean;
  /** Cache time in milliseconds (default: 30s) */
  staleTime?: number;
}

export interface UseExamEligibilityReturn {
  /** Whether the student can book this exam */
  canBook: boolean;
  /** Array of localized reasons why booking is blocked */
  reasons: string[];
  /** Individual check results */
  checks: {
    age: EligibilityCheck;
    compliance: EligibilityCheck;
    prerequisite: EligibilityCheck;
    duplicate: EligibilityCheck;
    application: EligibilityCheck;
    trainingProgress: EligibilityCheck;
    documentSignature: EligibilityCheck;
  } | null;
  /** Whether the license application is expired (specific check for our feature) */
  isApplicationExpired: boolean;
  /** Application-specific error message (if application check failed) */
  applicationError: string | null;
  /** Whether the query is loading */
  isLoading: boolean;
  /** Whether the query is fetching in background */
  isFetching: boolean;
  /** Error message if query failed */
  error: string | null;
  /** Refetch the eligibility data */
  refetch: () => void;
  /** Raw eligibility result */
  data: ExamEligibilityResult | undefined;
}

// ============================================
// QUERY KEYS
// ============================================

export const examEligibilityQueryKeys = {
  all: ["examEligibility"] as const,
  check: (studentId: string, classId: string, examType: ExamType) =>
    [...examEligibilityQueryKeys.all, studentId, classId, examType] as const,
};

// ============================================
// HOOK IMPLEMENTATION
// ============================================

/**
 * Hook to check exam eligibility for a student.
 *
 * @param studentId - The student's ID
 * @param classId - The license class ID
 * @param examType - The exam type (THEORY or PRACTICAL)
 * @param options - Query options
 * @returns Exam eligibility status and details
 *
 * @example
 * ```tsx
 * function ExamBookingScreen({ studentId, classId }) {
 *   const {
 *     canBook,
 *     reasons,
 *     isApplicationExpired,
 *     applicationError,
 *     isLoading
 *   } = useExamEligibility(studentId, classId, 'PRACTICAL');
 *
 *   if (isLoading) return <LoadingSpinner />;
 *
 *   if (!canBook) {
 *     return (
 *       <View>
 *         <Text>You cannot book this exam</Text>
 *         {isApplicationExpired && (
 *           <Alert type="warning">
 *             {applicationError}
 *             <Button onPress={handleReapply}>Reapply for License</Button>
 *           </Alert>
 *         )}
 *         <View>
 *           {reasons.map((reason, idx) => (
 *             <Text key={idx}>• {reason}</Text>
 *           ))}
 *         </View>
 *       </View>
 *     );
 *   }
 *
 *   return <ExamBookingForm />;
 * }
 * ```
 */
export function useExamEligibility(
  studentId: string | undefined,
  classId: string | undefined,
  examType: ExamType,
  options: UseExamEligibilityOptions = {}
): UseExamEligibilityReturn {
  const { enabled = true, staleTime = 30_000 } = options;

  const query = useQuery<ExamEligibilityResult, Error>({
    queryKey: licenseApplicationQueryKeys.examEligibility(studentId ?? "", classId ?? "", examType),
    queryFn: () => checkExamEligibility(studentId ?? "", classId ?? "", examType),
    enabled: enabled && !!studentId && !!classId,
    staleTime,
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
  });

  const data = query.data;

  // Extract application-specific error for expired license feature
  const applicationCheck = data?.checks?.applicationCheck;
  const isApplicationExpired = Boolean(
    applicationCheck &&
    !applicationCheck.passed &&
    (applicationCheck.message?.toLowerCase().includes("expired") ||
      applicationCheck.message?.toLowerCase().includes("abgelaufen"))
  );

  return {
    canBook: data?.canBook ?? false,
    reasons: data?.reasons ?? [],
    checks: data?.checks
      ? {
          age: data.checks.ageCheck,
          compliance: data.checks.complianceCheck,
          prerequisite: data.checks.prerequisiteCheck,
          duplicate: data.checks.duplicateCheck,
          application: data.checks.applicationCheck,
          trainingProgress: data.checks.trainingProgressCheck,
          documentSignature: data.checks.documentSignatureCheck,
        }
      : null,
    isApplicationExpired,
    applicationError: applicationCheck?.message ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error?.message ?? null,
    refetch: query.refetch,
    data,
  };
}

// ============================================
// HELPER HOOKS
// ============================================

/**
 * Quick check if a student can book a theory exam for a class.
 * Simplified version that only returns the essential booking status.
 */
export function useCanBookTheoryExam(
  studentId: string | undefined,
  classId: string | undefined,
  options?: UseExamEligibilityOptions
): {
  canBook: boolean;
  reasons: string[];
  isLoading: boolean;
} {
  const result = useExamEligibility(studentId, classId, "THEORY", options);
  return {
    canBook: result.canBook,
    reasons: result.reasons,
    isLoading: result.isLoading,
  };
}

/**
 * Quick check if a student can book a practical exam for a class.
 * Simplified version that only returns the essential booking status.
 */
export function useCanBookPracticalExam(
  studentId: string | undefined,
  classId: string | undefined,
  options?: UseExamEligibilityOptions
): {
  canBook: boolean;
  reasons: string[];
  isLoading: boolean;
} {
  const result = useExamEligibility(studentId, classId, "PRACTICAL", options);
  return {
    canBook: result.canBook,
    reasons: result.reasons,
    isLoading: result.isLoading,
  };
}

export default useExamEligibility;
