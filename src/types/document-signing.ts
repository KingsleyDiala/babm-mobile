/**
 * Document Signing Types
 * Types for admin document signing feature
 */

export interface Guardian {
  id: string;
  first_name: string;
  last_name: string;
  relationship: string;
}

export interface RequiredSignature {
  type: "STUDENT" | "GUARDIAN";
  signed: boolean;
  signed_at?: string;
  signed_by?: string;
  signature_data?: string;
  guardian_id?: string;
}

export interface DocumentTemplate {
  id: string;
  name: string;
  document_type: string;
}

export interface DocumentSigningSession {
  session: {
    id: string;
    student: {
      id: string;
      first_name: string;
      last_name: string;
      email: string;
      branch_id?: string;
    };
    branch: {
      id: string;
      name: string;
    };
    expires_at: string;
    status: string;
  };
  /** Whether the student is under 18 years old */
  is_minor: boolean;
  /** List of guardians linked to the student (only populated if is_minor is true) */
  guardians: Guardian[];
  documents: DocumentToSign[];
}

export interface DocumentToSign {
  id: string;
  document_name: string;
  document_type: string;
  status: string;
  generated_at: string;
  signed_at: string | null;
  student_signed_at: string | null;
  signature_required: boolean;
  /** Number of signatures required based on template placeholders (0 = no signatures needed) */
  required_signatures_count: number;
  /** Number of signatures already completed */
  completed_signatures_count: number;
  template: DocumentTemplate | null;
  download_url: string | null;
  has_pdf: boolean;
}

export interface SignDocumentRequest {
  student_id: string;
  document_id: string;
  signature: string;
  signature_type: "STUDENT" | "GUARDIAN";
  signer_name: string;
  guardian_id?: string;
}

export interface SignDocumentResponse {
  success: boolean;
  message: string;
  document: DocumentToSign;
}
