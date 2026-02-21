/**
 * Compliance Document TypeScript types for mobile app
 *
 * Student-uploaded documents required for German driving license applications.
 * These include eye tests, first aid certificates, medical exams, and biometric photos.
 *
 * @module types/compliance-document
 * @see {@link https://www.gesetze-im-internet.de/fev_2010/ German Driving License Regulation (FeV)}
 */

// ============================================
// ENUMS & UNION TYPES
// ============================================

/**
 * Types of compliance documents required for driving license applications.
 * Matches backend `ComplianceDocumentType` enum.
 *
 * @example
 * ```typescript
 * const docType: ComplianceDocumentType = "FIRST_AID";
 * ```
 */
export type ComplianceDocumentType =
  | "FIRST_AID"
  | "EYE_TEST_GROUP1"
  | "EYE_TEST_GROUP2"
  | "MEDICAL_EXAM"
  | "BIOMETRIC_PHOTO";

/**
 * Lifecycle status of a compliance document.
 * Matches backend `ComplianceDocumentStatus` enum.
 *
 * Status flow:
 * PENDING_SUBMISSION -> PENDING_VERIFICATION -> VERIFIED
 *                   \-> REJECTED (can resubmit)
 *                   \-> EXPIRED (time-based)
 *
 * @example
 * ```typescript
 * const status: ComplianceDocumentStatus = "VERIFIED";
 * ```
 */
export type ComplianceDocumentStatus =
  | "PENDING_SUBMISSION"
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "REJECTED"
  | "EXPIRED";

/**
 * German driving license classes that may require compliance documents.
 */
export type LicenseClass = "AM" | "A1" | "A2" | "A" | "B" | "C1" | "C" | "CE" | "D1" | "D";

// ============================================
// BASE & SHARED TYPES
// ============================================

/**
 * Attached file information for compliance documents.
 * Used for uploaded scans, photos, or certificates.
 */
export interface ComplianceDocumentFile {
  /** Unique file identifier */
  id: string;
  /** Signed URL for file access (may expire) */
  url?: string;
  /** Original filename */
  filename?: string;
  /** MIME type (e.g., "image/jpeg", "application/pdf") */
  mime_type?: string;
}

/**
 * Verification metadata for approved/rejected documents.
 * Added when an admin reviews a submitted document.
 */
export interface VerificationInfo {
  /** Timestamp when document was verified/rejected */
  verified_at?: string | null;
  /** ID of the admin who performed verification */
  verified_by?: string | null;
  /** Reason for rejection (only set when status is REJECTED) */
  rejection_reason?: string | null;
}

/**
 * Audit timestamps for entity tracking.
 * Standard timestamps applied to all database entities.
 */
export interface AuditTimestamps {
  /** ISO timestamp when record was created */
  created_at: string;
  /** ISO timestamp when record was last updated */
  updated_at?: string;
}

// ============================================
// DOCUMENT ENTITIES
// ============================================

/**
 * Compliance document entity returned from the API.
 * Represents a student-uploaded document for license application requirements.
 *
 * @example
 * ```typescript
 * const doc: ComplianceDocument = await getComplianceDocument(id);
 * if (isDocumentVerified(doc)) {
 *   console.log("Document approved!");
 * }
 * ```
 */
export interface ComplianceDocument extends VerificationInfo, AuditTimestamps {
  /** Unique document identifier */
  id: string;
  /** Student who owns this document */
  student_id: string;
  /** Type of compliance document */
  document_type: ComplianceDocumentType;
  /** Localized document type label (e.g., "Erste-Hilfe-Kurs") */
  document_type_translated?: string;
  /** Current document status */
  status: ComplianceDocumentStatus;
  /** Localized status label */
  status_translated?: string;
  /** Associated file ID (null if no file uploaded) */
  file_id?: string | null;
  /** Date when certificate/document was issued (ISO date) */
  issue_date: string;
  /** Expiration date if applicable (ISO date, null for lifetime validity) */
  expiry_date?: string | null;
  /** Name of issuing authority or organization */
  issuer_name?: string | null;
  /** Certificate or document reference number */
  certificate_number?: string | null;
  /** Additional notes or comments */
  notes?: string | null;
  /** Attached file details */
  file?: ComplianceDocumentFile | null;
}

