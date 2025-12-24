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
import { createThemedStyles } from "@/styles";
import { useStyles } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";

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

const useButtonStyles = createThemedStyles(() => ({
  baseContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  contentWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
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
  const { colors, palette, spacing, fontSize, fontWeight } = useStyles();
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

  const getVariantStyles = (): { container: ViewStyle; text: TextStyle } => {
    switch (variant) {
      case "primary":
        return {
          container: {
            backgroundColor: disabled ? colors.disabled : colors.primary,
          },
          text: {
            color: palette.common.white,
          },
        };
      case "secondary":
        return {
          container: {
            backgroundColor: disabled ? colors.disabled : colors.primaryNavy,
          },
          text: {
            color: palette.common.white,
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
            color: palette.common.white,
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
            height: 32,
            paddingHorizontal: spacing[3],
          },
          text: {
            fontSize: fontSize.sm,
            fontWeight: fontWeight.semibold,
          },
        };
      case "lg":
        return {
          container: {
            height: 48,
            paddingHorizontal: spacing[6],
          },
          text: {
            fontSize: fontSize.base,
            fontWeight: fontWeight.semibold,
          },
        };
      case "md":
      default:
        return {
          container: {
            height: 40,
            paddingHorizontal: spacing[4],
          },
          text: {
            fontSize: fontSize.base,
            fontWeight: fontWeight.semibold,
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
        style={[
          styles.baseContainer,
          sizeStyles.container,
          variantStyles.container,
          fullWidth && styles.fullWidth,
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
          <View style={styles.contentWrapper}>
            {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
            <Text style={[styles.text, sizeStyles.text, variantStyles.text, textStyle]}>
              {title}
            </Text>
            {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}
