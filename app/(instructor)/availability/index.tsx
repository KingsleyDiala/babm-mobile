/**
 * Instructor Availability Screen - Placeholder
 */

import { View } from "react-native";
import { Calendar } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { EmptyState, Button, ScreenHeader } from "@/components/ui";
import { createThemedStyles } from "@/styles";

export default function AvailabilityScreen() {
  const styles = useScreenStyles();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <ScreenHeader title={t("instructor.availability.title")} />
      <View style={styles.content}>
        <EmptyState
          icon={<Calendar size={48} color={styles.icon.color} />}
          title={t("instructor.availability.title")}
          description={t("instructor.availability.addSlot")}
          asCard={false}
          action={<Button title={t("instructor.availability.generateSlots")} onPress={() => {}} />}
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
