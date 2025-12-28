/**
 * LessonTypeCard Component
 * Selectable card for lesson type in booking wizard
 */

import { useRef } from "react";
import { View, Text, Pressable, Animated, ViewStyle, StyleSheet } from "react-native";
import { Car, Route, Map, Moon, Sparkles, ClipboardCheck, LucideIcon } from "lucide-react-native";

import { useStyles, spacing, borderRadius, shadows } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";

interface LessonTypeCardProps {
  /** Lesson type or category (optional, for semantic purposes) */
  type?: string;
  /** Display label */
  label: string;
  /** Description text */
  description: string;
  /** Icon name */
  icon: string;
  /** Whether this card is selected */
  isSelected: boolean;
  /** Selection handler */
  onSelect: () => void;
  /** Price if applicable */
  price?: number;
  /** Custom style */
  style?: ViewStyle;
  /** Test ID */
  testID?: string;
}

// Map icon names to Lucide components
const iconMap: Record<string, LucideIcon> = {
  car: Car,
  route: Route,
  map: Map,
  moon: Moon,
  sparkles: Sparkles,
  "clipboard-check": ClipboardCheck,
};

export function LessonTypeCard({
  label,
  description,
  icon,
  isSelected,
  onSelect,
  price,
  style,
  testID,
}: LessonTypeCardProps) {
  const { colors, palette } = useStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const IconComponent = iconMap[icon] || Car;

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.pressed,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPress={onSelect}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      testID={testID}
    >
      <Animated.View
        style={[
          styles.container,
          { backgroundColor: colors.card, borderColor: colors.border },
          isSelected && { borderColor: colors.primary, backgroundColor: `${colors.primary}08` },
          { transform: [{ scale: scaleAnim }] },
          style,
        ]}
      >
        {/* Icon */}
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: `${colors.primary}15` },
            isSelected && { backgroundColor: colors.primary },
          ]}
        >
          <IconComponent
            size={24}
            color={isSelected ? palette.common.white : colors.primary}
            strokeWidth={2}
          />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text
            style={[styles.label, { color: colors.text }, isSelected && { color: colors.primary }]}
          >
            {label}
          </Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
        </View>

        {/* Price (if available) */}
        {price !== undefined && (
          <View style={styles.priceContainer}>
            <Text style={[styles.price, { color: colors.primary }]}>{price.toFixed(2)} EUR</Text>
          </View>
        )}

        {/* Selection indicator */}
        <View
          style={[
            styles.radio,
            { borderColor: colors.border },
            isSelected && { borderColor: colors.primary },
          ]}
        >
          {isSelected && <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[4],
    borderRadius: borderRadius.md,
    borderWidth: 2,
    ...shadows.base,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  content: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing[1],
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  priceContainer: {
    marginRight: spacing[3],
  },
  price: {
    fontSize: 14,
    fontWeight: "600",
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});

export default LessonTypeCard;
