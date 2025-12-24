/**
 * EmptyState Component
 * Display empty state with icon, title, and description
 */

import React from "react";
import { View, Text, ViewStyle } from "react-native";
import { createThemedStyles } from "@/styles";
import { Card } from "./Card";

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

const useEmptyStateStyles = createThemedStyles((colors) => ({
  container: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  iconWrapper: {
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    textAlign: "center",
  },
  description: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
  },
  actionWrapper: {
    marginTop: 12,
  },
}));

export function EmptyState({
  icon,
  title,
  description,
  action,
  asCard = true,
  style,
}: EmptyStateProps) {
  const styles = useEmptyStateStyles();

  const content = (
    <View style={styles.container}>
      {icon && <View style={styles.iconWrapper}>{icon}</View>}
      {title && <Text style={styles.title}>{title}</Text>}
      {description && <Text style={styles.description}>{description}</Text>}
      {action && <View style={styles.actionWrapper}>{action}</View>}
    </View>
  );

  if (asCard) {
    return (
      <Card style={style} padding="lg">
        {content}
      </Card>
    );
  }

  return <View style={style}>{content}</View>;
}
