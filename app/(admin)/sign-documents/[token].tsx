/**
 * Document Signing Flow Screen
 * Manages the document signing session for a student
 *
 * Key UX considerations:
 * - Always show loading state first when validating a new QR code
 * - Reset all local state when token changes to prevent stale data
 * - No glitches or flashes of previous session data
 */

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { View, Text, ScrollView, ActivityIndicator, Alert } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { CheckCircle, AlertCircle } from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { Button, BlurredHeaderScreen, PDFViewer } from "@/components/ui";
import { DocumentCard, SignatureModal } from "@/components/admin";
import {
  useDocumentSignSession,
  useSignDocument,
  documentSigningQueryKeys,
} from "@/hooks/useDocumentSigning";
import { useAuth } from "@/hooks/useAuth";
import { useFeedback } from "@/hooks/useFeedback";
import { logger } from "@/utils/logger";
import { useAtom } from "jotai";
import { atom } from "jotai";
import type { DocumentToSign, RequiredSignature } from "@/types";
import { useDeviceType } from "@/utils/responsive";

// Delay to wait for modal close animation before showing another modal
// This prevents two Modals from being visible simultaneously which causes freezing on iOS
const MODAL_TRANSITION_DELAY = 400;

// Atom to store pending signing token for login resume flow
export const pendingSigningTokenAtom = atom<string | null>(null);

