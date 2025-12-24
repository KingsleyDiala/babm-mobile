/**
 * Instructor Settings Screen - Placeholder
 */

import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Settings } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/ui";
import { createThemedStyles } from "@/styles";

export default function SettingsScreen() {
  const styles = useScreenStyles();
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.content}>
        <EmptyState
          icon={<Settings size={48} color={styles.icon.color} />}
          title={t("instructor.settings.title")}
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
