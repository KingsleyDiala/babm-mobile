/**
 * SkillProgressCard Component
 * Shows a skill with progress bar for the progress screen
 */

import { View, Text, StyleSheet } from "react-native";
import { useStyles } from "@/styles";
import type { SkillStatus } from "@/types/student";

interface SkillProgressCardProps {
  /** Icon to display (lucide-react-native icon) */
  icon: React.ReactNode;
  /** Skill name */
  name: string;
  /** Status label */
  status: string;
  /** Progress percentage (0-100) */
  progress: number;
  /** Skill status for coloring */
  skillStatus: SkillStatus;
  testID?: string;
}

const statusColorMap: Record<SkillStatus, string> = {
  mastered: "#10B981", // success green
  in_progress: "#3B82F6", // info blue
  needs_practice: "#EF4444", // error red
  not_started: "#9CA3AF", // gray
};

export function SkillProgressCard({
  icon,
  name,
  status,
  progress,
  skillStatus,
  testID,
}: SkillProgressCardProps) {
  const { colors, spacing, borderRadius, fontSize, fontWeight, shadows } = useStyles();

  const progressColor = statusColorMap[skillStatus];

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
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: spacing[2],
    },
    leftSection: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
    },
    iconContainer: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: `${progressColor}15`,
      alignItems: "center",
      justifyContent: "center",
      marginRight: spacing[3],
    },
    textContainer: {
      flex: 1,
    },
    name: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: colors.text,
      marginBottom: 2,
    },
    status: {
      fontSize: fontSize.xs,
      color: colors.textSecondary,
    },
    progressValue: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.bold,
      color: colors.text,
    },
    progressBarContainer: {
      height: 6,
      backgroundColor: `${progressColor}20`,
      borderRadius: 3,
      overflow: "hidden",
    },
    progressBar: {
      height: "100%",
      backgroundColor: progressColor,
      borderRadius: 3,
    },
  });

  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.header}>
        <View style={styles.leftSection}>
          <View style={styles.iconContainer}>{icon}</View>
          <View style={styles.textContainer}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.status}>{status}</Text>
          </View>
        </View>
        <Text style={styles.progressValue}>{progress}%</Text>
      </View>
      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBar, { width: `${progress}%` }]} />
      </View>
    </View>
  );
}
