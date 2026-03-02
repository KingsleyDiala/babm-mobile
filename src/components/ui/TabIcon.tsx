/**
 * TabIcon
 * Renders the appropriate icon variant based on the active tab bar style.
 * Floating mode uses filled Ionicons; classic mode uses Lucide outline icons.
 */

import { Ionicons } from "@expo/vector-icons";
import type { LucideIcon } from "lucide-react-native";

interface TabIconProps {
  /** Lucide icon component for classic mode */
  lucideIcon: LucideIcon;
  /** Ionicons name for floating mode */
  ioniconsName: React.ComponentProps<typeof Ionicons>["name"];
  /** Whether the floating tab bar style is active */
  isFloating: boolean;
  color: string;
  focused: boolean;
  size: number;
}

export function TabIcon({
  lucideIcon: LucideComponent,
  ioniconsName,
  isFloating,
  color,
  focused,
  size,
}: TabIconProps) {
  if (isFloating) {
    return <Ionicons name={ioniconsName} size={size} color={color} />;
  }
  return <LucideComponent size={size} color={color} strokeWidth={focused ? 2.5 : 2} />;
}
