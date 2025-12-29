/**
 * DetailItem Component
 * Reusable component for displaying icon + text detail rows
 * Used in OfferCard, LessonCard, and other card components
 */

import React from "react";
import { View, Text } from "react-native";

import { createThemedStyles } from "@/styles";

// ============================================================================
// Types
// ============================================================================

interface DetailItemProps {
  /** Icon element to display */
  icon: React.ReactNode;
  /** Background color for icon container */
  iconBg: string;
  /** Text content to display */
  text: string;
  /** Maximum number of lines before truncation */
  numberOfLines?: number;
  /** Test ID for testing */
  testID?: string;
}

// ============================================================================
// Component
// ============================================================================

/**
 * Displays a detail row with an icon and text
 * Commonly used in card components for displaying metadata
 */
export const DetailItem = React.memo(function DetailItem({
  icon,
  iconBg,
  text,
  numberOfLines,
  testID,
}: DetailItemProps) {
  const styles = useDetailItemStyles();

  return (
    <View style={styles.container} testID={testID}>
      <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>{icon}</View>
      <Text style={styles.text} numberOfLines={numberOfLines}>
        {text}
      </Text>
    </View>
  );
});

// ============================================================================
// Styles
// ============================================================================

const useDetailItemStyles = createThemedStyles((colors) => ({
  container: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    width: "48%",
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  text: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
  },
}));

export default DetailItem;
