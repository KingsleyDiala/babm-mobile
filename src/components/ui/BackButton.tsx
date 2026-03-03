/**
 * BackButton Component
 * Reusable back button matching the BlurredHeaderScreen header style.
 * 44x44 circular button with ChevronLeft, spring scale animation, and haptic feedback.
 *
 * Use this for screens that don't use BlurredHeaderScreen but need the same back button.
 */

import { useRef } from "react";
import { Pressable, Animated, useColorScheme } from "react-native";
import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useStyles } from "@/styles";

interface BackButtonProps {
  /** Custom back action (default: router.back()) */
  onPress?: () => void;
  /** Accessibility label for screen readers */
  accessibilityLabel?: string;
}

export function BackButton({ onPress, accessibilityLabel }: BackButtonProps) {
  const { colors } = useStyles();
  const colorScheme = useColorScheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      tension: 150,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (onPress) {
      onPress();
    } else {
      router.back();
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colorScheme === "dark" ? "rgba(255,255,255,0.18)" : "#FFFFFF",
        }}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        <ChevronLeft size={26} color={colors.text} strokeWidth={2.5} />
      </Pressable>
    </Animated.View>
  );
}

export default BackButton;
