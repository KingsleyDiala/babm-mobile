/**
 * Instructor Layout
 * Stack navigator wrapping Tab navigation for instructor app
 *
 * Structure:
 * - AuthGuard with requiredRole="instructor" (protects all instructor routes)
 * - Stack (enables swipe-back gestures)
 *   - (tabs) - Tab navigator with visible tabs
 *   - profile, settings, lessons, etc. - Stack screens with swipe-back
 */

import { useMemo, memo, type JSX } from "react";
import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { AuthGuard } from "@/components/ui";
import { ShakeReportProvider } from "@/components/shake-report";
import { StripeTerminalProvider } from "@/providers";
import {
  createBaseScreenOptions,
  instructorScreens,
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
 * Instructor navigation stack component
 * Memoized to prevent unnecessary re-renders when parent components update
 */
const InstructorNavigationStack = memo(function InstructorNavigationStack(): JSX.Element {
  const { colors } = useTheme();

  const screenOptions = useMemo(() => createBaseScreenOptions(colors), [colors]);

  return <Stack screenOptions={screenOptions}>{instructorScreens.map(renderStackScreen)}</Stack>;
});

/**
 * Instructor Layout Component
 * Wraps the instructor navigation with authentication guard and Stripe Terminal
 *
 * @remarks
 * All instructor routes are protected by AuthGuard which:
 * - Redirects unauthenticated users to login
 * - Redirects students to their dashboard
 * - Shows loading state while checking auth
 *
 * StripeTerminalProvider enables Tap-to-Pay NFC functionality for:
 * - Lesson completion payment collection
 * - In-person payment processing
 */
export default function InstructorLayout(): JSX.Element {
  return (
    <AuthGuard requiredRole="instructor">
      <ShakeReportProvider>
        <StripeTerminalProvider>
          <InstructorNavigationStack />
        </StripeTerminalProvider>
      </ShakeReportProvider>
    </AuthGuard>
  );
}
