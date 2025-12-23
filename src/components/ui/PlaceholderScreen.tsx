/**
 * PlaceholderScreen Component
 * Reusable placeholder for screens under development
 * Eliminates duplicate boilerplate across 10+ screens
 */

import { View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Construction } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { spacing, textStyles, iconSizes } from "@/theme";

interface PlaceholderScreenProps {
  /** Screen title (use translation key result) */
  title: string;
  /** Optional message (defaults to "Coming soon...") */
  message?: string;
  /** Optional icon component */
  icon?: React.ReactNode;
  /** Whether to show SafeAreaView edges */
  edges?: ("top" | "bottom" | "left" | "right")[];
}

export function PlaceholderScreen({
  title,
  message = "Coming soon...",
  icon,
  edges = ["top"],
}: PlaceholderScreenProps) {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={edges}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      </View>
      <View style={styles.content}>
        {icon || (
          <Construction size={iconSizes["3xl"]} color={colors.textTertiary} style={styles.icon} />
        )}
        <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: spacing.base,
    paddingBottom: spacing.sm,
  },
  title: {
    ...textStyles.h3,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.base,
  },
  icon: {
    marginBottom: spacing.base,
  },
  message: {
    ...textStyles.body,
    textAlign: "center",
  },
});
