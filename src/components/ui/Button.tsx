/**
 * Button Component
 * Primary UI button with multiple variants, states, and animations
 */

import React, { useRef } from "react";
import {
  Pressable,
  Text,
  ActivityIndicator,
  View,
  ViewStyle,
  TextStyle,
  Animated,
} from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { buttonHeights, textStyles } from "@/theme";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";
import { cn } from "@/utils/cn";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  testID?: string;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  testID,
}: ButtonProps) {
  const { colors } = useTheme();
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

  const getVariantStyles = (): { container: ViewStyle; text: TextStyle } => {
    switch (variant) {
      case "primary":
        return {
          container: {
            backgroundColor: disabled ? colors.disabled : colors.primary,
          },
          text: {
            color: colors.common.white,
          },
        };
      case "secondary":
        return {
          container: {
            backgroundColor: disabled ? colors.disabled : colors.secondary,
          },
          text: {
            color: colors.common.white,
          },
        };
      case "outline":
        return {
          container: {
            backgroundColor: "transparent",
            borderWidth: 1,
            borderColor: disabled ? colors.disabled : colors.primary,
          },
          text: {
            color: disabled ? colors.textTertiary : colors.primary,
          },
        };
      case "ghost":
        return {
          container: {
            backgroundColor: "transparent",
          },
          text: {
            color: disabled ? colors.textTertiary : colors.primary,
          },
        };
      case "danger":
        return {
          container: {
            backgroundColor: disabled ? colors.disabled : colors.error,
          },
          text: {
            color: colors.common.white,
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
            height: buttonHeights.sm,
            paddingHorizontal: 12, // spacing.md
          },
          text: {
            ...textStyles.buttonSmall,
          },
        };
      case "lg":
        return {
          container: {
            height: buttonHeights.lg,
            paddingHorizontal: 24, // spacing.xl
          },
          text: {
            ...textStyles.button,
          },
        };
      case "md":
      default:
        return {
          container: {
            height: buttonHeights.base,
            paddingHorizontal: 16, // spacing.base
          },
          text: {
            ...textStyles.button,
          },
        };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      testID={testID}
    >
      <Animated.View
        className={cn("flex-row items-center justify-center rounded-3xl", fullWidth && "w-full")}
        style={[
          sizeStyles.container,
          variantStyles.container,
          { transform: [{ scale: scaleAnim }] },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            color={variantStyles.text.color}
            size={size === "sm" ? "small" : "small"}
          />
        ) : (
          <View className="flex-row items-center justify-center">
            {leftIcon && <View className="mr-2">{leftIcon}</View>}
            <Text className="text-center" style={[sizeStyles.text, variantStyles.text, textStyle]}>
              {title}
            </Text>
            {rightIcon && <View className="ml-2">{rightIcon}</View>}
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}