/**
 * Metadata and UI configuration for a compliance document type.
 * Used to render document type cards and determine requirements.
 *
 * @example
 * ```typescript
 * const typeInfo = getComplianceDocumentTypeInfo("FIRST_AID");
 * console.log(typeInfo?.label); // "Erste-Hilfe-Kurs"
 * ```
 */
export interface ComplianceDocumentTypeInfo {
  /** Document type identifier */
  type: ComplianceDocumentType;
  /** German display label */
  label: string;
  /** English description for accessibility/fallback */
  description: string;
  /** Validity period in years (null = lifetime validity) */
  validityYears: number | null;
  /** License classes that require this document */
  requiredForClasses: LicenseClass[];
  /** Lucide icon name for UI rendering */
  icon: string;
}

// ============================================
// API REQUEST TYPES
// ============================================

/**
 * Base fields for creating or updating compliance documents.
 * Shared between create and update operations.
 */
interface ComplianceDocumentBaseInput {
  /** ID of uploaded file attachment */
  file_id?: string;
  /** Issuing authority name */
  issuer_name?: string;
  /** Document/certificate reference number */
  certificate_number?: string;
  /** Additional notes */
  notes?: string;
}

/**
 * Request payload for creating a new compliance document.
 *
 * @example
 * ```typescript
 * const request: CreateComplianceDocumentRequest = {
 *   document_type: "FIRST_AID",
 *   issue_date: "2024-01-15",
 *   issuer_name: "Deutsches Rotes Kreuz",
 * };
 * ```
 */
export interface CreateComplianceDocumentRequest extends ComplianceDocumentBaseInput {
  /** Type of document being submitted */
  document_type: ComplianceDocumentType;
  /** Date when document was issued (ISO date string) */
  issue_date: string;
  /** Expiration date if known (null for lifetime validity) */
  expiry_date?: string | null;
}

/**
 * Request payload for updating an existing compliance document.
 * All fields are optional - only provided fields will be updated.
 *
 * @example
 * ```typescript
 * const update: UpdateComplianceDocumentRequest = {
 *   file_id: "new-file-id",
 *   notes: "Updated scan with higher resolution",
 * };
 * ```
 */
export interface UpdateComplianceDocumentRequest extends ComplianceDocumentBaseInput {
  /** Updated issue date */
  issue_date?: string;
  /** Updated expiration date */
  expiry_date?: string | null;
}

// ============================================
// API RESPONSE TYPES
// ============================================

/**
 * Standard API response wrapper with success indicator and message.
 * Used as base for all compliance document API responses.
 */
interface BaseApiResponse {
  /** Whether the request was successful */
  success: boolean;
  /** Localized message describing the result */
  message: string;
}

/**
 * Response for fetching multiple compliance documents.
 */
export interface GetComplianceDocumentsResponse extends BaseApiResponse {
  /** Array of compliance documents */
  data: ComplianceDocument[];
}

/**
 * Response for creating or updating a single compliance document.
 */
export interface ComplianceDocumentResponse extends BaseApiResponse {
  /** The created or updated document */
  data: ComplianceDocument;
}

/**
 * Response for deleting a compliance document.
 */
export interface DeleteComplianceDocumentResponse extends BaseApiResponse {
  /** No data returned on successful deletion */
  data?: undefined;
}

// ============================================
// REACT QUERY KEYS
// ============================================

