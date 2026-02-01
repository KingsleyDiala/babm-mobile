/**
 * BlurredHeaderScreen Component
 * iOS-style screen with frosted glass header that content scrolls under
 *
 * Matches Apple Settings app style:
 * - Subtle frosted glass blur effect (50 intensity on iOS)
 * - Simple chevron back button without background
 * - 44pt header height (iOS standard)
 * - Hairline border at bottom for subtle definition
 * - Clean, minimal design with centered title
 * - Light/dark mode support
 *
 * Usage with header (detail screens):
 * ```tsx
 * <BlurredHeaderScreen
 *   title="Settings"
 *   onBack={() => router.back()}
 *   rightElement={<IconButton icon={<MoreIcon />} onPress={handleMore} />}
 * >
 *   <Text>Content here scrolls under the blur</Text>
 * </BlurredHeaderScreen>
 * ```
 *
 * Usage without header (tab/nav screens):
 * ```tsx
 * <BlurredHeaderScreen showHeader={false}>
 *   <Text>Content scrolls under the status bar blur</Text>
 * </BlurredHeaderScreen>
 * ```
 */

import { ReactNode, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Animated,
  ViewStyle,
  StyleProp,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import MaskedView from "@react-native-masked-view/masked-view";
import { ChevronLeft } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useStyles, createThemedStyles } from "@/styles";

// Header height (excluding status bar) - matches iOS standard
const HEADER_HEIGHT = 44;

interface BlurredHeaderScreenProps {
  /** Screen title displayed centered in header. Optional when showHeader is false */
  title?: string;
  /** Callback when back button is pressed. If not provided, back button is hidden */
  onBack?: () => void;
  /** Optional element to display on the right side of header */
  rightElement?: ReactNode;
  /** Screen content */
  children: ReactNode;
  /** Whether the screen is currently refreshing */
  refreshing?: boolean;
  /** Callback when user pulls to refresh */
  onRefresh?: () => void;
  /** Horizontal padding for content. Defaults to 16 */
  contentPadding?: number;
  /** Extra bottom padding for content */
  extraBottomPadding?: number;
  /** Show vertical scroll indicator. Defaults to false */
  showScrollIndicator?: boolean;
  /** Additional styles for the scroll content */
  contentStyle?: StyleProp<ViewStyle>;
  /** Whether scrolling is enabled. Defaults to true */
  scrollable?: boolean;
  /** Whether to show the header bar (back button, title, right element). Defaults to true */
  showHeader?: boolean;
}

