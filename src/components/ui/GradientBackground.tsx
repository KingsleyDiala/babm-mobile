/**
 * Gradient Background Component
 * Displays a pre-rendered blur circle PNG at the bottom-right of screens
 */

import { View, Image, StyleSheet } from "react-native";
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
    <View style={styles.container} pointerEvents="none">
      <Image
        source={require("../../../assets/images/blur-circle.png")}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            right: -size / 3,
            bottom: -size / 3,
            opacity,
          },
        ]}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  image: {
    position: "absolute",
  },
});
