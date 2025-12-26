/**
 * BookingProgress Component
 * Step indicator for the booking wizard
 */

import { useEffect, useRef } from "react";
import { View, Text, Animated, ViewStyle, StyleSheet } from "react-native";
import { Check } from "lucide-react-native";

import { useStyles, spacing } from "@/styles";
import type { BookingStep } from "@/store/booking.atom";

interface BookingProgressProps {
  /** Current step */
  currentStep: BookingStep;
  /** Custom style */
  style?: ViewStyle;
  /** Test ID */
  testID?: string;
}

interface StepInfo {
  key: BookingStep;
  label: string;
  number: number;
}

const STEPS: StepInfo[] = [
  { key: "lesson-type", label: "Typ", number: 1 },
  { key: "instructor", label: "Fahrlehrer", number: 2 },
  { key: "datetime", label: "Termin", number: 3 },
  { key: "confirm", label: "Bestaetigen", number: 4 },
];

interface StepDotProps {
  step: StepInfo;
  status: "completed" | "current" | "upcoming";
  isLast: boolean;
}

function StepDot({ step, status, isLast }: StepDotProps) {
  const { colors, palette } = useStyles();
  const scaleAnim = useRef(new Animated.Value(status === "upcoming" ? 0.9 : 1)).current;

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

  return (
    <View style={styles.stepContainer}>
      {/* Dot */}
      <Animated.View style={[styles.dot, getDotStyle(), { transform: [{ scale: scaleAnim }] }]}>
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
        {step.label}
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
    </View>
  );
}

export function BookingProgress({ currentStep, style, testID }: BookingProgressProps) {
  const { colors } = useStyles();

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
            status={getStepStatus(index)}
            isLast={index === STEPS.length - 1}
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
