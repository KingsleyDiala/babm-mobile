/**
 * ScreenContainer Component
 * Provides consistent screen layout with SafeAreaView, ScrollView, and theming
 *
 * Usage:
 * ```tsx
 * <ScreenContainer scrollable refreshing={isRefreshing} onRefresh={handleRefresh}>
 *   <Text>Content here</Text>
 * </ScreenContainer>
 * ```
 */

import { ReactNode } from "react";
import {
  View,
  ScrollView,
  RefreshControl,
  ViewStyle,
  StyleProp,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useComponentPresets } from "@/styles/componentPresets";
import { useStyles } from "@/styles/useStyles";

interface ScreenContainerProps {
  children: ReactNode;
  /** SafeArea edges to respect. Defaults to ["top"]. */
  edges?: ("top" | "bottom" | "left" | "right")[];
  /** Whether to wrap content in a ScrollView. Defaults to true */
  scrollable?: boolean;
  /** Whether the screen is currently refreshing */
  refreshing?: boolean;
  /** Callback when user pulls to refresh */
  onRefresh?: () => void;
  /** Custom padding preset: 'none', 'small', 'base', 'large'. Defaults to 'base' */
  padding?: "none" | "small" | "base" | "large";
  /** Extra bottom padding for content. Useful for screens with bottom actions */
  extraBottomPadding?: number;
  /** Show vertical scroll indicator. Defaults to false */
  showScrollIndicator?: boolean;
  /** Additional styles for the container */
  style?: StyleProp<ViewStyle>;
  /** Additional styles for the scroll content */
  contentStyle?: StyleProp<ViewStyle>;
  /** Enable keyboard avoiding behavior. Defaults to false */
  keyboardAvoiding?: boolean;
  /** Keyboard avoiding behavior. Defaults to 'padding' on iOS, 'height' on Android */
  keyboardBehavior?: "padding" | "height" | "position";
}

const PADDING_MAP = {
  none: 0,
  small: 12,
  base: 16,
  large: 24,
};

export function ScreenContainer({
  children,
  edges = ["top"],
  scrollable = true,
  refreshing = false,
  onRefresh,
  padding = "base",
  extraBottomPadding = 40,
  showScrollIndicator = false,
  style,
  contentStyle,
  keyboardAvoiding = false,
  keyboardBehavior,
}: ScreenContainerProps) {
  const presets = useComponentPresets();
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();

  const paddingValue = PADDING_MAP[padding];

  // Add top padding for status bar area so content starts visible below it
  const scrollContentStyle: ViewStyle = {
    paddingTop: insets.top + paddingValue,
    paddingHorizontal: paddingValue,
    paddingBottom: paddingValue + extraBottomPadding,
  };

  const content = scrollable ? (
    <ScrollView
      contentContainerStyle={[scrollContentStyle, contentStyle]}
      showsVerticalScrollIndicator={showScrollIndicator}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        { flex: 1, paddingTop: insets.top + paddingValue, paddingHorizontal: paddingValue },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  const wrappedContent = keyboardAvoiding ? (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={keyboardBehavior || (Platform.OS === "ios" ? "padding" : "height")}
    >
      {content}
    </KeyboardAvoidingView>
  ) : (
    content
  );

  // Filter out "top" edge to prevent double safe area padding
  // ScreenContainer already adds insets.top to paddingTop
  const safeAreaEdges = edges.filter((e) => e !== "top");

  return (
    <View style={[presets.container.screen, style]}>
      <SafeAreaView style={{ flex: 1 }} edges={safeAreaEdges}>
        {wrappedContent}
      </SafeAreaView>
    </View>
  );
}

export default ScreenContainer;
