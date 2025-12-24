/**
 * SectionHeader Component
 * Section title with optional "View All" action
 */

import { View, Text, Pressable } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { createThemedStyles, useStyles } from "@/styles";

interface SectionHeaderProps {
  /** Section title */
  title: string;
  /** Text for the action button */
  actionText?: string;
  /** Action button press handler */
  onAction?: () => void;
  /** Whether to show the chevron icon */
  showChevron?: boolean;
}

const useSectionHeaderStyles = createThemedStyles((colors) => ({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 4,
  },
  actionText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.primary,
  },
}));

export function SectionHeader({
  title,
  actionText,
  onAction,
  showChevron = true,
}: SectionHeaderProps) {
  const { colors, iconSizes } = useStyles();
  const styles = useSectionHeaderStyles();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {actionText && onAction && (
        <Pressable onPress={onAction} style={styles.actionButton}>
          <Text style={styles.actionText}>{actionText}</Text>
          {showChevron && <ChevronRight size={iconSizes.sm} color={colors.primary} />}
        </Pressable>
      )}
    </View>
  );
}
