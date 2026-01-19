/**
 * BlurHeader Component
 * Frosted glass header with blur effect (matching BlurTabBar style)
 * Supports fixed position so content scrolls underneath
 */

import { View, Text, Pressable, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { useTheme } from "@/hooks/useTheme";
import { iconSizes } from "@/styles";

interface BlurHeaderProps {
  /** Screen title (centered) */
  title?: string;
  /** Whether to show back button (default: true) */
  showBackButton?: boolean;
  /** Custom back action (default: router.back()) */
  onBackPress?: () => void;
  /** Right side action component */
  rightAction?: React.ReactNode;
  /** Override blur intensity (0-100) */
  intensity?: number;
  /** Whether header is positioned absolutely (default: true for scroll-under effect) */
  absolute?: boolean;
}

export function BlurHeader({
  title,
  showBackButton = true,
  onBackPress,
  rightAction,
  intensity,
  absolute = true,
}: BlurHeaderProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  // Blur intensity based on theme (matching BlurTabBar)
  const blurIntensity = intensity ?? (isDark ? 40 : 60);

  // Header height including safe area
  const headerHeight = 56 + insets.top;

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  return (
    <View
      style={[
        styles.container,
        absolute && styles.absolute,
        { height: headerHeight, paddingTop: insets.top },
      ]}
    >
      {/* Blur background */}
      <BlurView
        intensity={blurIntensity}
        tint={isDark ? "dark" : "light"}
        style={StyleSheet.absoluteFill}
      />

      {/* Glass overlay for extra depth (matching BlurTabBar) */}
      <View
        style={[
          styles.glassOverlay,
          {
            backgroundColor: isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(255, 255, 255, 0.7)",
          },
        ]}
      />

      {/* Bottom border line */}
      <View
        style={[
          styles.bottomBorder,
          {
            backgroundColor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)",
          },
        ]}
      />

      {/* Header content */}
      <View style={styles.content}>
        {/* Left: Back Button */}
        <View style={styles.leftContainer}>
          {showBackButton && (
            <Pressable
              style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
              onPress={handleBack}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <View
                style={[
                  styles.backButtonCircle,
                  {
                    backgroundColor: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.06)",
                  },
                ]}
              >
                <ChevronLeft size={iconSizes.md} color={colors.text} />
              </View>
            </Pressable>
          )}
        </View>

        {/* Center: Title */}
        <View style={styles.centerContainer}>
          {title && (
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
          )}
        </View>

        {/* Right: Action */}
        <View style={styles.rightContainer}>{rightAction}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    zIndex: 100,
  },
  absolute: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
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
  content: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  leftContainer: {
    width: 48,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
  },
  rightContainer: {
    width: 48,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  backButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
  },
});

export default BlurHeader;
