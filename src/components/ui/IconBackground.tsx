/**
 * IconBackground Component
 * Circular background wrapper for icons with consistent sizing
 *
 * Usage:
 * ```tsx
 * <IconBackground size="medium" color={colors.primary}>
 *   <Calendar size={20} color="#FFFFFF" />
 * </IconBackground>
 * ```
 */

import { ReactNode } from "react";
import { View, ViewStyle, StyleProp } from "react-native";
import { useComponentPresets } from "@/styles/componentPresets";
import { useStyles } from "@/styles";

type IconBackgroundSize = "small" | "medium" | "large" | "xl";

interface IconBackgroundProps {
  children: ReactNode;
  /** Size preset: 'small' (40), 'medium' (48), 'large' (56), 'xl' (64) */
  size?: IconBackgroundSize;
  /** Background color. Can be a color string or use opacity format like `${colors.primary}20` */
  color?: string;
  /** Opacity to apply to the color (0-100). Alternative to adding opacity in color string */
  opacity?: number;
  /** Additional styles */
  style?: StyleProp<ViewStyle>;
}

/**
 * Helper to add opacity to a hex color
 */
function addOpacity(color: string, opacity: number): string {
  // If color already has opacity (8 characters), return as is
  if (color.length === 9) return color;

  // Convert opacity (0-100) to hex (00-FF)
  const hex = Math.round((opacity / 100) * 255)
    .toString(16)
    .padStart(2, "0");

  return `${color}${hex}`;
}

export function IconBackground({
  children,
  size = "medium",
  color,
  opacity,
  style,
}: IconBackgroundProps) {
  const presets = useComponentPresets();
  const { colors } = useStyles();

  const sizeStyle = presets.iconBackground[size];

  // Determine background color
  let backgroundColor = color || `${colors.primary}20`;
  if (color && opacity !== undefined) {
    backgroundColor = addOpacity(color, opacity);
  }

  return <View style={[sizeStyle, { backgroundColor }, style]}>{children}</View>;
}

export default IconBackground;
