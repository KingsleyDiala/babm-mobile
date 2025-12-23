/**
 * EmptyState Component
 * Display empty state with icon, title, and description
 */

import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { Card } from "./Card";
import { spacing, textStyles } from "@/theme";

interface EmptyStateProps {
  /** Icon to display */
  icon?: React.ReactNode;
  /** Title text */
  title?: string;
  /** Description text */
  description?: string;
  /** Action button */
  action?: React.ReactNode;
  /** Whether to wrap in a card */
  asCard?: boolean;
  /** Additional container styles */
  style?: ViewStyle;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  asCard = true,
  style,
}: EmptyStateProps) {
  const { colors } = useTheme();

  const content = (
    <>
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      {title && <Text style={[styles.title, { color: colors.text }]}>{title}</Text>}
      {description && (
        <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
      )}
      {action && <View style={styles.actionContainer}>{action}</View>}
    </>
  );

  if (asCard) {
    return (
      <Card style={[styles.container, style]} padding="lg">
        {content}
      </Card>
    );
  }

  return <View style={[styles.container, style]}>{content}</View>;
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  iconContainer: {
    marginBottom: spacing.sm,
  },
  title: {
    ...textStyles.h5,
    textAlign: "center",
  },
  description: {
    ...textStyles.body,
    textAlign: "center",
  },
  actionContainer: {
    marginTop: spacing.md,
  },
});
