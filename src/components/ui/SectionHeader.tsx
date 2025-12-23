/**
 * SectionHeader Component
 * Section title with optional "View All" action
 */

import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { spacing, textStyles, iconSizes } from "@/theme";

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

export function SectionHeader({
  title,
  actionText,
  onAction,
  showChevron = true,
}: SectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {actionText && onAction && (
        <Pressable onPress={onAction} style={styles.actionButton}>
          <Text style={[styles.actionText, { color: colors.secondary }]}>{actionText}</Text>
          {showChevron && <ChevronRight size={iconSizes.sm} color={colors.secondary} />}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  title: {
    ...textStyles.h5,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.xs,
  },
  actionText: {
    ...textStyles.bodySmall,
    fontWeight: "500",
  },
});
