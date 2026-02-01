/**
 * Instructor Lessons Screen - Placeholder
 */

import { View } from "react-native";
import { useRouter } from "expo-router";
import { Clock } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { EmptyState, BlurredHeaderScreen } from "@/components/ui";
import { createThemedStyles } from "@/styles";

export default function InstructorLessonsScreen() {
  const styles = useScreenStyles();
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <BlurredHeaderScreen
      title={t("instructor.lessons.title")}
      onBack={() => router.back()}
      scrollable={false}
    >
      <View style={styles.content}>
        <EmptyState
          icon={<Clock size={48} color={styles.icon.color} />}
          title={t("student.lessons.noLessons")}
          asCard={false}
        />
      </View>
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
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
