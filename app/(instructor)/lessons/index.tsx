/**
 * Instructor Lessons Screen - Placeholder
 */

import { View } from "react-native";
import { Clock } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { EmptyState, ScreenHeader } from "@/components/ui";
import { createThemedStyles } from "@/styles";

export default function InstructorLessonsScreen() {
  const styles = useScreenStyles();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <ScreenHeader title={t("instructor.lessons.title")} />
      <View style={styles.content}>
        <EmptyState
          icon={<Clock size={48} color={styles.icon.color} />}
          title={t("student.lessons.noLessons")}
          asCard={false}
        />
      </View>
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  icon: {
    color: colors.textSecondary,
  },
}));
