/**
 * Gradient Background Component
 * Displays a pre-rendered blur circle PNG at the bottom-right of screens
 */

import { View, Image } from "react-native";
import { useTheme } from "@/hooks/useTheme";

interface GradientBackgroundProps {
  /** Size of the blur circle */
  size?: number;
}

export function GradientBackground({ size = 384 }: GradientBackgroundProps) {
  const { isDark } = useTheme();

  // Adjust opacity based on theme
  const opacity = isDark ? 0.5 : 0.8;

  return (
    <View className="absolute inset-0 overflow-hidden" pointerEvents="none">
      <Image
        source={require("../../../assets/images/blur-circle.png")}
        className="absolute"
        style={{
          width: size,
          height: size,
          right: -size / 3,
          bottom: -size / 3,
          opacity,
        }}
        resizeMode="contain"
      />
    </View>
  );
}
