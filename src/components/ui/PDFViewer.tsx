/**
 * PDFViewer Component
 * Displays PDF documents directly inside a full-screen modal using WebView
 * Uses Google Docs Viewer to render PDFs inline
 *
 * Features:
 * - Full-screen modal presentation
 * - Loading states with activity indicator
 * - Error handling with retry capability
 * - Haptic feedback on interactions
 * - Accessibility support
 */

import { useCallback, useState, useMemo, memo } from "react";
import { View, Text, Modal, Pressable, ActivityIndicator, StatusBar } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as Haptics from "expo-haptics";
import { X, RefreshCw } from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";

// Constants
const GOOGLE_DOCS_VIEWER_URL = "https://docs.google.com/gview?embedded=true&url=";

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
  const styles = useViewerStyles();
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();

  // WebView loading and error states
  const [webViewLoading, setWebViewLoading] = useState(true);
  const [webViewError, setWebViewError] = useState<string | null>(null);

  // Handle modal close with haptic feedback
  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setWebViewLoading(true);
    setWebViewError(null);
    onClose();
  }, [onClose]);

  // Handle retry with haptic feedback
  const handleRetry = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setWebViewLoading(true);
    setWebViewError(null);
    onRetry?.();
  }, [onRetry]);

  // Combined error from WebView or prop
  const displayError = webViewError || error;

  // Memoize the PDF viewer URL construction
  const pdfViewerUrl = useMemo(
    () => (url ? `${GOOGLE_DOCS_VIEWER_URL}${encodeURIComponent(url)}` : null),
    [url]
  );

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
              {webViewLoading && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>Loading PDF...</Text>
                </View>
              )}
              <WebView
                source={{ uri: pdfViewerUrl ?? "" }}
                style={styles.webView}
                onLoadStart={() => setWebViewLoading(true)}
                onLoadEnd={() => setWebViewLoading(false)}
                onError={(syntheticEvent) => {
                  const { nativeEvent } = syntheticEvent;
                  setWebViewLoading(false);
                  setWebViewError(nativeEvent.description || "Failed to load PDF");
                }}
                onHttpError={(syntheticEvent) => {
                  const { nativeEvent } = syntheticEvent;
                  setWebViewLoading(false);
                  setWebViewError(`HTTP Error: ${nativeEvent.statusCode}`);
                }}
                startInLoadingState
                scalesPageToFit
                javaScriptEnabled
                domStorageEnabled
                allowsInlineMediaPlayback
                mixedContentMode="compatibility"
              />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const useViewerStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  headerLeft: {
    width: 44,
    alignItems: "flex-start" as const,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center" as const,
    paddingHorizontal: 8,
  },
  headerRight: {
    width: 44,
    alignItems: "flex-end" as const,
  },
  title: {
    fontSize: 17,
    fontWeight: "600" as const,
    color: colors.text,
    textAlign: "center" as const,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
    fontSize: 16,
    color: colors.textSecondary,
  },
  errorText: {
    fontSize: 16,
    color: colors.error,
    textAlign: "center" as const,
    marginBottom: 16,
  },
  retryButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: colors.primary + "15",
  },
  retryText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.primary,
  },
  webView: {
    flex: 1,
    backgroundColor: colors.background,
  },
}));

/**
 * Memoized PDFViewer component
 * Prevents unnecessary re-renders when parent components update
 */
const PDFViewer = memo(PDFViewerComponent);

export default PDFViewer;
