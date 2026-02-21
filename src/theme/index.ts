/**
 * BA Fahrschule Design System
 * Central export for spacing, typography, and sizing constants
 *
 * NOTE: For colors and theming, use:
 * - Tailwind classes in className for theme-aware styling
 * - useIconColors() hook from @/hooks/useIconColors for icon colors
 * - src/constants/colors.ts for raw color constants
 */

export * from "./typography";
export * from "./spacing";
export * from "./shadows";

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

// Legacy color exports (deprecated - use useIconColors() or Tailwind classes instead)
export { colors, getThemedColors, type ColorScheme, type ThemedColors } from "./colors";