export default function DocumentSigningScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { token } = useLocalSearchParams<{ token: string }>();
  const { isAuthenticated } = useAuth();
  const { isTablet } = useDeviceType();
  const styles = useSigningStyles(isTablet);
  const queryClient = useQueryClient();

  const [pendingToken, setPendingToken] = useAtom(pendingSigningTokenAtom);
  const [currentDocumentIndex, setCurrentDocumentIndex] = useState(0);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [showPDFViewer, setShowPDFViewer] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  // Track if this is a fresh session (to prevent showing stale data)
  const [isInitializing, setIsInitializing] = useState(true);

  // Ref to track previous token for detecting changes
  // Initialize with current token to prevent unnecessary reset on first mount
  const previousTokenRef = useRef<string | null>(token || null);

  // Ref to prevent multiple alerts from being shown
  const hasShownLoginAlertRef = useRef(false);

  const { session, isLoading, isFetching, isError, error, refetch } = useDocumentSignSession(
    token || ""
  );
  const { showError, FeedbackModalComponent } = useFeedback();

  // Store pending success/error state for handling after modal closes
  const pendingSuccessRef = useRef<boolean>(false);

  // Get sign function and loading state from hook
  // Callbacks are passed to sign() at call time to ensure they're always fresh
  const { sign, isLoading: isSigning } = useSignDocument(token || "");

  // Reset all local state when token changes to prevent showing stale data
  const resetLocalState = useCallback(() => {
    setCurrentDocumentIndex(0);
    setShowSignatureModal(false);
    setIsComplete(false);
    setIsInitializing(true);
    hasShownLoginAlertRef.current = false;
  }, []);

  // Handle token changes - reset state and clear old cache
  useEffect(() => {
    if (token && token !== previousTokenRef.current) {
      // Token has changed - reset everything
      if (previousTokenRef.current) {
        // Clear cache for old token to prevent stale data
        queryClient.removeQueries({
          queryKey: documentSigningQueryKeys.session(previousTokenRef.current),
        });
      }

      // Reset local state
      resetLocalState();

      // Update ref
      previousTokenRef.current = token;
    }
  }, [token, queryClient, resetLocalState]);

  // Mark initialization complete once data is loaded (or error occurs)
  useEffect(() => {
    if (!isLoading && isInitializing) {
      setIsInitializing(false);
    }
  }, [isLoading, isInitializing]);

  // Check authentication and handle resume flow
  useEffect(() => {
    if (!isAuthenticated && token && !hasShownLoginAlertRef.current) {
      // Mark alert as shown to prevent duplicates
      hasShownLoginAlertRef.current = true;
      // Store token and redirect to login
      setPendingToken(token);
      Alert.alert(t("admin.signing.loginRequired"), t("admin.signing.loginRequiredMessage"), [
        {
          text: t("common.ok"),
          onPress: () => router.replace("/"),
        },
      ]);
    }
    // Reset when authenticated
    if (isAuthenticated) {
      hasShownLoginAlertRef.current = false;
    }
  }, [isAuthenticated, token, setPendingToken, t]);

  // Resume flow after login
  useEffect(() => {
    if (isAuthenticated && pendingToken && token === pendingToken) {
      setPendingToken(null);
      refetch();
    }
  }, [isAuthenticated, pendingToken, token, setPendingToken, refetch]);

  // Auto-advance to next unsigned document when current document is signed
  useEffect(() => {
    if (!session?.documents || !pendingSuccessRef.current) return;

    // Clear the pending success flag
    pendingSuccessRef.current = false;

    // Find the next document that still needs a signature
    const nextUnsignedIndex = session.documents.findIndex((doc, index) => {
      // Skip documents before current index to move forward
      if (index <= currentDocumentIndex) return false;

      const required = doc.required_signatures_count ?? (doc.signature_required ? 1 : 0);
      const completed =
        doc.completed_signatures_count ??
        (doc.status === "SIGNED" || doc.signed_at || doc.student_signed_at ? 1 : 0);
      return required > 0 && completed < required;
    });

    if (nextUnsignedIndex !== -1) {
      // Move to next unsigned document
      setCurrentDocumentIndex(nextUnsignedIndex);
    }
    // If no more unsigned documents, the allDocumentsSigned check will show the success screen
  }, [session?.documents, currentDocumentIndex]);

  const currentDocument = useMemo(() => {
    if (!session?.documents) return null;
    return session.documents[currentDocumentIndex] || null;
  }, [session, currentDocumentIndex]);

  // Get student name from session structure
  const studentName = useMemo(() => {
    if (!session?.session?.student) return "";
    const { first_name, last_name } = session.session.student;
    return `${first_name} ${last_name}`;
  }, [session]);

  // Get student ID from session structure
  const studentId = useMemo(() => {
    return session?.session?.student?.id || "";
  }, [session]);

  // Check if all documents that need signatures have been signed
  // Documents with 0 required signatures (0/0) are considered complete
  const allDocumentsSigned = useMemo(() => {
    if (!session?.documents) return false;
    return session.documents.every((doc) => {
      const required = doc.required_signatures_count ?? (doc.signature_required ? 1 : 0);
      const completed =
        doc.completed_signatures_count ??
        (doc.status === "SIGNED" || doc.signed_at || doc.student_signed_at ? 1 : 0);
      // Document is complete if: no signatures required OR all required signatures are done
      return required === 0 || completed >= required;
    });
  }, [session]);

  // Count documents that need signatures and how many are fully signed
  const signingProgress = useMemo(() => {
    if (!session?.documents) return { signed: 0, total: 0 };

    let signedCount = 0;
    let totalRequiringSignature = 0;

    for (const doc of session.documents) {
      const required = doc.required_signatures_count ?? (doc.signature_required ? 1 : 0);
      const completed =
        doc.completed_signatures_count ??
        (doc.status === "SIGNED" || doc.signed_at || doc.student_signed_at ? 1 : 0);

      // Only count documents that actually require signatures
      if (required > 0) {
        totalRequiringSignature++;
        // Document is fully signed when completed >= required
        if (completed >= required) {
          signedCount++;
        }
      }
    }

    return { signed: signedCount, total: totalRequiringSignature };
  }, [session]);

  // Build required signatures array for SignatureModal
  // Always show student signature as needed, and guardian if minor
  const requiredSignatures = useMemo((): RequiredSignature[] => {
    const signatures: RequiredSignature[] = [{ type: "STUDENT", signed: false }];
    if (session?.is_minor) {
      signatures.push({ type: "GUARDIAN", signed: false });
    }
    return signatures;
  }, [session?.is_minor]);

  const handleViewDocument = () => {
    if (!currentDocument) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowPDFViewer(true);
  };

  const handleClosePDFViewer = () => {
    setShowPDFViewer(false);
  };

  const handleSignDocument = () => {
    if (!currentDocument) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowSignatureModal(true);
  };

  // Store pending error to show after modal transition
  const pendingErrorRef = useRef<{ title: string; message: string } | null>(null);

  // Handle errors from signature capture/submission
  // This is called when the API returns an error during signing
  const handleSignError = useCallback(
    (err: Error) => {
      // Extract meaningful error message from Axios error
      const axiosError = err as {
        response?: {
          data?: { errors?: Array<{ field?: string; message?: string }>; message?: string };
          status?: number;
        };
      };
      const validationErrors = axiosError?.response?.data?.errors;
      let errorMessage: string;

      if (validationErrors && Array.isArray(validationErrors) && validationErrors.length > 0) {
        const firstError = validationErrors[0];
        if (firstError) {
          errorMessage = firstError.field
            ? `${firstError.field}: ${firstError.message || t("admin.signing.signError")}`
            : firstError.message || t("admin.signing.signError");
        } else {
          errorMessage =
            axiosError?.response?.data?.message || err?.message || t("admin.signing.signError");
        }
      } else {
        // Use server message if available, otherwise use error message or fallback
        errorMessage =
          axiosError?.response?.data?.message || err?.message || t("admin.signing.signError");
      }

      logger.error("Failed to sign document (via onError)", err, {
        context: {
          message: errorMessage,
          statusCode: axiosError?.response?.status,
        },
      });

      // Close the SignatureModal first to prevent modal overlap issues on iOS
      setShowSignatureModal(false);

      // Store error and show after modal transition completes
      pendingErrorRef.current = {
        title: t("common.error"),
        message: errorMessage,
      };

      // Wait for modal close animation, then show error feedback
      setTimeout(() => {
        if (pendingErrorRef.current) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          showError(pendingErrorRef.current);
          pendingErrorRef.current = null;
        }
      }, MODAL_TRANSITION_DELAY);
    },
    [t, showError]
  );

  const handleSignatureConfirm = (
    signature: string,
    signatureType: "STUDENT" | "GUARDIAN",
    signerName: string,
    guardianId?: string
  ) => {
    if (!currentDocument || !session || !studentId) {
      return;
    }

    // Build request payload - only include guardian_id if it has a valid value
    const signRequest = {
      student_id: studentId,
      document_id: currentDocument.id,
      signature,
      signature_type: signatureType,
      signer_name: signerName,
      ...(guardianId ? { guardian_id: guardianId } : {}),
    };

    // Debug log to see what's being sent (signature truncated for readability)
    logger.debug("Signing document with request", {
      context: {
        student_id: studentId,
        document_id: currentDocument.id,
        signature_type: signatureType,
        signer_name: signerName,
        guardian_id: guardianId || "not provided",
        signature_length: signature?.length || 0,
      },
    });

    // Reset pending success flag
    pendingSuccessRef.current = false;

    // Call sign with callbacks passed at call time
    sign(signRequest, {
      onSuccess: () => {
        pendingSuccessRef.current = true;

        // Provide haptic feedback for success
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Refetch session to get updated document statuses
        refetch();
      },
      onError: (err: {
        response?: {
          data?: { errors?: Array<{ field?: string; message?: string }>; message?: string };
          status?: number;
        };
        message?: string;
      }) => {
        // Extract meaningful error message from Axios error
        const validationErrors = err?.response?.data?.errors;
        let errorMessage: string;
        if (validationErrors && Array.isArray(validationErrors) && validationErrors.length > 0) {
          const firstError = validationErrors[0];
          if (firstError) {
            errorMessage = firstError.field
              ? `${firstError.field}: ${firstError.message || t("admin.signing.signError")}`
              : firstError.message || t("admin.signing.signError");
          } else {
            errorMessage =
              err?.response?.data?.message || err?.message || t("admin.signing.signError");
          }
        } else {
          errorMessage =
            err?.response?.data?.message || err?.message || t("admin.signing.signError");
        }

        // Store error and show after modal transition
        pendingErrorRef.current = {
          title: t("common.error"),
          message: errorMessage,
        };

        // Wait for modal close animation, then show error feedback
        setTimeout(() => {
          if (pendingErrorRef.current) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            showError(pendingErrorRef.current);
            pendingErrorRef.current = null;
          }
        }, MODAL_TRANSITION_DELAY);
      },
    });

    // Close modal immediately - success/error handled by callbacks
    setShowSignatureModal(false);
  };

  const handleComplete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/(admin)/(tabs)");
  };

  const handleDocumentSelect = (index: number) => {
    setCurrentDocumentIndex(index);
  };

  // Helper to get user-friendly error message based on error type
  const getErrorInfo = () => {
    // Check if it's an Axios error with response
    const axiosError = error as {
      response?: { data?: { message?: string }; status?: number };
      data?: { message?: string };
      status?: number;
      statusCode?: number;
      message?: string;
    } | null;
    // Try multiple locations for status code (different error structures)
    const status = axiosError?.response?.status || axiosError?.status || axiosError?.statusCode;
    const serverMessage =
      axiosError?.response?.data?.message || axiosError?.data?.message || axiosError?.message;

    // Handle specific HTTP status codes
    // 401 = Unauthorized (expired or invalid token)
    // 403 = Forbidden (could also mean expired session)
    if (status === 401 || status === 403) {
      return {
        title: t("admin.signing.qrExpired"),
        message: t("admin.signing.qrExpiredMessage"),
        canRetry: false,
      };
    }

    // Check for JWT/token-related errors in message (backup check)
    const lowercaseMessage = (serverMessage || "").toLowerCase();
    if (
      lowercaseMessage.includes("expired") ||
      lowercaseMessage.includes("invalid token") ||
      lowercaseMessage.includes("jwt") ||
      lowercaseMessage.includes("unauthorized")
    ) {
      return {
        title: t("admin.signing.qrExpired"),
        message: t("admin.signing.qrExpiredMessage"),
        canRetry: false,
      };
    }

    if (status === 400) {
      // Session already used or invalidated
      if (
        lowercaseMessage.includes("already been used") ||
        lowercaseMessage.includes("already used")
      ) {
        return {
          title: t("admin.signing.sessionUsed"),
          message: t("admin.signing.sessionUsedMessage"),
          canRetry: false,
        };
      }
      if (lowercaseMessage.includes("invalidated")) {
        return {
          title: t("admin.signing.sessionInvalidated"),
          message: t("admin.signing.sessionInvalidatedMessage"),
          canRetry: false,
        };
      }
    }

    // Default error
    return {
      title: t("admin.signing.sessionError"),
      message: serverMessage || t("admin.signing.sessionErrorMessage"),
      canRetry: true,
    };
  };

  // Show loading state while:
  // 1. Initial data is being fetched (isLoading)
  // 2. Session is being initialized after a token change (isInitializing)
  // This prevents showing stale data from previous sessions
  if (isLoading || isInitializing) {
    return (
      <BlurredHeaderScreen title={t("admin.signing.title")} scrollable={false}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>{t("admin.signing.loading")}</Text>
        </View>
      </BlurredHeaderScreen>
    );
  }

  if (isError || !session) {
    const errorInfo = getErrorInfo();
    return (
      <BlurredHeaderScreen
        title={t("admin.signing.title")}
        onBack={() => router.back()}
        scrollable={false}
      >
        <View style={styles.centerContent}>
          <AlertCircle size={64} color={colors.error} />
          <Text style={styles.errorTitle}>{errorInfo.title}</Text>
          <Text style={styles.errorMessage}>{errorInfo.message}</Text>
          {errorInfo.canRetry ? (
            <Button
              title={t("common.retry")}
              onPress={() => refetch()}
              loading={isFetching}
              disabled={isFetching}
              style={styles.retryButton}
            />
          ) : (
            <Button
              title={t("admin.signing.backToScanner")}
              onPress={() => router.replace("/(admin)/(tabs)")}
              style={styles.retryButton}
            />
          )}
        </View>
      </BlurredHeaderScreen>
    );
  }

  if (isComplete || allDocumentsSigned) {
    return (
      <BlurredHeaderScreen title={t("admin.signing.allComplete")} scrollable={false}>
        <View style={styles.centerContent}>
          <View style={[styles.successIcon, { backgroundColor: colors.success + "20" }]}>
            <CheckCircle size={64} color={colors.success} />
          </View>
          <Text style={styles.successTitle}>{t("admin.signing.allComplete")}</Text>
          <Text style={styles.successMessage}>
            {signingProgress.total > 0
              ? t("admin.signing.allCompleteMessage", {
                  signed: signingProgress.signed,
                  total: signingProgress.total,
                })
              : t("admin.signing.noSignaturesNeeded")}
          </Text>
          <Button
            title={t("admin.signing.backToHome")}
            onPress={handleComplete}
            style={styles.completeButton}
          />
        </View>
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen
      title={t("admin.signing.title")}
      onBack={() => router.back()}
      scrollable={false}
      contentPadding={0}
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Progress Header */}
        <View style={styles.progressHeader}>
          <Text style={styles.progressTitle}>{studentName}</Text>
          <Text style={styles.progressSubtitle}>
            {signingProgress.total > 0
              ? t("admin.signing.signingProgress", {
                  signed: signingProgress.signed,
                  total: signingProgress.total,
                })
              : t("admin.signing.noSignaturesRequired")}
          </Text>
        </View>

        {/* Document List */}
        <View style={styles.documentList}>
          <Text style={styles.sectionTitle}>{t("admin.signing.documents")}</Text>
          {session.documents.map((doc: DocumentToSign, index: number) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              onPress={() => handleDocumentSelect(index)}
              isActive={index === currentDocumentIndex}
              disabled={isSigning}
            />
          ))}
        </View>

        {/* Current Document Actions */}
        {currentDocument && (
          <View style={styles.actionsContainer}>
            {/* View Document Button - always available if document has PDF */}
            {currentDocument.has_pdf && currentDocument.download_url && (
              <Button
                title={t("admin.signing.viewDocument")}
                onPress={handleViewDocument}
                variant="outline"
                fullWidth
                size="lg"
                style={styles.viewButton}
              />
            )}

            {/* Sign Document Button - only if document needs more signatures */}
            {(() => {
              const required =
                currentDocument.required_signatures_count ??
                (currentDocument.signature_required ? 1 : 0);
              const completed =
                currentDocument.completed_signatures_count ??
                (currentDocument.status === "SIGNED" ||
                currentDocument.signed_at ||
                currentDocument.student_signed_at
                  ? 1
                  : 0);
              const needsSignature = required > 0 && completed < required;
              return needsSignature ? (
                <Button
                  title={t("admin.signing.signThisDocument")}
                  onPress={handleSignDocument}
                  loading={isSigning}
                  fullWidth
                  size="lg"
                />
              ) : null;
            })()}
          </View>
        )}
      </ScrollView>

      {/* Signature Modal */}
      <SignatureModal
        visible={showSignatureModal}
        onClose={() => setShowSignatureModal(false)}
        onConfirm={handleSignatureConfirm}
        onError={handleSignError}
        isSubmitting={isSigning}
        studentName={studentName}
        isMinor={session?.is_minor ?? false}
        guardians={session?.guardians ?? []}
        requiredSignatures={requiredSignatures}
      />

      {/* PDF Viewer Modal */}
      <PDFViewer
        visible={showPDFViewer}
        onClose={handleClosePDFViewer}
        title={currentDocument?.document_name || t("admin.signing.viewDocument")}
        url={currentDocument?.download_url || null}
      />

      {/* Feedback Modal for errors */}
      <FeedbackModalComponent />
    </BlurredHeaderScreen>
  );
}

