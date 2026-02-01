/**
 * QuickActionButton Component
 * Action button for dashboard quick actions with icon and label
 */

import { TouchableOpacity, Text, ViewStyle, Animated } from "react-native";
import { useRef } from "react";
import { useIconColors } from "@/hooks/useIconColors";
import { useStyles } from "@/styles";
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
  /** Accessibility label for screen readers. Defaults to label if not provided */
  accessibilityLabel?: string;
  /** Accessibility hint describing the action */
  accessibilityHint?: string;
}

export function QuickActionButton({
  icon,
  label,
  onPress,
  variant = "outline",
  style,
  disabled = false,
  testID,
  accessibilityLabel,
  accessibilityHint,
}: QuickActionButtonProps) {
  const iconColors = useIconColors();
  const { colors, spacing, borderRadius, palette } = useStyles();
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
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{
        disabled: disabled,
      }}
    >
      <Animated.View
        style={[
          {
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: spacing[5],
            paddingHorizontal: spacing[3],
            borderRadius: borderRadius.lg,
            borderWidth: 1,
            minHeight: 100,
            gap: spacing[2],
            backgroundColor: isPrimary ? palette.primary.DEFAULT : colors.card,
            borderColor: isPrimary ? palette.primary.DEFAULT : colors.border,
            opacity: disabled ? 0.5 : 1,
            transform: [{ scale: scaleAnim }],
          },
          style,
        ]}
      >
        {icon}
        <Text
          style={{
            fontSize: 12,
            fontWeight: "500",
            textAlign: "center",
            color: isPrimary ? iconColors.white : iconColors.text,
          }}
          numberOfLines={2}
        >
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}
