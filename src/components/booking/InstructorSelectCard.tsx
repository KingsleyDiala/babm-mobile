/**
 * InstructorSelectCard Component
 * Selectable instructor card for booking wizard
 */

import { useRef } from "react";
import { View, Text, Image, Pressable, Animated, ViewStyle, StyleSheet } from "react-native";
import { Check, CalendarClock } from "lucide-react-native";

import { useStyles, spacing, borderRadius, shadows } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";
import { StarRating } from "@/components/ui";

interface InstructorData {
  id: string;
  firstName: string;
  lastName: string;
  profileImage?: string;
  rating?: number;
  lessonsCompleted?: number;
  availableSlotsCount?: number;
}

interface InstructorSelectCardProps {
  /** Instructor data */
  instructor: InstructorData;
  /** Whether this card is selected */
  isSelected: boolean;
  /** Selection handler */
  onSelect: () => void;
  /** Custom style */
  style?: ViewStyle;
  /** Test ID */
  testID?: string;
}

export function InstructorSelectCard({
  instructor,
  isSelected,
  onSelect,
  style,
  testID,
}: InstructorSelectCardProps) {
  const { colors, palette } = useStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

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

  // Get initials for avatar fallback
  const initials =
    `${instructor.firstName.charAt(0)}${instructor.lastName.charAt(0)}`.toUpperCase();
  const fullName = `${instructor.firstName} ${instructor.lastName}`;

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
        {/* Avatar */}
        <View style={styles.avatarContainer}>
          {instructor.profileImage ? (
            <Image source={{ uri: instructor.profileImage }} style={styles.avatar} />
          ) : (
            <View
              style={[styles.avatar, styles.avatarFallback, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.initials, { color: palette.common.white }]}>{initials}</Text>
            </View>
          )}
          {isSelected && (
            <View
              style={[
                styles.checkBadge,
                { backgroundColor: colors.success, borderColor: colors.card },
              ]}
            >
              <Check size={12} color={palette.common.white} strokeWidth={3} />
            </View>
          )}
        </View>

        {/* Info */}
        <View style={styles.content}>
          <Text
            style={[styles.name, { color: colors.text }, isSelected && { color: colors.primary }]}
            numberOfLines={1}
          >
            {fullName}
          </Text>
          {instructor.rating !== undefined && (
            <View style={styles.ratingRow}>
              <StarRating rating={instructor.rating} size="sm" showValue />
            </View>
          )}
          {instructor.lessonsCompleted !== undefined && (
            <Text style={[styles.lessons, { color: colors.textSecondary }]}>
              {instructor.lessonsCompleted} Fahrstunden
            </Text>
          )}
          {instructor.availableSlotsCount !== undefined && instructor.availableSlotsCount > 0 && (
            <View style={[styles.availabilityBadge, { backgroundColor: `${colors.success}12` }]}>
              <CalendarClock size={12} color={colors.success} strokeWidth={2} />
              <Text style={[styles.availabilityText, { color: colors.success }]}>
                {instructor.availableSlotsCount} Termine verfuegbar
              </Text>
            </View>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 2,
    ...shadows.base,
  },
  avatarContainer: {
    position: "relative",
    marginRight: spacing[3],
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontSize: 18,
    fontWeight: "600",
  },
  checkBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing[1],
  },
  ratingRow: {
    marginBottom: spacing[1],
  },
  lessons: {
    fontSize: 13,
  },
  availabilityBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    marginTop: spacing[2],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
    alignSelf: "flex-start",
  },
  availabilityText: {
    fontSize: 11,
    fontWeight: "600",
  },
});

export default InstructorSelectCard;
