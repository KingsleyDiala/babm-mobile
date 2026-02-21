/**
 * PlaceholderScreen Component
 * Reusable placeholder for screens under development
 * Eliminates duplicate boilerplate across 10+ screens
 */

import { View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Construction } from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";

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

const usePlaceholderScreenStyles = createThemedStyles((colors) => ({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: colors.text,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  message: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
  },
  iconWrapper: {
    marginBottom: 16,
  },
}));

export function PlaceholderScreen({
  title,
  message = "Coming soon...",
  icon,
  edges = ["top"],
}: PlaceholderScreenProps) {
  const { colors, iconSizes } = useStyles();
  const styles = usePlaceholderScreenStyles();

  return (
    <SafeAreaView style={styles.safeArea} edges={edges}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.iconWrapper}>
          {icon || <Construction size={iconSizes["2xl"]} color={colors.textTertiary} />}
        </View>
        <Text style={styles.message}>{message}</Text>
      </View>
    </SafeAreaView>
  );
}
