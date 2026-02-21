/**
 * Card Component
 * Container component with consistent styling, shadow, and animations
 */

import React, { useRef } from "react";
import { View, ViewStyle, Pressable, StyleProp, Animated } from "react-native";
import { useStyles } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";

type CardVariant = "default" | "elevated" | "outlined" | "ghost";
type CardPadding = "none" | "xs" | "sm" | "base" | "md" | "lg" | "xl";

export interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  padding?: CardPadding;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Card({
  children,
  variant = "default",
  padding = "base",
  onPress,
  disabled = false,
  style,
  testID,
}: CardProps) {
  const { colors, shadows, spacing, borderRadius } = useStyles();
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

  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case "elevated":
        return {
          backgroundColor: colors.card,
        };
      case "outlined":
        return {
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        };
      case "ghost":
        return {
          backgroundColor: "transparent",
        };
      case "default":
      default:
        return {
          backgroundColor: colors.card,
        };
    }
  };

  const getPaddingValue = (): number => {
    switch (padding) {
      case "none":
        return 0;
      case "xs":
        return spacing[1];
      case "sm":
        return spacing[2];
      case "md":
        return spacing[3];
      case "lg":
        return spacing[5];
      case "xl":
        return spacing[6];
      case "base":
      default:
        return spacing[4];
    }
  };

  const getShadowStyle = (): ViewStyle => {
    if (variant === "ghost") return shadows.none;
    if (variant === "elevated") return shadows.md;
    // Default and outlined both get shadow for better visibility
    return shadows.base;
  };

  const cardStyle: ViewStyle = {
    borderRadius: borderRadius.base,
    overflow: "hidden",
    ...getVariantStyle(),
    padding: getPaddingValue(),
    ...getShadowStyle(),
    ...(disabled && { opacity: 0.6 }),
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        testID={testID}
      >
        <Animated.View style={[cardStyle, style, { transform: [{ scale: scaleAnim }] }]}>
          {children}
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <View style={[cardStyle, style]} testID={testID}>
      {children}
    </View>
  );
}
