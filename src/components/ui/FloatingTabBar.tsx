/**
 * FloatingTabBar Component
 * Apple Liquid Glass–inspired floating pill tab bar
 *
 * Design principles (from iOS 26 Liquid Glass):
 * - Translucent glass material that refracts content behind it
 * - Floats above content with soft shadow
 * - Active tab has a sliding glass indicator (wider than tall)
 * - Spring-animated transitions between tabs
 * - Interactive scale feedback on press
 */

import { useRef, useEffect, useState } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Text,
  Animated,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";

import { useTheme } from "@/hooks/useTheme";

interface FloatingTabBarProps extends BottomTabBarProps {
  /** Override blur intensity (0-100) */
  intensity?: number;
}

export function FloatingTabBar({ state, descriptors, navigation, intensity }: FloatingTabBarProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  // 90% of screen width on phones, max 500px on tablets
  const navWidth = Math.min(screenWidth * 0.9, 500);

  // Position just above safe area
  const bottomOffset = Math.max(insets.bottom - 8, 0);

  // Higher blur for true glass feel
  const blurIntensity = intensity ?? (isDark ? 50 : 90);

  // Layout measurement for indicator positioning
  const [containerWidth, setContainerWidth] = useState(0);
  const tabCount = state.routes.length;
  const tabWidth = containerWidth / tabCount;

  // -- Sliding indicator animation --
  const indicatorAnim = useRef(new Animated.Value(state.index)).current;

  useEffect(() => {
    Animated.spring(indicatorAnim, {
      toValue: state.index,
      useNativeDriver: true,
      damping: 22,
      stiffness: 220,
      mass: 0.7,
    }).start();
  }, [state.index, indicatorAnim]);

  // Indicator dimensions: slightly wider than tab cell for generous feel
  const indicatorHPad = -1;
  const indicatorWidth = tabWidth - indicatorHPad * 2;

  const fallbackAnim = useRef(new Animated.Value(indicatorHPad)).current;

  const indicatorTranslateX =
    tabCount > 1
      ? indicatorAnim.interpolate({
          inputRange: state.routes.map((_, i) => i),
          outputRange: state.routes.map((_, i) => indicatorHPad + i * tabWidth),
        })
      : fallbackAnim;

  const handleLayout = (e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  };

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
    <View testID="floating-tab-bar" style={[styles.outerContainer, { bottom: bottomOffset }]}>
      <View
        style={[
          styles.container,
          { width: navWidth },
          isDark
            ? {
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.35,
                shadowRadius: 16,
                elevation: 12,
              }
            : {
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.15,
                shadowRadius: 20,
                elevation: 12,
              },
        ]}
      >
        {/* Shadow layer (outside overflow:hidden so shadow isn't clipped) */}
        <View style={[styles.shadowWrapper]}>
          {/* Glass pill container */}
          <View style={styles.pill}>
            {/* Glass background - blur in BOTH modes for true glass */}
            <BlurView
              intensity={blurIntensity}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />

            {/* Tint overlay — subtle white (light) or dark (dark) for depth */}
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: isDark ? "rgba(40, 40, 40, 0.45)" : "rgba(255, 255, 255, 0.35)",
                },
              ]}
            />

            {/* Top specular highlight — mimics glass light refraction */}
            <View
              style={[
                styles.specularHighlight,
                {
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.06)"
                    : "rgba(255, 255, 255, 0.55)",
                },
              ]}
            />
            {/* Glass border — subtle edge for depth */}
            <View
              style={[
                styles.pillBorder,
                {
                  borderColor: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(255, 255, 255, 0.60)",
                },
              ]}
            />
            {/* Tab items container */}
            <View style={styles.tabsContainer} onLayout={handleLayout}>
              {/* Sliding active indicator */}
              {containerWidth > 0 && (
                <Animated.View
                  style={[
                    styles.activeIndicator,
                    {
                      width: indicatorWidth,
                      backgroundColor: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(0, 0, 0, 0.06)",
                      transform: [{ translateX: indicatorTranslateX }],
                    },
                  ]}
                />
              )}

              {/* Tab items */}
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
                  <TabItem
                    key={route.key}
                    label={typeof label === "string" ? label : route.name}
                    isFocused={isFocused}
                    color={color}
                    icon={options.tabBarIcon}
                    accessibilityLabel={options.tabBarAccessibilityLabel}
                    onPress={() => handleTabPress(route, isFocused)}
                    onLongPress={() => handleTabLongPress(route)}
                  />
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Individual tab item with press animation
 */
function TabItem({
  label,
  isFocused,
  color,
  icon,
  accessibilityLabel,
  onPress,
  onLongPress,
}: {
  label: string;
  isFocused: boolean;
  color: string;
  icon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
  accessibilityLabel?: string;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.88,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 6,
    }).start();
  };

  return (
    <TouchableOpacity
      testID={`floating-tab-${label}`}
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabItem}
      activeOpacity={1}
    >
      <Animated.View style={[styles.tabItemInner, { transform: [{ scale: scaleAnim }] }]}>
        {icon?.({ focused: isFocused, color, size: 26 })}
        <Text
          style={[
            styles.label,
            {
              color,
              fontWeight: "600",
            },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  container: {
    alignItems: "center",
  },
  shadowWrapper: {
    width: "100%",
    borderRadius: 50,
    overflow: "hidden",
  },
  pill: {
    width: "100%",
    height: 65,
    overflow: "hidden",
    padding: 6,
  },
  specularHighlight: {
    position: "absolute",
    top: 0,
    left: 8,
    right: 8,
    height: 1,
    borderRadius: 0.5,
  },
  pillBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 50,
    borderWidth: 0.5,
    overflow: "hidden",
  },
  tabsContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  activeIndicator: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderRadius: 50,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  tabItemInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  label: {
    fontSize: 9.5,
    ...Platform.select({
      ios: { letterSpacing: 0.2 },
      android: {},
    }),
  },
});
