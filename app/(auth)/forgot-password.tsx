/**
 * Forgot Password Screen - Placeholder
 */

import { View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { BackButton } from "@/components/ui";

export default function ForgotPasswordScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <View style={styles.header}>
        <BackButton />
      </View>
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
  header: {
    marginBottom: 16,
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
