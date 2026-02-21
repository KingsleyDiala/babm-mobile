/**
 * ProgressBar Component
 * Linear progress indicator with optional label
 */

import { View, Text, ViewStyle } from "react-native";
import { createThemedStyles, useStyles } from "@/styles";

type ProgressVariant = "primary" | "secondary" | "success" | "warning" | "error";
type ProgressSize = "sm" | "md" | "lg";

interface ProgressBarProps {
  progress: number; // 0-100
  variant?: ProgressVariant;
  size?: ProgressSize;
  showLabel?: boolean;
  labelPosition?: "top" | "right" | "inside";
  label?: string;
  style?: ViewStyle;
  testID?: string;
}

const useProgressBarStyles = createThemedStyles((colors) => ({
  topLabelContainer: {},
  labelText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 4,
  },
  rowContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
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
  insideLabel: {
    fontSize: 10,
    fontWeight: "600",
    position: "absolute",
    left: 8,
    top: 0,
    bottom: 0,
    color: "#FFFFFF",
  },
  rightLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 8,
    minWidth: 40,
    textAlign: "right",
  },
}));

export function ProgressBar({
  progress,
  variant = "primary",
  size = "md",
  showLabel = false,
  labelPosition = "right",
  label,
  style,
  testID,
}: ProgressBarProps) {
  const { colors } = useStyles();
  const styles = useProgressBarStyles();

  // Clamp progress between 0 and 100
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  const getVariantColor = (): string => {
    switch (variant) {
      case "secondary":
        return colors.primary;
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
  const displayLabel = label ?? `${Math.round(clampedProgress)}%`;

  const trackStyle: ViewStyle = {
    height,
    backgroundColor: colors.surface,
    borderRadius: height / 2,
  };

  const fillStyle: ViewStyle = {
    width: `${clampedProgress}%`,
    height,
    backgroundColor: progressColor,
    borderRadius: height / 2,
  };

  const renderProgress = () => (
    <View style={[styles.track, trackStyle]}>
      <View style={[styles.fill, fillStyle as ViewStyle]} />
      {showLabel && labelPosition === "inside" && size === "lg" && (
        <Text style={styles.insideLabel}>{displayLabel}</Text>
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
      <View style={[styles.topLabelContainer, style]} testID={testID}>
        <View>
          <Text style={styles.labelText}>{displayLabel}</Text>
        </View>
        {renderProgress()}
      </View>
    );
  }

  return (
    <View style={[styles.rowContainer, style]} testID={testID}>
      {renderProgress()}
      <Text style={styles.rightLabel}>{displayLabel}</Text>
    </View>
  );
}
