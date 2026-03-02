/**
 * BottomSheet Component
 * Modal drawer that slides up from the bottom with smooth animations
 *
 * Features:
 * - Drag-to-dismiss gesture support
 * - Animated backdrop and slide transitions
 * - Keyboard avoiding behavior
 * - Haptic feedback on interactions
 * - Accessibility labels and hints
 */

import React, { useEffect, useRef, useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  Animated,
  Dimensions,
  PanResponder,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ScrollView,
  AccessibilityInfo,
  GestureResponderEvent,
  PanResponderGestureState,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius, common } from "@/styles";

// Constants
const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const MAX_HEIGHT_RATIO = 0.85;
const DISMISS_THRESHOLD_DISTANCE = 100;
const DISMISS_THRESHOLD_VELOCITY = 0.5;
const ANIMATION_DURATION_CLOSE = 280;
const ANIMATION_DURATION_BACKDROP = 250;
const SPRING_CONFIG = {
  friction: 12,
  tension: 50,
} as const;

// Animation configs
const CLOSE_ANIMATION_CONFIG = {
  toValue: SCREEN_HEIGHT,
  duration: ANIMATION_DURATION_CLOSE,
  useNativeDriver: true,
} as const;

const BACKDROP_FADE_OUT_CONFIG = {
  toValue: 0,
  duration: ANIMATION_DURATION_BACKDROP,
  useNativeDriver: true,
} as const;

export interface BottomSheetProps {
  /** Whether the bottom sheet is visible */
  visible: boolean;
  /** Callback when the sheet should close */
  onClose: () => void;
  /** Callback fired after the sheet Modal is fully dismissed (animation complete + Modal unmounted) */
  onDismissed?: () => void;
  /** Sheet title */
  title?: string;
  /** Sheet subtitle (displayed below title) */
  subtitle?: string;
  /** Content to display in the sheet */
  children: React.ReactNode;
  /** Height of the sheet (default: auto based on content, max 85%) */
  height?: number | "auto";
  /** Whether to show the close button (default: true) */
  showCloseButton?: boolean;
  /** Whether to show the drag handle (default: true) */
  showHandle?: boolean;
  /** Footer content (buttons, etc.) */
  footer?: React.ReactNode;
  /** Whether scrolling is enabled in the content area (default: true) */
  scrollEnabled?: boolean;
  /** Test ID for testing purposes */
  testID?: string;
}