const useSigningStyles = (isTablet: boolean) =>
  createThemedStyles((colors) => ({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    centerContent: {
      flex: 1,
      justifyContent: "center" as const,
      alignItems: "center" as const,
      paddingHorizontal: isTablet ? 60 : 40,
    },
    loadingText: {
      fontSize: isTablet ? 18 : 15,
      color: colors.textSecondary,
      marginTop: isTablet ? 24 : 16,
    },
    errorTitle: {
      fontSize: isTablet ? 28 : 20,
      fontWeight: "700" as const,
      color: colors.text,
      marginTop: isTablet ? 32 : 24,
      marginBottom: isTablet ? 12 : 8,
      textAlign: "center" as const,
    },
    errorMessage: {
      fontSize: isTablet ? 18 : 15,
      color: colors.textSecondary,
      textAlign: "center" as const,
      marginBottom: isTablet ? 32 : 24,
      lineHeight: isTablet ? 26 : 22,
    },
    retryButton: {
      marginTop: isTablet ? 12 : 8,
      minHeight: isTablet ? 60 : undefined,
    },
    successIcon: {
      width: isTablet ? 160 : 120,
      height: isTablet ? 160 : 120,
      borderRadius: isTablet ? 80 : 60,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      marginBottom: isTablet ? 32 : 24,
    },
    successTitle: {
      fontSize: isTablet ? 32 : 24,
      fontWeight: "700" as const,
      color: colors.text,
      marginBottom: isTablet ? 16 : 12,
      textAlign: "center" as const,
    },
    successMessage: {
      fontSize: isTablet ? 18 : 15,
      color: colors.textSecondary,
      textAlign: "center" as const,
      marginBottom: isTablet ? 40 : 32,
      lineHeight: isTablet ? 26 : 22,
    },
    completeButton: {
      minWidth: isTablet ? 280 : 200,
      minHeight: isTablet ? 60 : undefined,
    },
    scrollContent: {
      paddingHorizontal: isTablet ? 48 : 20,
      paddingBottom: isTablet ? 48 : 32,
    },
    progressHeader: {
      backgroundColor: colors.card,
      borderRadius: isTablet ? 16 : 12,
      padding: isTablet ? 24 : 16,
      marginBottom: isTablet ? 20 : 24,
      borderWidth: 1,
      borderColor: colors.border,
    },
    progressTitle: {
      fontSize: isTablet ? 24 : 18,
      fontWeight: "700" as const,
      color: colors.text,
      marginBottom: isTablet ? 8 : 4,
    },
    progressSubtitle: {
      fontSize: isTablet ? 16 : 14,
      color: colors.textSecondary,
    },
    documentList: {
      marginBottom: isTablet ? 16 : 24,
    },
    sectionTitle: {
      fontSize: isTablet ? 16 : 14,
      fontWeight: "600" as const,
      color: colors.textSecondary,
      marginBottom: isTablet ? 16 : 12,
      textTransform: "uppercase" as const,
      letterSpacing: 0.5,
    },
    actionsContainer: {
      marginTop: isTablet ? 16 : 8,
      gap: isTablet ? 16 : 12,
    },
    viewButton: {
      marginBottom: 0,
    },
  }))();
