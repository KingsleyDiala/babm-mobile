/**
 * ProgressBar Component
 * Linear progress indicator with optional label
 */

import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, withTiming, Easing } from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { spacing, borderRadius, textStyles } from "@/theme";

type ProgressVariant = "primary" | "secondary" | "success" | "warning" | "error";
type ProgressSize = "sm" | "md" | "lg";

interface ProgressBarProps {
  progress: number; // 0-100
  variant?: ProgressVariant;
  size?: ProgressSize;
  showLabel?: boolean;
  labelPosition?: "top" | "right" | "inside";
  label?: string;
  animated?: boolean;
  style?: ViewStyle;
  testID?: string;
}

export function ProgressBar({
  progress,
  variant = "primary",
  size = "md",
  showLabel = false,
  labelPosition = "right",
  label,
  animated = true,
  style,
  testID,
}: ProgressBarProps) {
  const { colors } = useTheme();

  // Clamp progress between 0 and 100
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  const getVariantColor = (): string => {
    switch (variant) {
      case "secondary":
        return colors.secondary;
      case "success":
        return colors.success;
      case "warning":
        return colors.warning;
      case "error":
        return colors.error;
      case "primary":
      default:
        return colors.primary;
    }
  };

  const getHeight = (): number => {
    switch (size) {
      case "sm":
        return 4;
      case "lg":
        return 12;
      case "md":
      default:
        return 8;
    }
  };

  const progressColor = getVariantColor();
  const height = getHeight();

  const animatedStyle = useAnimatedStyle(() => {
    return {
      width: animated
        ? withTiming(`${clampedProgress}%`, {
            duration: 500,
            easing: Easing.out(Easing.cubic),
          })
        : `${clampedProgress}%`,
    };
  }, [clampedProgress, animated]);

  const displayLabel = label ?? `${Math.round(clampedProgress)}%`;

  const renderProgress = () => (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: colors.surface,
          borderRadius: height / 2,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            height,
            backgroundColor: progressColor,
            borderRadius: height / 2,
          },
          animatedStyle,
        ]}
      />
      {showLabel && labelPosition === "inside" && size === "lg" && (
        <Text style={[styles.insideLabel, { color: colors.common.white }]}>{displayLabel}</Text>
      )}
    </View>
  );

  if (!showLabel) {
    return (
      <View style={style} testID={testID}>
        {renderProgress()}
      </View>
    );
  }

  if (labelPosition === "top") {
    return (
      <View style={style} testID={testID}>
        <View style={styles.topLabelContainer}>
          <Text style={[styles.label, { color: colors.text }]}>{displayLabel}</Text>
        </View>
        {renderProgress()}
      </View>
    );
  }

  return (
    <View style={[styles.horizontalContainer, style]} testID={testID}>
      {renderProgress()}
      <Text style={[styles.rightLabel, { color: colors.textSecondary }]}>{displayLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flex: 1,
    overflow: "hidden",
    position: "relative",
  },
  fill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
  },
  horizontalContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  topLabelContainer: {
    marginBottom: spacing.xs,
  },
  label: {
    ...textStyles.labelSmall,
  },
  rightLabel: {
    ...textStyles.caption,
    marginLeft: spacing.sm,
    minWidth: 40,
    textAlign: "right",
  },
  insideLabel: {
    ...textStyles.captionSmall,
    fontWeight: "600",
    position: "absolute",
    left: spacing.sm,
    top: 0,
    bottom: 0,
    textAlignVertical: "center",
  },
});
