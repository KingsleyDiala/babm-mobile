/**
 * Theme Provider for StyleSheet-based theming
 * Provides system preference + manual toggle functionality
 */

import { createContext, useContext, ReactNode, useMemo } from "react";
import { View, useColorScheme as useRNColorScheme } from "react-native";
import { useAtom } from "jotai";
import { atomWithStorage, createJSONStorage } from "jotai/utils";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Theme mode types
export type ThemeMode = "light" | "dark" | "system";

// Storage for persisting theme preference
const storage = createJSONStorage<ThemeMode>(() => AsyncStorage);

// Theme preference atom (persisted)
export const themePreferenceAtom = atomWithStorage<ThemeMode>(
  "theme-preference",
  "system",
  storage
);

// Context type
interface ThemeContextType {
  /** Current theme mode setting ('light', 'dark', or 'system') */
  mode: ThemeMode;
  /** Whether dark mode is currently active */
  isDark: boolean;
  /** Set the theme mode */
  setMode: (mode: ThemeMode) => void;
  /** Toggle between light and dark (exits system mode) */
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

/**
 * ThemeProvider wraps the app and provides dark mode control
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemColorScheme = useRNColorScheme();
  const [mode, setModeState] = useAtom(themePreferenceAtom);

  // Determine if dark mode is active
  const isDark = useMemo(() => {
    if (mode === "system") {
      return systemColorScheme === "dark";
    }
    return mode === "dark";
  }, [mode, systemColorScheme]);

  // Set the theme mode
  const setMode = (newMode: ThemeMode) => {
    setModeState(newMode);
  };

  // Toggle between light and dark (exits system mode)
  const toggleTheme = () => {
    if (mode === "system") {
      // Exit system mode, toggle from current actual state
      setModeState(isDark ? "light" : "dark");
    } else {
      setModeState(mode === "dark" ? "light" : "dark");
    }
  };

  const contextValue = useMemo(
    () => ({ mode, isDark, setMode, toggleTheme }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, isDark]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      <View style={{ flex: 1 }}>{children}</View>
    </ThemeContext.Provider>
  );
}

/**
 * Hook to access theme context
 * Use this for dark mode toggle functionality
 */
export function useThemeMode() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useThemeMode must be used within a ThemeProvider");
  }
  return context;
}

/**
 * Hook to check if dark mode is active
 * Simple hook for components that just need to know if dark mode is on
 */
export function useIsDark() {
  const { isDark } = useThemeMode();
  return isDark;
}
