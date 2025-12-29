/**
 * useStudentComplianceDocuments Hook
 * Fetches and manages student compliance documents (eye test, first aid, etc.)
 */

import { useCallback, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { complianceDocumentApi, type PickedFile } from "@/api/compliance-document.api";
import { useAuth } from "./useAuth";
import {
  complianceDocumentQueryKeys,
  type ComplianceDocument,
  type ComplianceDocumentType,
  type CreateComplianceDocumentRequest,
  type UpdateComplianceDocumentRequest,
  COMPLIANCE_DOCUMENT_TYPES,
  isDocumentVerified,
  isPendingVerification,
  isDocumentRejected,
  isDocumentExpired,
  isExpiringSoon,
  requiresStudentAction,
} from "@/types/compliance-document";

interface UseStudentComplianceDocumentsOptions {
  /** Whether to enable the query */
  enabled?: boolean;
}

interface ComplianceDocumentSummary {
  /** Total number of document types needed */
  totalTypes: number;
  /** Number of verified documents */
  verifiedCount: number;
  /** Number pending upload */
  pendingUploadCount: number;
  /** Number pending verification */
  pendingVerificationCount: number;
  /** Number rejected */
  rejectedCount: number;
  /** Number expired or expiring soon */
  expiringCount: number;
  /** Overall completion percentage */
  completionPercentage: number;
}

/** Document data organized by type for easy lookup */
type DocumentsByType = Record<ComplianceDocumentType, ComplianceDocument | null>;

/** Initial empty state for documents by type */
const EMPTY_DOCUMENTS_BY_TYPE: DocumentsByType = {
  FIRST_AID: null,
  EYE_TEST_GROUP1: null,
  EYE_TEST_GROUP2: null,
  MEDICAL_EXAM: null,
  BIOMETRIC_PHOTO: null,
};

interface UseStudentComplianceDocumentsResult {
  // Document data
  documents: ComplianceDocument[];
  documentsByType: DocumentsByType;
  documentsNeedingAction: ComplianceDocument[];
  documentsPendingVerification: ComplianceDocument[];
  verifiedDocuments: ComplianceDocument[];
  rejectedDocuments: ComplianceDocument[];
  expiringDocuments: ComplianceDocument[];
  availableTypes: ComplianceDocumentType[];
  summary: ComplianceDocumentSummary;

  // Query state
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  refetch: () => void;

  // Mutations
  uploadDocument: (
    file: PickedFile,
    data: Omit<CreateComplianceDocumentRequest, "file_id">
  ) => Promise<ComplianceDocument>;
  reuploadDocument: (
    documentId: string,
    file: PickedFile,
    data?: UpdateComplianceDocumentRequest
  ) => Promise<ComplianceDocument>;
  deleteDocument: (documentId: string) => Promise<void>;
  isUploading: boolean;
  isDeleting: boolean;

  // File URL
  getFileUrl: (fileId: string) => Promise<string>;
  isGettingUrl: boolean;

  // Helpers
  hasDocumentType: (type: ComplianceDocumentType) => boolean;
  getDocumentByType: (type: ComplianceDocumentType) => ComplianceDocument | null;
}

/**
 * Hook to fetch and manage student compliance documents
 * Uses useAuth to get student ID automatically
 */
export function useStudentComplianceDocuments(
  options: UseStudentComplianceDocumentsOptions = {}
): UseStudentComplianceDocumentsResult {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isGettingUrl, setIsGettingUrl] = useState(false);

  const studentId = user?.entityId || "";
  const { enabled = true } = options;

  // Fetch documents
  const query = useQuery({
    queryKey: complianceDocumentQueryKeys.studentDocuments(studentId),
    queryFn: () => complianceDocumentApi.getStudentComplianceDocuments(studentId),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Memoized document lists
  const documents = useMemo(() => query.data || [], [query.data]);

  // Documents by type for easy lookup
  const documentsByType = useMemo((): DocumentsByType => {
    return documents.reduce((acc, doc) => ({ ...acc, [doc.document_type]: doc }), {
      ...EMPTY_DOCUMENTS_BY_TYPE,
    });
  }, [documents]);

  // Documents needing action (upload or re-upload)
  const documentsNeedingAction = useMemo(
    () => documents.filter((doc) => requiresStudentAction(doc)),
    [documents]
  );

  // Documents pending verification
  const documentsPendingVerification = useMemo(
    () => documents.filter((doc) => isPendingVerification(doc)),
    [documents]
  );

  // Verified documents
  const verifiedDocuments = useMemo(
    () => documents.filter((doc) => isDocumentVerified(doc)),
    [documents]
  );

  // Rejected documents
  const rejectedDocuments = useMemo(
    () => documents.filter((doc) => isDocumentRejected(doc)),
    [documents]
  );

  // Expired or expiring soon documents
  const expiringDocuments = useMemo(
    () => documents.filter((doc) => isDocumentExpired(doc) || isExpiringSoon(doc)),
    [documents]
  );

  // Available types (not yet uploaded)
  const availableTypes = useMemo(() => {
    const uploadedTypes = new Set(documents.map((doc) => doc.document_type));
    return COMPLIANCE_DOCUMENT_TYPES.filter((typeInfo) => !uploadedTypes.has(typeInfo.type)).map(
      (typeInfo) => typeInfo.type
    );
  }, [documents]);

  // Summary statistics
  const summary = useMemo((): ComplianceDocumentSummary => {
    const totalTypes = COMPLIANCE_DOCUMENT_TYPES.length;
    const verifiedCount = verifiedDocuments.length;
    const pendingUploadCount = availableTypes.length + rejectedDocuments.length;
    const pendingVerificationCount = documentsPendingVerification.length;
    const rejectedCount = rejectedDocuments.length;
    const expiringCount = expiringDocuments.length;
    const completionPercentage = Math.round((verifiedCount / totalTypes) * 100);

    return {
      totalTypes,
      verifiedCount,
      pendingUploadCount,
      pendingVerificationCount,
      rejectedCount,
      expiringCount,
      completionPercentage,
    };
  }, [
    verifiedDocuments.length,
    availableTypes.length,
    rejectedDocuments.length,
    documentsPendingVerification.length,
    expiringDocuments.length,
  ]);

  // Shared invalidation callback
  const invalidateDocuments = useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: complianceDocumentQueryKeys.studentDocuments(studentId),
    });
  }, [queryClient, studentId]);

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: ({
      file,
      data,
    }: {
      file: PickedFile;
      data: Omit<CreateComplianceDocumentRequest, "file_id">;
    }) => complianceDocumentApi.uploadComplianceDocumentFile(studentId, file, data),
    onSuccess: invalidateDocuments,
  });

  // Reupload mutation
  const reuploadMutation = useMutation({
    mutationFn: ({
      documentId,
      file,
      data,
    }: {
      documentId: string;
      file: PickedFile;
      data?: UpdateComplianceDocumentRequest;
    }) => complianceDocumentApi.reuploadComplianceDocument(studentId, documentId, file, data),
    onSuccess: invalidateDocuments,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (documentId: string) =>
      complianceDocumentApi.deleteComplianceDocument(studentId, documentId),
    onSuccess: invalidateDocuments,
  });

  // Upload document function
  const uploadDocument = useCallback(
    (file: PickedFile, data: Omit<CreateComplianceDocumentRequest, "file_id">) =>
      uploadMutation.mutateAsync({ file, data }),
    [uploadMutation]
  );

  // Reupload document function
  const reuploadDocument = useCallback(
    (documentId: string, file: PickedFile, data?: UpdateComplianceDocumentRequest) =>
      reuploadMutation.mutateAsync({ documentId, file, data }),
    [reuploadMutation]
  );

  // Delete document function
  const deleteDocument = useCallback(
    (documentId: string) => deleteMutation.mutateAsync(documentId),
    [deleteMutation]
  );

  // Get file URL
  const getFileUrl = useCallback(async (fileId: string): Promise<string> => {
    setIsGettingUrl(true);
    try {
      const { url } = await complianceDocumentApi.getComplianceDocumentFileUrl(fileId);
      return url;
    } finally {
      setIsGettingUrl(false);
    }
  }, []);

  // Check if document type exists
  const hasDocumentType = useCallback(
    (type: ComplianceDocumentType): boolean => {
      return documentsByType[type] !== null;
    },
    [documentsByType]
  );

  // Get document by type
  const getDocumentByType = useCallback(
    (type: ComplianceDocumentType): ComplianceDocument | null => {
      return documentsByType[type];
    },
    [documentsByType]
  );

  return {
    documents,
    documentsByType,
    documentsNeedingAction,
    documentsPendingVerification,
    verifiedDocuments,
    rejectedDocuments,
    expiringDocuments,
    summary,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch: query.refetch,
    uploadDocument,
    reuploadDocument,
    deleteDocument,
    isUploading: uploadMutation.isPending || reuploadMutation.isPending,
    isDeleting: deleteMutation.isPending,
    getFileUrl,
    isGettingUrl,
    hasDocumentType,
    getDocumentByType,
    availableTypes,
  };
}

export default useStudentComplianceDocuments;
