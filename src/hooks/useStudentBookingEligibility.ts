/**
 * useStudentBookingEligibility Hook
 * Checks if a student can book lessons based on document signing status and admin restrictions
 */

import { useQuery } from "@tanstack/react-query";
import { getStudentBookingInfo } from "@/api/booking.api";
import type { StudentBookingInfo } from "@/types/booking";

// Query keys for React Query cache management
export const bookingEligibilityQueryKeys = {
  all: ["bookingEligibility"] as const,
  student: () => [...bookingEligibilityQueryKeys.all, "student"] as const,
};

export interface UseStudentBookingEligibilityOptions {
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
}

export interface UseStudentBookingEligibilityReturn {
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
  bookingInfo: StudentBookingInfo | undefined;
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
 * Hook to check student booking eligibility
 * Uses the student-info endpoint which returns combined eligibility status
 *
 * @example
 * ```tsx
 * function BookingScreen() {
 *   const { canBook, cannotBookReason, isLoading } = useStudentBookingEligibility();
 *
 *   if (isLoading) return <LoadingSpinner />;
 *
 *   if (!canBook) {
 *     return (
 *       <View>
 *         <Text>You cannot book lessons</Text>
 *         <Text>{cannotBookReason}</Text>
 *       </View>
 *     );
 *   }
 *
 *   return <BookingWizard />;
 * }
 * ```
 */
export function useStudentBookingEligibility(
  options: UseStudentBookingEligibilityOptions = {}
): UseStudentBookingEligibilityReturn {
  const { enabled = true } = options;

  const query = useQuery({
    queryKey: bookingEligibilityQueryKeys.student(),
    queryFn: getStudentBookingInfo,
    enabled,
    staleTime: 30_000, // Consider data fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
  });

  const bookingInfo = query.data;

  return {
    canBook: bookingInfo?.can_book ?? false,
    cannotBookReason: bookingInfo?.cannot_book_reason,
    documentsSigned: bookingInfo?.documents_signed ?? false,
    missingDocuments: bookingInfo?.missing_documents ?? [],
    missingDocumentsMessage: bookingInfo?.missing_documents_message,
    bookingRestricted: bookingInfo?.booking_restricted ?? false,
    restrictionReason: bookingInfo?.restriction_reason,
    bookingInfo,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error?.message ?? null,
    refetch: query.refetch,
  };
}

export default useStudentBookingEligibility;
