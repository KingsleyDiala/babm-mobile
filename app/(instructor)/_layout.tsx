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

import { useMemo, useState, useCallback, useEffect, memo, type JSX } from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { useAtom } from "jotai";
import { useTheme } from "@/hooks/useTheme";
import { AuthGuard } from "@/components/ui";
import { ShakeReportProvider } from "@/components/shake-report";
import { StripeTerminalProvider } from "@/providers";
import { TapToPayOnboarding } from "@/components/payment";
import { tapToPayOnboardingCompletedAtom } from "@/store/tap-to-pay.atom";
import {
  createBaseScreenOptions,
  instructorScreens,
  type StackScreenConfig,
} from "@/utils/navigation-config";
import { useTapToPayLaunchNotification } from "@/hooks/useTapToPayLaunchNotification";
import { useTapToPayWarmUp } from "@/hooks/useTapToPayWarmUp";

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
 *
 * Apple TTPOi requirement 3.4: Display TTPOi onboarding at the end of every
 * new merchant onboarding flow. For BABM, this means showing the onboarding
 * wizard proactively when an instructor first enters the app (not deferred
 * to the first payment attempt).
 */
export default function InstructorLayout(): JSX.Element {
  // Apple TTPOi requirement 6.3 — one-time launch notification
  useTapToPayLaunchNotification();

  // Apple TTPOi requirement 1.4 — warm up terminal SDK at launch/foreground
  useTapToPayWarmUp();

  // Apple TTPOi requirement 3.4 — proactive onboarding on first launch
  const [onboardingCompleted, setOnboardingCompleted] = useAtom(tapToPayOnboardingCompletedAtom);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Show onboarding wizard on first instructor layout mount if not completed (iOS only)
  useEffect(() => {
    if (Platform.OS === "ios" && !onboardingCompleted) {
      // Small delay to let the navigation settle before showing the modal
      const timer = setTimeout(() => {
        setShowOnboarding(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [onboardingCompleted]);

  const handleOnboardingComplete = useCallback(() => {
    setOnboardingCompleted(true);
    setShowOnboarding(false);
  }, [setOnboardingCompleted]);

  return (
    <AuthGuard requiredRole="instructor">
      <ShakeReportProvider>
        <StripeTerminalProvider>
          <InstructorNavigationStack />
          {/* Apple TTPOi req 3.4 — proactive onboarding wizard on first launch */}
          <TapToPayOnboarding
            visible={showOnboarding}
            onClose={() => setShowOnboarding(false)}
            onComplete={handleOnboardingComplete}
          />
        </StripeTerminalProvider>
      </ShakeReportProvider>
    </AuthGuard>
  );
}
