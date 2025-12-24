/**
 * Booking Screen - Placeholder
 * TODO: Implement booking wizard
 */

import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CalendarClock } from "lucide-react-native";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/ui";
import { iconSizes } from "@/theme";

export default function BookingScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={{ flex: 1, padding: 16, justifyContent: "center", alignItems: "center" }}>
        <EmptyState
          icon={<CalendarClock size={iconSizes["3xl"]} color={colors.textSecondary} />}
          title={t("student.booking.comingSoon")}
          description={t("student.booking.comingSoonDesc")}
          asCard={false}
        />
      </View>
    </SafeAreaView>
  );
}
