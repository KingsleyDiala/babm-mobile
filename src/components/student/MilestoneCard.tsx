/**
 * MilestoneCard Component
 * Shows a completed milestone/achievement for the progress screen
 */

import { View, Text, StyleSheet } from "react-native";
import { useStyles } from "@/styles";

interface MilestoneCardProps {
  /** Icon to display */
  icon: React.ReactNode;
  /** Icon background color */
  iconBgColor: string;
  /** Milestone title */
  title: string;
  /** Completion date */
  completedDate: string;
  /** Achievement message */
  message: string;
  /** Message color */
  messageColor?: string;
  testID?: string;
}

export function MilestoneCard({
  icon,
  iconBgColor,
  title,
  completedDate,
  message,
  messageColor,
  testID,
}: MilestoneCardProps) {
  const { colors, spacing, borderRadius, fontSize, fontWeight, shadows } = useStyles();

  const styles = StyleSheet.create({
    container: {
      backgroundColor: colors.card,
      borderRadius: borderRadius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing[4],
      marginBottom: spacing[3],
      // Shadow
      ...shadows.base,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: spacing[2],
    },
    iconContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: iconBgColor,
      alignItems: "center",
      justifyContent: "center",
      marginRight: spacing[3],
    },
    textContainer: {
      flex: 1,
    },
    title: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: colors.text,
      marginBottom: 2,
    },
    completedDate: {
      fontSize: fontSize.xs,
      color: colors.textSecondary,
    },
    message: {
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
      color: messageColor || colors.success,
      marginTop: spacing[2],
    },
  });

  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>{icon}</View>
        <View style={styles.textContainer}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.completedDate}>{completedDate}</Text>
        </View>
      </View>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}
