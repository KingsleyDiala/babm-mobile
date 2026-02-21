/**
 * useStudentBookingEligibility Hook
 * Checks if a student can book lessons based on document signing status and admin restrictions
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getStudentBookingInfo } from "@/api/booking.api";
import type { StudentBookingInfo } from "@/types/booking";

// Query keys for React Query cache management
export const bookingEligibilityQueryKeys = {
  all: ["bookingEligibility"] as const,
  student: () => [...bookingEligibilityQueryKeys.all, "student"] as const,
};

/**
 * Types of blocking reasons that can prevent booking
 * Used to determine appropriate UI/UX response
 */
export type BookingBlockReasonType =
  | "documents" // Missing required document signatures
  | "invoices" // Overdue/unpaid invoices
  | "admin_restriction" // Generic admin restriction
  | "no_class" // No license class assigned
  | "other"; // Unknown or other reason

/**
 * Keywords that indicate invoice-related blocking (German and English)
 * Used to detect invoice issues from restriction reasons
 */
const INVOICE_KEYWORDS = [
  // German
  "rechnung",
  "überfällig",
  "zahlung",
  "bezahlung",
  "unbezahlt",
  "offene rechnung",
  "ausstehend",
  "fällig",
  "mahnung",
  "zahlungsrückstand",
  // English
  "invoice",
  "overdue",
  "payment",
  "unpaid",
  "outstanding",
  "due",
  "balance",
];

/**
 * Keywords that indicate document-related blocking
 */
const DOCUMENT_KEYWORDS = [
  // German
  "dokument",
  "unterschrift",
  "signatur",
  "unterschreiben",
  "vertrag",
  "datenschutz",
  "einverständnis",
  // English
  "document",
  "signature",
  "sign",
  "contract",
  "consent",
];

/**
 * Keywords that indicate no class assigned
 */
const NO_CLASS_KEYWORDS = [
  // German
  "keine klasse",
  "klasse zugewiesen",
  "führerscheinklasse",
  // English
  "no class",
  "class assigned",
  "license class",
];

/**
 * Determine the blocking reason type from the restriction reason text
 * Priority: Analyze reason text first, then fall back to documentsSigned flag
 */
function determineBlockingReasonType(
  reason: string | null | undefined,
  documentsSigned: boolean,
  bookingRestricted: boolean
): BookingBlockReasonType {
  // FIRST: Check the reason text for specific keywords
  // This takes priority over the documentsSigned flag because the reason
  // text gives us the actual cause (e.g., "overdue invoice" should show
  // invoice UI even if documentsSigned is also false)
  if (reason) {
    const lowerReason = reason.toLowerCase();

    // Check for invoice-related keywords (highest priority - financial issues)
    if (INVOICE_KEYWORDS.some((keyword) => lowerReason.includes(keyword))) {
      return "invoices";
    }

    // Check for no class keywords
    if (NO_CLASS_KEYWORDS.some((keyword) => lowerReason.includes(keyword))) {
      return "no_class";
    }

    // Check for document-related keywords in reason text
    if (DOCUMENT_KEYWORDS.some((keyword) => lowerReason.includes(keyword))) {
      return "documents";
    }
  }

  // SECOND: If no specific reason detected, fall back to checking flags
  // If documents aren't signed and no other reason was specified, it's documents
  if (!documentsSigned) {
    return "documents";
  }

  // Default to admin restriction for any other blocked reason
  return bookingRestricted ? "admin_restriction" : "other";
}

export interface UseStudentBookingEligibilityOptions {
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
}

export interface UseStudentBookingEligibilityReturn {
  /** Whether the student can book lessons */
  canBook: boolean;
  /** Reason why the student cannot book (if applicable) */
  cannotBookReason: string | undefined;
  /** Categorized type of blocking reason for UI handling */
  blockingReasonType: BookingBlockReasonType | undefined;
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
    staleTime: 0, // Always fetch fresh data - eligibility can change rapidly (e.g., after paying invoices)
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
    refetchOnMount: "always", // Critical: always check API when booking screen opens
  });

  const bookingInfo = query.data;

  // Memoize the blocking reason type calculation
  const blockingReasonType = useMemo(() => {
    if (!bookingInfo || bookingInfo.can_book) {
      return undefined;
    }

    return determineBlockingReasonType(
      bookingInfo.cannot_book_reason || bookingInfo.restriction_reason,
      bookingInfo.documents_signed,
      bookingInfo.booking_restricted
    );
  }, [bookingInfo]);

  return {
    canBook: bookingInfo?.can_book ?? false,
    cannotBookReason: bookingInfo?.cannot_book_reason,
    blockingReasonType,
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
