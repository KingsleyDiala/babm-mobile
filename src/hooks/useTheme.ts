/**
 * Theme hook for accessing themed colors and dark mode state
 * Re-exports from the central styles system for consistency
 */

import { useStyles } from "@/styles";
import { useThemeMode } from "@/styles/ThemeProvider";

/**
 * Hook for accessing theme colors and dark mode toggle
 * Uses the centralized theme system from @/styles
 */
export function useTheme() {
  const { colors, isDark } = useStyles();
  const { mode, setMode, toggleTheme } = useThemeMode();

  return {
    colorScheme: isDark ? ("dark" as const) : ("light" as const),
    isDark,
    colors,
    themePreference: mode,
    setTheme: setMode,
    toggleTheme,
  };
}

export type UseThemeReturn = ReturnType<typeof useTheme>;
