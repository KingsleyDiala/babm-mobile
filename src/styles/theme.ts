/**
 * Theme System for StyleSheet-based styling
 * Provides theme-aware colors that automatically switch between light/dark mode
 */

import { ViewStyle } from "react-native";

// ============================================================================
// Color Definitions
// ============================================================================

// Primary Brand Colors
export const primary = {
  DEFAULT: "#00A8CC",
  light: "#33BBDD",
  dark: "#0088AA",
  navy: "#003D82",
  navyLight: "#1A5599",
  navyDark: "#002F66",
  cyan: "#00A8CC",
  cyanLight: "#33BBDD",
  cyanDark: "#0088AA",
} as const;

// Semantic Colors
export const semantic = {
  success: "#2ECC71",
  successLight: "#58D68D",
  successDark: "#27AE60",
  warning: "#FF9500",
  warningLight: "#FFB833",
  warningDark: "#E68900",
  error: "#E74C3C",
  errorLight: "#EC7063",
  errorDark: "#C0392B",
  info: "#3498DB",
  infoLight: "#5DADE2",
  infoDark: "#2980B9",
} as const;

// Status Colors
export const status = {
  pending: "#FF9500",
  confirmed: "#2ECC71",
  completed: "#3498DB",
  cancelled: "#E74C3C",
  rejected: "#95A5A6",
  available: "#2ECC71",
  blocked: "#E74C3C",
  expired: "#95A5A6",
} as const;

// Lesson Type Colors
export const lessonTypes = {
  normal: "#003D82",
  night: "#2C3E50",
  highway: "#16A085",
  overland: "#8E44AD",
  special: "#D35400",
  exam: "#C0392B",
} as const;

// Theme-specific colors
const lightTheme = {
  background: "#E8EDF2",
  surface: "#FFFFFF",
  surfaceElevated: "#FFFFFF",
  card: "#FFFFFF",
  sheet: "#F0F2F5",
  border: "#E0E0E0",
  borderLight: "#F0F0F0",
  text: "#333333",
  textSecondary: "#757575",
  textTertiary: "#9E9E9E",
  textInverse: "#FFFFFF",
  placeholder: "#BDBDBD",
  disabled: "#E0E0E0",
  overlay: "rgba(0, 0, 0, 0.5)",
} as const;

const darkTheme = {
  background: "#121212",
  surface: "#1E1E1E",
  surfaceElevated: "#2D2D2D",
  card: "#2D2D2D",
  sheet: "#1E1E1E",
  border: "#3D3D3D",
  borderLight: "#2D2D2D",
  text: "#FFFFFF",
  textSecondary: "#B0B0B0",
  textTertiary: "#808080",
  textInverse: "#333333",
  placeholder: "#666666",
  disabled: "#404040",
  overlay: "rgba(0, 0, 0, 0.7)",
} as const;

// Common utility colors
export const common = {
  white: "#FFFFFF",
  black: "#000000",
  transparent: "transparent",
} as const;

// ============================================================================
// Theme Colors Function
// ============================================================================

export interface ThemeColors {
  // Theme-specific colors
  background: string;
  surface: string;
  surfaceElevated: string;
  card: string;
  sheet: string;
  border: string;
  borderLight: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  placeholder: string;
  disabled: string;
  overlay: string;
  // Static semantic colors
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primaryNavy: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  error: string;
  errorLight: string;
  info: string;
  infoLight: string;
}

/**
 * Get theme colors based on dark mode state
 */
export function getThemeColors(isDark: boolean): ThemeColors {
  const base = isDark ? darkTheme : lightTheme;

  return {
    ...base,
    primary: primary.DEFAULT,
    primaryLight: primary.light,
    primaryDark: primary.dark,
    primaryNavy: primary.navy,
    success: semantic.success,
    successLight: semantic.successLight,
    warning: semantic.warning,
    warningLight: semantic.warningLight,
    error: semantic.error,
    errorLight: semantic.errorLight,
    info: semantic.info,
    infoLight: semantic.infoLight,
  };
}

// ============================================================================
// Shadow Presets
// ============================================================================

type ShadowStyle = Pick<
  ViewStyle,
  "shadowColor" | "shadowOffset" | "shadowOpacity" | "shadowRadius" | "elevation"
>;

export const shadows = {
  none: {
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  } as ShadowStyle,
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  } as ShadowStyle,
  base: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  } as ShadowStyle,
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  } as ShadowStyle,
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  } as ShadowStyle,
  xl: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  } as ShadowStyle,
} as const;

export type ShadowLevel = keyof typeof shadows;

// ============================================================================
// Spacing Scale
// ============================================================================

export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 36,
  10: 40,
  11: 44,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
  28: 112,
  32: 128,
} as const;

// ============================================================================
// Border Radius Scale
// ============================================================================

export const borderRadius = {
  none: 0,
  sm: 4,
  base: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  full: 9999,
} as const;

// ============================================================================
// Typography Scale
// ============================================================================

export const fontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 30,
  "4xl": 36,
} as const;

export const fontWeight = {
  normal: "400" as const,
  medium: "500" as const,
  semibold: "600" as const,
  bold: "700" as const,
};

export const lineHeight = {
  tight: 1.25,
  normal: 1.5,
  relaxed: 1.75,
};

// ============================================================================
// Icon Sizes
// ============================================================================

export const iconSizes = {
  xs: 12,
  sm: 16,
  base: 20,
  md: 24,
  lg: 28,
  xl: 32,
  "2xl": 40,
} as const;

// ============================================================================
// Avatar Sizes
// ============================================================================

export const avatarSizes = {
  xs: 24,
  sm: 32,
  base: 40,
  md: 48,
  lg: 64,
  xl: 80,
  "2xl": 96,
  "3xl": 128,
} as const;

// ============================================================================
// Component Heights
// ============================================================================

export const buttonHeights = {
  sm: 32,
  base: 40,
  md: 44,
  lg: 48,
  xl: 56,
} as const;

export const inputHeights = {
  sm: 36,
  base: 44,
  md: 48,
  lg: 52,
} as const;

// ============================================================================
// Type Exports
// ============================================================================

export type SpacingValue = keyof typeof spacing;
export type BorderRadiusValue = keyof typeof borderRadius;
export type FontSizeValue = keyof typeof fontSize;
export type IconSizeValue = keyof typeof iconSizes;
export type AvatarSizeValue = keyof typeof avatarSizes;
