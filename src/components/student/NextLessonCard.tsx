/**
 * NextLessonCard Component
 * Highlighted card for the next scheduled lesson with green indicator
 */

import { View, Text, TouchableOpacity, ViewStyle, StyleSheet } from "react-native";
import { Clock, MapPin } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { Badge } from "@/components/ui";
import { useStyles } from "@/styles";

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
  const { colors, spacing, borderRadius, fontSize, fontWeight, iconSizes, shadows } = useStyles();
  const { t } = useTranslation();

  const dayLabel = lesson.isToday
    ? t("student.dashboard.today")
    : lesson.isTomorrow
      ? t("student.dashboard.tomorrow")
      : null;

  const styles = StyleSheet.create({
    container: {
      flexDirection: "row",
      borderRadius: borderRadius.md,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
      backgroundColor: colors.card,
      // Shadow
      ...shadows.base,
    },
    indicator: {
      width: 4,
      backgroundColor: colors.success,
    },
    content: {
      flex: 1,
      padding: spacing[4],
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: spacing[3],
    },
    dayLabel: {
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
      color: colors.success,
    },
    dateText: {
      fontSize: fontSize.sm,
      color: colors.textSecondary,
    },
    timeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing[2],
      marginBottom: spacing[3],
    },
    timeText: {
      fontSize: fontSize.xl,
      fontWeight: fontWeight.semibold,
      color: colors.text,
    },
    badgesRow: {
      flexDirection: "row",
      gap: spacing[2],
      marginBottom: spacing[3],
    },
    locationContainer: {
      marginTop: spacing[1],
    },
    locationLabel: {
      fontSize: fontSize.xs,
      color: colors.textSecondary,
      marginBottom: spacing[1],
    },
    locationRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing[1],
    },
    locationText: {
      fontSize: fontSize.sm,
      flex: 1,
      color: colors.text,
    },
  });

  const content = (
    <View style={[styles.container, style]} testID={testID}>
      {/* Green left indicator */}
      <View style={styles.indicator} />

      <View style={styles.content}>
        {/* Header row: Day label + Date */}
        <View style={styles.header}>
          {dayLabel && <Text style={styles.dayLabel}>{dayLabel}</Text>}
          <Text style={styles.dateText}>{lesson.date}</Text>
        </View>

        {/* Time row */}
        <View style={styles.timeRow}>
          <Clock size={iconSizes.md} color={colors.text} />
          <Text style={styles.timeText}>{lesson.time}</Text>
        </View>

        {/* Badges row: Type + Duration */}
        <View style={styles.badgesRow}>
          <Badge label={lesson.type} variant="info" size="sm" />
          <Badge label={lesson.duration} variant="default" size="sm" />
        </View>

        {/* Location */}
        <View style={styles.locationContainer}>
          <Text style={styles.locationLabel}>{t("student.dashboard.pickupLocation")}</Text>
          <View style={styles.locationRow}>
            <MapPin size={iconSizes.sm} color={colors.warning} />
            <Text style={styles.locationText}>{lesson.location}</Text>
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
