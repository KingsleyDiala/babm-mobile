/**
 * ViewRatingSheet Component
 * Bottom sheet for viewing an existing lesson rating
 *
 * Features:
 * - Displays star rating visually
 * - Shows feedback if provided
 * - Shows when the rating was submitted
 * - Lesson and instructor info
 */

import { useMemo } from "react";
import { View, Text } from "react-native";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";
import { MessageSquare, Calendar } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { BottomSheet, Button, Avatar, StarRating } from "@/components/ui";
import type { StudentLesson } from "@/types/booking";
import { getLocalizedLessonTypeLabel } from "@/types/booking";

// =============================================================================
// Types
// =============================================================================

export interface ViewRatingSheetProps {
  /** Whether the sheet is visible */
  visible: boolean;
  /** The lesson with rating to display */
  lesson: StudentLesson | null;
  /** Callback when sheet should close */
  onClose: () => void;
}

// =============================================================================
// Component
// =============================================================================

export function ViewRatingSheet({ visible, lesson, onClose }: ViewRatingSheetProps) {
  const styles = useSheetStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const dateLocale = locale === "de" ? de : enUS;

  // Lesson info
  const lessonInfo = useMemo(() => {
    if (!lesson || !lesson.instructor) return null;

    const lessonDate = parseISO(lesson.start);
    const formattedDate = format(lessonDate, "EEEE, d. MMMM yyyy", { locale: dateLocale });
    const formattedTime = format(lessonDate, "HH:mm");
    const lessonType = getLocalizedLessonTypeLabel(lesson.type, t);
    const instructorName = `${lesson.instructor.first_name} ${lesson.instructor.last_name}`;

    return {
      date: formattedDate,
      time: formattedTime,
      type: lessonType,
      instructorName,
      instructorImage: undefined, // lesson.instructor doesn't include image in this context
    };
  }, [lesson, t, dateLocale]);

  // Rating info
  const ratingInfo = useMemo(() => {
    if (!lesson?.rating) return null;

    const ratedAt = parseISO(lesson.rating.created_at);
    const formattedRatedAt = format(ratedAt, "d. MMMM yyyy", { locale: dateLocale });

    return {
      rating: lesson.rating.rating,
      feedback: lesson.rating.feedback,
      ratedAt: formattedRatedAt,
    };
  }, [lesson?.rating, dateLocale]);

  // Get rating description based on value
  const ratingDescription = useMemo(() => {
    if (!ratingInfo) return "";
    const { rating } = ratingInfo;
    if (rating === 5) return t("student.lessons.detail.rating.excellent");
    if (rating === 4) return t("student.lessons.detail.rating.good");
    if (rating === 3) return t("student.lessons.detail.rating.okay");
    if (rating === 2) return t("student.lessons.detail.rating.poor");
    return t("student.lessons.detail.rating.veryPoor");
  }, [ratingInfo, t]);

  // Footer with close button
  const footerContent = (
    <Button title={t("common.close")} variant="solid" onPress={onClose} fullWidth />
  );

  // Check if we have required data for rendering content
  const hasData = lesson && lessonInfo && ratingInfo;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t("student.lessons.detail.rating.title")}
      footer={footerContent}
      testID="view-rating-sheet"
    >
      {hasData ? (
        <>
          {/* Lesson Info */}
          <View style={styles.lessonInfo}>
            <Avatar name={lessonInfo.instructorName} size="lg" />
            <View style={styles.lessonDetails}>
              <Text style={styles.lessonType}>{lessonInfo.type}</Text>
              <Text style={styles.lessonDate}>{lessonInfo.date}</Text>
              <Text style={styles.lessonInstructor}>
                {t("rating.lessonWith", { name: lessonInfo.instructorName })}
              </Text>
            </View>
          </View>

          {/* Rating Display */}
          <View style={styles.ratingSection}>
            <View style={styles.ratingHeader}>
              <StarRating rating={ratingInfo.rating} size="lg" />
              <Text style={styles.ratingValue}>{ratingInfo.rating}/5</Text>
            </View>
            <Text style={styles.ratingDescription}>{ratingDescription}</Text>
          </View>

          {/* Feedback (if provided) */}
          {ratingInfo.feedback && (
            <View style={styles.feedbackSection}>
              <View style={styles.feedbackHeader}>
                <MessageSquare size={18} color={colors.textSecondary} />
                <Text style={styles.feedbackLabel}>
                  {t("student.lessons.detail.rating.yourFeedback")}
                </Text>
              </View>
              <View style={styles.feedbackContent}>
                <Text style={styles.feedbackText}>{ratingInfo.feedback}</Text>
              </View>
            </View>
          )}

          {/* Rated Date */}
          <View style={styles.ratedAtSection}>
            <Calendar size={14} color={colors.textSecondary} />
            <Text style={styles.ratedAtText}>
              {t("student.lessons.detail.rating.ratedOn", { date: ratingInfo.ratedAt })}
            </Text>
          </View>
        </>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>{t("common.noData")}</Text>
        </View>
      )}
    </BottomSheet>
  );
}

// =============================================================================
// Styles
// =============================================================================

const useSheetStyles = createThemedStyles((colors) => ({
  lessonInfo: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    marginBottom: spacing[6],
  },
  lessonDetails: {
    flex: 1,
    marginLeft: spacing[4],
  },
  lessonType: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: spacing[1],
  },
  lessonDate: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing[0.5],
  },
  lessonInstructor: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  ratingSection: {
    alignItems: "center" as const,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing[5],
    marginBottom: spacing[5],
  },
  ratingHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[3],
    marginBottom: spacing[2],
  },
  ratingValue: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: colors.text,
  },
  ratingDescription: {
    fontSize: 16,
    fontWeight: "500" as const,
    color: colors.primary,
  },
  feedbackSection: {
    marginBottom: spacing[5],
  },
  feedbackHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  feedbackLabel: {
    fontSize: 15,
    fontWeight: "500" as const,
    color: colors.text,
  },
  feedbackContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  feedbackText: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
  },
  ratedAtSection: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: spacing[2],
    paddingTop: spacing[2],
  },
  ratedAtText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  emptyState: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingVertical: spacing[8],
  },
  emptyText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center" as const,
  },
}));

export default ViewRatingSheet;
