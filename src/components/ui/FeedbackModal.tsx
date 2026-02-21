/**
 * FeedbackModal Component
 * Reusable animated feedback modal for success, error, warning, and info states
 * Features smooth entry/exit animations with spring physics
 */

import { useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  Modal as RNModal,
  Animated,
  TouchableWithoutFeedback,
  Dimensions,
  ViewStyle,
  StyleSheet,
} from "react-native";
import { CheckCircle, XCircle, AlertTriangle, Info, type LucideIcon } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { Button } from "./Button";
import { createThemedStyles, useStyles } from "@/styles";
import { useDeviceType } from "@/utils/responsive";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// =============================================================================
// Types
// =============================================================================

export type FeedbackType = "success" | "error" | "warning" | "info";

export interface FeedbackModalProps {
  /** Whether the modal is visible */
  visible: boolean;
  /** Type of feedback - determines icon and color */
  type: FeedbackType;
  /** Main title text */
  title: string;
  /** Description message below title */
  message?: string;
  /** Primary button text */
  buttonText?: string;
  /** Called when the modal is dismissed (button press or backdrop tap) */
  onDismiss: () => void;
  /** Optional secondary button text */
  secondaryButtonText?: string;
  /** Optional secondary button action */
  onSecondaryPress?: () => void;
  /** Whether to close on backdrop press (default: true) */
  closeOnBackdrop?: boolean;
  /** Whether to auto-dismiss after a delay (in ms, 0 = disabled) */
  autoDismissDelay?: number;
  /** Whether to trigger haptic feedback based on type */
  enableHaptics?: boolean;
  /** Test ID for testing */
  testID?: string;
}

// =============================================================================
// Constants
// =============================================================================

const ANIMATION_DURATION_IN = 300;
const ANIMATION_DURATION_OUT = 200;

interface TypeConfig {
  icon: LucideIcon;
  colorKey: keyof ReturnType<typeof useStyles>["colors"];
  hapticType: Haptics.NotificationFeedbackType;
}

const TYPE_CONFIG: Record<FeedbackType, TypeConfig> = {
  success: {
    icon: CheckCircle,
    colorKey: "success",
    hapticType: Haptics.NotificationFeedbackType.Success,
  },
  error: {
    icon: XCircle,
    colorKey: "error",
    hapticType: Haptics.NotificationFeedbackType.Error,
  },
  warning: {
    icon: AlertTriangle,
    colorKey: "warning",
    hapticType: Haptics.NotificationFeedbackType.Warning,
  },
  info: {
    icon: Info,
    colorKey: "primary",
    hapticType: Haptics.NotificationFeedbackType.Success,
  },
};

// =============================================================================
// Component
// =============================================================================

