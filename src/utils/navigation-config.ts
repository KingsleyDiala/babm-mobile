/**
 * Shared Navigation Configuration
 * Provides reusable stack screen options and configurations for consistent navigation
 */

import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";

/**
 * Theme colors type for navigation styling
 */
interface NavigationThemeColors {
  background: string;
}

/**
 * Stack screen configuration type
 */
export interface StackScreenConfig {
  /** Screen route name */
  name: string;
  /** Screen-specific options override */
  options?: NativeStackNavigationOptions;
}

/**
 * Creates base screen options for stack navigators
 * Provides consistent animation and gesture settings across the app
 *
 * @param colors - Theme colors object containing background color
 * @returns NativeStackNavigationOptions with standard configuration
 *
 * @example
 * ```tsx
 * const { colors } = useTheme();
 * const screenOptions = createBaseScreenOptions(colors);
 * return <Stack screenOptions={screenOptions}>...</Stack>;
 * ```
 */
export function createBaseScreenOptions(
  colors: NavigationThemeColors
): NativeStackNavigationOptions {
  return {
    headerShown: false,
    contentStyle: {
      backgroundColor: colors.background,
    },
    animation: "slide_from_right",
    gestureEnabled: true,
    gestureDirection: "horizontal",
  };
}

/**
 * Pre-configured options for common screen types
 */
export const screenOptionPresets = {
  /**
   * Options for root tab navigator (no swipe back)
   */
  tabRoot: {
    gestureEnabled: false,
  },

  /**
   * Options for modal-style screens (slide from bottom)
   */
  modal: {
    animation: "slide_from_bottom" as const,
    gestureDirection: "vertical" as const,
    gestureEnabled: true,
  },

  /**
   * Options for full-screen modals (no gesture)
   */
  fullScreenModal: {
    animation: "slide_from_bottom" as const,
    presentation: "fullScreenModal" as const,
    gestureEnabled: false,
  },

  /**
   * Options for standard stack screens (swipe back enabled)
   */
  standard: {
    gestureEnabled: true,
  },
} as const;

/**
 * Student-specific screen configurations
 * Defines all stack screens for the student layout
 */
export const studentScreens: StackScreenConfig[] = [
  { name: "(tabs)", options: screenOptionPresets.tabRoot },
  { name: "help" },
  { name: "profile" },
  { name: "lessons" },
  { name: "theory-lesson/[id]" },
  { name: "requests-offers" },
  { name: "instructor/[id]" },
  { name: "booking/index", options: screenOptionPresets.fullScreenModal },
  { name: "payments" },
  { name: "scan-attendance" },
];

/**
 * Instructor-specific screen configurations
 * Defines all stack screens for the instructor layout
 */
export const instructorScreens: StackScreenConfig[] = [
  { name: "(tabs)", options: screenOptionPresets.tabRoot },
  { name: "profile" },
  { name: "settings" },
  { name: "lessons" },
  { name: "requests-offers" },
  { name: "add-student" },
  { name: "availability" },
  { name: "notifications" },
  { name: "vehicles" },
  { name: "vacation-requests" },
  { name: "students" },
  { name: "adk" },
  { name: "about-us" },
  { name: "help-support" },
];

/**
 * Root app screen configurations
 * Defines all top-level navigation screens
 */
export const rootScreens: StackScreenConfig[] = [
  { name: "index" },
  { name: "(auth)", options: { gestureEnabled: true } },
  { name: "(student)", options: { gestureEnabled: false } },
  { name: "(instructor)", options: { gestureEnabled: false } },
  { name: "(admin)", options: { gestureEnabled: false } },
  // Deep link handlers
  { name: "attendance", options: { headerShown: false, animation: "none" } },
  // Stripe 3DS redirect handlers - these screens handle deep links from Stripe
  { name: "stripe-redirect", options: { headerShown: false, animation: "none" } },
  { name: "safepay", options: { headerShown: false, animation: "none" } },
  // Not found handler - catches any unmatched routes
  { name: "+not-found", options: { headerShown: false } },
];
