/**
 * Static Color Constants
 *
 * Use these for:
 * - Icon colors (Lucide icons need color strings, not CSS variables)
 * - Programmatic color access (charts, animations, etc.)
 * - Places where CSS variables don't work
 *
 * For UI styling, prefer Tailwind classes: bg-primary, text-foreground, etc.
 */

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

// Theme-dependent colors (for icons and programmatic use)
export const themeColors = {
  light: {
    background: "#F8FAFC",
    surface: "#FFFFFF",
    surfaceElevated: "#FFFFFF",
    card: "#FFFFFF",
    border: "#E0E0E0",
    borderLight: "#F0F0F0",
    text: "#333333",
    textSecondary: "#757575",
    textTertiary: "#9E9E9E",
    textInverse: "#FFFFFF",
    placeholder: "#BDBDBD",
    disabled: "#E0E0E0",
  },
  dark: {
    background: "#121212",
    surface: "#1E1E1E",
    surfaceElevated: "#2D2D2D",
    card: "#2D2D2D",
    border: "#3D3D3D",
    borderLight: "#2D2D2D",
    text: "#FFFFFF",
    textSecondary: "#B0B0B0",
    textTertiary: "#808080",
    textInverse: "#333333",
    placeholder: "#666666",
    disabled: "#404040",
  },
} as const;

// Common utility colors
export const common = {
  white: "#FFFFFF",
  black: "#000000",
  transparent: "transparent",
} as const;

// Shadow presets for React Native (not available in NativeWind)
export const shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  base: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
} as const;

// Type exports
export type PrimaryColor = keyof typeof primary;
export type SemanticColor = keyof typeof semantic;
export type StatusColor = keyof typeof status;
export type LessonTypeColor = keyof typeof lessonTypes;
export type ThemeColorKey = keyof typeof themeColors.light;
