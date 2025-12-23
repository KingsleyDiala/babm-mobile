/**
 * Notifications Settings Screen - Placeholder
 */

import { PlaceholderScreen } from "@/components/ui";
import { useTranslation } from "@/i18n";

export default function NotificationsScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen title={t("student.profile.notifications")} />;
}
