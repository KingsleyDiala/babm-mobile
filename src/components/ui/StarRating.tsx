/**
 * StarRating Component
 * Displays a star rating with optional numeric value
 */

import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { Star } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { spacing, textStyles } from "@/theme";

type StarSize = "sm" | "md" | "lg";

interface StarRatingProps {
  /** Rating value from 0-5 */
  rating: number;
  /** Size of stars */
  size?: StarSize;
  /** Show numeric rating value */
  showValue?: boolean;
  /** Maximum stars to display */
  maxStars?: number;
  /** Custom container style */
  style?: ViewStyle;
  /** Test ID for testing */
  testID?: string;
}

const starSizes: Record<StarSize, number> = {
  sm: 12,
  md: 16,
  lg: 20,
};

export function StarRating({
  rating,
  size = "md",
  showValue = false,
  maxStars = 5,
  style,
  testID,
}: StarRatingProps) {
  const { colors } = useTheme();
  const starSize = starSizes[size];

  // Clamp rating between 0 and maxStars
  const clampedRating = Math.min(Math.max(rating, 0), maxStars);

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= maxStars; i++) {
      const isFilled = i <= Math.floor(clampedRating);
      const isHalf = !isFilled && i <= clampedRating + 0.5;

      stars.push(
        <Star
          key={i}
          size={starSize}
          color={colors.warning}
          fill={isFilled || isHalf ? colors.warning : "transparent"}
          strokeWidth={1.5}
        />
      );
    }
    return stars;
  };

  return (
    <View style={[styles.container, style]} testID={testID}>
      <View style={styles.starsContainer}>{renderStars()}</View>
      {showValue && (
        <Text
          style={[
            styles.value,
            size === "sm" && styles.valueSm,
            size === "lg" && styles.valueLg,
            { color: colors.text },
          ]}
        >
          {clampedRating.toFixed(1)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  starsContainer: {
    flexDirection: "row",
    gap: 2,
  },
  value: {
    ...textStyles.bodySmall,
    marginLeft: spacing.xs,
    fontWeight: "600",
  },
  valueSm: {
    ...textStyles.captionSmall,
  },
  valueLg: {
    ...textStyles.body,
  },
});
