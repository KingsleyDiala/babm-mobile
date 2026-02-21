/**
 * BlurTabBar Component
 * Custom tab bar with theme-aware styling
 * - Light mode: Frosted glass effect (Apple liquid glass style) using expo-blur
 * - Dark mode: Solid background for better contrast and readability
 */

import { View, TouchableOpacity, StyleSheet, Platform, Text } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";

import { useTheme } from "@/hooks/useTheme";

interface BlurTabBarProps extends BottomTabBarProps {
  /** Override blur intensity (0-100) */
  intensity?: number;
}

export function BlurTabBar({ state, descriptors, navigation, intensity }: BlurTabBarProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  // Calculate proper bottom padding for tab bar
  const bottomPadding = Platform.OS === "ios" ? Math.max(insets.bottom, 16) : 12;
  const tabBarHeight = 60 + bottomPadding;

  // Blur intensity based on theme
  const blurIntensity = intensity ?? (isDark ? 40 : 60);

  const handleTabPress = (route: (typeof state.routes)[number], isFocused: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const event = navigation.emit({
      type: "tabPress",
      target: route.key,
      canPreventDefault: true,
    });

    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  };

  const handleTabLongPress = (route: (typeof state.routes)[number]) => {
    navigation.emit({
      type: "tabLongPress",
      target: route.key,
    });
  };

  return (
    <View
      style={[
        styles.container,
        {
          height: tabBarHeight,
          paddingBottom: bottomPadding,
        },
      ]}
    >
      {/* Background - solid in dark mode, blur in light mode */}
      {isDark ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.card }]} />
      ) : (
        <>
          {/* Blur background */}
          <BlurView intensity={blurIntensity} tint="light" style={StyleSheet.absoluteFill} />

          {/* Glass overlay for extra depth */}
          <View
            style={[
              styles.glassOverlay,
              {
                backgroundColor: "rgba(255, 255, 255, 0.7)",
              },
            ]}
          />
        </>
      )}

      {/* Top border line */}
      <View
        style={[
          styles.topBorder,
          {
            backgroundColor: isDark ? colors.border : "rgba(0, 0, 0, 0.08)",
          },
        ]}
      />

      {/* Tab items */}
      <View style={styles.tabsContainer}>
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          if (!descriptor) return null;

          const { options } = descriptor;
          const label =
            options.tabBarLabel !== undefined
              ? options.tabBarLabel
              : options.title !== undefined
                ? options.title
                : route.name;

          const isFocused = state.index === index;
          const color = isFocused ? colors.primary : colors.textSecondary;

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={() => handleTabPress(route, isFocused)}
              onLongPress={() => handleTabLongPress(route)}
              style={styles.tabItem}
              activeOpacity={0.7}
            >
              {/* Icon */}
              {options.tabBarIcon?.({
                focused: isFocused,
                color,
                size: 22,
              })}

              {/* Label */}
              <Text
                style={[
                  styles.label,
                  {
                    color,
                    fontWeight: isFocused ? "600" : "500",
                  },
                ]}
              >
                {typeof label === "string" ? label : route.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    overflow: "hidden",
  },
  glassOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  topBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  tabsContainer: {
    flex: 1,
    flexDirection: "row",
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  label: {
    fontSize: 10,
    marginTop: 2,
  },
});
