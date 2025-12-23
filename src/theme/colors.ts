/**
 * BA Fahrschule Color Palette
 * Primary brand colors and semantic colors for both light and dark modes
 */

export const colors = {
  // Primary brand colors
  primary: {
    navy: "#003D82",
    navyLight: "#1A5599",
    navyDark: "#002F66",
    cyan: "#00A8CC",
    cyanLight: "#33BBDD",
    cyanDark: "#0088AA",
  },

  // Semantic colors
  semantic: {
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
  },

  // Light mode colors
  light: {
    background: "#F8FAFC", // Slightly off-white background
    surface: "#FFFFFF", // Pure white for inputs (lighter than background)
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
    overlay: "rgba(0, 0, 0, 0.5)",
    shadow: "rgba(0, 0, 0, 0.1)",
  },

  // Dark mode colors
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
    overlay: "rgba(0, 0, 0, 0.7)",
    shadow: "rgba(0, 0, 0, 0.3)",
  },

  // Status colors (used in badges, indicators)
  status: {
    pending: "#FF9500",
    confirmed: "#2ECC71",
    completed: "#3498DB",
    cancelled: "#E74C3C",
    rejected: "#95A5A6",
    available: "#2ECC71",
    blocked: "#E74C3C",
    expired: "#95A5A6",
  },

  // Lesson type colors
  lessonTypes: {
    normal: "#003D82",
    night: "#2C3E50",
    highway: "#16A085",
    overland: "#8E44AD",
    special: "#D35400",
    exam: "#C0392B",
  },

  // Common utility colors
  common: {
    white: "#FFFFFF",
    black: "#000000",
    transparent: "transparent",
  },
} as const;

export type ColorScheme = "light" | "dark";

/**
 * Get themed colors based on current color scheme
 */
export function getThemedColors(scheme: ColorScheme) {
  const themeColors = scheme === "dark" ? colors.dark : colors.light;

  return {
    ...themeColors,
    primary: colors.primary.navy,
    primaryLight: colors.primary.navyLight,
    primaryDark: colors.primary.navyDark,
    secondary: colors.primary.cyan,
    secondaryLight: colors.primary.cyanLight,
    secondaryDark: colors.primary.cyanDark,
    success: colors.semantic.success,
    warning: colors.semantic.warning,
    error: colors.semantic.error,
    info: colors.semantic.info,
    status: colors.status,
    lessonTypes: colors.lessonTypes,
    common: colors.common,
  };
}

export type ThemedColors = ReturnType<typeof getThemedColors>;
