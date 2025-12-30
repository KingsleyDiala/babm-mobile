/**
 * LessonRatingSheet Component
 * Bottom sheet for rating a completed lesson with dynamic feedback input
 *
 * Features:
 * - 5-star rating selection
 * - Dynamic feedback input based on rating (required for 1-2 stars)
 * - Instructor info display
 * - Animated feedback label transitions
 * - Skip (Later) and Submit actions
 */

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { BottomSheet, Button, Avatar, StarRatingInput } from "@/components/ui";
import type { UnratedLesson } from "@/api";
import { getLocalizedLessonTypeLabel } from "@/types/booking";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// =============================================================================
// Types
// =============================================================================

export interface LessonRatingSheetProps {
  /** Whether the sheet is visible */
  visible: boolean;
  /** The lesson to rate */
  lesson: UnratedLesson | null;
  /** Callback when rating is submitted */
  onSubmit: (rating: number, feedback?: string) => Promise<void>;
  /** Callback when skip (Later) is pressed */
  onSkip: () => Promise<void>;
  /** Callback when sheet should close */
  onClose: () => void;
  /** Whether submission is in progress */
  isSubmitting: boolean;
  /** Whether skip is in progress */
  isSkipping: boolean;
}

// =============================================================================
// Constants
// =============================================================================

const MIN_FEEDBACK_LENGTH = 20;
const MAX_FEEDBACK_LENGTH = 500;
const LOW_RATING_THRESHOLD = 3; // Ratings below this require feedback

const LAYOUT_ANIMATION_CONFIG = {
  duration: 300,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
  update: { type: LayoutAnimation.Types.easeInEaseOut },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
};

// =============================================================================
// Component
// =============================================================================

