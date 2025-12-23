/**
 * NextLessonCard Component
 * Highlighted card for the next scheduled lesson with green indicator
 */

import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from "react-native";
import { Clock, MapPin } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { Badge } from "@/components/ui";
import { spacing, textStyles, borderRadius, iconSizes } from "@/theme";

interface NextLessonData {
  /** Lesson date display */
  date: string;
  /** Whether the lesson is tomorrow */
  isTomorrow?: boolean;
  /** Whether the lesson is today */
  isToday?: boolean;
  /** Start and end time */
  time: string;
  /** Lesson type (e.g., "Autobahnpraxis") */
  type: string;
  /** Duration display (e.g., "1.5 Stunden") */
  duration: string;
  /** Pickup location address */
  location: string;
}

interface NextLessonCardProps {
  /** Lesson data */
  lesson: NextLessonData;
  /** Press handler */
  onPress?: () => void;
  /** Custom container style */
  style?: ViewStyle;
  /** Test ID for testing */
  testID?: string;
}

export function NextLessonCard({ lesson, onPress, style, testID }: NextLessonCardProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const dayLabel = lesson.isToday
    ? t("student.dashboard.today")
    : lesson.isTomorrow
      ? t("student.dashboard.tomorrow")
      : null;

  const content = (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        style,
      ]}
      testID={testID}
    >
      {/* Green left indicator */}
      <View style={[styles.indicator, { backgroundColor: colors.success }]} />

      <View style={styles.content}>
        {/* Header row: Day label + Date */}
        <View style={styles.headerRow}>
          {dayLabel && <Text style={[styles.dayLabel, { color: colors.success }]}>{dayLabel}</Text>}
          <Text style={[styles.date, { color: colors.textSecondary }]}>{lesson.date}</Text>
        </View>

        {/* Time row */}
        <View style={styles.timeRow}>
          <Clock size={iconSizes.md} color={colors.text} />
          <Text style={[styles.time, { color: colors.text }]}>{lesson.time}</Text>
        </View>

        {/* Badges row: Type + Duration */}
        <View style={styles.badgesRow}>
          <Badge label={lesson.type} variant="info" size="sm" />
          <Badge label={lesson.duration} variant="default" size="sm" />
        </View>

        {/* Location */}
        <View style={styles.locationContainer}>
          <Text style={[styles.locationLabel, { color: colors.textSecondary }]}>
            {t("student.dashboard.pickupLocation")}
          </Text>
          <View style={styles.locationRow}>
            <MapPin size={iconSizes.sm} color={colors.warning} />
            <Text style={[styles.location, { color: colors.text }]}>{lesson.location}</Text>
          </View>
        </View>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={t("student.dashboard.nextLesson")}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  indicator: {
    width: 4,
  },
  content: {
    flex: 1,
    padding: spacing.base,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  dayLabel: {
    ...textStyles.labelSmall,
    fontWeight: "600",
  },
  date: {
    ...textStyles.bodySmall,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  time: {
    ...textStyles.h5,
    fontWeight: "600",
  },
  badgesRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  locationContainer: {
    marginTop: spacing.xs,
  },
  locationLabel: {
    ...textStyles.captionSmall,
    marginBottom: spacing.xs,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  location: {
    ...textStyles.bodySmall,
    flex: 1,
  },
});
