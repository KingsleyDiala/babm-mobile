/**
 * useNestedStackOptions Hook
 * Provides consistent stack screen options for nested screens with swipe-back navigation
 * Eliminates duplication across layout files
 */

import { useTheme } from "@/hooks/useTheme";

/** Stack screen options type for nested navigators */
interface NestedStackOptions {
  headerShown: boolean;
  contentStyle: { backgroundColor: string };
  animation: "slide_from_right";
  gestureEnabled: boolean;
  gestureDirection: "horizontal";
  presentation: "card";
}

/**
 * Returns standardized screen options for nested stack navigators
 * - Disables header (screens use ScreenHeader component)
 * - Enables swipe-back gesture navigation
 * - Applies theme-aware background color
 */
export function useNestedStackOptions(): NestedStackOptions {
  const { colors } = useTheme();

  return {
    headerShown: false,
    contentStyle: {
      backgroundColor: colors.background,
    },
    animation: "slide_from_right",
    gestureEnabled: true,
    gestureDirection: "horizontal",
    presentation: "card",
  };
}

export default useNestedStackOptions;
