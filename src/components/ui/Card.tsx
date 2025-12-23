/**
 * Card Component
 * Container component with consistent styling, shadow, and animations
 */

import React, { useRef } from "react";
import { View, StyleSheet, ViewStyle, Pressable, StyleProp, Animated } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { borderRadius, shadows, cardPadding } from "@/theme";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";

type CardVariant = "default" | "elevated" | "outlined" | "ghost";
type CardPadding = "sm" | "base" | "lg" | "none";

interface CardProps {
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

  const getVariantStyles = (): ViewStyle => {
    switch (variant) {
      case "elevated":
        return {
          backgroundColor: colors.card,
          ...shadows.md,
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
          ...shadows.base,
        };
    }
  };

  const getPaddingValue = (): number => {
    switch (padding) {
      case "sm":
        return cardPadding.sm;
      case "lg":
        return cardPadding.lg;
      case "none":
        return 0;
      case "base":
      default:
        return cardPadding.base;
    }
  };

  const cardStyles: ViewStyle[] = [
    styles.container,
    getVariantStyles(),
    { padding: getPaddingValue() },
    style as ViewStyle,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        testID={testID}
      >
        <Animated.View
          style={[cardStyles, disabled && styles.disabled, { transform: [{ scale: scaleAnim }] }]}
        >
          {children}
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <View style={cardStyles} testID={testID}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.base,
    overflow: "hidden",
  },
  disabled: {
    opacity: 0.6,
  },
});
