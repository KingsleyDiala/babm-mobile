/**
 * Data Retention Info Screen (Instructor)
 * Informational screen about data retention policies and GDPR rights
 */

import { router } from "expo-router";

import { useTranslation } from "@/i18n";
import { BlurredHeaderScreen } from "@/components/ui";
import { DataRetentionInfo } from "@/components/shared/DataRetentionInfo";

export default function DataRetentionInfoScreen() {
  const { t } = useTranslation();

  return (
    <BlurredHeaderScreen
      title={t("security.dataRetention.title")}
      onBack={() => router.back()}
      scrollable
    >
      <DataRetentionInfo />
    </BlurredHeaderScreen>
  );
}
