/**
 * Student Layout
 * Stack navigator wrapping Tab navigation for student app
 *
 * Structure:
 * - AuthGuard with requiredRole="student" (protects all student routes)
 * - Stack (enables swipe-back gestures)
 *   - (tabs) - Tab navigator with visible tabs
 *   - help, profile, lessons, etc. - Stack screens with swipe-back
 */

import { useMemo, memo, type JSX } from "react";
import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { AuthGuard } from "@/components/ui";
import { ShakeReportProvider } from "@/components/shake-report";
import {
  createBaseScreenOptions,
  studentScreens,
  type StackScreenConfig,
} from "@/utils/navigation-config";

/**
 * Renders a Stack.Screen component from configuration
 * Extracted as a pure function to avoid re-creation on each render
 */
function renderStackScreen(screen: StackScreenConfig): JSX.Element {
  return <Stack.Screen key={screen.name} name={screen.name} options={screen.options} />;
}

/**
 * Student navigation stack component
 * Memoized to prevent unnecessary re-renders when parent components update
 */
const StudentNavigationStack = memo(function StudentNavigationStack(): JSX.Element {
  const { colors } = useTheme();

  const screenOptions = useMemo(() => createBaseScreenOptions(colors), [colors]);

  return <Stack screenOptions={screenOptions}>{studentScreens.map(renderStackScreen)}</Stack>;
});

/**
 * Student Layout Component
 * Wraps the student navigation with authentication guard
 *
 * @remarks
 * All student routes are protected by AuthGuard which:
 * - Redirects unauthenticated users to login
 * - Redirects instructors to their dashboard
 * - Shows loading state while checking auth
 */
export default function StudentLayout(): JSX.Element {
  return (
    <AuthGuard requiredRole="student">
      <ShakeReportProvider>
        <StudentNavigationStack />
      </ShakeReportProvider>
    </AuthGuard>
  );
}
