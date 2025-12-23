/**
 * StatCard Component
 * Display statistics with icon, value, and label
 */

import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { Card } from "./Card";
import { spacing, textStyles, borderRadius } from "@/theme";

interface StatCardProps {
  /** Icon to display */
  icon: React.ReactNode;
  /** Main value to display */
  value: string | number;
  /** Label describing the stat */
  label: string;
  /** Icon background color */
  iconBackgroundColor?: string;
  /** Whether to show icon in colored circle */
  showIconBackground?: boolean;
  /** Press handler */
  onPress?: () => void;
  /** Additional container styles */
  style?: ViewStyle;
}

export function StatCard({
  icon,
  value,
  label,
  iconBackgroundColor,
  showIconBackground = false,
  onPress,
  style,
}: StatCardProps) {
  const { colors } = useTheme();

  return (
    <Card style={[styles.container, style]} padding="base" onPress={onPress}>
      {showIconBackground ? (
        <View
          style={[
            styles.iconBackground,
            { backgroundColor: iconBackgroundColor || colors.primary + "20" },
          ]}
        >
          {icon}
        </View>
      ) : (
        icon
      )}
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
  },
  iconBackground: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  value: {
    ...textStyles.h4,
    marginTop: spacing.xs,
  },
  label: {
    ...textStyles.captionSmall,
    textAlign: "center",
  },
});