export function BottomSheet({
  visible,
  onClose,
  onDismissed,
  title,
  subtitle,
  children,
  height = "auto",
  showCloseButton = true,
  showHandle = true,
  footer,
  scrollEnabled = true,
  testID,
}: BottomSheetProps) {
  const styles = useSheetStyles();
  const { colors, iconSizes } = useStyles();
  const insets = useSafeAreaInsets();

  // Internal modal visibility (controls actual Modal component)
  const [modalVisible, setModalVisible] = useState(false);

  // Animation values
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  // Track if close animation is in progress to prevent double-close
  const isClosing = useRef(false);

  // Memoized backdrop opacity interpolation
  const backdropOpacity = useMemo(
    () =>
      backdropAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 0.5],
      }),
    [backdropAnim]
  );

  // Keep a stable ref to onDismissed to avoid re-creating animateOut
  const onDismissedRef = useRef(onDismissed);
  onDismissedRef.current = onDismissed;

  // Animate out then hide modal
  const animateOut = useCallback(
    (shouldCallOnClose: boolean) => {
      if (isClosing.current) return;
      isClosing.current = true;

      // Haptic feedback on close
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      Animated.parallel([
        Animated.timing(slideAnim, CLOSE_ANIMATION_CONFIG),
        Animated.timing(backdropAnim, BACKDROP_FADE_OUT_CONFIG),
      ]).start(() => {
        isClosing.current = false;
        setModalVisible(false);
        // Only call onClose if triggered by user interaction (not by visible prop change)
        if (shouldCallOnClose) {
          onClose();
        }
        // Notify parent that the Modal is fully dismissed
        onDismissedRef.current?.();
      });
    },
    [slideAnim, backdropAnim, onClose]
  );

  // User-initiated close (backdrop tap, close button, drag)
  const handleAnimatedClose = useCallback(() => {
    animateOut(true);
  }, [animateOut]);

  // Handle visibility prop changes
  useEffect(() => {
    if (visible && !modalVisible) {
      // Opening: show modal immediately, then animate in
      setModalVisible(true);
      isClosing.current = false;

      // Reset animation values
      slideAnim.setValue(SCREEN_HEIGHT);
      backdropAnim.setValue(0);

      // Announce for accessibility
      AccessibilityInfo.announceForAccessibility(
        title ? `${title} sheet opened` : "Bottom sheet opened"
      );

      // Smooth entrance with spring animation
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          ...SPRING_CONFIG,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: ANIMATION_DURATION_BACKDROP,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (!visible && modalVisible && !isClosing.current) {
      // Closing: animate out, then hide modal (don't call onClose since parent already knows)
      animateOut(false);
    }
  }, [visible, modalVisible, slideAnim, backdropAnim, title, animateOut]);

  // Memoized pan responder for drag-to-dismiss
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (
          _: GestureResponderEvent,
          gestureState: PanResponderGestureState
        ) => gestureState.dy > 10,
        onPanResponderMove: (_: GestureResponderEvent, gestureState: PanResponderGestureState) => {
          // Only allow dragging downward
          if (gestureState.dy > 0) {
            slideAnim.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (
          _: GestureResponderEvent,
          gestureState: PanResponderGestureState
        ) => {
          const shouldDismiss =
            gestureState.dy > DISMISS_THRESHOLD_DISTANCE ||
            gestureState.vy > DISMISS_THRESHOLD_VELOCITY;

          if (shouldDismiss) {
            handleAnimatedClose();
          } else {
            // Snap back to open position
            Animated.spring(slideAnim, {
              toValue: 0,
              friction: 8,
              tension: 65,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [slideAnim, handleAnimatedClose]
  );

  // Memoized computed values
  const sheetHeight = height === "auto" ? undefined : height;
  const maxHeight = SCREEN_HEIGHT * MAX_HEIGHT_RATIO;
  const paddingBottom = insets.bottom + spacing[4];

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      onRequestClose={handleAnimatedClose}
      statusBarTranslucent
      testID={testID}
    >
      <View style={styles.container}>
        {/* Backdrop - tapping dismisses the sheet */}
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable
            style={styles.backdropPressable}
            onPress={handleAnimatedClose}
            accessibilityRole="button"
            accessibilityLabel="Close bottom sheet"
            accessibilityHint="Tap to dismiss the bottom sheet"
          />
        </Animated.View>

        {/* Sheet container with keyboard avoiding behavior */}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                maxHeight,
                height: sheetHeight,
                paddingBottom,
                transform: [{ translateY: slideAnim }],
              },
            ]}
            accessibilityRole="none"
            accessibilityViewIsModal
          >
            {/* Drag handle */}
            {showHandle && (
              <View
                {...panResponder.panHandlers}
                style={styles.handleContainer}
                accessibilityRole="button"
                accessibilityLabel="Drag handle"
                accessibilityHint="Drag down to close the sheet"
              >
                <View style={styles.handle} />
              </View>
            )}

            {/* Header with title, subtitle and close button */}
            {(title || subtitle || showCloseButton) && (
              <View style={styles.header}>
                <View style={styles.headerTextContainer}>
                  {title && (
                    <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
                      {title}
                    </Text>
                  )}
                  {subtitle && (
                    <Text style={styles.subtitle} numberOfLines={2}>
                      {subtitle}
                    </Text>
                  )}
                </View>
                {showCloseButton && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.closeButton,
                      pressed && styles.closeButtonPressed,
                    ]}
                    onPress={handleAnimatedClose}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    accessibilityHint="Closes the bottom sheet"
                  >
                    <X size={iconSizes.base} color={colors.textSecondary} />
                  </Pressable>
                )}
              </View>
            )}

            {/* Scrollable content area */}
            <ScrollView
              style={styles.scrollContent}
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
              bounces={false}
              nestedScrollEnabled
              scrollEnabled={scrollEnabled}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>

            {/* Optional footer for action buttons */}
            {footer && <View style={styles.footer}>{footer}</View>}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// Styles using theme-aware createThemedStyles
const useSheetStyles = createThemedStyles((colors, isDark) => ({
  container: {
    flex: 1,
    justifyContent: "flex-end" as const,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: common.black,
  },
  backdropPressable: {
    flex: 1,
  },
  keyboardView: {
    justifyContent: "flex-end" as const,
  },
  sheet: {
    backgroundColor: colors.sheet,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    shadowColor: common.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  handleContainer: {
    alignItems: "center" as const,
    paddingVertical: spacing[3],
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.border,
  },
  header: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    justifyContent: "space-between" as const,
    paddingHorizontal: spacing[5],
    paddingBottom: spacing[4],
    borderBottomWidth: isDark ? StyleSheet.hairlineWidth : 1,
    borderBottomColor: colors.border,
  },
  headerTextContainer: {
    flex: 1,
    paddingRight: spacing[3],
  },
  title: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing[1],
    lineHeight: 20,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  closeButtonPressed: {
    opacity: 0.7,
  },
  scrollContent: {
    flexShrink: 1,
  },
  content: {
    padding: spacing[5],
    paddingBottom: spacing[2],
  },
  footer: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
}));

export default BottomSheet;
