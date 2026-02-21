/**
 * ImprovementCard Component
 * Shows areas needing improvement with progress bars
 */

import { View, Text, StyleSheet } from "react-native";
import { AlertTriangle } from "lucide-react-native";
import { useStyles } from "@/styles";
import { Button } from "@/components/ui";

interface ImprovementArea {
  icon: React.ReactNode;
  name: string;
  progress: number;
}

interface ImprovementCardProps {
  /** Card title */
  title: string;
  /** Subtitle/description */
  subtitle: string;
  /** Areas needing improvement */
  areas: ImprovementArea[];
  /** Action button text */
  actionText: string;
  /** Action button handler */
  onAction: () => void;
  testID?: string;
}

export function ImprovementCard({
  title,
  subtitle,
  areas,
  actionText,
  onAction,
  testID,
}: ImprovementCardProps) {
  const { colors, spacing, borderRadius, fontSize, fontWeight, shadows } = useStyles();

  const styles = StyleSheet.create({
    container: {
      backgroundColor: `${colors.warning}10`,
      borderRadius: borderRadius.lg,
      borderWidth: 1,
      borderColor: `${colors.warning}30`,
      padding: spacing[4],
      // Shadow
      ...shadows.base,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: spacing[2],
    },
    headerIcon: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: `${colors.warning}20`,
      alignItems: "center",
      justifyContent: "center",
      marginRight: spacing[3],
    },
    title: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: colors.text,
    },
    subtitle: {
      fontSize: fontSize.xs,
      color: colors.textSecondary,
      marginBottom: spacing[4],
    },
    areaItem: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: spacing[3],
    },
    areaIconContainer: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: `${colors.error}15`,
      alignItems: "center",
      justifyContent: "center",
      marginRight: spacing[3],
    },
    areaName: {
      flex: 1,
      fontSize: fontSize.sm,
      color: colors.text,
    },
    areaProgress: {
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      color: colors.warning,
      backgroundColor: `${colors.warning}20`,
      paddingHorizontal: spacing[2],
      paddingVertical: spacing[1],
      borderRadius: borderRadius.base,
    },
    actionButton: {
      marginTop: spacing[2],
      backgroundColor: colors.primary,
      borderRadius: borderRadius.lg,
    },
  });

  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <AlertTriangle size={16} color={colors.warning} />
        </View>
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.subtitle}>{subtitle}</Text>

      {areas.map((area, index) => (
        <View key={index} style={styles.areaItem}>
          <View style={styles.areaIconContainer}>{area.icon}</View>
          <Text style={styles.areaName}>{area.name}</Text>
          <Text style={styles.areaProgress}>{area.progress}%</Text>
        </View>
      ))}

      <Button title={actionText} onPress={onAction} fullWidth style={styles.actionButton} />
    </View>
  );
}
