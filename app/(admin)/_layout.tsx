/**
 * Admin Layout
 * Wraps all admin screens with authentication guard
 * Only allows admin users to access
 * AppOnboarding overlay on first login
 */

import { useMemo, useState, useCallback, useEffect } from "react";
import { Stack } from "expo-router";
import {
  Shield,
  QrCode,
  User,
  Settings,
  ScanLine,
  BadgeCheck,
  Zap,
  UserCog,
  SlidersHorizontal,
  Lock,
} from "lucide-react-native";
import { AuthGuard } from "@/components/ui";
import { useNestedStackOptions } from "@/hooks";
import { AppOnboarding, type OnboardingPageData } from "@/components/onboarding";
import { useAuth } from "@/hooks/useAuth";
import { useCompleteOnboarding } from "@/hooks/useCompleteOnboarding";
import { useTranslation } from "@/i18n";

export default function AdminLayout() {
  const { t } = useTranslation();
  const screenOptions = useNestedStackOptions();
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
        icon: Shield,
        title: t("onboarding.admin.welcome.title"),
        subtitle: t("onboarding.admin.welcome.subtitle"),
        features: [
          { icon: QrCode, text: t("onboarding.admin.welcome.features.scanner") },
          { icon: User, text: t("onboarding.admin.welcome.features.profile") },
          { icon: Settings, text: t("onboarding.admin.welcome.features.settings") },
        ],
      },
      {
        icon: QrCode,
        title: t("onboarding.admin.scanner.title"),
        subtitle: t("onboarding.admin.scanner.subtitle"),
        features: [
          { icon: ScanLine, text: t("onboarding.admin.scanner.features.scan") },
          { icon: BadgeCheck, text: t("onboarding.admin.scanner.features.verify") },
          { icon: Zap, text: t("onboarding.admin.scanner.features.fast") },
        ],
      },
      {
        icon: Settings,
        title: t("onboarding.admin.settings.title"),
        subtitle: t("onboarding.admin.settings.subtitle"),
        features: [
          { icon: UserCog, text: t("onboarding.admin.settings.features.profile") },
          { icon: SlidersHorizontal, text: t("onboarding.admin.settings.features.app") },
          { icon: Lock, text: t("onboarding.admin.settings.features.security") },
        ],
      },
    ],
    [t]
  );

  return (
    <AuthGuard requiredRole="admin">
      <Stack screenOptions={screenOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="qr-scanner" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen
          name="sign-documents/[token]"
          options={{ headerShown: false, presentation: "modal" }}
        />
      </Stack>
      <AppOnboarding visible={showOnboarding} onComplete={handleOnboardingComplete} pages={pages} />
    </AuthGuard>
  );
}
