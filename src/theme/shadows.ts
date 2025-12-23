/**
 * BA Fahrschule Shadow System
 * Consistent shadow styles for elevation
 */

import { Platform, ViewStyle } from "react-native";

type ShadowStyle = Pick<
  ViewStyle,
  "shadowColor" | "shadowOffset" | "shadowOpacity" | "shadowRadius" | "elevation"
>;

// Shadow presets for different elevation levels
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
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  } as ShadowStyle,

  base: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  } as ShadowStyle,

  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  } as ShadowStyle,

  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  } as ShadowStyle,

  xl: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 12,
  } as ShadowStyle,

  "2xl": {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 16,
  } as ShadowStyle,
} as const;

/**
 * Create custom shadow with specific color
 */
export function createShadow(elevation: keyof typeof shadows, color: string = "#000"): ShadowStyle {
  const baseShadow = shadows[elevation];
  return {
    ...baseShadow,
    shadowColor: color,
  };
}

/**
 * Get platform-specific shadow styles
 * On Android, only elevation works well
 * On iOS, use full shadow properties
 */
export function getPlatformShadow(elevation: keyof typeof shadows): ViewStyle {
  const shadow = shadows[elevation];

  if (Platform.OS === "android") {
    return {
      elevation: shadow.elevation,
    };
  }

  return shadow;
}

export type ShadowLevel = keyof typeof shadows;
