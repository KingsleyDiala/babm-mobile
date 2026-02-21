/**
 * TheoryProgressCard Component
 * Shows theory progress with a progress bar
 * Displays completed vs total theory lessons
 */

import { View, Text, StyleSheet } from "react-native";
import { BookOpen } from "lucide-react-native";
import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";

interface TheoryProgressCardProps {
  /** Number of completed theory lessons */
  completed: number;
  /** Total number of theory lessons (mandatory) */
  total: number;
  testID?: string;
}

export function TheoryProgressCard({ completed, total, testID }: TheoryProgressCardProps) {
  const { colors, spacing, borderRadius, fontSize, fontWeight, shadows } = useStyles();
  const { t } = useTranslation();

  // Calculate progress percentage
  const progressPercent = total > 0 ? Math.min(Math.round((completed / total) * 100), 100) : 0;

  // Determine progress color based on completion
  const getProgressColor = () => {
    if (progressPercent >= 100) return colors.success;
    if (progressPercent >= 50) return colors.primary;
    return colors.warning;
  };

  const progressColor = getProgressColor();

  const styles = StyleSheet.create({
    container: {
      backgroundColor: colors.card,
      borderRadius: borderRadius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing[4],
      ...shadows.base,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: spacing[3],
    },
    leftSection: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      marginRight: spacing[3],
    },
    iconContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: `${progressColor}15`,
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
    subtitle: {
      fontSize: fontSize.sm,
      color: colors.textSecondary,
    },
    progressValue: {
      fontSize: fontSize.lg,
      fontWeight: fontWeight.bold,
      color: colors.text,
      flexShrink: 0,
    },
    progressBarContainer: {
      height: 8,
      backgroundColor: `${progressColor}20`,
      borderRadius: 4,
      overflow: "hidden",
    },
    progressBar: {
      height: "100%",
      backgroundColor: progressColor,
      borderRadius: 4,
    },
  });

  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.header}>
        <View style={styles.leftSection}>
          <View style={styles.iconContainer}>
            <BookOpen size={20} color={progressColor} />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.title}>{t("student.theory.progress")}</Text>
            <Text style={styles.subtitle}>
              {t("student.theory.hoursCompleted", { completed, mandatory: total })}
            </Text>
          </View>
        </View>
        <Text style={styles.progressValue}>{progressPercent}%</Text>
      </View>
      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBar, { width: `${progressPercent}%` }]} />
      </View>
    </View>
  );
}
