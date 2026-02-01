/**
 * Button Component
 * Primary UI button with multiple variants, colors, sizes, and animations
 *
 * Variants:
 * - solid (default): Filled background with white text
 * - outline: Transparent with colored border and text
 * - ghost: Transparent with colored text, no border
 * - soft: Light colored background with colored text
 *
 * Colors:
 * - primary (default): Navy blue
 * - secondary: Cyan
 * - danger: Red
 * - success: Green
 * - warning: Orange
 *
 * Sizes:
 * - sm: Compact (padding 12, fontSize 14)
 * - md (default): Standard (padding 16, fontSize 16) - matches logout button
 * - lg: Large (padding 20, fontSize 18)
 */

import React, { useRef } from "react";
import { Pressable, Text, ActivityIndicator, ViewStyle, TextStyle, Animated } from "react-native";
import { createThemedStyles } from "@/styles";
import { useStyles } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";

type ButtonVariant = "solid" | "outline" | "ghost" | "soft";
type ButtonColor = "primary" | "secondary" | "danger" | "success" | "warning";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  title: string;
  onPress: () => void;
  /** Button style variant. Defaults to "solid" */
  variant?: ButtonVariant;
  /** Button color scheme. Defaults to "primary" */
  color?: ButtonColor;
  /** Button size. Defaults to "md" */
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  testID?: string;
  /** Accessibility label for screen readers. Defaults to title if not provided */
  accessibilityLabel?: string;
  /** Accessibility hint describing what happens when pressed */
  accessibilityHint?: string;
}

const useButtonStyles = createThemedStyles(() => ({
  baseContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    gap: 8,
  },
  text: {
    textAlign: "center",
  },
  fullWidth: {
    width: "100%",
  },
}));

export function Button({
  title,
  onPress,
  variant = "solid",
  color = "primary",
  size = "md",
  disabled = false,
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  testID,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const { colors } = useStyles();
  const styles = useButtonStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.pressed,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  // Get the color value based on color prop
  const getColorValue = (): string => {
    switch (color) {
      case "primary":
        return colors.primary;
      case "secondary":
        return colors.primaryNavy;
      case "danger":
        return colors.error;
      case "success":
        return colors.success;
      case "warning":
        return colors.warning;
      default:
        return colors.primary;
    }
  };

  const colorValue = getColorValue();

  const getVariantStyles = (): { container: ViewStyle; text: TextStyle } => {
    switch (variant) {
      case "solid":
        return {
          container: {
            backgroundColor: disabled ? colors.disabled : colorValue,
          },
          text: {
            color: "#FFFFFF",
          },
        };
      case "outline":
        return {
          container: {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: disabled ? colors.disabled : colorValue,
          },
          text: {
            color: disabled ? colors.textTertiary : colorValue,
          },
        };
      case "ghost":
        return {
          container: {
            backgroundColor: "transparent",
          },
          text: {
            color: disabled ? colors.textTertiary : colorValue,
          },
        };
      case "soft":
        return {
          container: {
            backgroundColor: disabled ? colors.disabled + "20" : colorValue + "15",
          },
          text: {
            color: disabled ? colors.textTertiary : colorValue,
          },
        };
      default:
        return {
          container: {},
          text: {},
        };
    }
  };

  const getSizeStyles = (): { container: ViewStyle; text: TextStyle } => {
    switch (size) {
      case "sm":
        return {
          container: {
            paddingVertical: 10,
            paddingHorizontal: 16,
          },
          text: {
            fontSize: 14,
            fontWeight: "600",
          },
        };
      case "lg":
        return {
          container: {
            paddingVertical: 18,
            paddingHorizontal: 28,
          },
          text: {
            fontSize: 18,
            fontWeight: "600",
          },
        };
      case "md":
      default:
        // Default matches the logout button style: padding 16, fontSize 16
        return {
          container: {
            paddingVertical: 16,
            paddingHorizontal: 24,
          },
          text: {
            fontSize: 16,
            fontWeight: "600",
          },
        };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();

  // Get the appropriate loading indicator color
  const loadingColor = variant === "solid" ? "#FFFFFF" : (variantStyles.text.color as string);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      testID={testID}
      style={[fullWidth && styles.fullWidth, style]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{
        disabled: disabled,
        busy: loading,
      }}
    >
      <Animated.View
        style={[
          styles.baseContainer,
          sizeStyles.container,
          variantStyles.container,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={loadingColor} size="small" />
        ) : (
          <>
            {leftIcon}
            <Text style={[styles.text, sizeStyles.text, variantStyles.text, textStyle]}>
              {title}
            </Text>
            {rightIcon}
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

export default Button;
