/**
 * Students Screen - Placeholder
 * TODO: Implement students list
 */

import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Users } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/ui";
import { createThemedStyles } from "@/styles";

export default function StudentsScreen() {
  const styles = useScreenStyles();
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.content}>
        <EmptyState
          icon={<Users size={48} color={styles.icon.color} />}
          title={t("instructor.students.noStudents")}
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
