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

// Export compliance document types
export {
  // Enums & union types
  type ComplianceDocumentType,
  type ComplianceDocumentStatus,
  type LicenseClass,
  // Base & shared types
  type ComplianceDocumentFile,
  type VerificationInfo,
  type AuditTimestamps,
  // Document entities
  type ComplianceDocument,
  type ComplianceDocumentTypeInfo,
  // API request types
  type CreateComplianceDocumentRequest,
  type UpdateComplianceDocumentRequest,
  // API response types
  type GetComplianceDocumentsResponse,
  type ComplianceDocumentResponse,
  type DeleteComplianceDocumentResponse,
  // Query keys
  complianceDocumentQueryKeys,
  type ComplianceDocumentQueryKey,
  // Constants
  COMPLIANCE_DOCUMENT_TYPES,
  DEFAULT_EXPIRY_WARNING_DAYS,
  STATUS_CONFIG,
  // Type guards
  isDocumentVerified,
  isAwaitingUpload,
  isPendingVerification,
  isDocumentRejected,
  isDocumentExpired,
  requiresStudentAction,
  // Expiry utilities
  isExpiringSoon,
  getDaysUntilExpiry,
  calculateExpiryDate,
  // Lookup utilities
  getComplianceDocumentTypeInfo,
  getStatusColor,
  getStatusIcon,
  getRequiredDocumentTypes,
  // Deprecated (backward compatibility)
  documentNeedsUpload,
  getComplianceStatusColor,
  getComplianceStatusIcon,
} from "./compliance-document";

// Export license application types
export {
  // Status types
  type ApplicationStatus,
  type ExamType,
  // Eligibility check types
  type EligibilityCheck,
  type ExamEligibilityChecks,
  type ExamEligibilityResult,
  // Expired applications & reapply
  type ExpiredApplication,
  type ReapplyEligibility,
  // Query keys
  licenseApplicationQueryKeys,
} from "./license-application";

// Export invoice types
export {
  // Enums & types
  type InvoiceType,
  type InvoiceStatus,
  // Entities
  type Invoice,
  // API responses
  type GetStudentInvoicesResponse,
  type InvoicePDFResponse,
  // Query params
  type GetStudentInvoicesParams,
  // Query keys
  invoiceQueryKeys,
  // Utility functions
  isInvoicePaid,
  isInvoiceOverdue,
  isInvoiceVoided,
  getInvoiceStatusColor,
  getInvoiceTypeLabel,
  getInvoiceStatusLabel,
  formatCurrency,
} from "./invoice";

// Export instructor student note types
export {
  // Core types
  type NoteInstructor,
  type InstructorStudentNote,
  // Input types
  type CreateNoteInput,
  type UpdateNoteInput,
  // API responses
  type GetStudentNotesResponse,
  type GetStudentNotesCountResponse,
  type GetNoteResponse,
  type CreateNoteResponse,
  type UpdateNoteResponse,
  type DeleteNoteResponse,
  // Query keys
  instructorNoteQueryKeys,
  // Utility functions
  getNoteInstructorName,
  canModifyNote,
} from "./instructor-note";

// Export issue report types
export {
  // Enums & union types
  type IssueCategory,
  type IssuePriority,
  // Device & user context
  type DeviceInfo,
  type UserContext,
  // Core types
  type IssueReport,
  type IssueReportWithScreenshot,
  // Input types
  type CreateIssueReportInput,
  // API responses
  type CreateIssueReportResponse,
  type GetIssueReportResponse,
  type GetIssueReportsResponse,
  // Query keys
  issueReportQueryKeys,
  // Constants
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_TITLE_MAX_LENGTH,
  ISSUE_DESCRIPTION_MAX_LENGTH,
  // Helper functions
  getCategoryInfo,
  getPriorityInfo,
  validateIssueReportInput,
} from "./issue-report";

// Export document signing types
export {
  type Guardian,
  type RequiredSignature,
  type DocumentTemplate,
  type DocumentSigningSession,
  type DocumentToSign,
  type SignDocumentRequest,
  type SignDocumentResponse,
} from "./document-signing";
