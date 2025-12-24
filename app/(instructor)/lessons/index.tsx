/**
 * Instructor Lessons Screen - Placeholder
 */

import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Clock } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/ui";
import { createThemedStyles } from "@/styles";

export default function InstructorLessonsScreen() {
  const styles = useScreenStyles();
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.content}>
        <EmptyState
          icon={<Clock size={48} color={styles.icon.color} />}
          title={t("student.lessons.noLessons")}
          asCard={false}
        />
      </View>
    </SafeAreaView>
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
