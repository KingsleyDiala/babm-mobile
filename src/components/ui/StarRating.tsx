/**
 * StarRating Component
 * Displays a star rating with optional numeric value
 */

import { View, Text, ViewStyle } from "react-native";
import { Star } from "lucide-react-native";
import { useIconColors } from "@/hooks/useIconColors";
import { useStyles } from "@/styles";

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

const textSizes: Record<StarSize, number> = {
  sm: 10,
  md: 14,
  lg: 16,
};

export function StarRating({
  rating,
  size = "md",
  showValue = false,
  maxStars = 5,
  style,
  testID,
}: StarRatingProps) {
  const iconColors = useIconColors();
  const { colors, spacing } = useStyles();
  const starSize = starSizes[size];
  const textSize = textSizes[size];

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
          color={iconColors.warning}
          fill={isFilled || isHalf ? iconColors.warning : "transparent"}
          strokeWidth={1.5}
        />
      );
    }
    return stars;
  };

  return (
    <View style={[{ flexDirection: "row", alignItems: "center" }, style]} testID={testID}>
      <View style={{ flexDirection: "row", gap: 2 }}>{renderStars()}</View>
      {showValue && (
        <Text
          style={{
            marginLeft: spacing[1],
            fontWeight: "600",
            color: colors.text,
            fontSize: textSize,
          }}
        >
          {clampedRating.toFixed(1)}
        </Text>
      )}
    </View>
  );
}
