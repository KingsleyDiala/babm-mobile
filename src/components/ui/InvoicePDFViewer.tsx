/**
 * InvoicePDFViewer Component
 * Native PDF preview modal for invoices using react-native-pdf
 * Supports download/share functionality with smooth animations
 */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  Modal,
  ActivityIndicator,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
  Dimensions,
  PanResponder,
} from "react-native";
import Pdf from "react-native-pdf";
import ReactNativeBlobUtil from "react-native-blob-util";
import * as Sharing from "expo-sharing";
import * as Haptics from "expo-haptics";
import { X, Share2 } from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { tokenManager } from "@/api/token-manager";
import { apiClient } from "@/api/client";
import { useAuth } from "@/hooks/useAuth";
import type { Invoice } from "@/types/invoice";
import Constants from "expo-constants";
import { logger } from "@/utils/logger";

/**
 * Minimal invoice data required for PDF preview
 * This allows using the viewer with partial invoice data (e.g., from lesson details)
 */
interface InvoicePreviewData {
  id: string;
  invoice_number: string;
  issue_date: string;
}

interface InvoicePDFViewerProps {
  /** Whether the modal is visible */
  visible: boolean;
  /** The invoice to preview - can be full Invoice or minimal preview data */
  invoice: Invoice | InvoicePreviewData | null;
  /** Callback when modal is closed */
  onClose: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.9;
const DRAG_THRESHOLD = 100; // Minimum drag distance to trigger close

export function InvoicePDFViewer({ visible, invoice, onClose }: InvoicePDFViewerProps) {
  const { colors } = useStyles();
  const styles = useInvoicePDFViewerStyles();
  const { t } = useTranslation();
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localFileUri, setLocalFileUri] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  // Animation refs
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const isAnimating = useRef(false);

