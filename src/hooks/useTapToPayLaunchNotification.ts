/**
 * useTapToPayLaunchNotification Hook
 * Shows a one-time local notification to instructors about Tap to Pay availability.
 * Apple TTPOi requirement 6.3 — notify users about the feature at launch.
 */

import { useEffect } from "react";
import { Platform } from "react-native";
import { useAtom } from "jotai";
import { tapToPayNotificationShownAtom } from "@/store/tap-to-pay.atom";
import { scheduleLocalNotification } from "@/services/push-notification";
import { useTranslation } from "@/i18n";
import { logger } from "@/utils/logger";

/**
 * Schedules a one-time local notification informing the instructor
 * that Tap to Pay on iPhone is available.
 *
 * - Only fires on iOS (TTPOi is iOS-only)
 * - Only fires once per device (tracked via AsyncStorage atom)
 * - Fires 3 seconds after layout mount to avoid startup noise
 * - Tapping the notification navigates to instructor settings
 */
export function useTapToPayLaunchNotification(): void {
  const [notificationShown, setNotificationShown] = useAtom(tapToPayNotificationShownAtom);
  const { t } = useTranslation();

  useEffect(() => {
    // Only on iOS — TTPOi is not available on Android
    if (Platform.OS !== "ios") return;

    // Only show once
    if (notificationShown) return;

    const timer = setTimeout(async () => {
      try {
        await scheduleLocalNotification(
          t("notifications.tapToPay.title"),
          t("notifications.tapToPay.body"),
          {
            type: "tap_to_pay_launch",
            screen: "/(instructor)/settings",
          },
          3
        );
        setNotificationShown(true);
        logger.notification("TTPOi launch notification scheduled");
      } catch (error) {
        // Non-critical — don't block the app if notification fails
        logger.warn("Failed to schedule TTPOi launch notification", {
          context: { error: error instanceof Error ? error.message : "Unknown" },
        });
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [notificationShown, setNotificationShown, t]);
}
