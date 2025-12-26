/**
 * Lesson Detail Screen
 * Shows detailed information about a specific lesson
 */

import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { BookOpen } from "lucide-react-native";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { EmptyState, ScreenHeader } from "@/components/ui";

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScreenHeader title={t("student.lessons.details")} />
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 16 }}>
          <EmptyState
            icon={<BookOpen size={48} color={colors.textSecondary} />}
            title={t("student.lessons.detailsTitle")}
            description={`${t("student.lessons.lessonId")}: ${id}`}
            asCard={false}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}
