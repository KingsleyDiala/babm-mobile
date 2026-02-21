/**
 * OnboardingDots Component
 * Animated page indicator dots for the onboarding flow.
 * Active dot expands horizontally, completed dots use lighter color.
 */

import { View } from "react-native";
import { createThemedStyles, spacing, primary } from "@/styles";

interface OnboardingDotsProps {
  total: number;
  current: number;
}

export function OnboardingDots({ total, current }: OnboardingDotsProps) {
  const styles = useDotsStyles();

  return (
    <View style={styles.container}>
      {Array.from({ length: total }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            index === current && styles.dotActive,
            index < current && styles.dotCompleted,
          ]}
        />
      ))}
    </View>
  );
}

const useDotsStyles = createThemedStyles((colors) => ({
  container: {
    flexDirection: "row" as const,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    gap: 8,
    paddingVertical: spacing[3],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    backgroundColor: primary.DEFAULT,
    width: 24,
    borderRadius: 4,
  },
  dotCompleted: {
    backgroundColor: primary.light,
  },
}));