export function FeedbackModal({
  visible,
  type,
  title,
  message,
  buttonText,
  onDismiss,
  secondaryButtonText,
  onSecondaryPress,
  closeOnBackdrop = true,
  autoDismissDelay = 0,
  enableHaptics = true,
  testID,
}: FeedbackModalProps) {
  const { isTablet } = useDeviceType();
  const styles = useModalStyles(isTablet);
  const { colors, shadows } = useStyles();

  // Animation refs
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.8)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentSlide = useRef(new Animated.Value(20)).current;

  // Track if modal is currently animating
  const isAnimating = useRef(false);
  const hasPlayedEntry = useRef(false);

  // Get config for current type
  const config = TYPE_CONFIG[type];
  const IconComponent = config.icon;
  const iconColor = colors[config.colorKey];

  // Entry animation
  const animateIn = useCallback(() => {
    if (isAnimating.current || hasPlayedEntry.current) return;
    isAnimating.current = true;
    hasPlayedEntry.current = true;

    // Trigger haptic feedback
    if (enableHaptics) {
      Haptics.notificationAsync(config.hapticType);
    }

    // Reset values
    backdropOpacity.setValue(0);
    modalScale.setValue(0.8);
    modalOpacity.setValue(0);
    iconScale.setValue(0);
    contentOpacity.setValue(0);
    contentSlide.setValue(20);

    // Backdrop fade in
    Animated.timing(backdropOpacity, {
      toValue: 1,
      duration: ANIMATION_DURATION_IN,
      useNativeDriver: true,
    }).start();

    // Modal entrance
    Animated.parallel([
      Animated.spring(modalScale, {
        toValue: 1,
        friction: 8,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: ANIMATION_DURATION_IN,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Icon bounce
      Animated.spring(iconScale, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }).start();

      // Content slide up
      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(contentSlide, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        isAnimating.current = false;
      });
    });
  }, [
    backdropOpacity,
    modalScale,
    modalOpacity,
    iconScale,
    contentOpacity,
    contentSlide,
    enableHaptics,
    config.hapticType,
  ]);

  // Exit animation
  const animateOut = useCallback(
    (callback?: () => void) => {
      if (isAnimating.current) return;
      isAnimating.current = true;

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: ANIMATION_DURATION_OUT,
          useNativeDriver: true,
        }),
        Animated.timing(modalScale, {
          toValue: 0.9,
          duration: ANIMATION_DURATION_OUT,
          useNativeDriver: true,
        }),
        Animated.timing(modalOpacity, {
          toValue: 0,
          duration: ANIMATION_DURATION_OUT,
          useNativeDriver: true,
        }),
      ]).start(() => {
        isAnimating.current = false;
        hasPlayedEntry.current = false;
        callback?.();
      });
    },
    [backdropOpacity, modalScale, modalOpacity]
  );

  // Handle dismiss with animation
  const handleDismiss = useCallback(() => {
    animateOut(onDismiss);
  }, [animateOut, onDismiss]);

  // Handle backdrop press
  const handleBackdropPress = useCallback(() => {
    if (closeOnBackdrop) {
      handleDismiss();
    }
  }, [closeOnBackdrop, handleDismiss]);

  // Trigger entry animation when modal becomes visible
  useEffect(() => {
    if (visible) {
      animateIn();
    }
  }, [visible, animateIn]);

  // Auto-dismiss timer
  useEffect(() => {
    if (visible && autoDismissDelay > 0) {
      const timer = setTimeout(() => {
        handleDismiss();
      }, autoDismissDelay);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [visible, autoDismissDelay, handleDismiss]);

  // Reset entry flag when modal is closed
  useEffect(() => {
    if (!visible) {
      hasPlayedEntry.current = false;
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleDismiss}
      testID={testID}
    >
      {/* Animated Backdrop */}
      <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
        <TouchableWithoutFeedback onPress={handleBackdropPress}>
          <View style={styles.backdropTouchable} />
        </TouchableWithoutFeedback>
      </Animated.View>

      {/* Modal Container */}
      <View style={styles.centerContainer} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.modalContainer,
            shadows.xl,
            {
              opacity: modalOpacity,
              transform: [{ scale: modalScale }],
            },
          ]}
        >
          {/* Icon */}
          <Animated.View
            style={[
              styles.iconContainer,
              { backgroundColor: `${iconColor}15`, transform: [{ scale: iconScale }] },
            ]}
          >
            <View style={[styles.iconInner, { backgroundColor: iconColor }]}>
              <IconComponent size={isTablet ? 40 : 32} color="#FFFFFF" strokeWidth={2.5} />
            </View>
          </Animated.View>

          {/* Content */}
          <Animated.View
            style={[
              styles.contentContainer,
              {
                opacity: contentOpacity,
                transform: [{ translateY: contentSlide }],
              },
            ]}
          >
            <Text style={styles.title}>{title}</Text>
            {message && <Text style={styles.message}>{message}</Text>}
          </Animated.View>

          {/* Buttons */}
          <Animated.View
            style={[
              styles.buttonContainer,
              {
                opacity: contentOpacity,
                transform: [{ translateY: contentSlide }],
              },
            ]}
          >
            {buttonText && (
              <Button
                title={buttonText}
                onPress={handleDismiss}
                fullWidth
                style={styles.primaryButton as ViewStyle}
              />
            )}
            {secondaryButtonText && onSecondaryPress && (
              <Button
                title={secondaryButtonText}
                onPress={() => {
                  animateOut(onSecondaryPress);
                }}
                variant="ghost"
                fullWidth
                style={styles.secondaryButton as ViewStyle}
              />
            )}
          </Animated.View>
        </Animated.View>
      </View>
    </RNModal>
  );
}

// =============================================================================
// Styles
// =============================================================================

const useModalStyles = (isTablet: boolean) =>
  createThemedStyles((colors) => ({
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(0, 0, 0, 0.5)",
    },
    backdropTouchable: {
      flex: 1,
    },
    centerContainer: {
      flex: 1,
      // Center vertically on iPad, bottom-aligned on phone
      justifyContent: isTablet ? "center" : "flex-end",
      alignItems: "center",
      paddingHorizontal: isTablet ? 40 : 16,
      paddingBottom: isTablet ? 0 : 34, // Safe area for bottom on phones
    },
    modalContainer: {
      backgroundColor: colors.card,
      borderRadius: isTablet ? 28 : 24,
      paddingHorizontal: isTablet ? 40 : 24,
      paddingTop: isTablet ? 48 : 32,
      paddingBottom: isTablet ? 40 : 24,
      width: "100%",
      // Limit width on iPad for better readability
      maxWidth: isTablet ? 480 : SCREEN_WIDTH - 32,
      alignItems: "center",
    },
    iconContainer: {
      width: isTablet ? 100 : 80,
      height: isTablet ? 100 : 80,
      borderRadius: isTablet ? 50 : 40,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: isTablet ? 32 : 24,
    },
    iconInner: {
      width: isTablet ? 72 : 56,
      height: isTablet ? 72 : 56,
      borderRadius: isTablet ? 36 : 28,
      justifyContent: "center",
      alignItems: "center",
    },
    contentContainer: {
      alignItems: "center",
      marginBottom: isTablet ? 32 : 24,
    },
    title: {
      fontSize: isTablet ? 28 : 22,
      fontWeight: "700",
      color: colors.text,
      textAlign: "center",
      marginBottom: isTablet ? 12 : 8,
    },
    message: {
      fontSize: isTablet ? 18 : 15,
      color: colors.textSecondary,
      textAlign: "center",
      lineHeight: isTablet ? 28 : 22,
      maxWidth: isTablet ? 400 : SCREEN_WIDTH * 0.7,
    },
    buttonContainer: {
      width: "100%",
    },
    primaryButton: {
      borderRadius: isTablet ? 16 : 12,
      minHeight: isTablet ? 56 : undefined,
    },
    secondaryButton: {
      marginTop: isTablet ? 12 : 8,
      borderRadius: isTablet ? 16 : 12,
      minHeight: isTablet ? 56 : undefined,
    },
  }))();

export default FeedbackModal;
