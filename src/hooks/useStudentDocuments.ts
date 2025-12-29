/**
 * useStudentDocuments Hook
 * Fetches and manages student documents
 */

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { documentApi } from "@/api/document.api";
import { useAuth } from "./useAuth";
import {
  documentQueryKeys,
  type StudentDocument,
  type GetStudentDocumentsParams,
  type StudentDocumentStatus,
  isDocumentSigned,
  documentRequiresAction,
} from "@/types/document";

interface UseStudentDocumentsOptions {
  /** Filter by document status */
  status?: StudentDocumentStatus;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseStudentDocumentsResult {
  /** All documents */
  documents: StudentDocument[];
  /** Documents requiring signature */
  documentsRequiringAction: StudentDocument[];
  /** Signed/completed documents */
  signedDocuments: StudentDocument[];
  /** Total documents count */
  totalCount: number;
  /** Count of documents needing action */
  pendingCount: number;
  /** Count of signed documents */
  signedCount: number;
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Get document download URL (signed S3 URL) */
  getDocumentUrl: (documentId: string) => Promise<string>;
  /** Whether getting document URL is in progress */
  isGettingUrl: boolean;
  /** Error getting document URL */
  urlError: string | null;
}

/**
 * Hook to fetch and manage student documents
 * Uses useAuth to get student ID automatically
 */
export function useStudentDocuments(
  options: UseStudentDocumentsOptions = {}
): UseStudentDocumentsResult {
  const { user } = useAuth();
  const [isGettingUrl, setIsGettingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const studentId = user?.entityId || "";
  const { status, enabled = true } = options;

  // Build query params
  const params: GetStudentDocumentsParams = useMemo(
    () => ({
      status,
      limit: 100, // Get all documents
    }),
    [status]
  );

  // Fetch documents
  const query = useQuery({
    queryKey: documentQueryKeys.studentDocumentsWithParams(studentId, params),
    queryFn: () => documentApi.getStudentDocuments(studentId, params),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Memoized document lists
  const documents = useMemo(() => query.data?.documents || [], [query.data?.documents]);

  // Documents that need signature
  const documentsRequiringAction = useMemo(
    () => documents.filter((doc) => documentRequiresAction(doc)),
    [documents]
  );

  // Signed/completed documents
  const signedDocuments = useMemo(
    () => documents.filter((doc) => isDocumentSigned(doc)),
    [documents]
  );

  // Get document download URL
  const getDocumentUrl = useCallback(async (documentId: string): Promise<string> => {
    setIsGettingUrl(true);
    setUrlError(null);

    try {
      const { url } = await documentApi.getDocumentDownloadUrl(documentId);
      return url;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to get document URL";
      setUrlError(message);
      throw error;
    } finally {
      setIsGettingUrl(false);
    }
  }, []);

  return {
    documents,
    documentsRequiringAction,
    signedDocuments,
    totalCount: documents.length,
    pendingCount: documentsRequiringAction.length,
    signedCount: signedDocuments.length,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
    getDocumentUrl,
    isGettingUrl,
    urlError,
  };
}

/**
 * Hook to fetch student document status
 * Shows overview of missing/required documents
 */
export function useStudentDocumentStatus(enabled = true) {
  const { user } = useAuth();
  const studentId = user?.entityId || "";

  const query = useQuery({
    queryKey: documentQueryKeys.documentStatus(studentId),
    queryFn: () => documentApi.getStudentDocumentStatus(studentId),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  return {
    status: query.data,
    canBookAppointments: query.data?.can_book_appointments ?? true,
    pendingDocuments: query.data?.documents_requiring_signature || [],
    missingDocuments: query.data?.missing_required_documents || [],
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}

export default useStudentDocuments;
