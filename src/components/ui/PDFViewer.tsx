/**
 * PDFViewer Component
 * Displays PDF documents using native PDF rendering (react-native-pdf)
 *
 * Features:
 * - Native PDF rendering with pinch-to-zoom
 * - Full-screen modal presentation
 * - Page navigation indicator
 * - Loading states with activity indicator
 * - Error handling with retry capability
 * - Haptic feedback on interactions
 */

import { useCallback, useState, memo } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ActivityIndicator,
  StatusBar,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Pdf from "react-native-pdf";
import * as Haptics from "expo-haptics";
import { X, RefreshCw } from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";
import { useDeviceType } from "@/utils/responsive";

export interface PDFViewerProps {
  /** Whether the viewer is visible */
  visible: boolean;
  /** Callback when the viewer should close */
  onClose: () => void;
  /** Document title */
  title: string;
  /** PDF URL to display */
  url: string | null;
  /** Whether loading the URL */
  isLoading?: boolean;
  /** Error message if any */
  error?: string | null;
  /** Callback to retry loading */
  onRetry?: () => void;
  /** Test ID for testing purposes */
  testID?: string;
}

function PDFViewerComponent({
  visible,
  onClose,
  title,
  url,
  isLoading = false,
  error = null,
  onRetry,
}: PDFViewerProps) {
  const { isTablet } = useDeviceType();
  const styles = useViewerStyles(isTablet);
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();

  // PDF loading and error states
  const [pdfLoading, setPdfLoading] = useState(true);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  // Handle modal close with haptic feedback
  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPdfLoading(true);
    setPdfError(null);
    setCurrentPage(1);
    setTotalPages(0);
    onClose();
  }, [onClose]);

  // Handle retry with haptic feedback
  const handleRetry = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPdfLoading(true);
    setPdfError(null);
    onRetry?.();
  }, [onRetry]);

  // Combined error from PDF viewer or prop
  const displayError = pdfError || error;

  // Get screen dimensions for PDF sizing
  const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />

        {/* Header with safe area padding */}
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <View style={styles.headerLeft}>
            <Pressable
              style={({ pressed }) => [styles.closeButton, pressed && styles.buttonPressed]}
              onPress={handleClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={24} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.headerCenter}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {totalPages > 0 && (
              <Text style={styles.pageIndicator}>
                {currentPage} / {totalPages}
              </Text>
            )}
          </View>

          <View style={styles.headerRight} />
        </View>

        {/* PDF Content */}
        <View style={styles.content}>
          {isLoading ? (
            <View style={styles.centerContent}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Loading document...</Text>
            </View>
          ) : displayError ? (
            <View style={styles.centerContent}>
              <Text style={styles.errorText}>{displayError}</Text>
              {onRetry && (
                <Pressable
                  style={({ pressed }) => [styles.retryButton, pressed && styles.buttonPressed]}
                  onPress={handleRetry}
                >
                  <RefreshCw size={20} color={colors.primary} />
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              )}
            </View>
          ) : !url ? (
            <View style={styles.centerContent}>
              <Text style={styles.errorText}>No document URL available</Text>
            </View>
          ) : (
            <>
              {pdfLoading && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>Loading PDF...</Text>
                </View>
              )}
              <Pdf
                source={{ uri: url, cache: true }}
                style={[
                  styles.pdfView,
                  {
                    width: screenWidth,
                    height: screenHeight - insets.top - insets.bottom - 60,
                  },
                ]}
                onLoadComplete={(numberOfPages) => {
                  setPdfLoading(false);
                  setTotalPages(numberOfPages);
                }}
                onPageChanged={(page) => {
                  setCurrentPage(page);
                }}
                onError={(err) => {
                  setPdfLoading(false);
                  const errorMessage =
                    (err as { message?: string })?.message || "Failed to load PDF";
                  setPdfError(errorMessage);
                }}
                // iPad optimization: Use continuous scrolling which preloads adjacent pages
                // This prevents the "page not loaded yet" issue on larger screens
                enablePaging={!isTablet}
                horizontal={false}
                fitPolicy={0}
                // Add spacing between pages on iPad for better visual separation in scroll mode
                spacing={isTablet ? 16 : 0}
                // Disable antialiasing on iPad for faster rendering (still looks good on high-res displays)
                enableAntialiasing={!isTablet}
                enableAnnotationRendering
                trustAllCerts={false}
                // Render activity indicator while pages load
                renderActivityIndicator={() => (
                  <View style={styles.pageLoadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                  </View>
                )}
              />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const useViewerStyles = (isTablet: boolean) =>
  createThemedStyles((colors) => ({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "space-between" as const,
      paddingHorizontal: isTablet ? 24 : 16,
      paddingVertical: isTablet ? 12 : 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.card,
    },
    headerLeft: {
      width: isTablet ? 56 : 44,
      alignItems: "flex-start" as const,
    },
    headerCenter: {
      flex: 1,
      alignItems: "center" as const,
      paddingHorizontal: 8,
    },
    headerRight: {
      width: isTablet ? 56 : 44,
      alignItems: "flex-end" as const,
    },
    title: {
      fontSize: isTablet ? 20 : 17,
      fontWeight: "600" as const,
      color: colors.text,
      textAlign: "center" as const,
    },
    pageIndicator: {
      fontSize: isTablet ? 14 : 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    closeButton: {
      width: isTablet ? 44 : 36,
      height: isTablet ? 44 : 36,
      borderRadius: isTablet ? 22 : 18,
      backgroundColor: colors.background,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    buttonPressed: {
      opacity: 0.7,
    },
    content: {
      flex: 1,
      backgroundColor: colors.background,
    },
    centerContent: {
      flex: 1,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      backgroundColor: colors.background,
      padding: 24,
    },
    loadingOverlay: {
      position: "absolute" as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.background,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      zIndex: 10,
    },
    loadingText: {
      marginTop: 16,
      fontSize: isTablet ? 18 : 16,
      color: colors.textSecondary,
    },
    errorText: {
      fontSize: isTablet ? 18 : 16,
      color: colors.error,
      textAlign: "center" as const,
      marginBottom: 16,
    },
    retryButton: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 8,
      paddingHorizontal: isTablet ? 24 : 20,
      paddingVertical: isTablet ? 14 : 12,
      borderRadius: 999,
      backgroundColor: colors.primary + "15",
    },
    retryText: {
      fontSize: isTablet ? 18 : 16,
      fontWeight: "600" as const,
      color: colors.primary,
    },
    pdfView: {
      flex: 1,
      backgroundColor: colors.background,
    },
    pageLoadingContainer: {
      flex: 1,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      backgroundColor: colors.background,
    },
  }))();

/**
 * Memoized PDFViewer component
 * Prevents unnecessary re-renders when parent components update
 */
const PDFViewer = memo(PDFViewerComponent);

export default PDFViewer;
