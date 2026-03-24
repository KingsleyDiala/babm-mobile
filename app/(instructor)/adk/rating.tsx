/**
 * ADK Rating Screen (Instructor)
 *
 * Post-lesson ADK topic rating screen. Instructor selects topics covered
 * during the lesson and rates them 1-5 stars with optional notes.
 *
 * Route: /(instructor)/adk/rating?appointmentId=X&studentId=Y&classId=Z&studentName=N
 */

import { useState, useCallback, useMemo } from "react";
import { View, Text, Pressable, TextInput, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Star, ChevronDown, ChevronUp, MessageSquare } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";
import { useTranslation } from "@/i18n";
import { useStyles, useComponentPresets, createThemedStyles } from "@/styles";
import { BlurredHeaderScreen, Button } from "@/components/ui";
import { getErrorMessage } from "@/api/client";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useAdkCurriculum, useAdkRating } from "@/hooks/useAdkRating";
import type { AdkCurriculumTopic, AdkStage, CreateRatingInput } from "@/api/adk.api";

const STAGE_ORDER: AdkStage[] = [
  "BASIC",
  "INTERMEDIATE",
  "ADVANCED",
  "SPECIAL_DRIVES",
  "EXAM_PREPARATION",
  "BASIC_DRIVING_TASKS",
];

