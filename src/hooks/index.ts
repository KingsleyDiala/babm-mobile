/**
 * Custom Hooks - Central export
 */

// Legacy theme hook (deprecated - use useThemeMode from @/providers instead)
export { useTheme, themePreferenceAtom, type UseThemeReturn } from "./useTheme";

// Auth hook
export { useAuth, type UseAuthReturn } from "./useAuth";

// Animation hooks
export { useStaggeredAnimation } from "./useStaggeredAnimation";

// Icon colors hook (for Lucide icons and programmatic color access)
export { useIconColors, type IconColors } from "./useIconColors";

// Instructor profile hook
export {
  useInstructorProfile,
  instructorQueryKeys,
  type UseInstructorProfileReturn,
} from "./useInstructorProfile";

// Navigation hooks
export { useNestedStackOptions } from "./useNestedStackOptions";
