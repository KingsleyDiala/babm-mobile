/**
 * Instructor Lesson Detail Screen - Placeholder
 */

import { useLocalSearchParams } from "expo-router";
import { PlaceholderScreen } from "@/components/ui";
import { useTranslation } from "@/i18n";

export default function InstructorLessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();

  return <PlaceholderScreen title={`${t("instructor.lessons.title")} #${id}`} />;
}
