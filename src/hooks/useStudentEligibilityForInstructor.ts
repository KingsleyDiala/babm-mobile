/**
 * useStudentEligibilityForInstructor Hook
 * Allows instructors to check if a student can be booked (document signing status + admin restrictions)
 */

import { useQuery } from "@tanstack/react-query";
import { getStudentBookingEligibility } from "@/api/booking.api";
import type { StudentBookingInfo } from "@/types/booking";

// Query keys for React Query cache management
export const studentEligibilityQueryKeys = {
  all: ["studentEligibility"] as const,
  student: (studentId: string) => [...studentEligibilityQueryKeys.all, studentId] as const,
};

export interface UseStudentEligibilityForInstructorOptions {
  /** Student ID to check eligibility for */
  studentId: string | undefined;
  /** Whether to enable the query (default: true when studentId is provided) */
  enabled?: boolean;
}

export interface UseStudentEligibilityForInstructorReturn {
  /** Whether the student can book lessons */
  canBook: boolean;
  /** Reason why the student cannot book (if applicable) */
  cannotBookReason: string | undefined;
  /** Whether documents are signed */
  documentsSigned: boolean;
  /** List of missing document types */
  missingDocuments: string[];
  /** Localized message about missing documents */
  missingDocumentsMessage: string | undefined;
  /** Whether booking is restricted by admin */
  bookingRestricted: boolean;
  /** Admin restriction reason */
  restrictionReason: string | null | undefined;
  /** Full booking info object */
  eligibilityInfo: StudentBookingInfo | undefined;
  /** Whether the query is loading */
  isLoading: boolean;
  /** Whether the query is fetching */
  isFetching: boolean;
  /** Error message if query failed */
  error: string | null;
  /** Refetch the eligibility status */
  refetch: () => void;
}

/**
 * Hook for instructors to check a student's booking eligibility
 * Uses the student-eligibility endpoint which returns combined eligibility status
 *
 * @example
 * ```tsx
 * function NewLessonScreen() {
 *   const [selectedStudent, setSelectedStudent] = useState(null);
 *   const { canBook, cannotBookReason, isLoading } = useStudentEligibilityForInstructor({
 *     studentId: selectedStudent?.id,
 *   });
 *
 *   // Show warning when student is selected but can't be booked
 *   if (selectedStudent && !isLoading && !canBook) {
 *     return (
 *       <View>
 *         <AlertBanner message={cannotBookReason} />
 *       </View>
 *     );
 *   }
 *
 *   return <LessonForm />;
 * }
 * ```
 */
export function useStudentEligibilityForInstructor(
  options: UseStudentEligibilityForInstructorOptions
): UseStudentEligibilityForInstructorReturn {
  const { studentId, enabled = true } = options;

  const query = useQuery({
    queryKey: studentEligibilityQueryKeys.student(studentId || ""),
    queryFn: () => {
      if (!studentId) {
        throw new Error("No student ID provided");
      }
      return getStudentBookingEligibility(studentId);
    },
    enabled: enabled && !!studentId,
    staleTime: 30_000, // Consider data fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
  });

  const eligibilityInfo = query.data;

  return {
    canBook: eligibilityInfo?.can_book ?? true, // Default to true when no data (don't block UI while loading)
    cannotBookReason: eligibilityInfo?.cannot_book_reason,
    documentsSigned: eligibilityInfo?.documents_signed ?? true,
    missingDocuments: eligibilityInfo?.missing_documents ?? [],
    missingDocumentsMessage: eligibilityInfo?.missing_documents_message,
    bookingRestricted: eligibilityInfo?.booking_restricted ?? false,
    restrictionReason: eligibilityInfo?.restriction_reason,
    eligibilityInfo,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error?.message ?? null,
    refetch: query.refetch,
  };
}

export default useStudentEligibilityForInstructor;