export function LessonRatingSheet({
  visible,
  lesson,
  onSubmit,
  onSkip,
  onClose,
  isSubmitting,
  isSkipping,
}: LessonRatingSheetProps) {
  const styles = useSheetStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const dateLocale = locale === "de" ? de : enUS;

  // State
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const feedbackAnim = useRef(new Animated.Value(0)).current;

  // Reset state when sheet closes or lesson changes
  useEffect(() => {
    if (!visible) {
      setRating(0);
      setFeedback("");
      feedbackAnim.setValue(0);
    }
  }, [visible, feedbackAnim]);

  // Animate feedback section when rating changes
  useEffect(() => {
    if (rating > 0) {
      LayoutAnimation.configureNext(LAYOUT_ANIMATION_CONFIG);
      Animated.timing(feedbackAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [rating, feedbackAnim]);

  // Computed values
  const isLowRating = rating > 0 && rating < LOW_RATING_THRESHOLD;
  const isMediumRating = rating >= 3 && rating <= 4;
  const isHighRating = rating === 5;

  const feedbackRequired = isLowRating;
  const feedbackValid = !feedbackRequired || feedback.trim().length >= MIN_FEEDBACK_LENGTH;
  const canSubmit = rating > 0 && feedbackValid && !isSubmitting && !isSkipping;

  // Get feedback label and placeholder based on rating
  const feedbackLabel = useMemo(() => {
    if (isLowRating) return t("rating.feedback.lowRatingLabel");
    if (isMediumRating) return t("rating.feedback.mediumRatingLabel");
    if (isHighRating) return t("rating.feedback.highRatingLabel");
    return "";
  }, [isLowRating, isMediumRating, isHighRating, t]);

  const feedbackPlaceholder = useMemo(() => {
    if (isLowRating) return t("rating.feedback.lowRatingPlaceholder");
    if (isMediumRating) return t("rating.feedback.mediumRatingPlaceholder");
    if (isHighRating) return t("rating.feedback.highRatingPlaceholder");
    return "";
  }, [isLowRating, isMediumRating, isHighRating, t]);

  // Lesson info
  const lessonInfo = useMemo(() => {
    if (!lesson) return null;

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
      instructorImage: lesson.instructor.image?.url,
    };
  }, [lesson, t, dateLocale]);

  // Handlers
  const handleRatingChange = useCallback((newRating: number) => {
    setRating(newRating);
    Haptics.selectionAsync();
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;

    try {
      await onSubmit(rating, feedback.trim() || undefined);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [canSubmit, onSubmit, rating, feedback]);

  const handleSkip = useCallback(async () => {
    try {
      await onSkip();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      // Skip silently
    }
  }, [onSkip]);

  // Don't render if no lesson
  if (!lesson || !lessonInfo) return null;

  // Footer with action buttons
  const footerContent = (
    <View style={styles.footer}>
      <Button
        title={t("rating.later")}
        variant="ghost"
        onPress={handleSkip}
        disabled={isSubmitting || isSkipping}
        loading={isSkipping}
        style={styles.laterButton}
      />
      <Button
        title={t("rating.submit")}
        variant="solid"
        onPress={handleSubmit}
        disabled={!canSubmit}
        loading={isSubmitting}
        style={styles.submitButton}
      />
    </View>
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t("rating.title")}
      footer={footerContent}
      testID="lesson-rating-sheet"
    >
      {/* Lesson Info */}
      <View style={styles.lessonInfo}>
        <Avatar source={lessonInfo.instructorImage} name={lessonInfo.instructorName} size="lg" />
        <View style={styles.lessonDetails}>
          <Text style={styles.lessonType}>{lessonInfo.type}</Text>
          <Text style={styles.lessonDate}>{lessonInfo.date}</Text>
          <Text style={styles.lessonInstructor}>
            {t("rating.lessonWith", { name: lessonInfo.instructorName })}
          </Text>
        </View>
      </View>

      {/* Star Rating */}
      <View style={styles.ratingSection}>
        <Text style={styles.ratingLabel}>{t("rating.rateLabel")}</Text>
        <StarRatingInput
          value={rating}
          onChange={handleRatingChange}
          starSize={44}
          style={styles.starRating}
          testID="star-rating-input"
        />
      </View>

      {/* Feedback Input - shows after rating is selected */}
      {rating > 0 && (
        <Animated.View
          style={[
            styles.feedbackSection,
            {
              opacity: feedbackAnim,
              transform: [
                {
                  translateY: feedbackAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [10, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.feedbackHeader}>
            <Text style={styles.feedbackLabel}>
              {feedbackLabel}
              {feedbackRequired && <Text style={styles.required}> *</Text>}
            </Text>
            {feedbackRequired && feedback.length < MIN_FEEDBACK_LENGTH && (
              <Text style={styles.minChars}>
                {t("rating.minChars", { count: MIN_FEEDBACK_LENGTH })}
              </Text>
            )}
          </View>

          <TextInput
            style={[
              styles.feedbackInput,
              { borderColor: feedbackRequired && !feedbackValid ? colors.error : colors.border },
            ]}
            placeholder={feedbackPlaceholder}
            placeholderTextColor={colors.textSecondary}
            value={feedback}
            onChangeText={setFeedback}
            multiline
            maxLength={MAX_FEEDBACK_LENGTH}
            textAlignVertical="top"
            testID="feedback-input"
          />

          <Text style={styles.charCount}>
            {t("rating.charCount", { current: feedback.length, max: MAX_FEEDBACK_LENGTH })}
          </Text>
        </Animated.View>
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
    marginBottom: spacing[6],
  },
  ratingLabel: {
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: spacing[4],
  },
  starRating: {
    gap: spacing[3],
  },
  feedbackSection: {
    marginBottom: spacing[2],
  },
  feedbackHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: spacing[2],
  },
  feedbackLabel: {
    fontSize: 15,
    fontWeight: "500" as const,
    color: colors.text,
  },
  required: {
    color: colors.error,
  },
  minChars: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  feedbackInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    minHeight: 120,
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
  },
  charCount: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "right" as const,
    marginTop: spacing[2],
  },
  footer: {
    flexDirection: "row" as const,
    gap: spacing[3],
  },
  laterButton: {
    flex: 1,
  },
  submitButton: {
    flex: 2,
  },
}));

export default LessonRatingSheet;
