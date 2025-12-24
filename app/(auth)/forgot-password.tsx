/**
 * Forgot Password Screen - Placeholder
 */

import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { iconSizes } from "@/theme";

export default function ForgotPasswordScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ChevronLeft size={iconSizes.base} color={colors.primary} />
        <Text style={[styles.backText, { color: colors.text }]}>{t("common.back")}</Text>
      </TouchableOpacity>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>{t("auth.forgotPassword")}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Coming soon...</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  backText: {
    fontSize: 16,
    marginLeft: 4,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
  },
});
