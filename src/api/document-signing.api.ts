/**
 * Document Signing API
 * API endpoints for admin document signing
 */

import { apiClient } from "./client";
import type { DocumentSigningSession, SignDocumentRequest, SignDocumentResponse } from "@/types";

/**
 * Get document signing session by token
 */
export async function getDocumentSignSession(token: string): Promise<DocumentSigningSession> {
  const response = await apiClient.get<{ data: DocumentSigningSession }>(
    `/document-sign-sessions/${token}`
  );
  return response.data.data;
}

/**
 * Sign a document
 * Uses extended timeout (60s) for large signature uploads
 */
export async function signDocument(
  token: string,
  data: SignDocumentRequest
): Promise<SignDocumentResponse> {
  const response = await apiClient.post<{ data: SignDocumentResponse }>(
    `/document-sign-sessions/${token}/sign`,
    data,
    {
      // Extended timeout for large signature uploads (60 seconds)
      timeout: 60000,
    }
  );
  return response.data.data;
}
