/**
 * useSignDocument Hook
 * Handles document signing with age verification
 */

import { useCallback, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { differenceInYears, parseISO } from "date-fns";

import { signDocument } from "@/api/document.api";
import { documentQueryKeys, type SignatureType } from "@/types/document";
import { useStudentProfile } from "./useStudentProfile";

/**
 * Query keys for sign document operations
 */
export const signDocumentQueryKeys = {
  all: ["signDocument"] as const,
  document: (documentId: string) => [...signDocumentQueryKeys.all, documentId] as const,
};

export interface UseSignDocumentOptions {
  /** Callback on successful signing */
  onSuccess?: () => void;
  /** Callback on error */
  onError?: (error: Error) => void;
}

export interface UseSignDocumentReturn {
  /** Sign a document with a signature */
  sign: (
    documentId: string,
    signatureBase64: string,
    signatureType?: SignatureType
  ) => Promise<void>;
  /** Whether signing is in progress */
  isSigning: boolean;
  /** Error from signing attempt */
  error: Error | null;
  /** Whether the student is a minor (under 18) */
  isMinor: boolean;
  /** Student's age */
  age: number | null;
  /** Reset error state */
  resetError: () => void;
}

/**
 * Check if a person is a minor based on their birthday
 * @param birthday - Birthday string (ISO format)
 * @returns true if under 18 years old
 */
export function isMinorByBirthday(birthday: string | undefined | null): boolean {
  if (!birthday) return false;

  try {
    const birthDate = parseISO(birthday);
    const age = differenceInYears(new Date(), birthDate);
    return age < 18;
  } catch {
    return false;
  }
}

/**
 * Calculate age from birthday
 * @param birthday - Birthday string (ISO format)
 * @returns Age in years or null if invalid
 */
export function calculateAge(birthday: string | undefined | null): number | null {
  if (!birthday) return null;

  try {
    const birthDate = parseISO(birthday);
    return differenceInYears(new Date(), birthDate);
  } catch {
    return null;
  }
}

/**
 * Hook for signing documents with age verification
 *
 * @example
 * ```tsx
 * function DocumentSigningScreen() {
 *   const { sign, isSigning, isMinor, error } = useSignDocument({
 *     onSuccess: () => {
 *       toast.show("Document signed successfully");
 *       navigation.goBack();
 *     },
 *     onError: (err) => {
 *       toast.show(err.message);
 *     },
 *   });
 *
 *   if (isMinor) {
 *     return <MinorWarningScreen />;
 *   }
 *
 *   return (
 *     <SignatureCapture
 *       onConfirm={(signature) => sign(documentId, signature)}
 *       isSubmitting={isSigning}
 *     />
 *   );
 * }
 * ```
 */
export function useSignDocument(options: UseSignDocumentOptions = {}): UseSignDocumentReturn {
  const { onSuccess, onError } = options;
  const queryClient = useQueryClient();
  const { profile } = useStudentProfile();

  // Check if student is a minor
  const isMinor = useMemo(() => {
    return isMinorByBirthday(profile?.birthday);
  }, [profile?.birthday]);

  // Calculate age
  const age = useMemo(() => {
    return calculateAge(profile?.birthday);
  }, [profile?.birthday]);

  // Get student ID from profile
  const studentId = profile?.id;

  // Mutation for signing document
  const signMutation = useMutation({
    mutationFn: async ({
      documentId,
      signatureBase64,
      signatureType,
    }: {
      documentId: string;
      signatureBase64: string;
      signatureType: SignatureType;
    }) => {
      if (!studentId) {
        throw new Error("Student ID not available");
      }
      return signDocument(studentId, documentId, signatureBase64, signatureType);
    },
    onSuccess: () => {
      // Invalidate document queries to refresh data
      queryClient.invalidateQueries({ queryKey: documentQueryKeys.all });
      onSuccess?.();
    },
    onError: (error: Error) => {
      onError?.(error);
    },
  });

  // Sign document function
  const sign = useCallback(
    async (
      documentId: string,
      signatureBase64: string,
      signatureType: SignatureType = "student"
    ) => {
      // If minor, don't allow signing (should be handled in UI)
      if (isMinor && signatureType === "student") {
        throw new Error("Minors cannot sign documents. A guardian must sign in person.");
      }

      await signMutation.mutateAsync({
        documentId,
        signatureBase64,
        signatureType,
      });
    },
    [signMutation, isMinor]
  );

  // Reset error state
  const resetError = useCallback(() => {
    signMutation.reset();
  }, [signMutation]);

  return {
    sign,
    isSigning: signMutation.isPending,
    error: signMutation.error,
    isMinor,
    age,
    resetError,
  };
}

export default useSignDocument;
