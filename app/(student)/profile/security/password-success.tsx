/**
 * Password Change Success Screen for Students
 * Shown after successful password change, prompts user to re-login
 */

import { useCallback } from "react";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { SuccessScreen } from "@/components/ui";

export default function PasswordSuccessScreen() {
  const { t } = useTranslation();

  const handleGoToLogin = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Navigate to root - index screen handles login redirect
    // Using "/" avoids cross-navigator issues from nested layouts
    router.replace("/");
  }, []);

  return (
    <SuccessScreen
      title={t("security.password.successTitle")}
      message={t("security.password.successMessage")}
      buttonText={t("security.password.goToLogin")}
      onButtonPress={handleGoToLogin}
    />
  );
}
