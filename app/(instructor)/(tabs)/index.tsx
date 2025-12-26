/**
 * Instructor Home Screen
 * Dashboard with day summary, weekly calendar, quick actions, and upcoming lessons
 * Uses real API data with professional skeleton loading states
 */

import { View, Text, ScrollView, RefreshControl, Pressable } from "react-native";
import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Calendar, Users, Clock, Plus, MoreHorizontal, Bell, Settings } from "lucide-react-native";
import { Animated } from "react-native";

import { useTranslation } from "@/i18n";
import { useInstructorProfile, useDebouncePress, useInstructorLessons } from "@/hooks";
import { Avatar, Skeleton, SkeletonBox, SkeletonText } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import type { InstructorAppointment } from "@/api/instructor.api";

// Lesson type colors
const LESSON_TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  HIGHWAY: { bg: "#16A085", text: "#FFFFFF" },
  PARKING: { bg: "#3498DB", text: "#FFFFFF" },
  FIRST: { bg: "#E74C3C", text: "#FFFFFF" },
  NORMAL: { bg: "#003D82", text: "#FFFFFF" },
  NIGHT: { bg: "#2C3E50", text: "#FFFFFF" },
  OVERLAND: { bg: "#8E44AD", text: "#FFFFFF" },
  EXAM: { bg: "#C0392B", text: "#FFFFFF" },
  CITY: { bg: "#003D82", text: "#FFFFFF" },
  BASIC: { bg: "#9B59B6", text: "#FFFFFF" },
  SPECIAL: { bg: "#E67E22", text: "#FFFFFF" },
};

/**
 * Skeleton loading component for the home screen
 */
function HomeScreenSkeleton() {
  const styles = useScreenStyles();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Skeleton */}
        <View style={styles.header}>
          <View>
            <SkeletonText width={140} height={22} style={{ marginBottom: 8 }} />
            <SkeletonText width={100} height={14} />
          </View>
          <Skeleton circle height={48} />
        </View>

        {/* Day Summary Card Skeleton */}
        <View style={[styles.daySummaryCard, { opacity: 0.9 }]}>
          <View style={styles.daySummaryHeader}>
            <SkeletonBox width={140} height={24} borderRadius={8} />
            <SkeletonBox width={60} height={24} borderRadius={12} />
          </View>
          <View style={styles.lessonsCountRow}>
            <SkeletonBox width={60} height={48} borderRadius={8} />
            <SkeletonText width={120} height={16} />
          </View>
          <View style={styles.statsRow}>
            <SkeletonText width={80} height={13} />
            <SkeletonText width={80} height={13} />
          </View>
        </View>

        {/* Week Calendar Skeleton */}
        <View style={styles.weekSection}>
          <View style={styles.weekHeader}>
            <SkeletonText width={120} height={18} />
            <Skeleton width={22} height={22} borderRadius={4} />
          </View>
          <View style={styles.weekDays}>
            {[1, 2, 3, 4, 5].map((i) => (
              <SkeletonBox key={i} width={56} height={70} borderRadius={16} />
            ))}
          </View>
        </View>

        {/* Quick Actions Skeleton */}
        <View style={styles.quickActions}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.quickActionCard}>
              <SkeletonBox width={60} height={60} borderRadius={16} />
              <SkeletonText width={60} height={13} style={{ marginTop: 10 }} />
            </View>
          ))}
        </View>

        {/* Upcoming Lessons Skeleton */}
        <View style={styles.upcomingSection}>
          <View style={styles.upcomingHeader}>
            <SkeletonText width={160} height={18} />
            <SkeletonText width={60} height={14} />
          </View>
          <View style={styles.lessonsList}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={styles.lessonCard}>
                <Skeleton circle height={48} />
                <View style={styles.lessonInfo}>
                  <SkeletonText width={140} height={16} style={{ marginBottom: 8 }} />
                  <SkeletonText width={100} height={13} style={{ marginBottom: 8 }} />
                  <SkeletonBox width={90} height={24} borderRadius={6} />
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Lesson Card Component with animation
 */
