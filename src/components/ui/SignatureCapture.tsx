/**
 * SignatureCapture Component
 * Custom bottom sheet modal for capturing digital signatures
 * Uses react-native-signature-canvas for signature drawing
 */

import { useRef, useState, useCallback, useEffect, useMemo } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ActivityIndicator,
  Dimensions,
  Animated,
  PanResponder,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SignatureScreen, { SignatureViewRef } from "react-native-signature-canvas";
import * as Haptics from "expo-haptics";
import { X, RotateCcw, Check, AlertTriangle } from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";
import { useDeviceType } from "@/utils/responsive";
import { logger } from "@/utils/logger";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

interface SignatureCaptureProps {
  /** Whether the modal is visible */
  visible: boolean;
  /** Callback when modal should close */
  onClose: () => void;
  /** Callback when signature is confirmed - can be async */
  onConfirm: (signatureBase64: string) => void | Promise<void>;
  /** Callback when an error occurs during confirmation */
  onError?: (error: Error) => void;
  /** Whether submission is in progress */
  isSubmitting?: boolean;
  /** Title for the modal */
  title?: string;
  /** Subtitle/instructions */
  subtitle?: string;
  /** Whether the signer is a minor (shows warning) */
  isMinor?: boolean;
  /** Minor title message to display */
  minorMessage?: string;
  /** Minor description text */
  minorDescription?: string;
  /** Understood button text */
  understoodButtonText?: string;
  /** Sign here placeholder text */
  signHereText?: string;
  /** Confirm button text */
  confirmButtonText?: string;
}

