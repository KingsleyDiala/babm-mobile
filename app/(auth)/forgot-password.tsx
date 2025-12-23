/**
 * Forgot Password Screen - Placeholder
 */

import { View, Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";
import { TouchableOpacity } from "react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { spacing, textStyles, iconSizes } from "@/theme";

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ChevronLeft size={iconSizes.base} color={colors.text} />
        <Text style={[styles.backText, { color: colors.text }]}>{t("common.back")}</Text>
      </TouchableOpacity>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>{t("auth.forgotPassword")}</Text>
        <Text style={[styles.placeholder, { color: colors.textSecondary }]}>Coming soon...</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.base },
  backButton: { flexDirection: "row", alignItems: "center", paddingVertical: spacing.sm },
  backText: { ...textStyles.body, marginLeft: spacing.xs },
  content: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { ...textStyles.h3, marginBottom: spacing.md },
  placeholder: { ...textStyles.body },
});
