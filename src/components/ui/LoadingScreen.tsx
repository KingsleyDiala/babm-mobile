/**
 * LoadingScreen Component
 * Full-screen loading indicator for screen transitions
 *
 * Usage:
 * - Use when checking permissions or loading initial data
 * - Shows centered spinner with theme-aware colors
 */

import { View, ActivityIndicator, StyleSheet } from "react-native";

import { useStyles } from "@/styles";

interface LoadingScreenProps {
  /**
   * Optional custom color for the spinner
   */
  color?: string;
}

export function LoadingScreen({ color }: LoadingScreenProps) {
  const { colors } = useStyles();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={color || colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});

export default LoadingScreen;
