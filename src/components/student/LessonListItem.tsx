/**
 * LessonListItem Component
 * List item for upcoming lessons with date, time, duration, and status
 */

import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from "react-native";
import { Calendar, Clock } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { Badge } from "@/components/ui";
import { spacing, textStyles, borderRadius, iconSizes } from "@/theme";

type LessonStatus = "planned" | "important" | "confirmed" | "pending";

interface UpcomingLessonData {
  /** Lesson ID */
  id: string;
  /** Lesson title/type */
  title: string;
  /** Date display string */
  date: string;
  /** Time display string */
  time: string;
  /** Duration display string */
  duration: string;
  /** Lesson status */
  status: LessonStatus;
}

interface LessonListItemProps {
  /** Lesson data */
  lesson: UpcomingLessonData;
  /** Press handler */
  onPress?: () => void;
  /** Custom container style */
  style?: ViewStyle;
  /** Test ID for testing */
  testID?: string;
}

const statusVariantMap: Record<LessonStatus, "default" | "warning" | "success" | "info"> = {
  planned: "default",
  important: "warning",
  confirmed: "success",
  pending: "info",
};

export function LessonListItem({ lesson, onPress, style, testID }: LessonListItemProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  // Use i18n for status labels
  const statusLabelMap: Record<LessonStatus, string> = {
    planned: t("student.dashboard.planned"),
    important: t("student.dashboard.important"),
    confirmed: t("status.confirmed"),
    pending: t("status.pending"),
  };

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
      {/* Header: Title + Status */}
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {lesson.title}
        </Text>
        <Badge
          label={statusLabelMap[lesson.status]}
          variant={statusVariantMap[lesson.status]}
          size="sm"
        />
      </View>

      {/* Details Row */}
      <View style={styles.detailsRow}>
        {/* Date */}
        <View style={styles.detailItem}>
          <Calendar size={iconSizes.sm} color={colors.textSecondary} />
          <Text style={[styles.detailText, { color: colors.textSecondary }]}>
            {lesson.date} • {lesson.time}
          </Text>
        </View>

        {/* Duration */}
        <View style={styles.detailItem}>
          <Clock size={iconSizes.sm} color={colors.textSecondary} />
          <Text style={[styles.detailText, { color: colors.textSecondary }]}>
            {lesson.duration}
          </Text>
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
        accessibilityLabel={`${lesson.title}, ${lesson.date}`}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.base,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  title: {
    ...textStyles.body,
    fontWeight: "600",
    flex: 1,
    marginRight: spacing.sm,
  },
  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  detailText: {
    ...textStyles.captionSmall,
  },
});
