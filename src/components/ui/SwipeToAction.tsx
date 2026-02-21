/**
 * SwipeToAction Component
 * A swipeable button for confirming important actions
 * Features: Haptic feedback, completion states, hint animation, disabled state
 */

import { View, Text, Animated, ActivityIndicator, PanResponder } from "react-native";
import { useRef, useEffect, useCallback, useState } from "react";
import { CheckCircle, ChevronRight } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles } from "@/styles";

const SCREEN_WIDTH = 350; // Default, will be updated by onLayout

interface SwipeToActionProps {
  /** Label shown before swiping */
  label: string;
  /** Label shown after successful swipe (default: "Erfolgreich!") */
  successLabel?: string;
  /** Callback when swipe is completed - can be async to show loading state */
  onComplete: () => void | Promise<void>;
  /** Visual variant: primary (blue/green) or danger (red) */
  variant?: "primary" | "danger";
  /** Show loading state */
  isLoading?: boolean;
  /** Disable the swipe action */
  disabled?: boolean;
  /** Label shown when disabled (default: "Bitte zuerst unterschreiben") */
  disabledLabel?: string;
}

export function SwipeToAction({
  label,
  successLabel = "Erfolgreich!",
  onComplete,
  variant = "primary",
  isLoading = false,
  disabled = false,
  disabledLabel = "Bitte zuerst unterschreiben",
}: SwipeToActionProps) {
  const styles = useSwipeStyles();
  const { colors } = useStyles();

  const translateX = useRef(new Animated.Value(0)).current;
  const hintAnim = useRef(new Animated.Value(0)).current;
  const successAnim = useRef(new Animated.Value(0)).current;
  const [containerWidth, setContainerWidth] = useState(SCREEN_WIDTH - 48);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [internalLoading, setInternalLoading] = useState(false);
  const hintIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const thumbWidth = 64;

  // Combined loading state (from prop or internal)
  const isLoadingState = isLoading || internalLoading;

  // Use refs for values accessed in PanResponder to avoid stale closures
  const isLoadingRef = useRef(isLoadingState);
  const isCompletedRef = useRef(isCompleted);
  const disabledRef = useRef(disabled);
  const containerWidthRef = useRef(containerWidth);
  const onCompleteRef = useRef(onComplete);

  // Keep refs in sync with props/state
  useEffect(() => {
    isLoadingRef.current = isLoadingState;
  }, [isLoadingState]);

  useEffect(() => {
    isCompletedRef.current = isCompleted;
  }, [isCompleted]);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  useEffect(() => {
    containerWidthRef.current = containerWidth;
  }, [containerWidth]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const bgColor = variant === "danger" ? colors.error : colors.primary;
  const successColor = variant === "danger" ? colors.error : colors.success;

  // Calculate maxTranslate dynamically - uses ref for PanResponder
  const getMaxTranslate = useCallback(() => {
    return Math.max(1, containerWidthRef.current - thumbWidth - 8);
  }, []);

  // Hint animation - subtle bounce to indicate swipe (only when not disabled)
  useEffect(() => {
    if (isCompleted || isLoadingState || disabled) return;

    const runHintAnimation = () => {
      if (isDragging || isCompleted || disabled) return;
      Animated.sequence([
        Animated.timing(hintAnim, {
          toValue: 24,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(hintAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
      ]).start();
    };

    const initialTimeout = setTimeout(runHintAnimation, 800);
    hintIntervalRef.current = setInterval(runHintAnimation, 2500);

    return () => {
      clearTimeout(initialTimeout);
      if (hintIntervalRef.current) {
        clearInterval(hintIntervalRef.current);
      }
    };
  }, [hintAnim, isCompleted, isLoadingState, isDragging, disabled]);

  // Create panResponder once and use refs to access current values
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () =>
        !isLoadingRef.current && !isCompletedRef.current && !disabledRef.current,
      // Capture touch on the thumb immediately to prevent ScrollView from getting it
      onStartShouldSetPanResponderCapture: () =>
        !isLoadingRef.current && !isCompletedRef.current && !disabledRef.current,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only capture if not loading, not completed, not disabled
        if (isLoadingRef.current || isCompletedRef.current || disabledRef.current) return false;
        // Very forgiving vertical tolerance (4:1 ratio - horizontal must be 4x vertical)
        // This allows significant vertical wobble during horizontal swipes
        const isHorizontalSwipe = Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 4;
        return isHorizontalSwipe && Math.abs(gestureState.dx) > 8;
      },
      // Capture horizontal moves before ScrollView can intercept
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        if (isLoadingRef.current || isCompletedRef.current || disabledRef.current) return false;
        // Lower threshold for capture to grab horizontal intent early
        const isHorizontalSwipe = Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 2;
        return isHorizontalSwipe && Math.abs(gestureState.dx) > 5;
      },
      // Never allow the gesture to be taken away once we have it
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        setIsDragging(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        hintAnim.stopAnimation();
        hintAnim.setValue(0);
        if (hintIntervalRef.current) {
          clearInterval(hintIntervalRef.current);
          hintIntervalRef.current = null;
        }
      },
      onPanResponderMove: (_, gestureState) => {
        const maxTranslate = Math.max(1, containerWidthRef.current - thumbWidth - 8);
        const newX = Math.max(0, Math.min(gestureState.dx, maxTranslate));
        translateX.setValue(newX);
      },
      onPanResponderRelease: (_, gestureState) => {
        setIsDragging(false);
        const maxTranslate = Math.max(1, containerWidthRef.current - thumbWidth - 8);

        // Check if swipe is complete (70% threshold for easier completion)
        if (gestureState.dx >= maxTranslate * 0.7) {
          // Snap to end and show loading state while we await the callback
          Animated.spring(translateX, {
            toValue: maxTranslate,
            friction: 8,
            tension: 40,
            useNativeDriver: true,
          }).start(() => {
            if (isCompletedRef.current) return;

            // Show loading state while awaiting the callback
            setInternalLoading(true);
            isLoadingRef.current = true;

            // Execute the callback and handle success/failure
            const executeCompletion = async () => {
              try {
                await onCompleteRef.current();
                // Success - show completed state
                setInternalLoading(false);
                isLoadingRef.current = false;
                setIsCompleted(true);
                isCompletedRef.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Animated.timing(successAnim, {
                  toValue: 1,
                  duration: 300,
                  useNativeDriver: true,
                }).start();
              } catch {
                // Failure - reset to initial state
                setInternalLoading(false);
                isLoadingRef.current = false;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Animated.spring(translateX, {
                  toValue: 0,
                  friction: 8,
                  tension: 40,
                  useNativeDriver: true,
                }).start();
              }
            };

            executeCompletion();
          });
        } else {
          // Reset to start
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          Animated.spring(translateX, {
            toValue: 0,
            friction: 8,
            tension: 40,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        setIsDragging(false);
        Animated.spring(translateX, {
          toValue: 0,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  // Combined translateX with hint animation (only when not dragging)
  const displayTranslateX = isDragging ? translateX : Animated.add(translateX, hintAnim);

  const maxTranslate = getMaxTranslate();

  return (
    <View
      style={[
        styles.swipeContainer,
        {
          backgroundColor: isCompleted ? successColor : bgColor + "20",
          opacity: disabled ? 0.5 : 1,
        },
      ]}
      onLayout={(e) => {
        const width = e.nativeEvent.layout.width;
        if (width > 0 && width !== containerWidth) {
          setContainerWidth(width);
        }
      }}
    >
      {/* Background progress fill */}
      {!isCompleted && (
        <Animated.View
          style={[
            styles.swipeProgressFill,
            {
              backgroundColor: bgColor,
              transform: [
                {
                  translateX: translateX.interpolate({
                    inputRange: [0, maxTranslate],
                    outputRange: [-containerWidth, 0],
                    extrapolate: "clamp",
                  }),
                },
              ],
            },
          ]}
        />
      )}

      {/* Label - fades out as thumb moves */}
      {!isCompleted && (
        <Animated.Text
          style={[
            styles.swipeLabel,
            {
              color: bgColor,
              opacity: translateX.interpolate({
                inputRange: [0, maxTranslate * 0.4],
                outputRange: [1, 0],
                extrapolate: "clamp",
              }),
            },
          ]}
        >
          {disabled ? disabledLabel : label}
        </Animated.Text>
      )}

      {/* Success label - centered when completed */}
      {isCompleted && (
        <Animated.View
          style={[
            styles.swipeSuccessContainer,
            {
              opacity: successAnim,
              transform: [
                {
                  scale: successAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <CheckCircle size={24} color="#FFFFFF" />
          <Text style={styles.swipeSuccessLabel}>{successLabel}</Text>
        </Animated.View>
      )}

      {/* Thumb - only show when not completed */}
      {!isCompleted && !isLoadingState && (
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.swipeThumb,
            {
              backgroundColor: disabled ? colors.textSecondary : bgColor,
              transform: [{ translateX: displayTranslateX }],
            },
          ]}
        >
          <ChevronRight size={28} color="#FFFFFF" />
        </Animated.View>
      )}

      {/* Loading state */}
      {isLoadingState && !isCompleted && (
        <View style={[styles.swipeThumb, { backgroundColor: bgColor }]}>
          <ActivityIndicator size="small" color="#FFFFFF" />
        </View>
      )}
    </View>
  );
}

const useSwipeStyles = createThemedStyles(() => ({
  swipeContainer: {
    height: 72,
    borderRadius: 36,
    overflow: "hidden",
    justifyContent: "center",
  },
  swipeProgressFill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: "100%",
    borderRadius: 36,
  },
  swipeLabel: {
    position: "absolute",
    left: 80,
    right: 20,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "600",
  },
  swipeSuccessContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  swipeSuccessLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  swipeThumb: {
    position: "absolute",
    left: 4,
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
}));

export default SwipeToAction;
