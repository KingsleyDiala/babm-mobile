/**
 * Schedule Screen - Placeholder
 * TODO: Implement calendar view
 */

import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Calendar } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/ui";
import { createThemedStyles } from "@/styles";

export default function ScheduleScreen() {
  const styles = useScreenStyles();
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.content}>
        <EmptyState
          icon={<Calendar size={48} color={styles.icon.color} />}
          title={t("instructor.schedule.noLessons")}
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
