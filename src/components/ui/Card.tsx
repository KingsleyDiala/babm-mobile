/**
 * Card Component
 * Container component with consistent styling and shadow
 */

import React from "react";
import { View, StyleSheet, TouchableOpacity, ViewStyle, Pressable } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { spacing, borderRadius, shadows, cardPadding } from "@/theme";

type CardVariant = "default" | "elevated" | "outlined" | "ghost";
type CardPadding = "sm" | "base" | "lg" | "none";

interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  padding?: CardPadding;
  onPress?: () => void;
  style?: ViewStyle;
  testID?: string;
}

export function Card({
  children,
  variant = "default",
  padding = "base",
  onPress,
  style,
  testID,
}: CardProps) {
  const { colors, isDark } = useTheme();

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
    ...(style ? [style] : []),
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        testID={testID}
        style={({ pressed }) => [...cardStyles, pressed && styles.pressed]}
      >
        {children}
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
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
