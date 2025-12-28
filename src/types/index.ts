/**
 * Central export for all TypeScript types
 */

export * from "./common";
export * from "./instructor";
export * from "./availability-override";

// Export booking types
export {
  type SelectedProduct,
  type AvailableLessonTypeFromApi,
  type CalculatePriceInput,
  type PriceBreakdown,
  type CreateBookingRequestInput,
  type CreateLessonOfferInput,
} from "./booking";

// Re-export student types with explicit names to avoid conflicts
// The instructor.ts has a simple Student interface for instructor context
// The student.ts has the full Student interface for student context
export {
  // Enums & statuses
  type StudentStatus,
  type DocumentStatus,
  type TrainingProgressStatus,
  // Related entities
  type StudentPaymentMethod,
  type Benefactor,
  type Tuv,
  type TrainingCourse,
  type TrainingInvoice,
  type CreditTransaction,
  type TrainingProgress,
  type TestPlanner,
  type StudentComplianceDocument,
  type StudentInstructor,
  type StudentAppointment,
  // Main student types (use StudentFull for full profile)
  type Student as StudentFull,
  type StudentSummary as StudentListItem,
  type StudentProfile,
  // Payloads
  type UpdateStudentInput,
  // Responses
  type GetStudentResponse,
  type StudentMutationResponse,
  type GetStudentInstructorsResponse,
  type GetStudentClassesResponse,
  // Query keys
  studentQueryKeys,
  // Utility functions
  isStudentActive,
  getStudentFullName,
  getStudentInitials,
  calculateOverallProgress,
} from "./student";
