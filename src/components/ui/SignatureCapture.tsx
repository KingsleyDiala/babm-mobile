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

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
// Match admin panel dimensions ratio (600x170) but fit mobile screen
const CANVAS_WIDTH = SCREEN_WIDTH - 48; // 24px padding on each side
const CANVAS_HEIGHT = Math.round((CANVAS_WIDTH * 170) / 600);

interface SignatureCaptureProps {
  /** Whether the modal is visible */
  visible: boolean;
  /** Callback when modal should close */
  onClose: () => void;
  /** Callback when signature is confirmed */
  onConfirm: (signatureBase64: string) => void;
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
  const styles = useSignatureStyles();
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();
  const signatureRef = useRef<SignatureViewRef>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const [isEmpty, setIsEmpty] = useState(true);
  const [isSigning, setIsSigning] = useState(false);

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
    if (isSubmitting) return;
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
      onClose();
    });
  }, [slideAnim, backdropAnim, onClose, isSubmitting]);

  useEffect(() => {
    if (visible && !isVisible) {
      // Opening: show modal and animate in
      setIsVisible(true);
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
      // Closing: animate out and hide modal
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
      });
    }
  }, [visible, isVisible, slideAnim, backdropAnim]);

  const handleClear = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    signatureRef.current?.clearSignature();
    setIsEmpty(true);
  }, []);

  const handleConfirm = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    signatureRef.current?.readSignature();
  }, []);

  const handleSignatureBegin = useCallback(() => {
    setIsSigning(true);
  }, []);

  const handleSignatureEnd = useCallback(() => {
    setIsSigning(false);
    setIsEmpty(false);
  }, []);

  const handleSignatureOK = useCallback(
    (signature: string) => {
      if (signature) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onConfirm(signature);
      }
    },
    [onConfirm]
  );

  const handleSignatureEmpty = useCallback(() => {
    setIsEmpty(true);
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
      border-radius: 12px;
    }
  `;

  if (!isVisible && !visible) return null;

  // If minor, show warning instead of signature pad
  if (isMinor) {
    return (
      <Modal visible={isVisible} transparent animationType="none" statusBarTranslucent>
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
                <AlertTriangle size={48} color={colors.warning} />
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
    <Modal visible={isVisible} transparent animationType="none" statusBarTranslucent>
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
              <X size={24} color={isSubmitting ? colors.textSecondary : colors.text} />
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
                size={22}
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
                ref={signatureRef}
                onBegin={handleSignatureBegin}
                onEnd={handleSignatureEnd}
                onOK={handleSignatureOK}
                onEmpty={handleSignatureEmpty}
                webStyle={canvasStyle}
                backgroundColor="#FFFFFF"
                penColor="#000000"
                minWidth={1}
                maxWidth={2.5}
                trimWhitespace
                imageType="image/png"
                dataURL="data:image/png;base64,"
              />
            </View>
            <Text style={styles.signHerePlaceholder}>{signHereText}</Text>

            {/* Confirm Button */}
            <Pressable
              style={({ pressed }) => [
                styles.confirmButton,
                isEmpty && styles.confirmButtonDisabled,
                pressed && !isEmpty && !isSubmitting && styles.buttonPressed,
              ]}
              onPress={handleConfirm}
              disabled={isEmpty || isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Check size={20} color="#FFFFFF" />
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

const useSignatureStyles = createThemedStyles((colors) => ({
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
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    maxHeight: SCREEN_HEIGHT * 0.75,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  scrollContent: {
    paddingBottom: 8,
  },
  handleContainer: {
    alignItems: "center" as const,
    paddingVertical: 14,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  closeButton: {
    position: "absolute" as const,
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    zIndex: 10,
  },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    marginBottom: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: "600" as const,
    color: colors.text,
    textAlign: "center" as const,
    flex: 1,
    paddingHorizontal: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center" as const,
    marginBottom: 16,
  },
  canvasWrapper: {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT + 40, // Extra height for better drawing experience
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: "dashed" as const,
    overflow: "hidden" as const,
    backgroundColor: "#FFFFFF", // Always white for consistent signature output
    alignSelf: "center" as const,
  },
  signHerePlaceholder: {
    marginTop: 12,
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: "italic" as const,
    textAlign: "center" as const,
    marginBottom: 20,
  },
  confirmButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 999,
  },
  confirmButtonDisabled: {
    backgroundColor: colors.textSecondary,
    opacity: 0.5,
  },
  confirmButtonLabel: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  // Minor warning styles
  sheetTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: colors.text,
    textAlign: "center" as const,
    marginBottom: 12,
  },
  minorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.warning + "20",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    alignSelf: "center" as const,
    marginBottom: 16,
  },
  minorSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center" as const,
    lineHeight: 20,
    marginBottom: 20,
  },
  minorButton: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 999,
    width: "100%" as const,
    alignItems: "center" as const,
  },
  minorButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
}));

export default SignatureCapture;
