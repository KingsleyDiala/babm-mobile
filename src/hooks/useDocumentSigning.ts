/**
 * Document Signing Hooks
 * React Query hooks for document signing operations
 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { getDocumentSignSession, signDocument } from "@/api/document-signing.api";
import type { SignDocumentRequest, SignDocumentResponse, DocumentToSign } from "@/types";
import { logger } from "@/utils/logger";

/**
 * Query keys for document signing
 */
export const documentSigningQueryKeys = {
  all: ["document-signing"] as const,
  session: (token: string) => ["document-signing", "session", token] as const,
};

/**
 * Hook to fetch document signing session
 */
export function useDocumentSignSession(token: string) {
  const query = useQuery({
    queryKey: documentSigningQueryKeys.session(token),
    queryFn: () => getDocumentSignSession(token),
    // Keep data fresh indefinitely - we manually update the cache when signing
    // This prevents disruptive background refetches while user is interacting
    staleTime: Infinity,
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    enabled: Boolean(token),
    // Disable all automatic refetching - we control updates manually via cache
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return {
    session: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isRefetching: query.isRefetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Sign callbacks passed at call time
 */
interface SignCallbacks {
  /** Callback when signing succeeds */
  onSuccess?: (response: SignDocumentResponse) => void;
  /** Callback when signing fails */
  onError?: (error: Error) => void;
}

/**
 * Hook to sign a document
 *
 * IMPORTANT: This hook manages loading state manually because TanStack Query's
 * mutation callbacks don't fire reliably on iPad. The API call completes but
 * mutation.isPending stays true forever.
 */
export function useSignDocument(token: string) {
  const queryClient = useQueryClient();
  // Manage loading state manually - iPad has issues with TanStack Query mutation state
  const [isLoading, setIsLoading] = useState(false);

  const sign = useCallback(
    async (data: SignDocumentRequest, callbacks?: SignCallbacks) => {
      setIsLoading(true);

      try {
        const response = await signDocument(token, data);

        // Update the cache by merging the response with existing document data
        // The API returns document data with completed_signatures_count
        // We merge it with existing document to preserve fields like download_url
        queryClient.setQueryData(
          documentSigningQueryKeys.session(token),
          (
            oldData:
              | {
                  documents: DocumentToSign[];
                  session?: unknown;
                  is_minor?: boolean;
                  guardians?: unknown[];
                }
              | undefined
          ) => {
            if (!oldData) return oldData;

            const updatedDocuments = oldData.documents.map((doc) => {
              if (doc.id === response.document.id) {
                // Merge the response with existing document data
                // API returns completed_signatures_count directly
                return {
                  ...doc,
                  ...response.document,
                };
              }
              return doc;
            });

            return {
              ...oldData,
              documents: updatedDocuments,
            };
          }
        );

        // Call the success callback if provided
        if (callbacks?.onSuccess) {
          callbacks.onSuccess(response);
        }
      } catch (error: unknown) {
        // Type guard for axios-style errors
        const err = error as {
          response?: {
            data?: { message?: string; errors?: Array<{ message?: string }> };
            status?: number;
          };
          message?: string;
        };
        // Extract meaningful error information
        const errorMessage =
          err?.response?.data?.message ||
          err?.response?.data?.errors?.[0]?.message ||
          err?.message ||
          "Unknown error";
        const statusCode = err?.response?.status;

        logger.error(
          "Failed to sign document",
          error instanceof Error ? error : new Error(String(error)),
          {
            context: {
              message: errorMessage,
              statusCode,
            },
          }
        );

        // Call the error callback if provided
        if (callbacks?.onError) {
          callbacks.onError(error instanceof Error ? error : new Error(String(error)));
        }
      } finally {
        // Always reset loading state
        setIsLoading(false);
      }
    },
    [queryClient, token]
  );

  return {
    sign,
    isLoading,
  };
}
