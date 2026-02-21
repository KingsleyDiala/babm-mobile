/**
 * Compliance Document API
 * Handles all compliance document-related API calls for students
 * (Eye test, first aid, medical exam, biometric photo)
 */

import { apiClient } from "./client";
import type {
  ComplianceDocument,
  GetComplianceDocumentsResponse,
  ComplianceDocumentResponse,
  DeleteComplianceDocumentResponse,
  CreateComplianceDocumentRequest,
  UpdateComplianceDocumentRequest,
} from "@/types/compliance-document";

// ============================================
// TYPES
// ============================================

/** File data from image/document picker */
export interface PickedFile {
  uri: string;
  name: string;
  type: string;
}

/** Response from file upload endpoint */
interface FileUploadResponse {
  success: boolean;
  message: string;
  data: {
    file: {
      id: string;
      url?: string;
      original_name?: string;
    };
  };
}

/** Response from signed URL endpoint */
interface SignedUrlResponse {
  success: boolean;
  data: {
    download_url: string;
    expires_in: number;
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Upload a file to the private bucket
 * Extracted to avoid code duplication between upload and reupload
 */
async function uploadFileToPrivateBucket(file: PickedFile): Promise<string> {
  const formData = new FormData();
  formData.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as unknown as Blob);
  formData.append("private", "true");

  const response = await apiClient.post<FileUploadResponse>("/fahrschule/files/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data.data.file.id;
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Get student's compliance documents
 * @param studentId - Student ID
 * @returns List of compliance documents
 */
export const getStudentComplianceDocuments = async (
  studentId: string
): Promise<ComplianceDocument[]> => {
  const response = await apiClient.get<GetComplianceDocumentsResponse>(
    `/fahrschule/students/${studentId}/compliance-documents`
  );
  return response.data.data;
};

/**
 * Create a new compliance document
 * @param studentId - Student ID
 * @param data - Document data
 * @returns Created document
 */
export const createComplianceDocument = async (
  studentId: string,
  data: CreateComplianceDocumentRequest
): Promise<ComplianceDocument> => {
  const response = await apiClient.post<ComplianceDocumentResponse>(
    `/fahrschule/students/${studentId}/compliance-documents`,
    data
  );
  return response.data.data;
};

/**
 * Update a compliance document
 * @param studentId - Student ID
 * @param documentId - Document ID
 * @param data - Updated data
 * @returns Updated document
 */
export const updateComplianceDocument = async (
  studentId: string,
  documentId: string,
  data: UpdateComplianceDocumentRequest
): Promise<ComplianceDocument> => {
  const response = await apiClient.patch<ComplianceDocumentResponse>(
    `/fahrschule/students/${studentId}/compliance-documents/${documentId}`,
    data
  );
  return response.data.data;
};

/**
 * Delete a compliance document
 * @param studentId - Student ID
 * @param documentId - Document ID
 */
export const deleteComplianceDocument = async (
  studentId: string,
  documentId: string
): Promise<void> => {
  await apiClient.delete<DeleteComplianceDocumentResponse>(
    `/fahrschule/students/${studentId}/compliance-documents/${documentId}`
  );
};

/**
 * Upload a file and create compliance document
 * @param studentId - Student ID
 * @param file - File to upload (from image/document picker)
 * @param documentData - Document metadata (type, dates, etc.)
 * @returns Created document
 */
export const uploadComplianceDocumentFile = async (
  studentId: string,
  file: PickedFile,
  documentData: Omit<CreateComplianceDocumentRequest, "file_id">
): Promise<ComplianceDocument> => {
  const fileId = await uploadFileToPrivateBucket(file);
  return createComplianceDocument(studentId, { ...documentData, file_id: fileId });
};

/**
 * Re-upload a file for a rejected compliance document
 * @param studentId - Student ID
 * @param documentId - Existing document ID
 * @param file - New file to upload
 * @param documentData - Updated document metadata
 * @returns Updated document
 */
export const reuploadComplianceDocument = async (
  studentId: string,
  documentId: string,
  file: PickedFile,
  documentData?: UpdateComplianceDocumentRequest
): Promise<ComplianceDocument> => {
  const fileId = await uploadFileToPrivateBucket(file);
  return updateComplianceDocument(studentId, documentId, { ...documentData, file_id: fileId });
};

/**
 * Get signed download URL for a compliance document file
 * @param fileId - File ID
 * @returns Signed download URL
 */
export const getComplianceDocumentFileUrl = async (
  fileId: string
): Promise<{ url: string; expiresIn: number }> => {
  const response = await apiClient.get<SignedUrlResponse>(`/fahrschule/files/signed-url/${fileId}`);
  return {
    url: response.data.data.download_url,
    expiresIn: response.data.data.expires_in,
  };
};

/**
 * Compliance Document API endpoints object
 */
export const complianceDocumentApi = {
  getStudentComplianceDocuments,
  createComplianceDocument,
  updateComplianceDocument,
  deleteComplianceDocument,
  uploadComplianceDocumentFile,
  reuploadComplianceDocument,
  getComplianceDocumentFileUrl,
};

export default complianceDocumentApi;