/**
 * TanStack Query key factory for compliance document queries.
 * Provides consistent, type-safe query key generation.
 *
 * @example
 * ```typescript
 * // Invalidate all compliance document queries
 * queryClient.invalidateQueries({ queryKey: complianceDocumentQueryKeys.all });
 *
 * // Fetch documents for a specific student
 * useQuery({
 *   queryKey: complianceDocumentQueryKeys.studentDocuments(studentId),
 *   queryFn: () => getStudentComplianceDocuments(studentId),
 * });
 * ```
 */
export const complianceDocumentQueryKeys = {
  /** Base key for all compliance document queries */
  all: ["compliance-documents"] as const,

  /** Key for a specific student's documents */
  studentDocuments: (studentId: string) =>
    [...complianceDocumentQueryKeys.all, "student", studentId] as const,

  /** Key for a single document by ID */
  document: (documentId: string) =>
    [...complianceDocumentQueryKeys.all, "document", documentId] as const,

  /** Key for document count (used for badges) */
  count: () => [...complianceDocumentQueryKeys.all, "count"] as const,

  /** Key for pending documents requiring action */
  pending: () => [...complianceDocumentQueryKeys.all, "pending"] as const,
} as const;

/** Type for compliance document query keys */
export type ComplianceDocumentQueryKey =
  | typeof complianceDocumentQueryKeys.all
  | ReturnType<typeof complianceDocumentQueryKeys.studentDocuments>
  | ReturnType<typeof complianceDocumentQueryKeys.document>
  | ReturnType<typeof complianceDocumentQueryKeys.count>
  | ReturnType<typeof complianceDocumentQueryKeys.pending>;

// ============================================
// CONSTANTS & CONFIGURATION
// ============================================

/**
 * Metadata for all compliance document types.
 * Validity periods based on German driving license regulations (FeV).
 *
 * @remarks
 * - Group 1 eye test: Standard vision test for AM, A, A1, A2, B classes
 * - Group 2 eye test: Extended vision test for professional drivers (C, D classes)
 * - Medical exam: Required for professional driver licenses
 *
 * @see {@link https://www.gesetze-im-internet.de/fev_2010/__12.html FeV Section 12}
 */
export const COMPLIANCE_DOCUMENT_TYPES: readonly ComplianceDocumentTypeInfo[] = [
  {
    type: "FIRST_AID",
    label: "Erste-Hilfe-Kurs",
    description: "First aid course certificate",
    validityYears: null, // Lifetime validity per FeV
    requiredForClasses: ["B", "A", "A1", "A2", "AM", "C", "C1", "CE", "D", "D1"],
    icon: "Heart",
  },
  {
    type: "EYE_TEST_GROUP1",
    label: "Sehtest",
    description: "Eye test for Class B, A licenses",
    validityYears: 2,
    requiredForClasses: ["B", "A", "A1", "A2", "AM"],
    icon: "Eye",
  },
  {
    type: "EYE_TEST_GROUP2",
    label: "Sehtest (Erweitert)",
    description: "Extended eye test for Class C, D licenses",
    validityYears: 5,
    requiredForClasses: ["C", "C1", "CE", "D", "D1"],
    icon: "Eye",
  },
  {
    type: "MEDICAL_EXAM",
    label: "Ärztliche Untersuchung",
    description: "Medical examination for Class C, D licenses",
    validityYears: 5,
    requiredForClasses: ["C", "C1", "CE", "D", "D1"],
    icon: "Stethoscope",
  },
  {
    type: "BIOMETRIC_PHOTO",
    label: "Biometrisches Passfoto",
    description: "Biometric passport photo",
    validityYears: null, // No expiry
    requiredForClasses: ["B", "A", "A1", "A2", "AM", "C", "C1", "CE", "D", "D1"],
    icon: "Camera",
  },
] as const;

/**
 * Default threshold for "expiring soon" warnings (in days).
 */
export const DEFAULT_EXPIRY_WARNING_DAYS = 30;

/**
 * Status configuration for UI rendering.
 * Maps each status to its display properties.
 */
