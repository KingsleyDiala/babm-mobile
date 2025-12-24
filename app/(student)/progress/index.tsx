/**
 * Progress Screen - Placeholder
 * TODO: Implement progress tracking
 */

import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TrendingUp } from "lucide-react-native";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/ui";
import { iconSizes } from "@/theme";

export default function ProgressScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={{ flex: 1, padding: 16, justifyContent: "center", alignItems: "center" }}>
        <EmptyState
          icon={<TrendingUp size={iconSizes["3xl"]} color={colors.textSecondary} />}
          title={t("student.progress.comingSoon")}
          description={t("student.progress.comingSoonDesc")}
          asCard={false}
        />
      </View>
    </SafeAreaView>
  );
}
