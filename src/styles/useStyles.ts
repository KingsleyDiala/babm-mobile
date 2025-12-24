/**
 * useStyles Hook
 * Returns theme-aware colors and styling utilities
 *
 * Usage:
 * ```tsx
 * function MyComponent() {
 *   const { colors, isDark } = useStyles();
 *
 *   return (
 *     <View style={{ backgroundColor: colors.background }}>
 *       <Text style={{ color: colors.text }}>Hello</Text>
 *     </View>
 *   );
 * }
 * ```
 */

import { useMemo } from "react";
import { StyleSheet, TextStyle, ViewStyle, ImageStyle } from "react-native";
import { useColorScheme } from "react-native";
import { useAtomValue } from "jotai";
import { themePreferenceAtom } from "./ThemeProvider";
import {
  getThemeColors,
  ThemeColors,
  shadows,
  spacing,
  borderRadius,
  fontSize,
  fontWeight,
  iconSizes,
  avatarSizes,
  primary,
  semantic,
  status,
  lessonTypes,
  common,
} from "./theme";

export interface StylesContext {
  /** Theme-aware colors */
  colors: ThemeColors;
  /** Whether dark mode is active */
  isDark: boolean;
  /** Shadow presets */
  shadows: typeof shadows;
  /** Spacing scale */
  spacing: typeof spacing;
  /** Border radius scale */
  borderRadius: typeof borderRadius;
  /** Font size scale */
  fontSize: typeof fontSize;
  /** Font weight scale */
  fontWeight: typeof fontWeight;
  /** Icon size scale */
  iconSizes: typeof iconSizes;
  /** Avatar size scale */
  avatarSizes: typeof avatarSizes;
  /** Static color palettes */
  palette: {
    primary: typeof primary;
    semantic: typeof semantic;
    status: typeof status;
    lessonTypes: typeof lessonTypes;
    common: typeof common;
  };
}

/**
 * Hook to access theme-aware colors and styling utilities
 */
export function useStyles(): StylesContext {
  const systemColorScheme = useColorScheme();
  const themePreference = useAtomValue(themePreferenceAtom);

  const isDark = useMemo(() => {
    if (themePreference === "system") {
      return systemColorScheme === "dark";
    }
    return themePreference === "dark";
  }, [themePreference, systemColorScheme]);

  const colors = useMemo(() => getThemeColors(isDark), [isDark]);

  return {
    colors,
    isDark,
    shadows,
    spacing,
    borderRadius,
    fontSize,
    fontWeight,
    iconSizes,
    avatarSizes,
    palette: {
      primary,
      semantic,
      status,
      lessonTypes,
      common,
    },
  };
}

/**
 * Type for style factory functions
 */
type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

/**
 * Factory for creating themed stylesheets
 * The stylesheet is memoized and only recreated when theme changes
 *
 * Usage:
 * ```tsx
 * const useComponentStyles = createThemedStyles((colors, isDark) => ({
 *   container: {
 *     backgroundColor: colors.background,
 *     padding: 16,
 *   },
 *   text: {
 *     color: colors.text,
 *   },
 * }));
 *
 * function MyComponent() {
 *   const styles = useComponentStyles();
 *   return (
 *     <View style={styles.container}>
 *       <Text style={styles.text}>Hello</Text>
 *     </View>
 *   );
 * }
 * ```
 */
export function createThemedStyles<T extends NamedStyles<T>>(
  styleFactory: (colors: ThemeColors, isDark: boolean) => T
): () => T {
  return function useThemedStyles(): T {
    const { colors, isDark } = useStyles();

    return useMemo(() => {
      const styles = styleFactory(colors, isDark);
      return StyleSheet.create(styles) as T;
    }, [colors, isDark]);
  };
}

/**
 * Alternative: Create static styles (not theme-dependent)
 * Use this for styles that don't change with theme
 */
export function createStyles<T extends NamedStyles<T>>(styles: T): T {
  return StyleSheet.create(styles) as T;
}
