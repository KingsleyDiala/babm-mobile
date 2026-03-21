/**
 * AdkStarRating
 *
 * Displays a 1-5 star rating. Supports interactive (tappable) mode for instructors
 * and display-only mode for student views.
 */

import { View, Text, Pressable } from "react-native";
import { Star } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useStyles } from "@/styles";

const AMBER = "#F59E0B";

interface AdkStarRatingProps {
  /** Current rating value (1-5). Null shows "--" placeholder. */
  rating: number | null;
  /** Star icon size in dp. Defaults to 16. */
  size?: number;
  /** When true, stars become tappable and call onRate. */
  interactive?: boolean;
  /** Called with the selected star value (1-5) when tapped in interactive mode. */
  onRate?: (rating: number) => void;
}

export function AdkStarRating({
  rating,
  size = 16,
  interactive = false,
  onRate,
}: AdkStarRatingProps) {
  const { colors } = useStyles();

  if (!interactive) {
    if (rating === null) {
      return (
        <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: size + 4 }}>--</Text>
      );
    }

    return (
      <View style={{ flexDirection: "row", gap: 2 }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            color={star <= Math.round(rating) ? AMBER : colors.border}
            fill={star <= Math.round(rating) ? AMBER : "transparent"}
            strokeWidth={1.5}
          />
        ))}
      </View>
    );
  }

  // Interactive mode — each star is a pressable
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating !== null && star <= rating;
        return (
          <Pressable
            key={star}
            onPress={() => {
              Haptics.selectionAsync();
              onRate?.(star);
            }}
            hitSlop={8}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Star
              size={size}
              color={filled ? AMBER : colors.border}
              fill={filled ? AMBER : "transparent"}
              strokeWidth={1.5}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

export default AdkStarRating;
