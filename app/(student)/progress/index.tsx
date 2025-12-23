/**
 * Progress Screen - Placeholder
 * TODO: Implement progress tracking
 */

import { View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { spacing, textStyles } from "@/theme";

export default function ProgressScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>{t("student.progress.title")}</Text>
        <Text style={[styles.placeholder, { color: colors.textSecondary }]}>Coming soon...</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: spacing.base,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    ...textStyles.h3,
    marginBottom: spacing.md,
  },
  placeholder: {
    ...textStyles.body,
  },
});