export default function AdkRatingScreen() {
  const { appointmentId, studentId, classId, studentName } = useLocalSearchParams<{
    appointmentId: string;
    studentId: string;
    classId: string;
    studentName: string;
  }>();
  const router = useRouter();
  const { t, locale } = useTranslation();
  const { colors, spacing } = useStyles();
  const presets = useComponentPresets();
  const styles = useRatingStyles();

  const { showSuccess, showError, showWarning, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  const { curriculum, isLoading: curriculumLoading } = useAdkCurriculum({ classId });
  const {
    ratings: existingRatings,
    isLoading: ratingsLoading,
    submitRatings,
    isSubmitting,
  } = useAdkRating({
    appointmentId: appointmentId || "",
  });

  // Set of topic IDs already rated for this appointment
  const alreadyRatedTopicIds = useMemo(
    () => new Set(existingRatings.map((r) => r.topicId)),
    [existingRatings]
  );

  // Track selected topics and their ratings
  const [selectedTopics, setSelectedTopics] = useState<
    Record<string, { rating: number; note: string }>
  >({});
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({
    BASIC: true,
  });

  // Group topics by stage
  const topicsByStage = useMemo(() => {
    const grouped: Record<string, AdkCurriculumTopic[]> = {};
    for (const topic of curriculum) {
      const group = grouped[topic.stage] ?? [];
      group.push(topic);
      grouped[topic.stage] = group;
    }
    return grouped;
  }, [curriculum]);

  const selectedCount = Object.keys(selectedTopics).length;

  const toggleStage = useCallback((stage: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedStages((prev) => ({ ...prev, [stage]: !prev[stage] }));
  }, []);

  const toggleTopic = useCallback(
    (topicId: string) => {
      if (alreadyRatedTopicIds.has(topicId)) return;
      Haptics.selectionAsync();
      setSelectedTopics((prev) => {
        if (prev[topicId]) {
          const next = { ...prev };
          delete next[topicId];
          return next;
        }
        return { ...prev, [topicId]: { rating: 3, note: "" } };
      });
    },
    [alreadyRatedTopicIds]
  );

  const setRating = useCallback((topicId: string, rating: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTopics((prev) => ({
      ...prev,
      [topicId]: { rating, note: prev[topicId]?.note ?? "" },
    }));
  }, []);

  const setNote = useCallback((topicId: string, note: string) => {
    setSelectedTopics((prev) => ({
      ...prev,
      [topicId]: { rating: prev[topicId]?.rating ?? 3, note },
    }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (selectedCount === 0) {
      showWarning({
        title: t("adk.rating.title"),
        message: t("adk.rating.noTopicsSelected"),
      });
      return;
    }

    const ratings: CreateRatingInput[] = Object.entries(selectedTopics).map(
      ([topicId, { rating, note }]) => ({
        topicId,
        rating,
        note: note || undefined,
      })
    );

    try {
      await submitRatings({
        studentId: studentId || "",
        classId: classId || "",
        ratings,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("adk.rating.saved"),
        message: t("adk.rating.subtitle"),
      });
      await new Promise((resolve) => setTimeout(resolve, 500));
      router.back();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = getErrorMessage(error);
      showError({
        title: t("common.error"),
        message: message || t("adk.rating.noTopicsSelected"),
      });
    }
  }, [
    selectedTopics,
    selectedCount,
    submitRatings,
    studentId,
    classId,
    router,
    t,
    showSuccess,
    showError,
    showWarning,
  ]);

  const handleSkip = useCallback(async () => {
    const confirmed = await confirm({
      title: t("adk.rating.confirmSkip"),
      confirmText: t("adk.rating.confirmSkipYes"),
      cancelText: t("adk.rating.confirmSkipNo"),
    });
    if (confirmed) {
      router.back();
    }
  }, [router, t, confirm]);

  if (curriculumLoading || ratingsLoading) {
    return (
      <BlurredHeaderScreen title={t("adk.rating.title")} onBack={() => router.back()}>
        <View
          style={[presets.container.screen, { justifyContent: "center", alignItems: "center" }]}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </BlurredHeaderScreen>
    );
  }

  return (
    <>
      <BlurredHeaderScreen
        title={t("adk.rating.title")}
        onBack={() => router.back()}
        contentPadding={16}
        extraBottomPadding={100}
      >
        {/* Subtitle */}
        <Animated.View entering={FadeIn.duration(300)}>
          {studentName && (
            <Text style={[presets.text.caption, { marginTop: spacing[1] }]}>{studentName}</Text>
          )}
          <Text style={[presets.text.body, { marginTop: spacing[1], marginBottom: spacing[4] }]}>
            {t("adk.rating.subtitle")}
          </Text>
        </Animated.View>

        {/* Stage Sections */}
        {STAGE_ORDER.map((stage, stageIdx) => {
          const topics = topicsByStage[stage];
          if (!topics || topics.length === 0) return null;
          const isExpanded = expandedStages[stage] ?? false;

          return (
            <Animated.View
              key={stage}
              entering={FadeInDown.delay(stageIdx * 50).duration(300)}
              layout={LinearTransition.duration(250)}
              style={[presets.card.base, { marginBottom: spacing[3], overflow: "hidden" }]}
            >
              {/* Stage Header */}
              <Pressable
                onPress={() => toggleStage(stage)}
                style={[
                  styles.stageHeader,
                  { borderBottomWidth: isExpanded ? 1 : 0, borderColor: colors.border },
                ]}
              >
                <Text style={presets.header.itemTitle}>{t(`adk.stages.${stage}`)}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing[2] }}>
                  <Text style={presets.text.caption}>
                    {
                      topics.filter(
                        (tp) => selectedTopics[tp.id] || alreadyRatedTopicIds.has(tp.id)
                      ).length
                    }
                    /{topics.length}
                  </Text>
                  {isExpanded ? (
                    <ChevronUp size={18} color={colors.textSecondary} />
                  ) : (
                    <ChevronDown size={18} color={colors.textSecondary} />
                  )}
                </View>
              </Pressable>

              {/* Topics */}
              {isExpanded && (
                <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)}>
                  {topics.map((topic) => {
                    const isAlreadyRated = alreadyRatedTopicIds.has(topic.id);
                    const existingRating = isAlreadyRated
                      ? existingRatings.find((r) => r.topicId === topic.id)
                      : null;
                    const isSelected = !!selectedTopics[topic.id];
                    const topicData = selectedTopics[topic.id];

                    return (
                      <View
                        key={topic.id}
                        style={[styles.topicContainer, isAlreadyRated && { opacity: 0.6 }]}
                      >
                        {/* Topic Checkbox Row */}
                        <Pressable
                          onPress={() => toggleTopic(topic.id)}
                          style={styles.topicRow}
                          disabled={isAlreadyRated}
                        >
                          <View
                            style={[
                              styles.checkbox,
                              {
                                backgroundColor: isAlreadyRated
                                  ? colors.success
                                  : isSelected
                                    ? colors.primary
                                    : "transparent",
                                borderColor: isAlreadyRated
                                  ? colors.success
                                  : isSelected
                                    ? colors.primary
                                    : colors.border,
                              },
                            ]}
                          >
                            {(isSelected || isAlreadyRated) && (
                              <Text style={{ color: colors.textInverse, fontSize: 12 }}>✓</Text>
                            )}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                presets.text.body,
                                (isSelected || isAlreadyRated) && { fontWeight: "600" },
                              ]}
                              numberOfLines={2}
                            >
                              {locale === "en" && topic.nameEn ? topic.nameEn : topic.nameDe}
                            </Text>
                            {/* Show existing rating inline */}
                            {isAlreadyRated && existingRating && (
                              <View
                                style={{
                                  flexDirection: "row",
                                  alignItems: "center",
                                  gap: 4,
                                  marginTop: 2,
                                }}
                              >
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    size={12}
                                    color={
                                      star <= existingRating.rating ? "#F59E0B" : colors.border
                                    }
                                    fill={star <= existingRating.rating ? "#F59E0B" : "transparent"}
                                  />
                                ))}
                                <Text style={[presets.text.caption, { marginLeft: 2 }]}>
                                  {t(`adk.stars.${existingRating.rating}`)}
                                </Text>
                              </View>
                            )}
                          </View>
                          {topic.isGrundfahraufgabe && (
                            <View
                              style={[styles.gfaBadge, { backgroundColor: colors.primary + "15" }]}
                            >
                              <Text style={[styles.gfaBadgeText, { color: colors.primary }]}>
                                GFA
                              </Text>
                            </View>
                          )}
                        </Pressable>

                        {/* Rating + Note (when selected — new topics only) */}
                        {isSelected && topicData && !isAlreadyRated && (
                          <Animated.View
                            entering={FadeIn.duration(200)}
                            style={styles.ratingSection}
                          >
                            {/* Star Rating */}
                            <View style={styles.starRow}>
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Pressable
                                  key={star}
                                  onPress={() => setRating(topic.id, star)}
                                  hitSlop={8}
                                >
                                  <Star
                                    size={28}
                                    color={star <= topicData.rating ? "#F59E0B" : colors.border}
                                    fill={star <= topicData.rating ? "#F59E0B" : "transparent"}
                                  />
                                </Pressable>
                              ))}
                              <Text style={[presets.text.caption, { marginLeft: spacing[2] }]}>
                                {t(`adk.stars.${topicData.rating}`)}
                              </Text>
                            </View>

                            {/* Note Input */}
                            <View style={styles.noteRow}>
                              <MessageSquare size={14} color={colors.textSecondary} />
                              <TextInput
                                style={[
                                  styles.noteInput,
                                  {
                                    color: colors.text,
                                    backgroundColor: colors.surface,
                                    borderColor: colors.border,
                                  },
                                ]}
                                value={topicData.note}
                                onChangeText={(text) => setNote(topic.id, text)}
                                placeholder={t("adk.rating.notePlaceholder")}
                                placeholderTextColor={colors.textSecondary}
                                maxLength={1000}
                                multiline
                              />
                            </View>
                          </Animated.View>
                        )}
                      </View>
                    );
                  })}
                </Animated.View>
              )}
            </Animated.View>
          );
        })}
      </BlurredHeaderScreen>

      {/* Bottom Actions — fixed at bottom, outside BlurredHeaderScreen */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: spacing[6],
          },
        ]}
      >
        <Button
          title={t("adk.rating.skip")}
          variant="ghost"
          onPress={handleSkip}
          disabled={isSubmitting}
        />
        <Button
          title={`${t("adk.rating.save")} (${selectedCount})`}
          onPress={handleSubmit}
          loading={isSubmitting}
          disabled={selectedCount === 0}
        />
      </View>

      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </>
  );
}

const useRatingStyles = createThemedStyles((colors) => ({
  stageHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    padding: 16,
  },
  topicContainer: {
    borderBottomWidth: 0.5,
    borderColor: colors.border,
  },
  topicRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: 14,
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  gfaBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  gfaBadgeText: {
    fontSize: 10,
    fontWeight: "700" as const,
  },
  ratingSection: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 10,
  },
  starRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  noteRow: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 8,
    paddingTop: 4,
  },
  noteInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    minHeight: 40,
    maxHeight: 80,
  },
  bottomBar: {
    position: "absolute" as const,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    padding: 16,
    borderTopWidth: 1,
  },
}));
