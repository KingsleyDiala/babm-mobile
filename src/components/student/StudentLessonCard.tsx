/**
 * StudentLessonCard Component
 * Full lesson card for the lessons list with instructor info and location
 * Matches the mockup design with colored left indicator
 */

import { View, Text, TouchableOpacity, StyleSheet, Pressable } from "react-native";
import { Clock, MapPin, RotateCcw } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { Avatar, Badge } from "@/components/ui";
import { useStyles } from "@/styles";
import * as Haptics from "expo-haptics";

type LessonStatus = "planned" | "important" | "confirmed" | "pending" | "completed" | "cancelled";

interface InstructorInfo {
  name: string;
  image?: string;
  role?: string;
}

interface StudentLessonData {
  id: string;
  /** Date label like "Morgen", "27. Okt." */
  dateLabel: string;
  /** Full date for display */
  fullDate: string;
  /** Time range like "14:00 - 15:30 Uhr" */
  timeRange: string;
  /** Lesson type badge */
  type: string;
  /** Duration badge */
  duration: string;
  /** Instructor information */
  instructor: InstructorInfo;
  /** Pickup location */
  location: string;
  /** Lesson status */
  status: LessonStatus;
  /** Whether to show left indicator */
  showIndicator?: boolean;
  /** Indicator color (defaults to success) */
  indicatorColor?: string;
}

interface StudentLessonCardProps {
  lesson: StudentLessonData;
  onPress?: () => void;
  /** Show "Book Again" button for past/completed lessons */
  onBookAgain?: () => void;
  /** Whether this is a past lesson (enables Book Again button) */
  isPastLesson?: boolean;
  testID?: string;
}

const statusVariantMap: Record<LessonStatus, "default" | "warning" | "success" | "info" | "error"> =
  {
    planned: "info",
    important: "warning",
    confirmed: "success",
    pending: "default",
    completed: "success",
    cancelled: "error",
  };

export function StudentLessonCard({
  lesson,
  onPress,
  onBookAgain,
  isPastLesson,
  testID,
}: StudentLessonCardProps) {
  const { colors, spacing, borderRadius, fontSize, fontWeight, iconSizes, shadows } = useStyles();
  const { t } = useTranslation();

  const statusLabelMap: Record<LessonStatus, string> = {
    planned: t("student.dashboard.planned"),
    important: t("student.dashboard.important"),
    confirmed: t("status.confirmed"),
    pending: t("status.pending"),
    completed: t("status.completed"),
    cancelled: t("status.cancelled"),
  };

  // Check if date label is "Morgen" or "Heute" to highlight
  const isHighlighted =
    lesson.dateLabel === "Morgen" ||
    lesson.dateLabel === t("common.tomorrow") ||
    lesson.dateLabel === "Heute" ||
    lesson.dateLabel === t("common.today");

  const styles = StyleSheet.create({
    container: {
      borderRadius: borderRadius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
      backgroundColor: colors.card,
      marginBottom: spacing[3],
      // Shadow
      ...shadows.base,
    },
    innerContainer: {
      flexDirection: "row",
    },
    indicator: {
      width: 4,
      backgroundColor: lesson.indicatorColor || colors.success,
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
    dateLabel: {
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      color: isHighlighted ? colors.success : colors.text,
    },
    fullDate: {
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
      fontSize: fontSize.lg,
      fontWeight: fontWeight.bold,
      color: colors.text,
    },
    badgesRow: {
      flexDirection: "row",
      gap: spacing[2],
      marginBottom: spacing[4],
      flexWrap: "wrap",
    },
    instructorRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: spacing[3],
    },
    instructorInfo: {
      marginLeft: spacing[3],
    },
    instructorName: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: colors.text,
    },
    instructorRole: {
      fontSize: fontSize.xs,
      color: colors.textSecondary,
    },
    locationRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing[2],
    },
    locationText: {
      fontSize: fontSize.sm,
      color: colors.text,
      flex: 1,
    },
    bookAgainRow: {
      flexDirection: "row",
      justifyContent: "flex-end",
      marginTop: spacing[3],
      paddingTop: spacing[3],
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    bookAgainButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing[2],
      paddingVertical: spacing[2],
      paddingHorizontal: spacing[3],
      borderRadius: borderRadius.md,
      backgroundColor: colors.primary + "12",
    },
    bookAgainButtonPressed: {
      backgroundColor: colors.primary + "25",
    },
    bookAgainText: {
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      color: colors.primary,
    },
  });

  const content = (
    <View style={styles.container} testID={testID}>
      <View style={styles.innerContainer}>
        {/* Left indicator */}
        {lesson.showIndicator !== false && <View style={styles.indicator} />}

        <View style={styles.content}>
          {/* Header: Date label + Full date */}
          <View style={styles.header}>
            <Text style={styles.dateLabel}>{lesson.dateLabel}</Text>
            <Text style={styles.fullDate}>{lesson.fullDate}</Text>
          </View>

          {/* Time row */}
          <View style={styles.timeRow}>
            <Clock size={iconSizes.md} color={colors.text} />
            <Text style={styles.timeText}>{lesson.timeRange}</Text>
          </View>

          {/* Badges row: Type + Duration + Status (if important) */}
          <View style={styles.badgesRow}>
            <Badge label={lesson.type} variant="info" size="sm" />
            <Badge label={lesson.duration} variant="default" size="sm" />
            {lesson.status === "important" && (
              <Badge
                label={statusLabelMap[lesson.status]}
                variant={statusVariantMap[lesson.status]}
                size="sm"
              />
            )}
          </View>

          {/* Instructor row */}
          <View style={styles.instructorRow}>
            <Avatar source={lesson.instructor.image} name={lesson.instructor.name} size="sm" />
            <View style={styles.instructorInfo}>
              <Text style={styles.instructorName}>{lesson.instructor.name}</Text>
              {lesson.instructor.role && (
                <Text style={styles.instructorRole}>{lesson.instructor.role}</Text>
              )}
            </View>
          </View>

          {/* Location row */}
          <View style={styles.locationRow}>
            <MapPin size={iconSizes.sm} color={colors.warning} />
            <Text style={styles.locationText} numberOfLines={1}>
              {lesson.location}
            </Text>
          </View>

          {/* Book Again button for past lessons */}
          {isPastLesson && onBookAgain && (
            <View style={styles.bookAgainRow}>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onBookAgain();
                }}
                style={({ pressed }) => [
                  styles.bookAgainButton,
                  pressed && styles.bookAgainButtonPressed,
                ]}
              >
                <RotateCcw size={iconSizes.sm} color={colors.primary} />
                <Text style={styles.bookAgainText}>{t("student.lessons.bookAgain")}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}
