/**
 * LessonListItem Component
 * List item for upcoming lessons with date, time, duration, and status
 * Includes ongoing lesson indicator when lesson is currently in progress
 */

import { useRef, useEffect, useMemo } from "react";
import { View, Text, TouchableOpacity, ViewStyle, StyleSheet, Animated } from "react-native";
import { Calendar, Clock } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { Badge } from "@/components/ui";
import { useStyles } from "@/styles";
import { isLessonOngoing } from "@/utils/date-helpers";

// Ongoing indicator color
const ONGOING_COLOR = "#3498DB";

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
  /** ISO start time for ongoing detection */
  startTime?: string;
  /** ISO end time for ongoing detection */
  endTime?: string;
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
  const { colors, spacing, borderRadius, fontSize, fontWeight, iconSizes } = useStyles();
  const { t } = useTranslation();

  // Auto-detect ongoing from start/end times
  const isOngoing = useMemo(() => {
    if (lesson.startTime && lesson.endTime) {
      return isLessonOngoing(lesson.startTime, lesson.endTime);
    }
    return false;
  }, [lesson.startTime, lesson.endTime]);

  // Pulse animation for ongoing lessons
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isOngoing) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.5,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
    return undefined;
  }, [isOngoing, pulseAnim]);

  // Use i18n for status labels
  const statusLabelMap: Record<LessonStatus, string> = {
    planned: t("student.dashboard.planned"),
    important: t("student.dashboard.important"),
    confirmed: t("status.confirmed"),
    pending: t("status.pending"),
  };

  const styles = StyleSheet.create({
    container: {
      borderRadius: borderRadius.md,
      borderWidth: isOngoing ? 2 : 1,
      borderColor: isOngoing ? ONGOING_COLOR : colors.border,
      padding: spacing[4],
      backgroundColor: colors.card,
      overflow: "hidden",
    },
    ongoingBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 4,
      backgroundColor: ONGOING_COLOR + "20",
    },
    ongoingDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: ONGOING_COLOR,
    },
    ongoingBadgeText: {
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
      color: ONGOING_COLOR,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: spacing[2],
    },
    title: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      flex: 1,
      marginRight: spacing[2],
      color: colors.text,
    },
    detailsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    detailItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing[1],
    },
    detailText: {
      fontSize: fontSize.xs,
      color: colors.textSecondary,
    },
  });

  const content = (
    <View style={[styles.container, style]} testID={testID}>
      {/* Header: Title + Status/Ongoing Badge */}
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {lesson.title}
        </Text>
        {isOngoing ? (
          <View style={styles.ongoingBadge}>
            <Animated.View style={[styles.ongoingDot, { opacity: pulseAnim }]} />
            <Text style={styles.ongoingBadgeText}>{t("lessonStatus.inProgress")}</Text>
          </View>
        ) : (
          <Badge
            label={statusLabelMap[lesson.status]}
            variant={statusVariantMap[lesson.status]}
            size="sm"
          />
        )}
      </View>

      {/* Details Row */}
      <View style={styles.detailsRow}>
        {/* Date */}
        <View style={styles.detailItem}>
          <Calendar size={iconSizes.sm} color={colors.textSecondary} />
          <Text style={styles.detailText}>
            {lesson.date} • {lesson.time}
          </Text>
        </View>

        {/* Duration */}
        <View style={styles.detailItem}>
          <Clock size={iconSizes.sm} color={colors.textSecondary} />
          <Text style={styles.detailText}>{lesson.duration}</Text>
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
