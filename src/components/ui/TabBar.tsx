/**
 * TabBar Component
 * Reusable animated tab navigation with sliding indicator
 * Used for screens with two-tab layouts (e.g., upcoming/past)
 */

import { useRef, useEffect, useMemo, useCallback } from "react";
import { View, Text, Pressable, Animated, Dimensions, StyleProp, ViewStyle } from "react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles } from "@/styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export interface TabConfig<T extends string = string> {
  /** Unique identifier for the tab */
  key: T;
  /** Display label for the tab */
  label: string;
  /** Optional icon component */
  icon?: (props: { size: number; color: string }) => React.ReactNode;
}

interface TabBarProps<T extends string = string> {
  /** Tab configurations */
  tabs: readonly TabConfig<T>[];
  /** Currently active tab key */
  activeTab: T;
  /** Callback when tab is pressed */
  onTabPress: (tab: T) => void;
  /** Container style override */
  containerStyle?: StyleProp<ViewStyle>;
  /** Whether to use haptic feedback (default: true) */
  hapticFeedback?: boolean;
}

/**
 * Animated tab bar with sliding indicator
 *
 * @example
 * const tabs = [
 *   { key: "upcoming", label: t("lessons.upcoming"), icon: Calendar },
 *   { key: "past", label: t("lessons.past"), icon: Clock },
 * ] as const;
 *
 * <TabBar
 *   tabs={tabs}
 *   activeTab={activeTab}
 *   onTabPress={setActiveTab}
 * />
 */
export function TabBar<T extends string = string>({
  tabs,
  activeTab,
  onTabPress,
  containerStyle,
  hapticFeedback = true,
}: TabBarProps<T>) {
  const styles = useTabBarStyles();
  const { colors } = useStyles();
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;

  // Calculate active tab index
  const activeIndex = useMemo(
    () => tabs.findIndex((tab) => tab.key === activeTab),
    [tabs, activeTab]
  );

  // Calculate tab widths
  const tabContainerWidth = SCREEN_WIDTH - 32; // Container padding (16px each side)
  const tabWrapperPadding = 4; // Padding inside wrapper
  const tabWidth = (tabContainerWidth - tabWrapperPadding * 2) / tabs.length;

  // Animate indicator when active tab changes
  useEffect(() => {
    Animated.spring(tabIndicatorAnim, {
      toValue: activeIndex,
      tension: 300,
      friction: 30,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, tabIndicatorAnim]);

  // Indicator translation
  const indicatorTranslateX = tabIndicatorAnim.interpolate({
    inputRange: tabs.map((_, index) => index),
    outputRange: tabs.map((_, index) => index * tabWidth),
  });

  // Handle tab press with haptic feedback
  const handleTabPress = useCallback(
    (tab: T) => {
      if (hapticFeedback) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      onTabPress(tab);
    },
    [hapticFeedback, onTabPress]
  );

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.wrapper}>
        {/* Animated indicator */}
        <Animated.View
          style={[
            styles.indicator,
            {
              width: tabWidth,
              transform: [{ translateX: indicatorTranslateX }],
            },
          ]}
        />

        {/* Tabs */}
        {tabs.map((tab) => {
          const isActive = tab.key === activeTab;
          const iconColor = isActive ? colors.primary : colors.textSecondary;

          return (
            <Pressable
              key={tab.key}
              style={[styles.tab, { width: tabWidth }]}
              onPress={() => handleTabPress(tab.key)}
            >
              {tab.icon && tab.icon({ size: 18, color: iconColor })}
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useTabBarStyles = createThemedStyles((colors) => ({
  container: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  wrapper: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 4,
    position: "relative",
    borderWidth: 1,
    borderColor: colors.border,
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  indicator: {
    position: "absolute",
    top: 4,
    left: 4,
    bottom: 4,
    backgroundColor: colors.background,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 8,
    zIndex: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: "600",
  },
}));

export default TabBar;
