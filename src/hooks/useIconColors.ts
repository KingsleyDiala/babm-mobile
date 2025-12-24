/**
 * useIconColors Hook
 *
 * Provides color strings for icons (Lucide, etc.) that need
 * actual color values instead of CSS variables/Tailwind classes.
 *
 * Usage:
 * const iconColors = useIconColors();
 * <ChevronLeft color={iconColors.text} size={24} />
 */

import { useIsDark } from "@/styles";
import { primary, semantic, themeColors, status, lessonTypes } from "@/constants/colors";

/**
 * Returns color strings based on current theme
 * Use this hook when you need actual hex color values
 * (e.g., for icons, SVGs, charts, etc.)
 */
export function useIconColors() {
  const isDark = useIsDark();
  const theme = isDark ? themeColors.dark : themeColors.light;

  return {
    // Theme-dependent colors
    text: theme.text,
    textSecondary: theme.textSecondary,
    textTertiary: theme.textTertiary,
    textInverse: theme.textInverse,
    background: theme.background,
    surface: theme.surface,
    surfaceElevated: theme.surfaceElevated,
    card: theme.card,
    border: theme.border,
    borderLight: theme.borderLight,
    placeholder: theme.placeholder,
    disabled: theme.disabled,

    // Static brand colors (same in light/dark)
    primary: primary.DEFAULT,
    primaryLight: primary.light,
    primaryDark: primary.dark,
    primaryNavy: primary.navy,
    primaryNavyLight: primary.navyLight,
    primaryNavyDark: primary.navyDark,
    primaryCyan: primary.cyan,
    primaryCyanLight: primary.cyanLight,
    primaryCyanDark: primary.cyanDark,

    // Semantic colors
    success: semantic.success,
    successLight: semantic.successLight,
    successDark: semantic.successDark,
    warning: semantic.warning,
    warningLight: semantic.warningLight,
    warningDark: semantic.warningDark,
    error: semantic.error,
    errorLight: semantic.errorLight,
    errorDark: semantic.errorDark,
    info: semantic.info,
    infoLight: semantic.infoLight,
    infoDark: semantic.infoDark,

    // Status colors
    status,

    // Lesson type colors
    lessonTypes,

    // Utility
    white: "#FFFFFF",
    black: "#000000",
  };
}

export type IconColors = ReturnType<typeof useIconColors>;
