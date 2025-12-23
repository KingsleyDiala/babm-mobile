/**
 * QuickActionButton Component
 * Action button for dashboard quick actions with icon and label
 */

import { TouchableOpacity, Text, StyleSheet, ViewStyle, Animated } from "react-native";
import { useRef } from "react";
import { useTheme } from "@/hooks/useTheme";
import { spacing, textStyles, borderRadius } from "@/theme";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";

type QuickActionVariant = "primary" | "outline";

interface QuickActionButtonProps {
  /** Icon to display */
  icon: React.ReactNode;
  /** Button label text */
  label: string;
  /** Press handler */
  onPress: () => void;
  /** Visual variant */
  variant?: QuickActionVariant;
  /** Custom container style */
  style?: ViewStyle;
  /** Disabled state */
  disabled?: boolean;
  /** Test ID for testing */
  testID?: string;
}

export function QuickActionButton({
  icon,
  label,
  onPress,
  variant = "outline",
  style,
  disabled = false,
  testID,
}: QuickActionButtonProps) {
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

  const isPrimary = variant === "primary";

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      activeOpacity={0.8}
      testID={testID}
    >
      <Animated.View
        style={[
          styles.container,
          {
            backgroundColor: isPrimary ? colors.primary : colors.card,
            borderColor: isPrimary ? colors.primary : colors.border,
            opacity: disabled ? 0.5 : 1,
            transform: [{ scale: scaleAnim }],
          },
          style,
        ]}
      >
        {icon}
        <Text
          style={[styles.label, { color: isPrimary ? colors.common.white : colors.text }]}
          numberOfLines={2}
        >
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    minHeight: 100,
    gap: spacing.sm,
  },
  label: {
    ...textStyles.captionSmall,
    fontWeight: "500",
    textAlign: "center",
  },
});
