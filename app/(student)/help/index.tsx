/**
 * Help Screen - Placeholder
 * TODO: Implement help & support
 */

import { View } from "react-native";
import { HelpCircle } from "lucide-react-native";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/ui";
import { iconSizes } from "@/theme";

export default function HelpScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1, padding: 16, justifyContent: "center", alignItems: "center" }}>
        <EmptyState
          icon={<HelpCircle size={iconSizes["3xl"]} color={colors.textSecondary} />}
          title={t("student.profile.helpComingSoon")}
          description={t("student.profile.helpComingSoonDesc")}
          asCard={false}
        />
      </View>
    </View>
  );
}