export function SignatureCapture({
  visible,
  onClose,
  onConfirm,
  onError,
  isSubmitting = false,
  title = "Sign Document",
  subtitle = "Please sign below",
  isMinor = false,
  minorMessage = "Guardian signature required",
  minorDescription = "Since you are under 18 years old, this document must be signed by a guardian. Please visit our office with a parent or guardian to sign the document.",
  understoodButtonText = "Understood",
  signHereText = "Sign here",
  confirmButtonText = "Confirm Signature",
}: SignatureCaptureProps) {
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();
  const { isTablet, width: screenWidth } = useDeviceType();
  const styles = useSignatureStyles(isTablet, screenWidth);
  const signatureRef = useRef<SignatureViewRef>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const [isEmpty, setIsEmpty] = useState(true);
  const [isSigning, setIsSigning] = useState(false);
  const [isReadingSignature, setIsReadingSignature] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [webViewReady, setWebViewReady] = useState(false);
  const [webViewKey, setWebViewKey] = useState(0); // Key to force re-mount WebView
  const signatureTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxRetries = 3;

  // Animation values
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const [isVisible, setIsVisible] = useState(false);

  // Pan responder for drag to close (only on handle)
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 10,
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            slideAnim.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > 150 || gestureState.vy > 0.5) {
            handleAnimatedClose();
          } else {
            Animated.spring(slideAnim, {
              toValue: 0,
              friction: 8,
              tension: 65,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slideAnim]
  );

  const handleAnimatedClose = useCallback(() => {
    if (isSubmitting || isReadingSignature) return;
    // Clear any pending signature timeout
    if (signatureTimeoutRef.current) {
      clearTimeout(signatureTimeoutRef.current);
      signatureTimeoutRef.current = null;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsVisible(false);
      setIsEmpty(true);
      setIsSigning(false);
      setIsReadingSignature(false);
      setRetryCount(0);
      onClose();
    });
  }, [slideAnim, backdropAnim, onClose, isSubmitting, isReadingSignature]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (signatureTimeoutRef.current) {
        clearTimeout(signatureTimeoutRef.current);
        signatureTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (visible && !isVisible) {
      // Opening: show modal and animate in
      setIsVisible(true);
      setIsReadingSignature(false);
      setRetryCount(0);
      setWebViewReady(false);
      // Force WebView re-mount on iPad to ensure fresh state
      if (isTablet) {
        setWebViewKey((prev) => prev + 1);
      }
      slideAnim.setValue(SCREEN_HEIGHT);
      backdropAnim.setValue(0);

      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 12,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (!visible && isVisible) {
      // Closing: clear any pending timeout and animate out
      if (signatureTimeoutRef.current) {
        clearTimeout(signatureTimeoutRef.current);
        signatureTimeoutRef.current = null;
      }

      const cleanup = () => {
        setIsVisible(false);
        setIsEmpty(true);
        setIsSigning(false);
        setIsReadingSignature(false);
        setRetryCount(0);
        setWebViewReady(false);
      };

      // Safety fallback: if the animation callback doesn't fire
      // (e.g., due to re-renders interrupting the animation),
      // ensure the modal is dismissed after the animation duration
      const safetyTimeout = setTimeout(cleanup, 350);

      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        clearTimeout(safetyTimeout);
        cleanup();
      });
    }
  }, [visible, isVisible, slideAnim, backdropAnim, isTablet]);

  const handleClear = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    signatureRef.current?.clearSignature();
    setIsEmpty(true);
  }, []);

  const handleConfirm = useCallback(() => {
    // Check if WebView is ready on iPad
    if (isTablet && !webViewReady) {
      return;
    }

    if (!signatureRef.current) {
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsReadingSignature(true);

    // Clear any existing timeout
    if (signatureTimeoutRef.current) {
      clearTimeout(signatureTimeoutRef.current);
    }

    // iPad WebView needs more time - add a small delay before reading
    const readDelay = isTablet ? 200 : 0;

    setTimeout(() => {
      // Set a timeout for WebView issues - longer timeout (8s) for iPad
      const timeoutDuration = isTablet ? 8000 : 3000;

      signatureTimeoutRef.current = setTimeout(() => {
        if (retryCount < maxRetries - 1) {
          setRetryCount((prev) => prev + 1);
          signatureRef.current?.readSignature();

          signatureTimeoutRef.current = setTimeout(() => {
            setIsReadingSignature(false);
            setRetryCount(0);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          }, timeoutDuration);
        } else {
          setIsReadingSignature(false);
          setRetryCount(0);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      }, timeoutDuration);

      signatureRef.current?.readSignature();
    }, readDelay);
  }, [retryCount, isTablet, webViewReady]);

  const handleSignatureBegin = useCallback(() => {
    setIsSigning(true);
  }, []);

  const handleSignatureEnd = useCallback(() => {
    setIsSigning(false);
    setIsEmpty(false);
  }, []);

  const handleSignatureOK = useCallback(
    (signature: string) => {
      // Clear the timeout since we got a response
      if (signatureTimeoutRef.current) {
        clearTimeout(signatureTimeoutRef.current);
        signatureTimeoutRef.current = null;
      }

      if (signature) {
        setRetryCount(0);
        setIsReadingSignature(false);

        // Call onConfirm and handle any errors
        // The callback may be async (returns Promise), so we handle it properly
        // Using Promise.resolve to handle both sync and async callbacks
        // Haptic feedback is handled by the caller on success/error, not here
        Promise.resolve(onConfirm(signature))
          .then(() => {
            // Success - callback completed without error
          })
          .catch((error: Error) => {
            // Error occurred during confirmation (e.g., API error)
            // Call the onError callback if provided
            if (onError) {
              onError(error);
            }
          });
      } else {
        // No signature data returned - reset the reading state
        setIsReadingSignature(false);
        setRetryCount(0);
      }
    },
    [onConfirm, onError]
  );

  const handleSignatureEmpty = useCallback(() => {
    setIsEmpty(true);
  }, []);

  const handleWebViewLoadEnd = useCallback(() => {
    setWebViewReady(true);
  }, []);

  // Custom style for the signature canvas (injected as web CSS)
  // Background is always white for consistent signature output to API
  const canvasStyle = `
    .m-signature-pad {
      box-shadow: none;
      border: none;
      margin: 0;
      padding: 0;
    }
    .m-signature-pad--body {
      border: none;
    }
    .m-signature-pad--footer {
      display: none;
    }
    body, html {
      margin: 0;
      padding: 0;
      background-color: #FFFFFF;
    }
    canvas {
      background-color: #FFFFFF;
      border-radius: ${isTablet ? "16px" : "12px"};
    }
  `;

  if (!isVisible && !visible) return null;

  // If minor, show warning instead of signature pad
  if (isMinor) {
    return (
      <Modal
        visible={isVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        presentationStyle={isTablet ? "fullScreen" : "overFullScreen"}
        supportedOrientations={["portrait", "landscape"]}
      >
        <View style={styles.modalContainer}>
          <Animated.View
            style={[
              styles.backdrop,
              { opacity: backdropAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }) },
            ]}
          >
            <Pressable style={styles.backdropPressable} onPress={handleAnimatedClose} />
          </Animated.View>

          <Animated.View
            style={[
              styles.sheet,
              { paddingBottom: insets.bottom + 16 },
              { transform: [{ translateY: slideAnim }] },
            ]}
          >
            {/* Handle for drag */}
            <View {...panResponder.panHandlers} style={styles.handleContainer}>
              <View style={styles.handle} />
            </View>

            {/* Close button */}
            <Pressable style={styles.closeButton} onPress={handleAnimatedClose}>
              <X size={24} color={colors.textSecondary} />
            </Pressable>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
              {/* Minor Warning Content */}
              <View style={styles.minorIconContainer}>
                <AlertTriangle size={isTablet ? 64 : 48} color={colors.warning} />
              </View>
              <Text style={styles.sheetTitle}>{minorMessage}</Text>
              <Text style={styles.minorSubtitle}>{minorDescription}</Text>
              <Pressable
                style={({ pressed }) => [styles.minorButton, pressed && styles.buttonPressed]}
                onPress={handleAnimatedClose}
              >
                <Text style={styles.minorButtonText}>{understoodButtonText}</Text>
              </Pressable>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={isVisible}
      // IMPORTANT: transparent is NOT supported with fullScreen presentationStyle on iPadOS
      // Using overFullScreen on iPad with transparent to avoid the warning and fix modal behavior
      transparent
      animationType="none"
      statusBarTranslucent
      // Use overFullScreen on all devices - it properly supports transparent modals
      // fullScreen + transparent combination is not supported and causes issues on iPad
      presentationStyle="overFullScreen"
      supportedOrientations={["portrait", "landscape"]}
    >
      <View style={styles.modalContainer}>
        <Animated.View
          style={[
            styles.backdrop,
            { opacity: backdropAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }) },
          ]}
        >
          <Pressable style={styles.backdropPressable} onPress={handleAnimatedClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + 16 },
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Handle for drag */}
          <View {...panResponder.panHandlers} style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>

          {/* Header with close and clear buttons */}
          <View style={styles.header}>
            <Pressable
              style={({ pressed }) => [styles.iconButton, pressed && styles.buttonPressed]}
              onPress={handleAnimatedClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              disabled={isSubmitting}
            >
              <X
                size={isTablet ? 28 : 24}
                color={isSubmitting ? colors.textSecondary : colors.text}
              />
            </Pressable>

            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>

            <Pressable
              style={({ pressed }) => [styles.iconButton, pressed && styles.buttonPressed]}
              onPress={handleClear}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              disabled={isSubmitting || isEmpty}
            >
              <RotateCcw
                size={isTablet ? 26 : 22}
                color={isSubmitting || isEmpty ? colors.textSecondary : colors.text}
              />
            </Pressable>
          </View>

          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            scrollEnabled={!isSigning}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Instructions */}
            <Text style={styles.subtitle}>{subtitle}</Text>

            {/* Signature Canvas */}
            <View style={styles.canvasWrapper}>
              <SignatureScreen
                key={isTablet ? webViewKey : undefined}
                ref={signatureRef}
                onBegin={handleSignatureBegin}
                onEnd={handleSignatureEnd}
                onOK={handleSignatureOK}
                onEmpty={handleSignatureEmpty}
                onLoadEnd={handleWebViewLoadEnd}
                onError={(error: Error) => {
                  console.error(
                    "[SignatureCapture] WebView error:",
                    error?.message || String(error)
                  );
                  setIsReadingSignature(false);
                  setRetryCount(0);
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                }}
                webStyle={canvasStyle}
                backgroundColor="#FFFFFF"
                penColor="#000000"
                minWidth={isTablet ? 1.5 : 1}
                maxWidth={isTablet ? 3.5 : 2.5}
                trimWhitespace
                // Use JPEG on iPad for faster encoding (PNG can be very slow on iPadOS WebView)
                imageType={isTablet ? "image/jpeg" : "image/png"}
                dataURL={isTablet ? "data:image/jpeg;base64," : "data:image/png;base64,"}
                webviewContainerStyle={{ flex: 1 }}
                androidHardwareAccelerationDisabled={false}
                // Additional props for better iPad compatibility
                descriptionText="Sign here"
                clearText="Clear"
                confirmText="Confirm"
                nestedScrollEnabled={false}
                // Ensure WebView has proper dimensions
                style={{ flex: 1, width: "100%", height: "100%" }}
                // Custom WebView props for iPad compatibility
                webviewProps={{
                  scrollEnabled: false,
                  bounces: false,
                  // Ensure JavaScript and DOM storage are enabled
                  javaScriptEnabled: true,
                  domStorageEnabled: true,
                  // Allow inline media playback (might help with canvas)
                  allowsInlineMediaPlayback: true,
                  // Disable zoom to prevent gesture conflicts
                  scalesPageToFit: false,
                  // CRITICAL: Handle iOS killing WebView content process (common on iPad)
                  // This callback is triggered when iOS terminates the WebView due to memory pressure
                  onContentProcessDidTerminate: () => {
                    logger.warn("WebView content process terminated - reloading");
                    // Force remount WebView on iPad when process terminates
                    if (isTablet) {
                      setWebViewKey((prev) => prev + 1);
                      setWebViewReady(false);
                    }
                  },
                  // Reduce memory pressure on iPad
                  incognito: isTablet,
                  cacheEnabled: !isTablet,
                  // Ensure proper rendering
                  sharedCookiesEnabled: false,
                  // Force old rendering for better stability
                  androidLayerType: "software",
                }}
              />
            </View>
            <Text style={styles.signHerePlaceholder}>{signHereText}</Text>

            {/* Confirm Button */}
            <Pressable
              style={({ pressed }) => [
                styles.confirmButton,
                (isEmpty || isReadingSignature || (isTablet && !webViewReady)) &&
                  styles.confirmButtonDisabled,
                pressed && !isEmpty && !isSubmitting && !isReadingSignature && styles.buttonPressed,
              ]}
              onPress={handleConfirm}
              disabled={
                isEmpty || isSubmitting || isReadingSignature || (isTablet && !webViewReady)
              }
            >
              {isSubmitting || isReadingSignature ? (
                <ActivityIndicator size={isTablet ? "large" : "small"} color="#FFFFFF" />
              ) : (
                <>
                  <Check size={isTablet ? 24 : 20} color="#FFFFFF" />
                  <Text style={styles.confirmButtonLabel}>{confirmButtonText}</Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const useSignatureStyles = (isTablet: boolean, screenWidth: number) => {
  // Use consistent aspect ratio (3.5:1) across all devices for uniform signatures
  // This ensures signatures render identically on documents regardless of capture device
  const SIGNATURE_ASPECT_RATIO = 3.5; // width:height ratio
  // Use larger canvas for better drawing experience
  const CANVAS_WIDTH = isTablet ? screenWidth - 96 : screenWidth - 48;
  const CANVAS_HEIGHT = Math.round(CANVAS_WIDTH / SIGNATURE_ASPECT_RATIO);

  return createThemedStyles((colors) => ({
    modalContainer: {
      flex: 1,
      justifyContent: "flex-end" as const,
    },
    backdrop: {
      position: "absolute" as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "#000",
    },
    backdropPressable: {
      flex: 1,
    },
    sheet: {
      backgroundColor: colors.sheet,
      borderTopLeftRadius: isTablet ? 32 : 28,
      borderTopRightRadius: isTablet ? 32 : 28,
      paddingHorizontal: isTablet ? 40 : 24,
      maxHeight: SCREEN_HEIGHT * 0.85,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 20,
    },
    scrollContent: {
      paddingBottom: isTablet ? 16 : 8,
    },
    handleContainer: {
      alignItems: "center" as const,
      paddingVertical: isTablet ? 18 : 14,
    },
    handle: {
      width: isTablet ? 50 : 40,
      height: isTablet ? 6 : 5,
      borderRadius: isTablet ? 4 : 3,
      backgroundColor: colors.border,
    },
    closeButton: {
      position: "absolute" as const,
      top: isTablet ? 20 : 16,
      right: isTablet ? 20 : 16,
      width: isTablet ? 44 : 36,
      height: isTablet ? 44 : 36,
      borderRadius: isTablet ? 22 : 18,
      backgroundColor: colors.background,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      zIndex: 10,
    },
    header: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "space-between" as const,
      marginBottom: isTablet ? 12 : 8,
    },
    title: {
      fontSize: isTablet ? 22 : 17,
      fontWeight: "600" as const,
      color: colors.text,
      textAlign: "center" as const,
      flex: 1,
      paddingHorizontal: isTablet ? 12 : 8,
    },
    iconButton: {
      width: isTablet ? 48 : 40,
      height: isTablet ? 48 : 40,
      borderRadius: isTablet ? 24 : 20,
      backgroundColor: colors.background,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    buttonPressed: {
      opacity: 0.7,
    },
    subtitle: {
      fontSize: isTablet ? 18 : 15,
      color: colors.textSecondary,
      textAlign: "center" as const,
      marginBottom: isTablet ? 24 : 16,
    },
    canvasWrapper: {
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT + (isTablet ? 60 : 40), // Extra height for better drawing experience
      borderRadius: isTablet ? 16 : 12,
      borderWidth: isTablet ? 3 : 2,
      borderColor: colors.border,
      borderStyle: "dashed" as const,
      overflow: "hidden" as const,
      backgroundColor: "#FFFFFF", // Always white for consistent signature output
      alignSelf: "center" as const,
    },
    signHerePlaceholder: {
      marginTop: isTablet ? 16 : 12,
      fontSize: isTablet ? 16 : 13,
      color: colors.textSecondary,
      fontStyle: "italic" as const,
      textAlign: "center" as const,
      marginBottom: isTablet ? 28 : 20,
    },
    confirmButton: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      gap: isTablet ? 12 : 8,
      backgroundColor: colors.primary,
      paddingVertical: isTablet ? 20 : 16,
      borderRadius: 999,
    },
    confirmButtonDisabled: {
      backgroundColor: colors.textSecondary,
      opacity: 0.5,
    },
    confirmButtonLabel: {
      fontSize: isTablet ? 20 : 16,
      fontWeight: "600" as const,
      color: "#FFFFFF",
    },
    // Minor warning styles
    sheetTitle: {
      fontSize: isTablet ? 24 : 18,
      fontWeight: "700" as const,
      color: colors.text,
      textAlign: "center" as const,
      marginBottom: isTablet ? 16 : 12,
    },
    minorIconContainer: {
      width: isTablet ? 120 : 80,
      height: isTablet ? 120 : 80,
      borderRadius: isTablet ? 60 : 40,
      backgroundColor: colors.warning + "20",
      alignItems: "center" as const,
      justifyContent: "center" as const,
      alignSelf: "center" as const,
      marginBottom: isTablet ? 24 : 16,
    },
    minorSubtitle: {
      fontSize: isTablet ? 17 : 14,
      color: colors.textSecondary,
      textAlign: "center" as const,
      lineHeight: isTablet ? 24 : 20,
      marginBottom: isTablet ? 28 : 20,
    },
    minorButton: {
      backgroundColor: colors.primary,
      paddingVertical: isTablet ? 18 : 14,
      paddingHorizontal: isTablet ? 40 : 32,
      borderRadius: 999,
      width: "100%" as const,
      alignItems: "center" as const,
    },
    minorButtonText: {
      fontSize: isTablet ? 20 : 16,
      fontWeight: "600" as const,
      color: "#FFFFFF",
    },
  }))();
};

export default SignatureCapture;
