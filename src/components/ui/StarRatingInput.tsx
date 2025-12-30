/**
 * StarRatingInput Component
 * Interactive star rating input with animations and haptic feedback
 *
 * Features:
 * - 5-star interactive selection
 * - Animated scale on press
 * - Haptic feedback on selection
 * - Accessible labels
 */

import { useRef, useCallback } from "react";
import { View, Pressable, Animated, AccessibilityInfo, ViewStyle } from "react-native";
import { Star } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing } from "@/styles";

// =============================================================================
// Types
// =============================================================================

export interface StarRatingInputProps {
  /** Current rating value (0-5, 0 means no selection) */
  value: number;
  /** Callback when rating changes */
  onChange: (rating: number) => void;
  /** Size of stars in pixels */
  starSize?: number;
  /** Whether the input is disabled */
  disabled?: boolean;
  /** Custom container style */
  style?: ViewStyle;
  /** Test ID for testing */
  testID?: string;
}

// =============================================================================
// Constants
// =============================================================================

const STAR_COUNT = 5;
const DEFAULT_STAR_SIZE = 40;
const PRESS_SCALE = 1.3;
const ANIMATION_DURATION = 150;

// =============================================================================
// Component
// =============================================================================

export function StarRatingInput({
  value,
  onChange,
  starSize = DEFAULT_STAR_SIZE,
  disabled = false,
  style,
  testID,
}: StarRatingInputProps) {
  const styles = useStarStyles();
  const { colors } = useStyles();

  // Animation values for each star
  const scaleAnims = useRef(
    Array.from({ length: STAR_COUNT }, () => new Animated.Value(1))
  ).current;

  // Handle star press with animation and haptic feedback
  const handleStarPress = useCallback(
    (starIndex: number) => {
      if (disabled) return;

      const newRating = starIndex + 1;

      // Haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Animate the pressed star (guard for TypeScript)
      const scaleAnim = scaleAnims[starIndex];
      if (scaleAnim) {
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: PRESS_SCALE,
            duration: ANIMATION_DURATION,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: ANIMATION_DURATION,
            useNativeDriver: true,
          }),
        ]).start();
      }

      // Call onChange with new rating
      onChange(newRating);

      // Announce for accessibility
      AccessibilityInfo.announceForAccessibility(`${newRating} of ${STAR_COUNT} stars selected`);
    },
    [disabled, onChange, scaleAnims]
  );

  // Render individual star
  const renderStar = (index: number) => {
    const isFilled = index < value;
    const scaleAnim = scaleAnims[index];

    return (
      <Pressable
        key={index}
        onPress={() => handleStarPress(index)}
        disabled={disabled}
        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
        accessibilityRole="button"
        accessibilityLabel={`${index + 1} star${index !== 0 ? "s" : ""}`}
        accessibilityState={{ selected: index < value }}
        accessibilityHint={`Tap to rate ${index + 1} star${index !== 0 ? "s" : ""}`}
        style={styles.starButton}
      >
        <Animated.View style={scaleAnim ? { transform: [{ scale: scaleAnim }] } : undefined}>
          <Star
            size={starSize}
            color={colors.warning}
            fill={isFilled ? colors.warning : "transparent"}
            strokeWidth={1.5}
          />
        </Animated.View>
      </Pressable>
    );
  };

  return (
    <View
      style={[styles.container, style]}
      testID={testID}
      accessibilityRole="adjustable"
      accessibilityLabel={`Rating: ${value} of ${STAR_COUNT} stars`}
      accessibilityHint="Tap a star to select your rating"
    >
      {Array.from({ length: STAR_COUNT }, (_, index) => renderStar(index))}
    </View>
  );
}

// =============================================================================
// Styles
// =============================================================================

const useStarStyles = createThemedStyles(() => ({
  container: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: spacing[2],
  },
  starButton: {
    padding: spacing[1],
  },
}));

export default StarRatingInput;
