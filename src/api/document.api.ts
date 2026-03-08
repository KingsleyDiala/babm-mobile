/**
 * Document API
 * Handles all document-related API calls for students
 */

import { apiClient } from "./client";
import type {
  GetStudentDocumentsResponse,
  GetStudentDocumentsParams,
  DocumentStatusCheckResponse,
  DocumentDownloadResponse,
  SignDocumentResponse,
  SignatureType,
} from "@/types/document";

/**
 * Get student's documents
 * @param studentId - Student ID
 * @param params - Optional query parameters
 * @returns Documents list with available document types
 */
export const getStudentDocuments = async (
  studentId: string,
  params?: GetStudentDocumentsParams
): Promise<GetStudentDocumentsResponse["data"]> => {
  const response = await apiClient.get<GetStudentDocumentsResponse>(
    `/fahrschule/students/${studentId}/documents`,
    { params }
  );
  return response.data.data;
};

/**
 * Get student's document status
 * Shows which documents are missing or require signature
 * @param studentId - Student ID
 * @returns Document status overview
 */
export const getStudentDocumentStatus = async (
  studentId: string
): Promise<DocumentStatusCheckResponse["data"]> => {
  const response = await apiClient.get<DocumentStatusCheckResponse>(
    `/fahrschule/students/${studentId}/documents/status`
  );
  return response.data.data;
};

/**
 * Get download URL for a document
 * Returns a signed S3 URL for the PDF
 * @param documentId - Document ID
 * @returns Download URL with expiry
 */
export const getDocumentDownloadUrl = async (documentId: string): Promise<{ url: string }> => {
  const response = await apiClient.get<DocumentDownloadResponse>(
    `/documents/${documentId}/download`
  );
  // Backend returns download_url, normalize to url for consistency
  return { url: response.data.data.download_url };
};

/**
 * Sign a document with a signature image
 * @param studentId - Student ID
 * @param documentId - Document ID to sign
 * @param signatureBase64 - Base64 encoded signature image (PNG)
 * @param signatureType - Type of signature (student, instructor, guardian)
 * @returns Updated document
 */
export const signDocument = async (
  studentId: string,
  documentId: string,
  signatureBase64: string,
  signatureType: SignatureType = "student"
): Promise<SignDocumentResponse["data"]> => {
  // Send signature as base64 string in JSON body
  // React Native doesn't support Blob from ArrayBuffer
  const response = await apiClient.post<SignDocumentResponse>(
    `/fahrschule/students/${studentId}/documents/${documentId}/sign`,
    {
      signature: signatureBase64,
      signatureType,
      confirmedIdentity: true,
    }
  );
  return response.data.data;
};

/**
 * Document API endpoints object
 */
export const documentApi = {
  /**
   * Get student's documents
   */
  getStudentDocuments,

  /**
   * Get student's document status
   */
  getStudentDocumentStatus,

  /**
   * Get download URL for a document
   */
  getDocumentDownloadUrl,

  /**
   * Sign a document
   */
  signDocument,
};

export default documentApi;
