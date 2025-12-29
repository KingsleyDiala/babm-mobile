/**
 * LessonTypeCard Component
 * Selectable card for lesson type in booking wizard
 */

import { useRef, useMemo, useCallback, memo } from "react";
import { View, Text, Pressable, Animated, ViewStyle, StyleSheet } from "react-native";
import { Car, Route, Map, Moon, Sparkles, ClipboardCheck, LucideIcon } from "lucide-react-native";

import { useStyles, spacing, borderRadius, shadows } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";

// ============================================================================
// Constants
// ============================================================================

const ICON_SIZE = 24;
const ICON_CONTAINER_SIZE = 48;
const RADIO_SIZE = 24;
const RADIO_DOT_SIZE = 12;

/**
 * Map of icon names to Lucide components
 * Centralized for easy extension and type safety
 */
const ICON_MAP: Readonly<Record<string, LucideIcon>> = {
  car: Car,
  route: Route,
  map: Map,
  moon: Moon,
  sparkles: Sparkles,
  "clipboard-check": ClipboardCheck,
} as const;

// ============================================================================
// Types
// ============================================================================

type IconName = keyof typeof ICON_MAP;

interface LessonTypeCardProps {
  /** Lesson type or category (optional, for semantic purposes) */
  type?: string;
  /** Display label */
  label: string;
  /** Description text */
  description: string;
  /** Icon name from the icon map */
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

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get icon component from name with fallback
 */
function getIconComponent(iconName: string): LucideIcon {
  return ICON_MAP[iconName as IconName] || Car;
}

/**
 * Format price to German currency format
 */
function formatPrice(price: number): string {
  return `${Number(price).toFixed(2)} EUR`;
}

// ============================================================================
// Subcomponents
// ============================================================================

/**
 * Icon container with selection state styling
 */
const LessonIcon = memo(function LessonIcon({
  iconName,
  isSelected,
}: {
  iconName: string;
  isSelected: boolean;
}) {
  const { colors, palette } = useStyles();
  const IconComponent = useMemo(() => getIconComponent(iconName), [iconName]);

  const containerStyle = useMemo(
    () => [
      styles.iconContainer,
      { backgroundColor: isSelected ? colors.primary : `${colors.primary}15` },
    ],
    [isSelected, colors.primary]
  );

  const iconColor = useMemo(
    () => (isSelected ? palette.common.white : colors.primary),
    [isSelected, palette.common.white, colors.primary]
  );

  return (
    <View style={containerStyle}>
      <IconComponent size={ICON_SIZE} color={iconColor} strokeWidth={2} />
    </View>
  );
});

/**
 * Price display badge
 */
const PriceBadge = memo(function PriceBadge({ price }: { price: number }) {
  const { colors } = useStyles();
  const formattedPrice = useMemo(() => formatPrice(price), [price]);

  return (
    <View style={styles.priceContainer}>
      <Text style={[styles.price, { color: colors.primary }]}>{formattedPrice}</Text>
    </View>
  );
});

/**
 * Radio button selection indicator
 */
const RadioIndicator = memo(function RadioIndicator({ isSelected }: { isSelected: boolean }) {
  const { colors } = useStyles();

  const radioStyle = useMemo(
    () => [styles.radio, { borderColor: isSelected ? colors.primary : colors.border }],
    [isSelected, colors.primary, colors.border]
  );

  return (
    <View style={radioStyle}>
      {isSelected && <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />}
    </View>
  );
});

/**
 * Card content with label and description
 */
const CardContent = memo(function CardContent({
  label,
  description,
  isSelected,
}: {
  label: string;
  description: string;
  isSelected: boolean;
}) {
  const { colors } = useStyles();

  const labelStyle = useMemo(
    () => [styles.label, { color: isSelected ? colors.primary : colors.text }],
    [isSelected, colors.primary, colors.text]
  );

  return (
    <View style={styles.content}>
      <Text style={labelStyle}>{label}</Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
    </View>
  );
});

// ============================================================================
// Main Component
// ============================================================================

export const LessonTypeCard = memo(function LessonTypeCard({
  label,
  description,
  icon,
  isSelected,
  onSelect,
  price,
  style,
  testID,
}: LessonTypeCardProps) {
  const { colors } = useStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Memoized press animation handlers
  const handlePressIn = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.pressed,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  // Memoized container style
  const containerStyle = useMemo(
    () => [
      styles.container,
      {
        backgroundColor: isSelected ? `${colors.primary}08` : colors.card,
        borderColor: isSelected ? colors.primary : colors.border,
      },
      { transform: [{ scale: scaleAnim }] },
      style,
    ],
    [isSelected, colors.primary, colors.card, colors.border, scaleAnim, style]
  );

  return (
    <Pressable
      onPress={onSelect}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      testID={testID}
    >
      <Animated.View style={containerStyle}>
        {/* Icon */}
        <LessonIcon iconName={icon} isSelected={isSelected} />

        {/* Content */}
        <CardContent label={label} description={description} isSelected={isSelected} />

        {/* Price (if available) */}
        {price !== undefined && <PriceBadge price={price} />}

        {/* Selection indicator */}
        <RadioIndicator isSelected={isSelected} />
      </Animated.View>
    </Pressable>
  );
});

// ============================================================================
// Styles
// ============================================================================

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
    width: ICON_CONTAINER_SIZE,
    height: ICON_CONTAINER_SIZE,
    borderRadius: ICON_CONTAINER_SIZE / 2,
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
    width: RADIO_SIZE,
    height: RADIO_SIZE,
    borderRadius: RADIO_SIZE / 2,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: {
    width: RADIO_DOT_SIZE,
    height: RADIO_DOT_SIZE,
    borderRadius: RADIO_DOT_SIZE / 2,
  },
});

export default LessonTypeCard;
