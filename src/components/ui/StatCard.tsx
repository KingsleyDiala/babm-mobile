/**
 * StatCard Component
 * Display statistics with icon, value, and label
 */

import React from "react";
import { View, Text, ViewStyle } from "react-native";
import { createThemedStyles, useStyles } from "@/styles";
import { Card } from "./Card";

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

const useStatCardStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  iconBackground: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  value: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginTop: 4,
  },
  label: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
  },
}));

export function StatCard({
  icon,
  value,
  label,
  iconBackgroundColor,
  showIconBackground = false,
  onPress,
  style,
}: StatCardProps) {
  const { colors } = useStyles();
  const styles = useStatCardStyles();

  return (
    <Card style={[styles.container, style]} padding="base" onPress={onPress}>
      {showIconBackground ? (
        <View
          style={[
            styles.iconBackground,
            { backgroundColor: iconBackgroundColor || colors.primary + "33" },
          ]}
        >
          {icon}
        </View>
      ) : (
        icon
      )}
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </Card>
  );
}
