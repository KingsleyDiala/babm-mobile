/**
 * Student Theory Screen
 * Shows upcoming and past theory lessons with tab navigation
 * Read-only view - theory is managed by admin via TrainingCourse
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
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { BookOpen, Calendar, Clock, GraduationCap } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { useTranslation, getCurrentLocale } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { EmptyState, SkeletonText, SkeletonBox, Avatar } from "@/components/ui";
import { TheoryProgressCard } from "@/components/student";
import { useAuth } from "@/hooks/useAuth";
import { useStudentLessons } from "@/hooks/useStudentLessons";
import type { StudentLesson } from "@/types/booking";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type TabType = "upcoming" | "past";

interface TheoryLessonCardData {
  id: string;
  dateLabel: string;
  fullDate: string;
  timeRange: string;
  duration: string;
  status: "scheduled" | "attended" | "missed" | "cancelled";
  statusColor: string;
}

export default function StudentTheoryScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const [activeTab, setActiveTab] = useState<TabType>("upcoming");
  const [refreshing, setRefreshing] = useState(false);

  // Fetch theory lessons only
  const {
    upcomingLessons: apiUpcomingLessons,
    pastLessons: apiPastLessons,
    isLoading,
    refetch,
    formatLessonDate,
    formatLessonTime,
  } = useStudentLessons({ lessonType: "THEORY" });

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const tabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations with bottom-to-top slide
  useEffect(() => {
    const animations = [headerAnim, progressAnim, tabsAnim, contentAnim];

    const createSlideIn = (anim: Animated.Value, delay: number) => {
      return Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        delay,
        useNativeDriver: true,
      });
    };

    Animated.parallel(animations.map((anim, index) => createSlideIn(anim, index * 60))).start();
  }, [headerAnim, progressAnim, tabsAnim, contentAnim]);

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

  const handleLessonPress = (lessonId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/(student)/lessons/${lessonId}` as never);
  };

  // Map API lesson status to card status
  const mapStatus = useCallback(
    (status: string, isPast: boolean): "scheduled" | "attended" | "missed" | "cancelled" => {
      if (status.toUpperCase() === "CANCELLED") return "cancelled";
      if (isPast) {
        return status.toUpperCase() === "NO_SHOW" ? "missed" : "attended";
      }
      return "scheduled";
    },
    []
  );

  // Get status color
  const getStatusColor = useCallback(
    (status: "scheduled" | "attended" | "missed" | "cancelled"): string => {
      switch (status) {
        case "attended":
          return colors.success;
        case "missed":
        case "cancelled":
          return colors.error;
        case "scheduled":
        default:
          return colors.primary;
      }
    },
    [colors]
  );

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
    (lesson: StudentLesson): TheoryLessonCardData => {
      const status = mapStatus(lesson.status, lesson.is_past);
      return {
        id: lesson.id,
        dateLabel: formatLessonDate(lesson),
        fullDate: format(parseISO(lesson.start), "EEEE, dd. MMM yyyy", { locale: dateLocale }),
        timeRange: `${formatLessonTime(lesson)} Uhr`,
        duration: formatDuration(lesson.duration_minutes),
        status,
        statusColor: getStatusColor(status),
      };
    },
    [formatLessonDate, formatLessonTime, formatDuration, getStatusColor, mapStatus, dateLocale]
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

  // Calculate progress
  const completedCount = apiPastLessons.filter(
    (l) => l.status !== "CANCELLED" && l.status !== "NO_SHOW"
  ).length;
  const totalCount = apiUpcomingLessons.length + completedCount;

  // Calculate tab widths accounting for container padding (16px each side) and wrapper padding (4px each side)
  const tabContainerWidth = SCREEN_WIDTH - 32;
  const tabWrapperPadding = 4;
  const tabWidth = (tabContainerWidth - tabWrapperPadding * 2) / 2;

  // Tab indicator translation
  const indicatorTranslateX = tabIndicatorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });

  // Get status label
  const getStatusLabel = (status: "scheduled" | "attended" | "missed" | "cancelled"): string => {
    switch (status) {
      case "attended":
        return t("student.theory.attended");
      case "missed":
        return t("student.theory.missed");
      case "cancelled":
        return t("status.cancelled");
      case "scheduled":
      default:
        return t("student.theory.scheduled");
    }
  };

  // Skeleton loading state
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.headerSection}>
          <SkeletonText width={160} height={28} style={{ marginBottom: 4 }} />
          <SkeletonText width={200} height={14} />
        </View>

        {/* Progress Skeleton */}
        <View style={styles.progressContainer}>
          <SkeletonBox width="100%" height={80} borderRadius={16} />
        </View>

        {/* Tabs Skeleton */}
        <View style={styles.tabsContainer}>
          <SkeletonBox width="100%" height={44} borderRadius={12} />
        </View>

        {/* Lessons Skeleton */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.lessonCardSkeleton}>
              <View style={{ padding: 16 }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                >
                  <SkeletonText width={100} height={18} />
                  <SkeletonBox width={70} height={24} borderRadius={12} />
                </View>
                <SkeletonText width={200} height={14} style={{ marginBottom: 4 }} />
                <SkeletonText width={140} height={14} />
              </View>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <Animated.View style={[styles.headerSection, getAnimatedStyle(headerAnim)]}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>{t("student.theory.title")}</Text>
          <Text style={styles.subtitle}>{t("student.theory.subtitle")}</Text>
        </View>
        <View style={styles.avatarContainer}>
          <Avatar source={user?.profileImage} name={fullName} size="lg" isLoading={isLoading} />
        </View>
      </Animated.View>

      {/* Progress Card */}
      <Animated.View style={[styles.progressContainer, getAnimatedStyle(progressAnim)]}>
        <TheoryProgressCard completed={completedCount} total={totalCount || 14} />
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
              {t("student.theory.upcoming")}
            </Text>
          </Pressable>

          {/* Past tab */}
          <Pressable
            style={[styles.tab, { width: tabWidth }]}
            onPress={() => handleTabPress("past")}
          >
            <Clock size={18} color={activeTab === "past" ? colors.primary : colors.textSecondary} />
            <Text style={[styles.tabText, activeTab === "past" && styles.tabTextActive]}>
              {t("student.theory.past")}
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
            />
          }
        >
          {currentLessons.length === 0 ? (
            <View style={styles.emptyContainer}>
              <EmptyState
                icon={<GraduationCap size={48} color={colors.textSecondary} />}
                title={
                  activeTab === "upcoming"
                    ? t("student.theory.noUpcoming")
                    : t("student.theory.noPast")
                }
                description={
                  activeTab === "upcoming"
                    ? t("student.theory.noUpcomingDesc")
                    : t("student.theory.noPastDesc")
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
                <Pressable
                  style={styles.theoryLessonCard}
                  onPress={() => handleLessonPress(lesson.id)}
                >
                  <View style={styles.lessonCardHeader}>
                    <View style={styles.lessonDateContainer}>
                      <BookOpen size={16} color={colors.primary} />
                      <Text style={styles.lessonDateLabel}>{lesson.dateLabel}</Text>
                    </View>
                    <View
                      style={[styles.statusBadge, { backgroundColor: `${lesson.statusColor}15` }]}
                    >
                      <View style={[styles.statusDot, { backgroundColor: lesson.statusColor }]} />
                      <Text style={[styles.statusText, { color: lesson.statusColor }]}>
                        {getStatusLabel(lesson.status)}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.lessonFullDate}>{lesson.fullDate}</Text>
                  <View style={styles.lessonTimeRow}>
                    <Clock size={14} color={colors.textSecondary} />
                    <Text style={styles.lessonTimeText}>
                      {lesson.timeRange} • {lesson.duration}
                    </Text>
                  </View>
                </Pressable>
              </Animated.View>
            ))
          )}
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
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
  progressContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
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
    paddingBottom: 32,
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
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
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
  },
  lessonTimeText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
}));
