/**
 * Instructor Theory Screen
 * Shows upcoming and past theory lessons with tab navigation
 * Each lesson card shows attendance summary and a button to manage attendance
 */

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  RefreshControl,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { BookOpen, Calendar, Clock, GraduationCap, Users, PenLine } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { useTranslation, getCurrentLocale } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import {
  EmptyState,
  SkeletonText,
  SkeletonBox,
  Avatar,
  BlurredHeaderScreen,
} from "@/components/ui";
import { useInstructorProfile } from "@/hooks/useInstructorProfile";
import { useInstructorTheoryLessons } from "@/hooks/useInstructorTheoryLessons";
import type { InstructorTheoryLesson } from "@/api/instructor.api";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type TabType = "upcoming" | "past";

interface TheoryLessonCardData {
  id: string;
  dateLabel: string;
  fullDate: string;
  timeRange: string;
  duration: string;
  chapters: string;
  className: string | null;
  isPast: boolean;
  attendanceSummary: {
    total: number;
    present: number;
    signed: number;
  };
  hasUnsigned: boolean;
}

export default function InstructorTheoryScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { profile, fullName } = useInstructorProfile();
  const locale = getCurrentLocale();
  const insets = useSafeAreaInsets();
  const dateLocale = locale === "de" ? de : enUS;

  const [activeTab, setActiveTab] = useState<TabType>("upcoming");
  const [refreshing, setRefreshing] = useState(false);

  const {
    upcomingLessons: apiUpcomingLessons,
    pastLessons: apiPastLessons,
    isLoading,
    refetch,
    formatLessonDate,
    formatLessonTime,
    getLessonDuration,
  } = useInstructorTheoryLessons();

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const tabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations with bottom-to-top slide
  useEffect(() => {
    const animations = [headerAnim, tabsAnim, contentAnim];

    const createSlideIn = (anim: Animated.Value, delay: number) => {
      return Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        delay,
        useNativeDriver: true,
      });
    };

    Animated.parallel(animations.map((anim, index) => createSlideIn(anim, index * 60))).start();
  }, [headerAnim, tabsAnim, contentAnim]);

  // Helper to create animated style with translateY
  const getAnimatedStyle = (anim: Animated.Value) => ({
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [30, 0],
        }),
      },
    ],
  });

  // Animate tab indicator when active tab changes
  useEffect(() => {
    Animated.spring(tabIndicatorAnim, {
      toValue: activeTab === "upcoming" ? 0 : 1,
      tension: 300,
      friction: 30,
      useNativeDriver: true,
    }).start();
  }, [activeTab, tabIndicatorAnim]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const handleTabPress = (tab: TabType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveTab(tab);
  };

  const handleLessonPress = useCallback((lessonId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/(instructor)/(tabs)/theory/${lessonId}` as never);
  }, []);

  const handleManageAttendance = useCallback((lessonId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push(`/(instructor)/lessons/attendance?lessonId=${lessonId}` as never);
  }, []);

  // Navigate to profile screen
  const handleAvatarPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(instructor)/profile");
  }, []);

  // Format duration in German style
  const formatDuration = useCallback(
    (minutes: number): string => {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      if (hours === 0) return `${mins} Min.`;
      if (mins === 0) return `${hours} Std.`;
      return locale === "de"
        ? `${hours},${Math.round((mins / 60) * 10)} Std.`
        : `${hours}h ${mins}m`;
    },
    [locale]
  );

  // Transform API lessons to card format
  const transformLesson = useCallback(
    (lesson: InstructorTheoryLesson): TheoryLessonCardData => {
      const durationMinutes = getLessonDuration(lesson);
      const chapterNames = lesson.chapters.map((c) => c.name).join(", ");
      const { total, signed } = lesson.attendance_summary;

      return {
        id: lesson.id,
        dateLabel: formatLessonDate(lesson),
        fullDate: format(parseISO(lesson.start), "EEEE, dd. MMM yyyy", { locale: dateLocale }),
        timeRange: `${formatLessonTime(lesson)} Uhr`,
        duration: formatDuration(durationMinutes),
        chapters: chapterNames,
        className: lesson.class?.name || null,
        isPast: lesson.is_past,
        attendanceSummary: {
          total,
          present: lesson.attendance_summary.present,
          signed,
        },
        hasUnsigned: total > 0 && signed < total,
      };
    },
    [formatLessonDate, formatLessonTime, formatDuration, getLessonDuration, dateLocale]
  );

  // Transform lessons for display
  const upcomingLessons = useMemo(
    () => apiUpcomingLessons.map(transformLesson),
    [apiUpcomingLessons, transformLesson]
  );

  const pastLessons = useMemo(
    () => apiPastLessons.map(transformLesson),
    [apiPastLessons, transformLesson]
  );

  const currentLessons = activeTab === "upcoming" ? upcomingLessons : pastLessons;

  // Calculate tab widths
  const tabContainerWidth = SCREEN_WIDTH - 32;
  const tabWrapperPadding = 4;
  const tabWidth = (tabContainerWidth - tabWrapperPadding * 2) / 2;

  // Tab indicator translation
  const indicatorTranslateX = tabIndicatorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });

  // Only show full skeleton on initial load, not during pull-to-refresh
  const showFullSkeleton = isLoading && !refreshing;

  if (showFullSkeleton) {
    return (
      <BlurredHeaderScreen showHeader={false} scrollable={false} contentPadding={0}>
        {/* Header Skeleton: title + subtitle (left), avatar (right) */}
        <View style={[styles.headerSection, { paddingTop: insets.top + 8 }]}>
          <View style={styles.headerContent}>
            <SkeletonText width={120} height={28} style={{ marginBottom: 4 }} />
            <SkeletonText width={180} height={14} />
          </View>
          <View style={styles.avatarContainer}>
            <SkeletonBox width={48} height={48} borderRadius={24} />
          </View>
        </View>

        {/* Tabs Skeleton */}
        <View style={styles.tabsContainer}>
          <SkeletonBox width="100%" height={44} borderRadius={12} />
        </View>

        {/* Lesson Cards Skeleton */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.lessonCardSkeleton}>
              <View style={{ padding: 16 }}>
                {/* Card header: icon + date label (left), class badge (right) */}
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <SkeletonBox width={16} height={16} borderRadius={4} />
                    <SkeletonText width={80} height={16} />
                  </View>
                  <SkeletonBox width={70} height={24} borderRadius={12} />
                </View>

                {/* Full date */}
                <SkeletonText width={200} height={14} style={{ marginBottom: 4 }} />

                {/* Time row: icon + time range */}
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}
                >
                  <SkeletonBox width={14} height={14} borderRadius={3} />
                  <SkeletonText width={160} height={13} />
                </View>

                {/* Chapters */}
                <SkeletonText width={220} height={13} style={{ marginBottom: 8 }} />

                {/* Attendance summary row */}
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 }}
                >
                  <SkeletonBox width={14} height={14} borderRadius={3} />
                  <SkeletonText width={200} height={13} />
                </View>

                {/* Manage attendance button */}
                <SkeletonBox width="100%" height={40} borderRadius={10} />
              </View>
            </View>
          ))}
        </ScrollView>
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen showHeader={false} scrollable={false} contentPadding={0}>
      {/* Header */}
      <Animated.View
        style={[styles.headerSection, { paddingTop: insets.top + 8 }, getAnimatedStyle(headerAnim)]}
      >
        <View style={styles.headerContent}>
          <Text style={styles.title}>{t("instructor.theory.title")}</Text>
          <Text style={styles.subtitle}>
            {t("instructor.theory.subtitle", {
              count: String(upcomingLessons.length + pastLessons.length),
            })}
          </Text>
        </View>
        <Pressable style={styles.avatarContainer} onPress={handleAvatarPress}>
          <Avatar source={profile?.image?.url} name={fullName} size="lg" isLoading={isLoading} />
        </Pressable>
      </Animated.View>

      {/* Tabs */}
      <Animated.View style={[styles.tabsContainer, getAnimatedStyle(tabsAnim)]}>
        <View style={styles.tabsWrapper}>
          {/* Animated indicator */}
          <Animated.View
            style={[
              styles.tabIndicator,
              {
                width: tabWidth,
                transform: [{ translateX: indicatorTranslateX }],
              },
            ]}
          />

          {/* Upcoming tab */}
          <Pressable
            style={[styles.tab, { width: tabWidth }]}
            onPress={() => handleTabPress("upcoming")}
          >
            <Calendar
              size={18}
              color={activeTab === "upcoming" ? colors.primary : colors.textSecondary}
            />
            <Text style={[styles.tabText, activeTab === "upcoming" && styles.tabTextActive]}>
              {t("instructor.theory.upcoming")}
            </Text>
          </Pressable>

          {/* Past tab */}
          <Pressable
            style={[styles.tab, { width: tabWidth }]}
            onPress={() => handleTabPress("past")}
          >
            <Clock size={18} color={activeTab === "past" ? colors.primary : colors.textSecondary} />
            <Text style={[styles.tabText, activeTab === "past" && styles.tabTextActive]}>
              {t("instructor.theory.past")}
            </Text>
          </Pressable>
        </View>
      </Animated.View>

      {/* Content */}
      <Animated.View style={[styles.contentContainer, getAnimatedStyle(contentAnim)]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {currentLessons.length === 0 ? (
            <View style={styles.emptyContainer}>
              <EmptyState
                icon={<GraduationCap size={48} color={colors.textSecondary} />}
                title={
                  activeTab === "upcoming"
                    ? t("instructor.theory.noUpcoming")
                    : t("instructor.theory.noPast")
                }
                asCard={false}
              />
            </View>
          ) : (
            currentLessons.map((lesson, index) => (
              <Animated.View
                key={lesson.id}
                style={{
                  opacity: contentAnim,
                  transform: [
                    {
                      translateY: contentAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20 + index * 5, 0],
                      }),
                    },
                  ],
                }}
              >
                <Pressable onPress={() => handleLessonPress(lesson.id)}>
                  <View style={styles.theoryLessonCard}>
                    {/* Card Header */}
                    <View style={styles.lessonCardHeader}>
                      <View style={styles.lessonDateContainer}>
                        <BookOpen size={16} color={colors.primary} />
                        <Text style={styles.lessonDateLabel}>{lesson.dateLabel}</Text>
                      </View>
                      {lesson.className && (
                        <View
                          style={[styles.classBadge, { backgroundColor: `${colors.primary}12` }]}
                        >
                          <Text style={[styles.classBadgeText, { color: colors.primary }]}>
                            {lesson.className}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Date & Time */}
                    <Text style={styles.lessonFullDate}>{lesson.fullDate}</Text>
                    <View style={styles.lessonTimeRow}>
                      <Clock size={14} color={colors.textSecondary} />
                      <Text style={styles.lessonTimeText}>
                        {lesson.timeRange} • {lesson.duration}
                      </Text>
                    </View>

                    {/* Chapters */}
                    {lesson.chapters.length > 0 && (
                      <Text style={styles.chaptersText} numberOfLines={2}>
                        {t("instructor.theory.chapters")}: {lesson.chapters}
                      </Text>
                    )}

                    {/* Attendance Summary */}
                    {lesson.attendanceSummary.total > 0 && (
                      <View style={styles.attendanceSummaryRow}>
                        <Users size={14} color={colors.textSecondary} />
                        <Text style={styles.attendanceSummaryText}>
                          {t("instructor.theory.attendanceSummary", {
                            present: String(lesson.attendanceSummary.present),
                            total: String(lesson.attendanceSummary.total),
                            signed: String(lesson.attendanceSummary.signed),
                          })}
                        </Text>
                        {!lesson.hasUnsigned && lesson.attendanceSummary.total > 0 && (
                          <View
                            style={[
                              styles.allSignedBadge,
                              { backgroundColor: `${colors.success}15` },
                            ]}
                          >
                            <PenLine size={10} color={colors.success} />
                            <Text style={[styles.allSignedText, { color: colors.success }]}>
                              {t("instructor.theory.allSigned")}
                            </Text>
                          </View>
                        )}
                      </View>
                    )}

                    {/* Manage Attendance Button */}
                    {(!lesson.isPast || lesson.hasUnsigned) && (
                      <Pressable
                        style={[styles.manageButton, { backgroundColor: colors.primary }]}
                        onPress={() => handleManageAttendance(lesson.id)}
                      >
                        <Users size={16} color="#FFFFFF" />
                        <Text style={styles.manageButtonText}>
                          {t("instructor.theory.manageAttendance")}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </Pressable>
              </Animated.View>
            ))
          )}
        </ScrollView>
      </Animated.View>
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  headerSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerContent: {
    flex: 1,
  },
  avatarContainer: {
    marginLeft: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  tabsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  tabsWrapper: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 4,
    position: "relative",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  tabIndicator: {
    position: "absolute",
    top: 4,
    left: 4,
    bottom: 4,
    backgroundColor: colors.background,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 8,
    zIndex: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: "600",
  },
  contentContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 80,
  },
  lessonCardSkeleton: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    overflow: "hidden",
  },
  theoryLessonCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  lessonCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  lessonDateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  lessonDateLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  classBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  classBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  lessonFullDate: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  lessonTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  lessonTimeText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chaptersText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 8,
    fontStyle: "italic",
  },
  attendanceSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  attendanceSummaryText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.text,
    flex: 1,
  },
  allSignedBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  allSignedText: {
    fontSize: 11,
    fontWeight: "600",
  },
  manageButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  manageButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
}));
