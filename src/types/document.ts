/**
 * Document TypeScript types for mobile app
 * Based on backend document system and API responses
 */

// ============================================
// ENUMS & STATUSES
// ============================================

/**
 * Document type enum (matches backend DocumentType)
 */
export type DocumentType =
  | "DATA_PROTECTION"
  | "CONSENT_FORM"
  | "TERMS_AND_CONDITIONS"
  | "TRAINING_CONTRACT"
  | "PROGRESS_CARD"
  | "ATTENDANCE_RECORD"
  | "CERTIFICATE"
  | "EXAM_REGISTRATION"
  | "MEDICAL_CERTIFICATE"
  | "INVOICE"
  | "OTHER";

/**
 * Student document status (matches backend StudentDocumentStatus)
 */
export type StudentDocumentStatus =
  | "DRAFT"
  | "GENERATED"
  | "SIGNED"
  | "COMPLETED"
  | "ARCHIVED"
  | "EXPIRED";

/**
 * Signature type for document signing
 */
export type SignatureType = "student" | "instructor" | "guardian";

// ============================================
// DOCUMENT ENTITIES
// ============================================

/**
 * Document template (simplified for mobile)
 */
export interface DocumentTemplate {
  id: string;
  name: string;
  description?: string;
  document_type: DocumentType;
  signature_required: boolean;
  is_active: boolean;
}

/**
 * Student document from API
 */
export interface StudentDocument {
  id: string;
  student_id: string;
  template_id: string;
  document_name: string;
  document_type: DocumentType;
  document_type_translated: string;
  status: StudentDocumentStatus;
  signature_required: boolean;
  required_signatures_count?: number;
  completed_signatures_count?: number;
  signed_at?: string | null;
  expires_at?: string | null;
  created_at: string;
  updated_at?: string;
  template?: DocumentTemplate;
  pdf_file_id?: string | null;
  signature_file_id?: string | null;
}

/**
 * Available document type for UI
 */
export interface AvailableDocumentType {
  value: DocumentType;
  label: string;
  description: string;
}

// ============================================
// API RESPONSES
// ============================================

/**
 * Get student documents response
 */
export interface GetStudentDocumentsResponse {
  success: boolean;
  message: string;
  data: {
    documents: StudentDocument[];
    availableDocumentTypes: AvailableDocumentType[];
  };
}

/**
 * Document status check response
 */
export interface DocumentStatusCheckResponse {
  success: boolean;
  message: string;
  data: {
    student_id: string;
    total_documents: number;
    signed_documents: number;
    pending_documents: number;
    documents_requiring_signature: StudentDocument[];
    can_book_appointments: boolean;
    missing_required_documents: string[];
  };
}

/**
 * Document download URL response
 */
export interface DocumentDownloadResponse {
  success: boolean;
  message: string;
  data: {
    download_url: string;
  };
}

/**
 * Sign document response
 */
export interface SignDocumentResponse {
  success: boolean;
  message: string;
  data: {
    document: StudentDocument;
  };
}

// ============================================
// QUERY PARAMS
// ============================================

/**
 * Query params for getting student documents
 */
export interface GetStudentDocumentsParams {
  status?: StudentDocumentStatus;
  document_type?: DocumentType;
  page?: number;
  limit?: number;
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for document data
 */
export const documentQueryKeys = {
  all: ["documents"] as const,
  studentDocuments: (studentId: string) =>
    [...documentQueryKeys.all, "student", studentId] as const,
  studentDocumentsWithParams: (studentId: string, params?: GetStudentDocumentsParams) =>
    [...documentQueryKeys.studentDocuments(studentId), params] as const,
  documentStatus: (studentId: string) => [...documentQueryKeys.all, "status", studentId] as const,
  download: (documentId: string) => [...documentQueryKeys.all, "download", documentId] as const,
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Check if document is signed
 */
export const isDocumentSigned = (document: StudentDocument): boolean => {
  return document.status === "SIGNED" || document.status === "COMPLETED";
};

/**
 * Check if document requires action (signature)
 * Uses required_signatures_count when available (accounts for templates
 * where only drivingSchool placeholders exist and no user signature is needed)
 */
export const documentRequiresAction = (document: StudentDocument): boolean => {
  if (
    document.status === "SIGNED" ||
    document.status === "COMPLETED" ||
    document.status === "ARCHIVED"
  ) {
    return false;
  }

  const requiredCount = document.required_signatures_count ?? (document.signature_required ? 1 : 0);
  const completedCount = document.completed_signatures_count ?? 0;

  return requiredCount > 0 && completedCount < requiredCount;
};

/**
 * Get document status color
 */
export const getDocumentStatusColor = (status: StudentDocumentStatus): string => {
  const statusColors: Record<StudentDocumentStatus, string> = {
    DRAFT: "#FF9500", // warning/orange
    GENERATED: "#3498DB", // info/blue
    SIGNED: "#2ECC71", // success/green
    COMPLETED: "#2ECC71", // success/green
    ARCHIVED: "#95A5A6", // gray
    EXPIRED: "#E74C3C", // error/red
  };
  return statusColors[status] || "#757575";
};

/**
 * Get document type icon name (lucide icon)
 */
export const getDocumentTypeIcon = (type: DocumentType): string => {
  const typeIcons: Record<DocumentType, string> = {
    DATA_PROTECTION: "Shield",
    CONSENT_FORM: "FileCheck",
    TERMS_AND_CONDITIONS: "Scale",
    TRAINING_CONTRACT: "FileSignature",
    PROGRESS_CARD: "ClipboardList",
    ATTENDANCE_RECORD: "Calendar",
    CERTIFICATE: "Award",
    EXAM_REGISTRATION: "FileText",
    MEDICAL_CERTIFICATE: "Stethoscope",
    INVOICE: "Receipt",
    OTHER: "File",
  };
  return typeIcons[type] || "File";
};