  // Pan responder for drag-to-close
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only respond to vertical drags
        return Math.abs(gestureState.dy) > Math.abs(gestureState.dx) && gestureState.dy > 0;
      },
      onPanResponderMove: (_, gestureState) => {
        // Only allow dragging down
        if (gestureState.dy > 0) {
          slideAnim.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > DRAG_THRESHOLD || gestureState.vy > 0.5) {
          // Close if dragged past threshold or with velocity
          animateOut();
        } else {
          // Snap back to open position
          Animated.spring(slideAnim, {
            toValue: 0,
            tension: 65,
            friction: 11,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  // Animate in
  const animateIn = useCallback(() => {
    if (isAnimating.current) return;
    isAnimating.current = true;

    setModalVisible(true);

    // Reset to starting positions
    backdropAnim.setValue(0);
    slideAnim.setValue(SHEET_HEIGHT);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 65,
        friction: 11,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isAnimating.current = false;
    });
  }, [backdropAnim, slideAnim]);

  // Animate out
  const animateOut = useCallback(() => {
    if (isAnimating.current) return;
    isAnimating.current = true;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: SHEET_HEIGHT,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isAnimating.current = false;
      setModalVisible(false);
      onClose();
    });
  }, [backdropAnim, slideAnim, onClose]);

  // Handle visibility changes
  useEffect(() => {
    if (visible && !modalVisible) {
      animateIn();
    }
  }, [visible, modalVisible, animateIn]);

  // Download PDF when invoice changes
  useEffect(() => {
    if (!invoice || !visible) {
      setLocalFileUri(null);
      setError(null);
      return;
    }

    let isMounted = true;

    const downloadPDF = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Get student ID from user (entityId is the student ID)
        const studentId = user?.entityId;
        if (!studentId) {
          throw new Error("No student ID available");
        }

        // Make a lightweight authenticated request through apiClient first
        // This ensures the token gets refreshed if expired (apiClient has refresh interceptor)
        // We use GET on a fast endpoint to trigger token refresh if needed
        logger.debug("Ensuring fresh auth token for PDF download");
        try {
          await apiClient.get(`/fahrschule/students/${studentId}/profile`);
        } catch (profileError) {
          // If profile fetch fails, the token refresh likely failed too
          // Log but continue - we'll get a 401 on PDF download which will show proper error
          logger.warn("Profile prefetch failed, token may be expired", {
            context: { error: profileError },
          });
        }

        // Now get the (potentially refreshed) token
        const token = await tokenManager.getAccessToken();
        if (!token) {
          throw new Error("No auth token available");
        }

        // Construct PDF URL using student-specific endpoint
        const apiUrl =
          Constants.expoConfig?.extra?.apiUrl ||
          process.env.EXPO_PUBLIC_API_URL ||
          "http://localhost:8000/api/v1";
        const pdfUrl = `${apiUrl}/fahrschule/students/${studentId}/invoices/${invoice.id}/pdf`;

        // Download using react-native-blob-util
        const fileName = `${invoice.invoice_number.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
        const filePath = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${fileName}`;

        logger.debug("Downloading PDF", { context: { invoiceId: invoice.id } });
        const response = await ReactNativeBlobUtil.config({
          fileCache: true,
          path: filePath,
        }).fetch("GET", pdfUrl, {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/pdf",
        });

        const statusCode = response.info().status;

        if (statusCode === 200) {
          if (isMounted) {
            setLocalFileUri(response.path());
            setIsLoading(false);
          }
        } else {
          throw new Error(`Failed to download PDF: ${statusCode}`);
        }
      } catch (err) {
        logger.error("Failed to download PDF", err instanceof Error ? err : new Error(String(err)));
        if (isMounted) {
          setError(t("invoices.downloadFailed"));
          setIsLoading(false);
        }
      }
    };

    downloadPDF();

    return () => {
      isMounted = false;
    };
  }, [invoice, visible, t, user?.entityId]);

  // Handle share/download
  const handleShare = useCallback(async () => {
    if (!localFileUri || !invoice) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsSharing(true);

    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(localFileUri, {
          mimeType: "application/pdf",
          dialogTitle: invoice.invoice_number,
          UTI: "com.adobe.pdf",
        });
      }
    } catch (err) {
      console.error("Failed to share PDF:", err);
    } finally {
      setIsSharing(false);
    }
  }, [localFileUri, invoice]);

  // Handle close button
  const handleClose = useCallback(() => {
    animateOut();
  }, [animateOut]);

  // Handle overlay press
  const handleOverlayPress = useCallback(() => {
    animateOut();
  }, [animateOut]);

  if (!invoice) return null;

  return (
    <Modal
      visible={modalVisible}
      animationType="none"
      transparent
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={handleOverlayPress}>
        <Animated.View
          style={[
            styles.backdrop,
            {
              opacity: backdropAnim,
            },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Sheet Container */}
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Drag Handle */}
        <View style={styles.handleContainer} {...panResponder.panHandlers}>
          <View style={styles.handle} />
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title} numberOfLines={1}>
              {invoice.invoice_number}
            </Text>
            <Text style={styles.subtitle}>
              {new Date(invoice.issue_date).toLocaleDateString("de-DE", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </Text>
          </View>

          <View style={styles.headerRight}>
            {/* Share/Download Button */}
            <TouchableOpacity
              style={[styles.iconButton, isSharing && styles.iconButtonDisabled]}
              onPress={handleShare}
              disabled={isLoading || isSharing || !!error}
              activeOpacity={0.7}
            >
              {isSharing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Share2 size={22} color={isLoading || error ? colors.textSecondary : "#FFFFFF"} />
              )}
            </TouchableOpacity>

            {/* Close Button */}
            <TouchableOpacity style={styles.closeButton} onPress={handleClose} activeOpacity={0.7}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>{t("common.loading")}</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={handleClose}>
                <Text style={styles.retryButtonText}>{t("common.close")}</Text>
              </TouchableOpacity>
            </View>
          ) : localFileUri ? (
            <Pdf
              source={{ uri: localFileUri }}
              style={styles.pdf}
              trustAllCerts={false}
              onLoadComplete={() => {
                // PDF loaded successfully
              }}
              onError={(err) => {
                console.error("PDF error:", err);
                setError(t("invoices.previewError"));
              }}
              enablePaging
              horizontal={false}
              fitPolicy={0}
              spacing={0}
            />
          ) : null}
        </View>
      </Animated.View>
    </Modal>
  );
}

const useInvoicePDFViewerStyles = createThemedStyles((colors) => ({
  backdrop: {
    ...Dimensions.get("window"),
    position: "absolute" as const,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  container: {
    position: "absolute" as const,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: SHEET_HEIGHT,
    overflow: "hidden" as const,
  },
  handleContainer: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingVertical: 12,
    backgroundColor: colors.card,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  headerLeft: {
    flex: 1,
    marginRight: 16,
  },
  headerRight: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  iconButtonDisabled: {
    opacity: 0.5,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  content: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    padding: 24,
    gap: 16,
  },
  errorText: {
    fontSize: 16,
    color: colors.error,
    textAlign: "center" as const,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: colors.primary,
    borderRadius: 12,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  pdf: {
    flex: 1,
    width: Dimensions.get("window").width,
    backgroundColor: "transparent",
  },
}));

export default InvoicePDFViewer;