export function BlurredHeaderScreen({
  title,
  onBack,
  rightElement,
  children,
  refreshing = false,
  onRefresh,
  contentPadding = 16,
  extraBottomPadding = 100,
  showScrollIndicator = false,
  contentStyle,
  scrollable = true,
  showHeader = true,
}: BlurredHeaderScreenProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();

  // Animation for back button press
  const backButtonScale = useRef(new Animated.Value(1)).current;

  // Total header height including status bar (only include HEADER_HEIGHT when showing header)
  const totalHeaderHeight = showHeader ? insets.top + HEADER_HEIGHT : insets.top;

  // Gradient fade height for progressive blur effect
  const fadeHeight = 30;

  const handleBackPressIn = () => {
    Animated.spring(backButtonScale, {
      toValue: 0.9,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handleBackPressOut = () => {
    Animated.spring(backButtonScale, {
      toValue: 1,
      friction: 6,
      tension: 150,
      useNativeDriver: true,
    }).start();
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onBack?.();
  };

  // Content top padding to start below the header and fade area
  const contentTopPadding = totalHeaderHeight + fadeHeight;

  const scrollContent = (
    <ScrollView
      contentContainerStyle={[
        {
          paddingTop: contentTopPadding,
          paddingHorizontal: contentPadding,
          paddingBottom: extraBottomPadding + insets.bottom,
        },
        contentStyle,
      ]}
      showsVerticalScrollIndicator={showScrollIndicator}
      scrollEventThrottle={16}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressViewOffset={totalHeaderHeight}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );

  // When showHeader={false} and scrollable={false}, children manage their own padding
  const staticContent = (
    <View
      style={[
        {
          flex: 1,
          // Only add paddingTop when showHeader is true (otherwise children handle it)
          paddingTop: showHeader ? contentTopPadding : 0,
          paddingHorizontal: contentPadding,
        },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Scrollable/Static Content - renders first so header overlays it */}
      {scrollable ? scrollContent : staticContent}

      {/* Blurred Header Overlay - positioned absolutely on top */}
      <View
        style={[styles.headerOverlay, { height: totalHeaderHeight + fadeHeight }]}
        pointerEvents="box-none"
      >
        {/* Background layer - MaskedView with theme background color */}
        <MaskedView
          style={[styles.maskedView, { height: totalHeaderHeight + fadeHeight }]}
          maskElement={
            <LinearGradient
              colors={[
                `${colors.background}FF`,
                `${colors.background}FF`,
                `${colors.background}00`,
              ]}
              locations={[0.3, 0.1, 0.6]}
              style={{ flex: 1 }}
            />
          }
        >
          <View
            style={[
              styles.blurView,
              {
                height: totalHeaderHeight + fadeHeight,
                backgroundColor: colors.background,
              },
            ]}
          />
        </MaskedView>

        {/* BlurView on top for frosted effect - only in dark mode */}
        {colorScheme === "dark" && (
          <MaskedView
            style={[styles.maskedView, { height: totalHeaderHeight + fadeHeight }]}
            maskElement={
              <LinearGradient
                colors={[
                  `${colors.background}FF`,
                  `${colors.background}FF`,
                  `${colors.background}00`,
                ]}
                locations={[0, 0.7, 1]}
                style={{ flex: 1 }}
              />
            }
          >
            <BlurView
              intensity={10}
              tint="dark"
              style={[styles.blurView, { height: totalHeaderHeight + fadeHeight }]}
            />
          </MaskedView>
        )}

        {/* Subtle bottom border - only in light mode */}
        {colorScheme !== "dark" && (
          <View
            style={[
              styles.headerBorder,
              {
                top: totalHeaderHeight - StyleSheet.hairlineWidth,
                backgroundColor: "rgba(0,0,0,0.08)",
              },
            ]}
          />
        )}

        {/* Header Content - Back Button, Title, Right Element (only when showHeader is true) */}
        {showHeader && (
          <View
            style={[
              styles.headerContent,
              {
                top: insets.top,
                height: HEADER_HEIGHT,
              },
            ]}
            pointerEvents="box-none"
          >
            {/* Left - Back Button (Apple-style circular button) */}
            <View style={styles.headerLeft}>
              {onBack && (
                <Animated.View style={{ transform: [{ scale: backButtonScale }] }}>
                  <Pressable
                    style={[
                      styles.backButton,
                      {
                        backgroundColor:
                          colorScheme === "dark" ? "rgba(255,255,255,0.18)" : "#FFFFFF",
                      },
                    ]}
                    onPress={handleBack}
                    onPressIn={handleBackPressIn}
                    onPressOut={handleBackPressOut}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <ChevronLeft size={26} color={colors.text} strokeWidth={2.5} />
                  </Pressable>
                </Animated.View>
              )}
            </View>

            {/* Center - Title */}
            <View style={styles.headerCenter} pointerEvents="none">
              <Text style={styles.headerTitle} numberOfLines={1}>
                {title}
              </Text>
            </View>

            {/* Right - Optional Element */}
            <View style={styles.headerRight}>{rightElement}</View>
          </View>
        )}
      </View>
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerOverlay: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  blurView: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    overflow: "hidden" as const,
  },
  maskedView: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
  },
  headerBorder: {
    position: "absolute" as const,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  headerContent: {
    position: "absolute" as const,
    left: 0,
    right: 0,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingHorizontal: 16,
  },
  headerLeft: {
    width: 50,
    alignItems: "flex-start" as const,
    justifyContent: "center" as const,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  headerRight: {
    width: 50,
    alignItems: "flex-end" as const,
    justifyContent: "center" as const,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600" as const,
    color: colors.text,
    textAlign: "center" as const,
  },
  // Apple-style circular back button
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
}));

export default BlurredHeaderScreen;
