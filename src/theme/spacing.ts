/**
 * BA Fahrschule Spacing System
 * Consistent spacing scale based on 4-point grid
 */

// Base spacing unit (4px)
const BASE_UNIT = 4;

// Spacing scale
export const spacing = {
  /** 0px */
  none: 0,
  /** 2px */
  "2xs": BASE_UNIT * 0.5,
  /** 4px */
  xs: BASE_UNIT,
  /** 8px */
  sm: BASE_UNIT * 2,
  /** 12px */
  md: BASE_UNIT * 3,
  /** 16px */
  base: BASE_UNIT * 4,
  /** 20px */
  lg: BASE_UNIT * 5,
  /** 24px */
  xl: BASE_UNIT * 6,
  /** 32px */
  "2xl": BASE_UNIT * 8,
  /** 40px */
  "3xl": BASE_UNIT * 10,
  /** 48px */
  "4xl": BASE_UNIT * 12,
  /** 56px */
  "5xl": BASE_UNIT * 14,
  /** 64px */
  "6xl": BASE_UNIT * 16,
  /** 80px */
  "7xl": BASE_UNIT * 20,
  /** 96px */
  "8xl": BASE_UNIT * 24,
} as const;

// Border radius scale
export const borderRadius = {
  /** 0px */
  none: 0,
  /** 4px */
  sm: 4,
  /** 8px */
  md: 8,
  /** 12px */
  base: 12,
  /** 16px */
  lg: 16,
  /** 20px */
  xl: 20,
  /** 24px */
  "2xl": 24,
  /** 9999px - fully rounded */
  full: 9999,
} as const;

// Icon sizes
export const iconSizes = {
  /** 12px */
  xs: 12,
  /** 16px */
  sm: 16,
  /** 20px */
  md: 20,
  /** 24px */
  base: 24,
  /** 28px */
  lg: 28,
  /** 32px */
  xl: 32,
  /** 40px */
  "2xl": 40,
  /** 48px */
  "3xl": 48,
  /** 64px */
  "4xl": 64,
} as const;

// Avatar sizes
export const avatarSizes = {
  /** 24px */
  xs: 24,
  /** 32px */
  sm: 32,
  /** 40px */
  md: 40,
  /** 48px */
  base: 48,
  /** 56px */
  lg: 56,
  /** 72px */
  xl: 72,
  /** 96px */
  "2xl": 96,
  /** 128px */
  "3xl": 128,
} as const;

// Button heights
export const buttonHeights = {
  /** 32px */
  sm: 32,
  /** 40px */
  md: 40,
  /** 52px */
  base: 52,
  /** 60px */
  lg: 60,
} as const;

// Input heights
export const inputHeights = {
  /** 40px */
  sm: 40,
  /** 48px */
  base: 48,
  /** 56px */
  lg: 56,
} as const;

// Screen padding
export const screenPadding = {
  horizontal: spacing.base,
  vertical: spacing.lg,
} as const;

// Card padding
export const cardPadding = {
  sm: spacing.md,
  base: spacing.base,
  lg: spacing.xl,
} as const;

export type SpacingValue = keyof typeof spacing;
export type BorderRadiusValue = keyof typeof borderRadius;
export type IconSizeValue = keyof typeof iconSizes;
export type AvatarSizeValue = keyof typeof avatarSizes;
