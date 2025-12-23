/**
 * Personal Info Screen - Placeholder
 */

import { PlaceholderScreen } from "@/components/ui";
import { useTranslation } from "@/i18n";

export default function PersonalInfoScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen title={t("student.profile.personalInfo")} />;
}
