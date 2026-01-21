/**
 * ConfirmationModal Component
 * Reusable animated confirmation modal for destructive actions and important decisions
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
  StyleSheet,
} from "react-native";
import { AlertTriangle, Trash2, HelpCircle, type LucideIcon } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { Button } from "./Button";
import { createThemedStyles, useStyles } from "@/styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// =============================================================================
// Types
// =============================================================================

export type ConfirmationType = "danger" | "warning" | "info";

export interface ConfirmationModalProps {
  /** Whether the modal is visible */
  visible: boolean;
  /** Type of confirmation - determines icon and color */
  type?: ConfirmationType;
  /** Main title text */
  title: string;
  /** Description message below title */
  message?: string;
  /** Confirm button text */
  confirmText?: string;
  /** Cancel button text */
  cancelText?: string;
  /** Called when confirm is pressed */
  onConfirm: () => void;
  /** Called when cancel is pressed or backdrop tapped */
  onCancel: () => void;
  /** Whether the confirm action is loading */
  isLoading?: boolean;
  /** Whether to close on backdrop press (default: true) */
  closeOnBackdrop?: boolean;
  /** Whether to trigger haptic feedback (default: true) */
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

const TYPE_CONFIG: Record<ConfirmationType, TypeConfig> = {
  danger: {
    icon: Trash2,
    colorKey: "error",
    hapticType: Haptics.NotificationFeedbackType.Warning,
  },
  warning: {
    icon: AlertTriangle,
    colorKey: "warning",
    hapticType: Haptics.NotificationFeedbackType.Warning,
  },
  info: {
    icon: HelpCircle,
    colorKey: "primary",
    hapticType: Haptics.NotificationFeedbackType.Success,
  },
};

// =============================================================================
// Component
// =============================================================================

export function ConfirmationModal({
  visible,
  type = "danger",
  title,
  message,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
  isLoading = false,
  closeOnBackdrop = true,
  enableHaptics = true,
  testID,
}: ConfirmationModalProps) {
  const styles = useModalStyles();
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

  // Handle confirm with animation
  const handleConfirm = useCallback(() => {
    if (isLoading) return;
    animateOut(onConfirm);
  }, [animateOut, onConfirm, isLoading]);

  // Handle cancel with animation
  const handleCancel = useCallback(() => {
    if (isLoading) return;
    animateOut(onCancel);
  }, [animateOut, onCancel, isLoading]);

  // Handle backdrop press
  const handleBackdropPress = useCallback(() => {
    if (closeOnBackdrop && !isLoading) {
      handleCancel();
    }
  }, [closeOnBackdrop, handleCancel, isLoading]);

  // Trigger entry animation when modal becomes visible
  useEffect(() => {
    if (visible) {
      animateIn();
    }
  }, [visible, animateIn]);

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
      onRequestClose={handleCancel}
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
              <IconComponent size={32} color="#FFFFFF" strokeWidth={2.5} />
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
            {/* Confirm Button */}
            <Button
              title={confirmText || "Confirm"}
              onPress={handleConfirm}
              variant="solid"
              color={type === "danger" ? "danger" : "primary"}
              fullWidth
              loading={isLoading}
              disabled={isLoading}
              style={styles.confirmButton}
            />
            {/* Cancel Button */}
            <Button
              title={cancelText || "Cancel"}
              onPress={handleCancel}
              variant="ghost"
              fullWidth
              disabled={isLoading}
              style={styles.cancelButton}
            />
          </Animated.View>
        </Animated.View>
      </View>
    </RNModal>
  );
}

// =============================================================================
// Styles
// =============================================================================

const useModalStyles = createThemedStyles((colors) => ({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  backdropTouchable: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  modalContainer: {
    backgroundColor: colors.card,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    width: "100%",
    maxWidth: SCREEN_WIDTH - 32,
    alignItems: "center",
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  iconInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  contentContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: SCREEN_WIDTH * 0.7,
  },
  buttonContainer: {
    width: "100%",
  },
  confirmButton: {
    borderRadius: 12,
  },
  cancelButton: {
    marginTop: 8,
    borderRadius: 12,
  },
}));

export default ConfirmationModal;