export const STATUS_CONFIG: Record<ComplianceDocumentStatus, { color: string; icon: string }> = {
  PENDING_SUBMISSION: { color: "#FF9500", icon: "Upload" },
  PENDING_VERIFICATION: { color: "#3498DB", icon: "Clock" },
  VERIFIED: { color: "#2ECC71", icon: "CheckCircle" },
  REJECTED: { color: "#E74C3C", icon: "XCircle" },
  EXPIRED: { color: "#E74C3C", icon: "AlertTriangle" },
} as const;

/** Fallback color for unknown statuses */
const FALLBACK_COLOR = "#757575";

/** Fallback icon for unknown statuses */
const FALLBACK_ICON = "File";

// ============================================
// TYPE GUARDS
// ============================================

/**
 * Type guard to check if a document has been verified.
 *
 * @param document - The compliance document to check
 * @returns True if document status is VERIFIED
 *
 * @example
 * ```typescript
 * if (isDocumentVerified(doc)) {
 *   showSuccessBadge();
 * }
 * ```
 */
export function isDocumentVerified(document: ComplianceDocument): boolean {
  return document.status === "VERIFIED";
}

/**
 * Type guard to check if a document is awaiting upload.
 *
 * @param document - The compliance document to check
 * @returns True if document status is PENDING_SUBMISSION
 */
export function isAwaitingUpload(document: ComplianceDocument): boolean {
  return document.status === "PENDING_SUBMISSION";
}

/**
 * Type guard to check if a document is pending admin verification.
 *
 * @param document - The compliance document to check
 * @returns True if document status is PENDING_VERIFICATION
 */
export function isPendingVerification(document: ComplianceDocument): boolean {
  return document.status === "PENDING_VERIFICATION";
}

/**
 * Type guard to check if a document was rejected.
 *
 * @param document - The compliance document to check
 * @returns True if document status is REJECTED
 */
export function isDocumentRejected(document: ComplianceDocument): boolean {
  return document.status === "REJECTED";
}

/**
 * Type guard to check if a document is expired.
 * Checks both explicit EXPIRED status and expiry_date.
 *
 * @param document - The compliance document to check
 * @returns True if document is expired
 */
export function isDocumentExpired(document: ComplianceDocument): boolean {
  if (document.status === "EXPIRED") {
    return true;
  }

  if (document.expiry_date) {
    return new Date(document.expiry_date) < new Date();
  }

  return false;
}

/**
 * Check if a document requires action from the student.
 * Documents need action when pending submission or rejected.
 *
 * @param document - The compliance document to check
 * @returns True if student action is required
 */
export function requiresStudentAction(document: ComplianceDocument): boolean {
  return document.status === "PENDING_SUBMISSION" || document.status === "REJECTED";
}

// ============================================
// EXPIRY UTILITIES
// ============================================

/**
 * Check if a document is expiring soon.
 *
 * @param document - The compliance document to check
 * @param daysThreshold - Number of days to consider "soon" (default: 30)
 * @returns True if document expires within the threshold
 *
 * @example
 * ```typescript
 * if (isExpiringSoon(doc, 60)) {
 *   showExpiryWarning("Document expires within 2 months");
 * }
 * ```
 */
export function isExpiringSoon(
  document: ComplianceDocument,
  daysThreshold: number = DEFAULT_EXPIRY_WARNING_DAYS
): boolean {
  if (!document.expiry_date) {
    return false;
  }

  const expiryDate = new Date(document.expiry_date);
  const now = new Date();
  const warningDate = new Date(now);
  warningDate.setDate(warningDate.getDate() + daysThreshold);

  return expiryDate <= warningDate && expiryDate > now;
}

/**
 * Calculate the number of days until a document expires.
 *
 * @param document - The compliance document to check
 * @returns Number of days until expiry (negative if expired), or null if no expiry date
 *
 * @example
 * ```typescript
 * const days = getDaysUntilExpiry(doc);
 * if (days !== null && days < 0) {
 *   console.log(`Expired ${Math.abs(days)} days ago`);
 * }
 * ```
 */
