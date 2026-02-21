/**
 * Instructor Layout
 * Stack navigator wrapping Tab navigation for instructor app
 *
 * Structure:
 * - AuthGuard with requiredRole="instructor" (protects all instructor routes)
 * - Stack (enables swipe-back gestures)
 *   - (tabs) - Tab navigator with visible tabs
 *   - profile, settings, lessons, etc. - Stack screens with swipe-back
 * - AppOnboarding overlay on first login (sequences before TTPOi)
 * - TapToPayOnboarding after general onboarding completes (iOS only)
 */

import { useMemo, useState, useCallback, useEffect, memo, type JSX } from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { useAtom } from "jotai";
import { useAuth } from "@/hooks/useAuth";
import { useCompleteOnboarding } from "@/hooks/useCompleteOnboarding";
import {
  Briefcase,
  Calendar,
  Users,
  ClipboardList,
  Wallet,
  CalendarDays,
  UserCheck,
  Clock,
  CheckCircle,
  Star,
  TrendingUp,
  MessageSquare,
  Smartphone,
  Receipt,
  BarChart3,
  ShieldCheck,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { AuthGuard } from "@/components/ui";
import { ShakeReportProvider } from "@/components/shake-report";
import { StripeTerminalProvider } from "@/providers";
import { TapToPayOnboarding } from "@/components/payment";
import { AppOnboarding, type OnboardingPageData } from "@/components/onboarding";
import { tapToPayOnboardingCompletedAtom } from "@/store/tap-to-pay.atom";
import {
  createBaseScreenOptions,
  instructorScreens,
  type StackScreenConfig,
} from "@/utils/navigation-config";
import { useTapToPayLaunchNotification } from "@/hooks/useTapToPayLaunchNotification";
import { useTapToPayWarmUp } from "@/hooks/useTapToPayWarmUp";
import { useTranslation } from "@/i18n";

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
 * Onboarding sequencing:
 * 1. General app onboarding shows first (if not completed)
 * 2. After general onboarding completes, TTPOi onboarding triggers (iOS only)
 *
 * Apple TTPOi requirement 3.4: Display TTPOi onboarding at the end of every
 * new merchant onboarding flow.
 */
export default function InstructorLayout(): JSX.Element {
  const { t } = useTranslation();

  // Apple TTPOi requirement 6.3 — one-time launch notification
  useTapToPayLaunchNotification();

  // Apple TTPOi requirement 1.4 — warm up terminal SDK at launch/foreground
  useTapToPayWarmUp();

  // General app onboarding state (server-side)
  const { user } = useAuth();
  const { completeOnboarding } = useCompleteOnboarding();
  const generalOnboardingCompleted = !!user?.onboardingCompletedAt;
  const [showGeneralOnboarding, setShowGeneralOnboarding] = useState(false);

  // Apple TTPOi requirement 3.4 — proactive onboarding on first launch (device-local)
  const [ttpOnboardingCompleted, setTtpOnboardingCompleted] = useAtom(
    tapToPayOnboardingCompletedAtom
  );
  const [showTtpOnboarding, setShowTtpOnboarding] = useState(false);

  // Show general onboarding first if not completed
  useEffect(() => {
    if (!generalOnboardingCompleted) {
      const timer = setTimeout(() => setShowGeneralOnboarding(true), 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [generalOnboardingCompleted]);

  // After general onboarding completes, show TTPOi onboarding (iOS only)
  useEffect(() => {
    if (Platform.OS === "ios" && generalOnboardingCompleted && !ttpOnboardingCompleted) {
      const timer = setTimeout(() => setShowTtpOnboarding(true), 1500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [generalOnboardingCompleted, ttpOnboardingCompleted]);

  const handleGeneralOnboardingComplete = useCallback(() => {
    completeOnboarding();
    setShowGeneralOnboarding(false);
  }, [completeOnboarding]);

  const handleTtpOnboardingComplete = useCallback(() => {
    setTtpOnboardingCompleted(true);
    setShowTtpOnboarding(false);
  }, [setTtpOnboardingCompleted]);

  const pages: OnboardingPageData[] = useMemo(
    () => [
      {
        icon: Briefcase,
        title: t("onboarding.instructor.welcome.title"),
        subtitle: t("onboarding.instructor.welcome.subtitle"),
        features: [
          { icon: Calendar, text: t("onboarding.instructor.welcome.features.calendar") },
          { icon: Users, text: t("onboarding.instructor.welcome.features.students") },
          { icon: ClipboardList, text: t("onboarding.instructor.welcome.features.lessons") },
          { icon: Wallet, text: t("onboarding.instructor.welcome.features.payments") },
        ],
      },
      {
        icon: CalendarDays,
        title: t("onboarding.instructor.schedule.title"),
        subtitle: t("onboarding.instructor.schedule.subtitle"),
        features: [
          { icon: Calendar, text: t("onboarding.instructor.schedule.features.calendar") },
          { icon: Users, text: t("onboarding.instructor.schedule.features.students") },
          { icon: Clock, text: t("onboarding.instructor.schedule.features.availability") },
          { icon: UserCheck, text: t("onboarding.instructor.schedule.features.attendance") },
        ],
      },
      {
        icon: ClipboardList,
        title: t("onboarding.instructor.lessons.title"),
        subtitle: t("onboarding.instructor.lessons.subtitle"),
        features: [
          { icon: CheckCircle, text: t("onboarding.instructor.lessons.features.complete") },
          { icon: Star, text: t("onboarding.instructor.lessons.features.rate") },
          { icon: TrendingUp, text: t("onboarding.instructor.lessons.features.progress") },
          { icon: MessageSquare, text: t("onboarding.instructor.lessons.features.notes") },
        ],
      },
      {
        icon: Wallet,
        title: t("onboarding.instructor.payments.title"),
        subtitle: t("onboarding.instructor.payments.subtitle"),
        features: [
          { icon: Smartphone, text: t("onboarding.instructor.payments.features.tapToPay") },
          { icon: Receipt, text: t("onboarding.instructor.payments.features.invoices") },
          { icon: BarChart3, text: t("onboarding.instructor.payments.features.overview") },
          { icon: ShieldCheck, text: t("onboarding.instructor.payments.features.secure") },
        ],
      },
    ],
    [t]
  );

  return (
    <AuthGuard requiredRole="instructor">
      <ShakeReportProvider>
        <StripeTerminalProvider>
          <InstructorNavigationStack />
          {/* General app onboarding — shown first on initial login */}
          <AppOnboarding
            visible={showGeneralOnboarding}
            onComplete={handleGeneralOnboardingComplete}
            pages={pages}
          />
          {/* Apple TTPOi req 3.4 — shown after general onboarding completes */}
          <TapToPayOnboarding
            visible={showTtpOnboarding}
            onClose={() => setShowTtpOnboarding(false)}
            onComplete={handleTtpOnboardingComplete}
          />
        </StripeTerminalProvider>
      </ShakeReportProvider>
    </AuthGuard>
  );
}
