/**
 * useInstructorStudentDocuments Hook
 * Fetches and manages student documents for instructor view
 * Unlike useStudentDocuments, this accepts a studentId parameter
 * to view documents of any student, not just the logged-in user
 */

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { documentApi } from "@/api/document.api";
import { complianceDocumentApi } from "@/api/compliance-document.api";
import {
  documentQueryKeys,
  type StudentDocument,
  type GetStudentDocumentsParams,
} from "@/types/document";
import {
  complianceDocumentQueryKeys,
  type ComplianceDocument,
  type ComplianceDocumentType,
  isDocumentVerified,
  isPendingVerification,
  isDocumentRejected,
  isDocumentExpired,
  isExpiringSoon,
} from "@/types/compliance-document";

interface UseInstructorStudentDocumentsOptions {
  /** Whether to enable the queries */
  enabled?: boolean;
}

interface UseInstructorStudentDocumentsResult {
  // Student Documents (contracts, training records)
  studentDocuments: StudentDocument[];
  studentDocumentsLoading: boolean;
  studentDocumentsError: Error | null;

  // Compliance Documents (first aid, eye test, etc.)
  complianceDocuments: ComplianceDocument[];
  complianceDocumentsLoading: boolean;
  complianceDocumentsError: Error | null;

  // Combined loading state
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;

  // Refetch functions
  refetchStudentDocuments: () => void;
  refetchComplianceDocuments: () => void;
  refetchAll: () => void;

  // Get document download URL (for student documents)
  getStudentDocumentUrl: (documentId: string) => Promise<string>;

  // Get file URL (for compliance documents)
  getComplianceDocumentUrl: (fileId: string) => Promise<string>;

  // URL loading state
  isGettingUrl: boolean;
  urlError: string | null;

  // Compliance document helpers
  getComplianceDocByType: (type: ComplianceDocumentType) => ComplianceDocument | null;
  hasComplianceDocType: (type: ComplianceDocumentType) => boolean;

  // Compliance document counts
  verifiedComplianceCount: number;
  pendingComplianceCount: number;
  rejectedComplianceCount: number;
  expiringComplianceCount: number;
}

/**
 * Hook to fetch and manage student documents from instructor perspective
 * @param studentId - The ID of the student whose documents to fetch
 * @param options - Query options
 */
export function useInstructorStudentDocuments(
  studentId: string,
  options: UseInstructorStudentDocumentsOptions = {}
): UseInstructorStudentDocumentsResult {
  const { enabled = true } = options;
  const [isGettingUrl, setIsGettingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  // Query params for student documents
  const studentDocsParams: GetStudentDocumentsParams = useMemo(
    () => ({
      limit: 100,
    }),
    []
  );

  // Fetch student documents (contracts, training records)
  const studentDocsQuery = useQuery({
    queryKey: documentQueryKeys.studentDocumentsWithParams(studentId, studentDocsParams),
    queryFn: () => documentApi.getStudentDocuments(studentId, studentDocsParams),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Fetch compliance documents (first aid, eye test, etc.)
  const complianceDocsQuery = useQuery({
    queryKey: complianceDocumentQueryKeys.studentDocuments(studentId),
    queryFn: () => complianceDocumentApi.getStudentComplianceDocuments(studentId),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Memoized document lists
  const studentDocuments = useMemo(
    () => studentDocsQuery.data?.documents || [],
    [studentDocsQuery.data?.documents]
  );

  const complianceDocuments = useMemo(
    () => complianceDocsQuery.data || [],
    [complianceDocsQuery.data]
  );

  // Get compliance document by type
  const getComplianceDocByType = useCallback(
    (type: ComplianceDocumentType): ComplianceDocument | null => {
      return complianceDocuments.find((doc) => doc.document_type === type) || null;
    },
    [complianceDocuments]
  );

  // Check if compliance document type exists
  const hasComplianceDocType = useCallback(
    (type: ComplianceDocumentType): boolean => {
      return complianceDocuments.some((doc) => doc.document_type === type);
    },
    [complianceDocuments]
  );

  // Compliance document counts
  const verifiedComplianceCount = useMemo(
    () => complianceDocuments.filter((doc) => isDocumentVerified(doc)).length,
    [complianceDocuments]
  );

  const pendingComplianceCount = useMemo(
    () => complianceDocuments.filter((doc) => isPendingVerification(doc)).length,
    [complianceDocuments]
  );

  const rejectedComplianceCount = useMemo(
    () => complianceDocuments.filter((doc) => isDocumentRejected(doc)).length,
    [complianceDocuments]
  );

  const expiringComplianceCount = useMemo(
    () => complianceDocuments.filter((doc) => isDocumentExpired(doc) || isExpiringSoon(doc)).length,
    [complianceDocuments]
  );

  // Get student document download URL
  const getStudentDocumentUrl = useCallback(async (documentId: string): Promise<string> => {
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

  // Get compliance document file URL
  const getComplianceDocumentUrl = useCallback(async (fileId: string): Promise<string> => {
    setIsGettingUrl(true);
    setUrlError(null);

    try {
      const { url } = await complianceDocumentApi.getComplianceDocumentFileUrl(fileId);
      return url;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to get file URL";
      setUrlError(message);
      throw error;
    } finally {
      setIsGettingUrl(false);
    }
  }, []);

  // Refetch functions
  const refetchAll = useCallback(() => {
    studentDocsQuery.refetch();
    complianceDocsQuery.refetch();
  }, [studentDocsQuery, complianceDocsQuery]);

  return {
    // Student documents
    studentDocuments,
    studentDocumentsLoading: studentDocsQuery.isLoading,
    studentDocumentsError: studentDocsQuery.error as Error | null,

    // Compliance documents
    complianceDocuments,
    complianceDocumentsLoading: complianceDocsQuery.isLoading,
    complianceDocumentsError: complianceDocsQuery.error as Error | null,

    // Combined state
    isLoading: studentDocsQuery.isLoading || complianceDocsQuery.isLoading,
    isFetching: studentDocsQuery.isFetching || complianceDocsQuery.isFetching,
    error: (studentDocsQuery.error || complianceDocsQuery.error) as Error | null,

    // Refetch
    refetchStudentDocuments: studentDocsQuery.refetch,
    refetchComplianceDocuments: complianceDocsQuery.refetch,
    refetchAll,

    // URL methods
    getStudentDocumentUrl,
    getComplianceDocumentUrl,
    isGettingUrl,
    urlError,

    // Compliance helpers
    getComplianceDocByType,
    hasComplianceDocType,

    // Counts
    verifiedComplianceCount,
    pendingComplianceCount,
    rejectedComplianceCount,
    expiringComplianceCount,
  };
}

export default useInstructorStudentDocuments;
