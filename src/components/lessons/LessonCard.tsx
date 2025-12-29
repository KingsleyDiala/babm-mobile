/**
 * LessonCard Component
 * Displays a student lesson card with lesson details
 */

import { useMemo } from "react";
import { View, Text, Pressable, Animated, ViewStyle, StyleSheet } from "react-native";
import { Calendar, Clock, MapPin, Car } from "lucide-react-native";
import { format } from "date-fns";
import { de } from "date-fns/locale";

import { useStyles, spacing, borderRadius, shadows } from "@/styles";
import { Badge } from "@/components/ui";
import { useTranslation } from "@/i18n";
import { getLessonTypeLabel } from "@/types/booking";
import type { StudentLesson } from "@/types/booking";
import {
  usePressAnimation,
  getInitials,
  formatFullName,
  getStatusBadgeVariant,
} from "../student/shared";

// ============================================================================
// Types
// ============================================================================

interface LessonCardProps {
  /** Lesson data to display */
  lesson: StudentLesson;
  /** Press handler for navigation */
  onPress?: () => void;
  /** Custom container style */
  style?: ViewStyle;
  /** Test ID for testing */
  testID?: string;
}

// ============================================================================
// Status Mapping
// ============================================================================

/**
 * Get translated status label for a lesson status
 */
function getStatusLabel(status: string, t: (key: string) => string): string {
  const labels: Record<string, string> = {
    PLANNED: t("status.planned"),
    COMPLETED: t("status.completed"),
    CANCELLED: t("status.cancelled"),
    NO_SHOW: t("status.noShow"),
  };
  return labels[status] || status;
}

// ============================================================================
// Component
// ============================================================================

export function LessonCard({ lesson, onPress, style, testID }: LessonCardProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Use shared press animation hook
  const { scaleAnim, handlePressIn, handlePressOut } = usePressAnimation({
    pressedScale: 0.97,
  });

  // Memoize date parsing
  const startDate = useMemo(() => new Date(lesson.start), [lesson.start]);
  const endDate = useMemo(() => new Date(lesson.end), [lesson.end]);

  // Memoize formatted strings
  const formattedDate = useMemo(
    () => format(startDate, "dd. MMM yyyy", { locale: de }),
    [startDate]
  );

  const formattedTime = useMemo(
    () => `${format(startDate, "HH:mm")} - ${format(endDate, "HH:mm")}`,
    [startDate, endDate]
  );

  // Memoize instructor info
  const instructorName = useMemo(
    () =>
      lesson.instructor
        ? formatFullName(lesson.instructor.first_name, lesson.instructor.last_name)
        : "-",
    [lesson.instructor]
  );

  const initials = useMemo(
    () =>
      lesson.instructor
        ? getInitials(lesson.instructor.first_name, lesson.instructor.last_name)
        : "?",
    [lesson.instructor]
  );

  // Memoize status info
  const statusVariant = useMemo(() => getStatusBadgeVariant(lesson.status), [lesson.status]);

  const statusLabel = useMemo(() => getStatusLabel(lesson.status, t), [lesson.status, t]);

  const content = (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: colors.card, borderColor: colors.border },
        { transform: [{ scale: scaleAnim }] },
        style,
      ]}
    >
      {/* Header: Type Badge + Status Badge */}
      <View style={styles.header}>
        <Badge label={getLessonTypeLabel(lesson.type)} variant="primary" size="sm" />
        <Badge label={statusLabel} variant={statusVariant} size="sm" />
      </View>

      {/* Cancellation Pending Indicator */}
      {lesson.cancellation_request?.status === "PENDING" && (
        <View style={[styles.cancellationBanner, { backgroundColor: colors.warningLight + "20" }]}>
          <Text style={[styles.cancellationText, { color: colors.warning }]}>
            {t("lessons.cancellationPending")}
          </Text>
        </View>
      )}

      {/* Date and Time */}
      <View style={styles.row}>
        <Calendar size={16} color={colors.textSecondary} />
        <Text style={[styles.infoText, { color: colors.text }]}>{formattedDate}</Text>
      </View>

      <View style={styles.row}>
        <Clock size={16} color={colors.textSecondary} />
        <Text style={[styles.infoText, { color: colors.text }]}>{formattedTime}</Text>
        <Text style={[styles.durationText, { color: colors.textSecondary }]}>
          ({lesson.duration_minutes} Min)
        </Text>
      </View>

      {/* Instructor */}
      <View style={styles.row}>
        <View
          style={[
            styles.avatarSmall,
            { backgroundColor: colors.primary + "20", borderColor: colors.border },
          ]}
        >
          <Text style={[styles.initialsSmall, { color: colors.primary }]}>{initials}</Text>
        </View>
        <Text style={[styles.infoText, { color: colors.text }]}>{instructorName}</Text>
      </View>

      {/* Vehicle (if available) */}
      {lesson.vehicle && (
        <View style={styles.row}>
          <Car size={16} color={colors.textSecondary} />
          <Text style={[styles.infoText, { color: colors.text }]}>
            {lesson.vehicle.name}
            {lesson.vehicle.license_plate && ` (${lesson.vehicle.license_plate})`}
          </Text>
        </View>
      )}

      {/* Pickup Location (if available) */}
      {lesson.pickup_location && (
        <View style={styles.row}>
          <MapPin size={16} color={colors.textSecondary} />
          <Text style={[styles.infoText, { color: colors.text }]} numberOfLines={1}>
            {lesson.pickup_location}
          </Text>
        </View>
      )}

      {/* Footer: Price */}
      {lesson.price !== null && lesson.price !== undefined && (
        <View style={[styles.footer, { borderTopColor: colors.borderLight }]}>
          <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
            {t("lessons.price")}
          </Text>
          <Text style={[styles.priceValue, { color: colors.primary }]}>
            {Number(lesson.price).toFixed(2)} €
          </Text>
        </View>
      )}
    </Animated.View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        testID={testID}
      >
        {content}
      </Pressable>
    );
  }

  return <View testID={testID}>{content}</View>;
}

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[3],
    ...shadows.base,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[1],
  },
  cancellationBanner: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.sm,
    marginBottom: spacing[2],
  },
  cancellationText: {
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  infoText: {
    fontSize: 14,
    flex: 1,
  },
  durationText: {
    fontSize: 12,
    marginLeft: spacing[1],
  },
  avatarSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  initialsSmall: {
    fontSize: 10,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing[3],
    borderTopWidth: 1,
    marginTop: spacing[1],
  },
  priceLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "700",
  },
});
