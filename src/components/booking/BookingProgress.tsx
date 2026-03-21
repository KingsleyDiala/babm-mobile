/**
 * BookingProgress Component
 * Step indicator for the booking wizard
 * Completed steps are clickable to navigate back
 */

import { useEffect, useRef } from "react";
import { View, Text, Animated, Pressable, ViewStyle, StyleSheet } from "react-native";
import { Check } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useStyles, spacing } from "@/styles";
import type { BookingStep } from "@/store/booking.atom";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";
import { useTranslation } from "@/i18n";

interface BookingProgressProps {
  /** Current step */
  currentStep: BookingStep;
  /** Step press handler - only called for completed steps */
  onStepPress?: (step: BookingStep) => void;
  /** Custom style */
  style?: ViewStyle;
  /** Test ID */
  testID?: string;
}

interface StepInfo {
  key: BookingStep;
  labelKey: string;
  number: number;
}

const STEPS: StepInfo[] = [
  { key: "lesson-type", labelKey: "student.booking.progress.lessonType", number: 1 },
  { key: "instructor", labelKey: "student.booking.progress.instructor", number: 2 },
  { key: "datetime", labelKey: "student.booking.progress.datetime", number: 3 },
  { key: "confirm", labelKey: "student.booking.progress.confirm", number: 4 },
];

interface StepDotProps {
  step: StepInfo;
  label: string;
  status: "completed" | "current" | "upcoming";
  isLast: boolean;
  onPress?: () => void;
}

function StepDot({ step, label, status, isLast, onPress }: StepDotProps) {
  const { colors, palette } = useStyles();
  const scaleAnim = useRef(new Animated.Value(status === "upcoming" ? 0.9 : 1)).current;
  const pressScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animate scale when status changes
    Animated.spring(scaleAnim, {
      toValue: status === "current" ? 1.1 : 1,
      friction: 6,
      tension: 100,
      useNativeDriver: true,
    }).start();
  }, [status, scaleAnim]);

  // Determine background color based on status (no animation to avoid native driver conflict)
  const getDotStyle = () => {
    if (status === "completed") {
      return { backgroundColor: colors.primary, borderColor: colors.primary };
    }
    if (status === "current") {
      return { backgroundColor: colors.primary, borderColor: colors.primary };
    }
    return { backgroundColor: colors.surface, borderColor: colors.border };
  };

  const handlePressIn = () => {
    if (status === "completed" && onPress) {
      Animated.timing(pressScaleAnim, {
        toValue: SCALE.pressed,
        duration: ANIMATION_DURATION.instant,
        useNativeDriver: true,
      }).start();
    }
  };

  const handlePressOut = () => {
    Animated.timing(pressScaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    if (status === "completed" && onPress) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress();
    }
  };

  const isClickable = status === "completed" && onPress;

  return (
    <Pressable
      style={styles.stepContainer}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!isClickable}
    >
      {/* Dot */}
      <Animated.View
        style={[
          styles.dot,
          getDotStyle(),
          {
            transform: [{ scale: Animated.multiply(scaleAnim, pressScaleAnim) }],
          },
        ]}
      >
        {status === "completed" ? (
          <Check size={14} color={palette.common.white} strokeWidth={3} />
        ) : (
          <Text
            style={[
              styles.dotNumber,
              { color: colors.textSecondary },
              status === "current" && { color: palette.common.white },
              status === "upcoming" && { color: colors.textTertiary },
            ]}
          >
            {step.number}
          </Text>
        )}
      </Animated.View>

      {/* Label */}
      <Text
        style={[
          styles.label,
          { color: colors.textTertiary },
          status === "current" && { color: colors.primary, fontWeight: "600" },
          status === "completed" && { color: colors.textSecondary },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>

      {/* Connector line */}
      {!isLast && (
        <View style={styles.connectorContainer}>
          <View
            style={[
              styles.connector,
              { backgroundColor: colors.border },
              status === "completed" && { backgroundColor: colors.primary },
            ]}
          />
        </View>
      )}
    </Pressable>
  );
}

export function BookingProgress({ currentStep, onStepPress, style, testID }: BookingProgressProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Get current step index
  const currentIndex = STEPS.findIndex((s) => s.key === currentStep);

  // Determine status for each step
  const getStepStatus = (stepIndex: number): "completed" | "current" | "upcoming" => {
    if (currentStep === "success") return "completed";
    if (stepIndex < currentIndex) return "completed";
    if (stepIndex === currentIndex) return "current";
    return "upcoming";
  };

  // Don't show progress on success step
  if (currentStep === "success") {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }, style]} testID={testID}>
      <View style={styles.stepsRow}>
        {STEPS.map((step, index) => (
          <StepDot
            key={step.key}
            step={step}
            label={t(step.labelKey)}
            status={getStepStatus(index)}
            isLast={index === STEPS.length - 1}
            onPress={onStepPress ? () => onStepPress(step.key) : undefined}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    marginBottom: spacing[4],
  },
  stepsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  stepContainer: {
    alignItems: "center",
    flex: 1,
    position: "relative",
  },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  dotNumber: {
    fontSize: 14,
    fontWeight: "700",
  },
  label: {
    marginTop: spacing[1],
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
  },
  connectorContainer: {
    position: "absolute",
    top: 16,
    left: "50%",
    right: "-50%",
    height: 2,
    zIndex: -1,
  },
  connector: {
    flex: 1,
    height: 2,
    marginHorizontal: spacing[1],
  },
});

export default BookingProgress;