function LessonCard({
  lesson,
  index,
  isNow,
  onPress,
  getLessonTypeLabel,
}: {
  lesson: InstructorAppointment;
  index: number;
  isNow: boolean;
  onPress: () => void;
  getLessonTypeLabel: (type: string) => string;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 80,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 400,
        delay: index * 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, translateY, index]);

  const studentName = lesson.student
    ? `${lesson.student.first_name} ${lesson.student.last_name}`
    : t("instructor.home.unknownStudent");

  const startTime = new Date(lesson.start).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endTime = new Date(lesson.end).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const typeLabel = getLessonTypeLabel(lesson.type);
  const typeColor = LESSON_TYPE_COLORS[lesson.type.toUpperCase()] || {
    bg: colors.primary,
    text: "#FFFFFF",
  };

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY }] }}>
      <Pressable style={[styles.lessonCard, isNow && styles.lessonCardActive]} onPress={onPress}>
        <Avatar source={lesson.student?.image?.url} name={studentName} size="lg" />

        <View style={styles.lessonInfo}>
          <Text style={styles.lessonStudentName}>{studentName}</Text>
          <View style={styles.lessonTimeRow}>
            <Clock size={14} color={colors.textSecondary} />
            <Text style={styles.lessonTime}>
              {startTime} - {endTime}
            </Text>
          </View>
          <View style={[styles.lessonTypeBadge, { backgroundColor: typeColor.bg }]}>
            <Text style={[styles.lessonTypeText, { color: typeColor.text }]}>{typeLabel}</Text>
          </View>
        </View>

        {isNow ? (
          <Text style={styles.nowIndicator}>{t("instructor.home.now")}</Text>
        ) : (
          <Pressable style={styles.moreButton}>
            <MoreHorizontal size={20} color={colors.textSecondary} />
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function InstructorHomeScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { profile, fullName, isLoading: isProfileLoading } = useInstructorProfile();
  const { debounce } = useDebouncePress();

  // Memoize date range for lessons (next 30 days to ensure we get upcoming lessons)
  const dateRange = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setDate(end.getDate() + 30);
    end.setHours(23, 59, 59, 999);
    return {
      start: start.toISOString(),
      end: end.toISOString(),
    };
  }, []);

  const {
    todayLessons,
    upcomingLessons,
    completedTodayCount,
    remainingTodayCount,
    refetch,
    getLessonTypeLabel,
    isLessonNow,
    lessonDates,
    isFetching: isLessonsFetching,
  } = useInstructorLessons({
    start: dateRange.start,
    end: dateRange.end,
  });

  const [refreshing, setRefreshing] = useState(false);
  const [showRefreshSkeleton, setShowRefreshSkeleton] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setShowRefreshSkeleton(true);
    await refetch();
    setRefreshing(false);
    // Keep skeleton visible slightly longer for smooth UX
    setTimeout(() => setShowRefreshSkeleton(false), 300);
  }, [refetch]);

  // Generate week days (7 days starting from Monday)
  const weekDays = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

    const dayNames = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      const hasLessons = lessonDates.has(dateKey);
      const isToday = date.toDateString() === today.toDateString();

      return {
        dayShort: dayNames[i],
        dayNumber: date.getDate(),
        hasLessons,
        isToday,
        date,
      };
    });
  }, [lessonDates]);

  // Find today's index for scrolling
  const todayIndex = useMemo(() => weekDays.findIndex((d) => d.isToday), [weekDays]);

  // Scroll to today function
  const scrollToToday = useCallback(() => {
    const index = weekDays.findIndex((d) => d.isToday);
    if (index !== -1) {
      setSelectedDayIndex(index);
    }
  }, [weekDays]);

  // Set initial selected day to today
  useEffect(() => {
    const todayIndex = weekDays.findIndex((d) => d.isToday);
    if (todayIndex !== -1) {
      setSelectedDayIndex(todayIndex);
    }
  }, [weekDays]);

  // Get formatted date
  const formattedDate = useMemo(() => {
    const today = new Date();
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "short",
    };
    return today.toLocaleDateString("de-DE", options);
  }, []);

  // Stats
  const stats = {
    totalLessons: todayLessons.length,
    completed: completedTodayCount,
    remaining: remainingTodayCount,
  };

  // Combine today and upcoming for display (limit to 5)
  const displayLessons = useMemo(() => {
    const allLessons = [...todayLessons, ...upcomingLessons];
    return allLessons.slice(0, 5);
  }, [todayLessons, upcomingLessons]);

  // Determine if we should show loading state
  const isLoadingContent = isProfileLoading || (showRefreshSkeleton && isLessonsFetching);

  // Show skeleton only while profile is loading initially
  if (isProfileLoading) {
    return <HomeScreenSkeleton />;
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appTitle}>BA Fahrschule</Text>
            <Text style={styles.greeting}>{t("instructor.home.welcomeBack")}</Text>
          </View>
          <Pressable onPress={debounce(() => router.push("/(instructor)/profile"))}>
            <View style={styles.avatarContainer}>
              <Avatar source={profile?.image?.url} name={fullName} size="lg" />
              <View style={styles.onlineIndicator} />
            </View>
          </Pressable>
        </View>

        {/* Day Summary Card */}
        <View style={styles.daySummaryCard}>
          <View style={styles.daySummaryHeader}>
            <View style={styles.dateRow}>
              <Calendar size={16} color="#FFFFFF" />
              <Text style={styles.dateText}>{formattedDate}</Text>
            </View>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>{t("instructor.home.active")}</Text>
            </View>
          </View>

          {isLoadingContent ? (
            <>
              <View style={styles.lessonsCountRow}>
                <SkeletonBox width={60} height={48} borderRadius={8} />
                <SkeletonText width={120} height={16} />
              </View>
              <View style={styles.statsRow}>
                <SkeletonText width={80} height={13} />
                <SkeletonText width={80} height={13} />
              </View>
            </>
          ) : (
            <>
              <View style={styles.lessonsCountRow}>
                <Text style={styles.lessonsCount}>{stats.totalLessons}</Text>
                <Text style={styles.lessonsLabel}>{t("instructor.home.lessonsPlanned")}</Text>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <View style={[styles.statDot, { backgroundColor: "#2ECC71" }]} />
                  <Text style={styles.statText}>
                    {stats.completed} {t("instructor.home.completed")}
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <View style={[styles.statDot, { backgroundColor: "#F1C40F" }]} />
                  <Text style={styles.statText}>
                    {stats.remaining} {t("instructor.home.remaining")}
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>

        {/* Week Calendar */}
        <View style={styles.weekSection}>
          <View style={styles.weekHeader}>
            <Text style={styles.weekTitle}>{t("instructor.home.thisWeek")}</Text>
            <View style={styles.weekHeaderActions}>
              {selectedDayIndex !== todayIndex && (
                <Pressable style={styles.todayButton} onPress={scrollToToday}>
                  <Text style={styles.todayButtonText}>{t("instructor.home.today")}</Text>
                </Pressable>
              )}
              <Pressable onPress={debounce(() => router.push("/(instructor)/(tabs)/schedule"))}>
                <Calendar size={22} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.weekDaysScroll}
          >
            {weekDays.map((day, index) => (
              <Pressable
                key={index}
                style={[styles.dayItem, selectedDayIndex === index && styles.dayItemSelected]}
                onPress={() => setSelectedDayIndex(index)}
              >
                <Text
                  style={[styles.dayShort, selectedDayIndex === index && styles.dayTextSelected]}
                >
                  {day.dayShort}
                </Text>
                <Text
                  style={[styles.dayNumber, selectedDayIndex === index && styles.dayTextSelected]}
                >
                  {day.dayNumber}
                </Text>
                {day.hasLessons && (
                  <View
                    style={[
                      styles.lessonDot,
                      selectedDayIndex === index && styles.lessonDotSelected,
                    ]}
                  />
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Quick Actions - Row 1 */}
        <View style={styles.quickActions}>
          <Pressable
            style={styles.quickActionCard}
            onPress={debounce(() => router.push("/(instructor)/lessons/new"))}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.primary }]}>
              <Plus size={28} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabel}>{t("instructor.home.newLesson")}</Text>
          </Pressable>

          <Pressable
            style={styles.quickActionCard}
            onPress={debounce(() => router.push("/(instructor)/(tabs)/students"))}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.primaryNavy }]}>
              <Users size={28} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabel}>{t("instructor.home.students")}</Text>
          </Pressable>

          <Pressable
            style={styles.quickActionCard}
            onPress={debounce(() => router.push("/(instructor)/availability"))}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.warning }]}>
              <Clock size={28} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabel}>{t("instructor.home.availability")}</Text>
          </Pressable>
        </View>

        {/* Quick Actions - Row 2 */}
        <View style={styles.quickActionsSecondary}>
          <Pressable
            style={styles.quickActionCardSmall}
            onPress={debounce(() => router.push("/(instructor)/requests"))}
          >
            <View style={[styles.quickActionIconSmall, { backgroundColor: colors.error }]}>
              <Bell size={22} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabelSmall}>{t("instructor.home.requests")}</Text>
          </Pressable>

          <Pressable
            style={styles.quickActionCardSmall}
            onPress={debounce(() => router.push("/(instructor)/settings/booking"))}
          >
            <View style={[styles.quickActionIconSmall, { backgroundColor: colors.success }]}>
              <Settings size={22} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabelSmall}>{t("instructor.home.bookingSettings")}</Text>
          </Pressable>
        </View>

        {/* Upcoming Lessons */}
        <View style={styles.upcomingSection}>
          <View style={styles.upcomingHeader}>
            <Text style={styles.upcomingTitle}>{t("instructor.home.upcomingLessons")}</Text>
            <Pressable onPress={debounce(() => router.push("/(instructor)/(tabs)/schedule"))}>
              <Text style={styles.viewAllText}>{t("instructor.home.viewAll")}</Text>
            </Pressable>
          </View>

          <View style={styles.lessonsList}>
            {isLoadingContent ? (
              // Skeleton loading for lessons during refresh
              [1, 2, 3].map((i) => (
                <View key={i} style={styles.lessonCard}>
                  <Skeleton circle height={48} />
                  <View style={styles.lessonInfo}>
                    <SkeletonText width={140} height={16} style={{ marginBottom: 8 }} />
                    <SkeletonText width={100} height={13} style={{ marginBottom: 8 }} />
                    <SkeletonBox width={90} height={24} borderRadius={6} />
                  </View>
                </View>
              ))
            ) : displayLessons.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>{t("instructor.home.noUpcomingLessons")}</Text>
              </View>
            ) : (
              displayLessons.map((lesson, index) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  index={index}
                  isNow={isLessonNow(lesson)}
                  onPress={() => router.push(`/(instructor)/lessons/${lesson.id}`)}
                  getLessonTypeLabel={getLessonTypeLabel}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  greeting: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  avatarContainer: {
    position: "relative",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#2ECC71",
    borderWidth: 2,
    borderColor: colors.background,
  },

  // Day Summary Card
  daySummaryCard: {
    backgroundColor: colors.primaryNavy,
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
  },
  daySummaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.9)",
    fontWeight: "500",
  },
  activeBadge: {
    backgroundColor: "#2ECC71",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  lessonsCountRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    marginBottom: 16,
  },
  lessonsCount: {
    fontSize: 48,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  lessonsLabel: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.9)",
    fontWeight: "500",
  },
  statsRow: {
    flexDirection: "row",
    gap: 24,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statText: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.85)",
  },

  // Week Calendar
  weekSection: {
    marginBottom: 24,
    marginTop: 20,
  },
  weekHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  weekTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  weekHeaderActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  todayButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.primary + "15",
  },
  todayButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },
  weekDays: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  weekDaysScroll: {
    gap: 10,
    paddingRight: 16,
  },
  dayItem: {
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    minWidth: 56,
  },
  dayItemSelected: {
    backgroundColor: colors.primaryNavy,
  },
  dayShort: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  dayNumber: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  dayTextSelected: {
    color: "#FFFFFF",
  },
  lessonDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  lessonDotSelected: {
    backgroundColor: "#FFFFFF",
  },

  // Quick Actions
  quickActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 32,
    gap: 12,
  },
  quickActionCard: {
    flex: 1,
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  quickActionIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  quickActionLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.text,
    textAlign: "center",
  },

  // Quick Actions Secondary Row
  quickActionsSecondary: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 24,
    gap: 16,
  },
  quickActionCardSmall: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  quickActionIconSmall: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabelSmall: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.text,
    flex: 1,
  },

  // Upcoming Lessons
  upcomingSection: {
    marginBottom: 16,
  },
  upcomingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  upcomingTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  viewAllText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "500",
  },
  lessonsList: {
    gap: 12,
  },
  lessonCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  lessonCardActive: {
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  lessonInfo: {
    flex: 1,
    marginLeft: 12,
  },
  lessonStudentName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  lessonTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 8,
  },
  lessonTime: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  lessonTypeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  lessonTypeText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#FFFFFF",
  },
  nowIndicator: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.success,
  },
  moreButton: {
    padding: 4,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
}));
