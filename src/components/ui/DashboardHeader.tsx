/**
 * DashboardHeader Component
 * Reusable header for dashboard screens with greeting and avatar
 */

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { Avatar } from "./Avatar";
import { spacing, textStyles } from "@/theme";

interface DashboardHeaderProps {
  /** Greeting text (e.g., "Good morning, John") */
  greeting: string;
  /** Main title text */
  title: string;
  /** User's profile image URL */
  profileImage?: string | null;
  /** User's full name for avatar fallback */
  userName?: string;
  /** Right side content override */
  rightContent?: React.ReactNode;
}

export function DashboardHeader({
  greeting,
  title,
  profileImage,
  userName,
  rightContent,
}: DashboardHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <Text style={[styles.greeting, { color: colors.textSecondary }]}>{greeting}</Text>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      </View>
      {rightContent || <Avatar source={profileImage} name={userName || ""} size="lg" />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  textContainer: {},
  greeting: {
    ...textStyles.bodySmall,
  },
  title: {
    ...textStyles.h3,
    marginTop: spacing.xs,
  },
});
