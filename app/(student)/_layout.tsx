/**
 * Student Layout
 * Stack navigator wrapping Tab navigation for student app
 *
 * Structure:
 * - AuthGuard with requiredRole="student" (protects all student routes)
 * - Stack (enables swipe-back gestures)
 *   - (tabs) - Tab navigator with visible tabs
 *   - help, profile, lessons, etc. - Stack screens with swipe-back
 * - AppOnboarding overlay on first login
 */

import { useMemo, useState, useCallback, useEffect, memo, type JSX } from "react";
import { Stack } from "expo-router";
import {
  GraduationCap,
  Calendar,
  BookOpen,
  FileText,
  CreditCard,
  Search,
  CalendarDays,
  ArrowLeftRight,
  Bell,
  Library,
  TrendingUp,
  ListChecks,
  Clock,
  PenTool,
  Receipt,
  ShieldCheck,
  LayoutList,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { AuthGuard } from "@/components/ui";
import { ShakeReportProvider } from "@/components/shake-report";
import { AppOnboarding, type OnboardingPageData } from "@/components/onboarding";
import { useAuth } from "@/hooks/useAuth";
import { useCompleteOnboarding } from "@/hooks/useCompleteOnboarding";
import { useTranslation } from "@/i18n";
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
  const { t } = useTranslation();
  const { user } = useAuth();
  const { completeOnboarding } = useCompleteOnboarding();
  const onboardingCompleted = !!user?.onboardingCompletedAt;
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (!onboardingCompleted) {
      const timer = setTimeout(() => setShowOnboarding(true), 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [onboardingCompleted]);

  const handleOnboardingComplete = useCallback(() => {
    completeOnboarding();
    setShowOnboarding(false);
  }, [completeOnboarding]);

  const pages: OnboardingPageData[] = useMemo(
    () => [
      {
        icon: GraduationCap,
        title: t("onboarding.student.welcome.title"),
        subtitle: t("onboarding.student.welcome.subtitle"),
        features: [
          { icon: Calendar, text: t("onboarding.student.welcome.features.schedule") },
          { icon: BookOpen, text: t("onboarding.student.welcome.features.theory") },
          { icon: FileText, text: t("onboarding.student.welcome.features.documents") },
          { icon: CreditCard, text: t("onboarding.student.welcome.features.payments") },
        ],
      },
      {
        icon: CalendarDays,
        title: t("onboarding.student.lessons.title"),
        subtitle: t("onboarding.student.lessons.subtitle"),
        features: [
          { icon: Search, text: t("onboarding.student.lessons.features.book") },
          { icon: Calendar, text: t("onboarding.student.lessons.features.calendar") },
          { icon: ArrowLeftRight, text: t("onboarding.student.lessons.features.manage") },
          { icon: Bell, text: t("onboarding.student.lessons.features.reminders") },
        ],
      },
      {
        icon: BookOpen,
        title: t("onboarding.student.theory.title"),
        subtitle: t("onboarding.student.theory.subtitle"),
        features: [
          { icon: Library, text: t("onboarding.student.theory.features.content") },
          { icon: TrendingUp, text: t("onboarding.student.theory.features.progress") },
          { icon: ListChecks, text: t("onboarding.student.theory.features.overview") },
          { icon: Clock, text: t("onboarding.student.theory.features.flexible") },
        ],
      },
      {
        icon: FileText,
        title: t("onboarding.student.documents.title"),
        subtitle: t("onboarding.student.documents.subtitle"),
        features: [
          { icon: PenTool, text: t("onboarding.student.documents.features.sign") },
          { icon: Receipt, text: t("onboarding.student.documents.features.invoices") },
          { icon: ShieldCheck, text: t("onboarding.student.documents.features.payments") },
          { icon: LayoutList, text: t("onboarding.student.documents.features.overview") },
        ],
      },
    ],
    [t]
  );

  return (
    <AuthGuard requiredRole="student">
      <ShakeReportProvider>
        <StudentNavigationStack />
        <AppOnboarding
          visible={showOnboarding}
          onComplete={handleOnboardingComplete}
          pages={pages}
        />
      </ShakeReportProvider>
    </AuthGuard>
  );
}
