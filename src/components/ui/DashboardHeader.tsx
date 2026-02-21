/**
 * DashboardHeader Component
 * Reusable header for dashboard screens with greeting and avatar
 */

import React from "react";
import { View, Text } from "react-native";
import { createThemedStyles } from "@/styles";
import { Avatar } from "./Avatar";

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

const useDashboardHeaderStyles = createThemedStyles((colors) => ({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  textContainer: {},
  greeting: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: colors.text,
    marginTop: 4,
  },
}));

export function DashboardHeader({
  greeting,
  title,
  profileImage,
  userName,
  rightContent,
}: DashboardHeaderProps) {
  const styles = useDashboardHeaderStyles();

  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <Text style={styles.greeting}>{greeting}</Text>
        <Text style={styles.title}>{title}</Text>
      </View>
      {rightContent || <Avatar source={profileImage} name={userName || ""} size="lg" />}
    </View>
  );
}
