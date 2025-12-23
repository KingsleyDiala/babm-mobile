/**
 * Theme hook for accessing themed colors and dark mode state
 */

import { useColorScheme } from "react-native";
import { useAtom } from "jotai";
import { atomWithStorage, createJSONStorage } from "jotai/utils";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getThemedColors, ColorScheme } from "@/theme/colors";

// Custom storage for jotai persistence
const storage = createJSONStorage<ColorScheme | "system">(() => AsyncStorage);

// Theme preference atom (persisted)
export const themePreferenceAtom = atomWithStorage<ColorScheme | "system">(
  "theme-preference",
  "system",
  storage
);

/**
 * Hook for accessing theme colors and dark mode toggle
 */
export function useTheme() {
  const systemColorScheme = useColorScheme();
  const [themePreference, setThemePreference] = useAtom(themePreferenceAtom);

  // Determine actual color scheme
  const colorScheme: ColorScheme =
    themePreference === "system"
      ? systemColorScheme === "dark"
        ? "dark"
        : "light"
      : themePreference;

  const isDark = colorScheme === "dark";
  const colors = getThemedColors(colorScheme);

  const setTheme = (theme: ColorScheme | "system") => {
    setThemePreference(theme);
  };

  const toggleTheme = () => {
    if (themePreference === "system") {
      setThemePreference(isDark ? "light" : "dark");
    } else {
      setThemePreference(themePreference === "dark" ? "light" : "dark");
    }
  };

  return {
    colorScheme,
    isDark,
    colors,
    themePreference,
    setTheme,
    toggleTheme,
  };
}

export type UseThemeReturn = ReturnType<typeof useTheme>;
