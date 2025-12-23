/**
 * BA Fahrschule Design System
 * Central export for all theme-related values
 */

export * from "./colors";
export * from "./typography";
export * from "./spacing";
export * from "./shadows";

// Re-export commonly used values for convenience
export { colors, getThemedColors, type ColorScheme, type ThemedColors } from "./colors";

export {
  fontSizes,
  fontWeights,
  lineHeights,
  letterSpacing,
  textStyles,
  type TextStyleName,
} from "./typography";

export {
  spacing,
  borderRadius,
  iconSizes,
  avatarSizes,
  buttonHeights,
  inputHeights,
  screenPadding,
  cardPadding,
  type SpacingValue,
  type BorderRadiusValue,
  type IconSizeValue,
  type AvatarSizeValue,
} from "./spacing";

export { shadows, createShadow, getPlatformShadow, type ShadowLevel } from "./shadows";

export {
  containerStyles,
  surfaceStyles,
  formStyles,
  headerStyles,
  textStylesExtended,
  dashboardStyles,
  listStyles,
  utilityStyles,
} from "./commonStyles";
export { default as commonStyles } from "./commonStyles";
