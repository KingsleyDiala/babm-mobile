/**
 * Styles - Central Export
 * Theme-aware StyleSheet system for the app
 */

// Theme provider
export { ThemeProvider, useThemeMode, useIsDark, themePreferenceAtom } from "./ThemeProvider";
export type { ThemeMode } from "./ThemeProvider";

// Styles hook and factories
export { useStyles, createThemedStyles, createStyles } from "./useStyles";
export type { StylesContext } from "./useStyles";

// Component presets
export { useComponentPresets } from "./componentPresets";
export type { ComponentPresets } from "./componentPresets";

// Theme constants
export {
  getThemeColors,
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

export type {
  ThemeColors,
  ShadowLevel,
  SpacingValue,
  BorderRadiusValue,
  FontSizeValue,
  IconSizeValue,
  AvatarSizeValue,
} from "./theme";
