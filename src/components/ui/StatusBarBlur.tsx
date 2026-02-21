/**
 * StatusBarBlur Component
 * Frosted glass blur effect for the status bar/notch area
 * Creates Apple-style liquid glass effect at the top of screens
 * Matches BlurTabBar styling exactly
 */

import { StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/hooks/useTheme";

interface StatusBarBlurProps {
  /** Override blur intensity (0-100) */
  intensity?: number;
  /** Whether to show the bottom border line */
  showBorder?: boolean;
}

export function StatusBarBlur({ intensity, showBorder = true }: StatusBarBlurProps) {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();

  // Blur intensity based on theme - higher for glassier effect in dark mode
  const blurIntensity = intensity ?? (isDark ? 30 : 25);

  // Height matches the status bar / notch area exactly
  const height = insets.top;

  return (
    <View style={[styles.container, { height }]}>
      {/* Blur background - stronger blur for glass effect */}
      <BlurView
        intensity={blurIntensity}
        tint={isDark ? "dark" : "light"}
        style={StyleSheet.absoluteFill}
      />

      {/* Glass overlay - reduced opacity for more transparency to see blurred content */}
      <View
        style={[
          styles.glassOverlay,
          {
            backgroundColor: isDark
              ? "rgba(18, 18, 18, 0.35)" // Dark background with lower opacity for glass effect
              : "rgba(232, 237, 242, 0.6)", // Light background with transparency
          },
        ]}
      />

      {/* Bottom border line - matching BlurTabBar's top border */}
      {showBorder && (
        <View
          style={[
            styles.bottomBorder,
            {
              backgroundColor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)",
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    overflow: "hidden",
    zIndex: 9999,
    elevation: 9999,
  },
  glassOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomBorder: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
});