export function getDaysUntilExpiry(document: ComplianceDocument): number | null {
  if (!document.expiry_date) {
    return null;
  }

  const now = new Date();
  const expiryDate = new Date(document.expiry_date);
  const diffTime = expiryDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays;
}

/**
 * Calculate the expiry date based on issue date and document type validity.
 *
 * @param issueDate - Date when the document was issued
 * @param documentType - Type of compliance document
 * @returns Calculated expiry date, or null for lifetime validity
 *
 * @example
 * ```typescript
 * const expiryDate = calculateExpiryDate(new Date("2024-01-15"), "EYE_TEST_GROUP1");
 * // Returns Date for 2026-01-15 (2 years validity)
 * ```
 */
export function calculateExpiryDate(
  issueDate: Date,
  documentType: ComplianceDocumentType
): Date | null {
  const typeInfo = getComplianceDocumentTypeInfo(documentType);

  if (!typeInfo || typeInfo.validityYears === null) {
    return null; // Lifetime validity
  }

  const expiryDate = new Date(issueDate);
  expiryDate.setFullYear(expiryDate.getFullYear() + typeInfo.validityYears);
  return expiryDate;
}

// ============================================
// LOOKUP UTILITIES
// ============================================

/**
 * Get metadata information for a compliance document type.
 *
 * @param type - The document type to look up
 * @returns Type metadata or undefined if not found
 *
 * @example
 * ```typescript
 * const info = getComplianceDocumentTypeInfo("FIRST_AID");
 * console.log(info?.label); // "Erste-Hilfe-Kurs"
 * console.log(info?.validityYears); // null (lifetime)
 * ```
 */
export function getComplianceDocumentTypeInfo(
  type: ComplianceDocumentType
): ComplianceDocumentTypeInfo | undefined {
  return COMPLIANCE_DOCUMENT_TYPES.find((t) => t.type === type);
}

/**
 * Get the UI color for a compliance document status.
 *
 * @param status - The status to get color for
 * @returns Hex color string
 *
 * @example
 * ```typescript
 * const color = getStatusColor("VERIFIED");
 * // Returns "#2ECC71" (success green)
 * ```
 */
export function getStatusColor(status: ComplianceDocumentStatus): string {
  return STATUS_CONFIG[status]?.color ?? FALLBACK_COLOR;
}

/**
 * Get the Lucide icon name for a compliance document status.
 *
 * @param status - The status to get icon for
 * @returns Icon name string
 *
 * @example
 * ```typescript
 * const iconName = getStatusIcon("PENDING_VERIFICATION");
 * // Returns "Clock"
 * ```
 */
export function getStatusIcon(status: ComplianceDocumentStatus): string {
  return STATUS_CONFIG[status]?.icon ?? FALLBACK_ICON;
}

/**
 * Get document types required for a specific license class.
 *
 * @param licenseClass - The license class to check
 * @returns Array of required document type metadata
 *
 * @example
 * ```typescript
 * const required = getRequiredDocumentTypes("C");
 * // Returns types: FIRST_AID, EYE_TEST_GROUP2, MEDICAL_EXAM, BIOMETRIC_PHOTO
 * ```
 */
export function getRequiredDocumentTypes(licenseClass: LicenseClass): ComplianceDocumentTypeInfo[] {
  return COMPLIANCE_DOCUMENT_TYPES.filter((docType) =>
    docType.requiredForClasses.includes(licenseClass)
  );
}

// ============================================
// DEPRECATED EXPORTS (for backward compatibility)
// ============================================

/**
 * @deprecated Use `isAwaitingUpload` instead
 */
export const documentNeedsUpload = isAwaitingUpload;

/**
 * @deprecated Use `getStatusColor` instead
 */
export const getComplianceStatusColor = getStatusColor;

/**
 * @deprecated Use `getStatusIcon` instead
 */
export const getComplianceStatusIcon = getStatusIcon;
