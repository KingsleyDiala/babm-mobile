/**
 * Instructor Home Screen
 * Dashboard with day summary, weekly calendar, quick actions, and upcoming lessons
 * Uses real API data with professional skeleton loading states
 */

import { View, Text, ScrollView, RefreshControl, Pressable, Easing } from "react-native";
import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Calendar,
  Users,
  Clock,
  Plus,
  MoreHorizontal,
  Bell,
  Settings,
  TrendingUp,
  TrendingDown,
  MessageSquare,
} from "lucide-react-native";
import { Animated } from "react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import {
  useInstructorProfile,
  useDebouncePress,
  useInstructorLessons,
  useInstructorDashboard,
} from "@/hooks";
import { Avatar, Skeleton, SkeletonBox, SkeletonText } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import type { InstructorAppointment } from "@/api/instructor.api";
import { parseISO, startOfDay, endOfDay, format } from "date-fns";
import { de } from "date-fns/locale";

// Animation configuration
const ANIMATION_CONFIG = {
  duration: 300,
  easing: Easing.out(Easing.cubic),
  useNativeDriver: true,
};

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
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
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
    </View>
  );
}

/**
 * Animated Today Button with enter/exit transitions
 */
function AnimatedTodayButton({
  visible,
  onPress,
  label,
}: {
  visible: boolean;
  onPress: () => void;
  label: string;
}) {
  const styles = useScreenStyles();
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.8)).current;
  const translateX = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (visible) {
      // Animate in
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 8,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
      ]).start();
    } else {
      // Animate out
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
          easing: Easing.in(Easing.cubic),
        }),
        Animated.timing(scale, {
          toValue: 0.8,
          duration: 200,
          useNativeDriver: true,
          easing: Easing.in(Easing.cubic),
        }),
        Animated.timing(translateX, {
          toValue: 20,
          duration: 200,
          useNativeDriver: true,
          easing: Easing.in(Easing.cubic),
        }),
      ]).start();
    }
  }, [visible, opacity, scale, translateX]);

  // Always render but with opacity 0 when not visible (for smooth transitions)
  return (
    <Animated.View
      style={{
        opacity,
        transform: [{ scale }, { translateX }],
      }}
      pointerEvents={visible ? "auto" : "none"}
    >
      <Pressable style={styles.todayButton} onPress={onPress}>
        <Text style={styles.todayButtonText}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Empty State Component with fade-in animation
 */
function AnimatedEmptyState({
  isToday,
  t,
  colors,
}: {
  isToday: boolean;
  t: (key: string) => string;
  colors: ReturnType<typeof useStyles>["colors"];
}) {
  const styles = useScreenStyles();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  return (
    <Animated.View
      style={[
        styles.emptyState,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <Calendar size={48} color={colors.textTertiary} style={{ marginBottom: 12 }} />
      <Text style={styles.emptyStateTitle}>{t("instructor.home.noLessonsScheduled")}</Text>
      <Text style={styles.emptyStateText}>
        {isToday ? t("instructor.home.noLessonsTodayDesc") : t("instructor.home.noLessonsDateDesc")}
      </Text>
    </Animated.View>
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
  const insets = useSafeAreaInsets();
  const { profile, fullName, isLoading: isProfileLoading } = useInstructorProfile();
  const { debounce } = useDebouncePress();

  // Dashboard stats
  const { stats: dashboardStats, refetch: refetchDashboard } = useInstructorDashboard();

  // Entry animation values
  const headerEntryAnim = useRef(new Animated.Value(0)).current;
  const summaryEntryAnim = useRef(new Animated.Value(0)).current;
  const weekEntryAnim = useRef(new Animated.Value(0)).current;
  const dashboardStatsEntryAnim = useRef(new Animated.Value(0)).current;
  const quickActionsEntryAnim = useRef(new Animated.Value(0)).current;
  const quickActionsSecondaryEntryAnim = useRef(new Animated.Value(0)).current;
  const upcomingEntryAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations with bottom-to-top slide
  useEffect(() => {
    const animations = [
      headerEntryAnim,
      summaryEntryAnim,
      weekEntryAnim,
      dashboardStatsEntryAnim,
      quickActionsEntryAnim,
      quickActionsSecondaryEntryAnim,
      upcomingEntryAnim,
    ];

    const createSlideIn = (anim: Animated.Value, delay: number) => {
      return Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        delay,
        useNativeDriver: true,
      });
    };

    Animated.parallel(animations.map((anim, index) => createSlideIn(anim, index * 60))).start();
  }, [
    headerEntryAnim,
    summaryEntryAnim,
    weekEntryAnim,
    dashboardStatsEntryAnim,
    quickActionsEntryAnim,
    quickActionsSecondaryEntryAnim,
    upcomingEntryAnim,
  ]);

  // Helper to create animated style with translateY for entry animation
  const getEntryAnimatedStyle = (anim: Animated.Value) => ({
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
    lessons,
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

  // Animation values for content transitions
  const statsOpacity = useRef(new Animated.Value(1)).current;
  const statsTranslateY = useRef(new Animated.Value(0)).current;
  const lessonsOpacity = useRef(new Animated.Value(1)).current;
  const lessonsTranslateY = useRef(new Animated.Value(0)).current;

  // Haptic feedback helper
  const triggerHaptic = useCallback((type: "light" | "medium" | "selection" = "light") => {
    if (type === "selection") {
      Haptics.selectionAsync();
    } else {
      Haptics.impactAsync(
        type === "light" ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium
      );
    }
  }, []);

  // Handle day selection with animation and haptics
  const handleDaySelect = useCallback(
    (index: number) => {
      if (index === selectedDayIndex) return;

      triggerHaptic("selection");

      // Animate out
      Animated.parallel([
        Animated.timing(statsOpacity, {
          ...ANIMATION_CONFIG,
          toValue: 0,
          duration: 150,
        }),
        Animated.timing(statsTranslateY, {
          ...ANIMATION_CONFIG,
          toValue: -10,
          duration: 150,
        }),
        Animated.timing(lessonsOpacity, {
          ...ANIMATION_CONFIG,
          toValue: 0,
          duration: 150,
        }),
        Animated.timing(lessonsTranslateY, {
          ...ANIMATION_CONFIG,
          toValue: 20,
          duration: 150,
        }),
      ]).start(() => {
        setSelectedDayIndex(index);

        // Reset positions for animate in
        statsTranslateY.setValue(10);
        lessonsTranslateY.setValue(-20);

        // Animate in
        Animated.parallel([
          Animated.timing(statsOpacity, {
            ...ANIMATION_CONFIG,
            toValue: 1,
            duration: 250,
          }),
          Animated.timing(statsTranslateY, {
            ...ANIMATION_CONFIG,
            toValue: 0,
            duration: 250,
          }),
          Animated.timing(lessonsOpacity, {
            ...ANIMATION_CONFIG,
            toValue: 1,
            duration: 250,
          }),
          Animated.timing(lessonsTranslateY, {
            ...ANIMATION_CONFIG,
            toValue: 0,
            duration: 250,
          }),
        ]).start();
      });
    },
    [
      selectedDayIndex,
      triggerHaptic,
      statsOpacity,
      statsTranslateY,
      lessonsOpacity,
      lessonsTranslateY,
    ]
  );

  // Navigation with haptics
  const navigateWithHaptic = useCallback(
    (route: string) => {
      triggerHaptic("light");
      router.push(route as never);
    },
    [triggerHaptic]
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setShowRefreshSkeleton(true);
    await Promise.all([refetch(), refetchDashboard()]);
    setRefreshing(false);
    // Keep skeleton visible slightly longer for smooth UX
    setTimeout(() => setShowRefreshSkeleton(false), 300);
  }, [refetch, refetchDashboard]);

  // Generate week days (7 days starting from Monday) with lesson counts
  const weekDays = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

    const dayNames = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
    const monthNames = [
      "Jan",
      "Feb",
      "Mär",
      "Apr",
      "Mai",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Okt",
      "Nov",
      "Dez",
    ];

    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      const hasLessons = lessonDates.has(dateKey);
      const isToday = date.toDateString() === today.toDateString();

      // Count lessons for this day
      const dayStart = startOfDay(date);
      const dayEnd = endOfDay(date);
      const lessonsForDay = lessons.filter((lesson) => {
        const lessonDate = parseISO(lesson.start);
        return lessonDate >= dayStart && lessonDate <= dayEnd;
      });

      return {
        dayShort: dayNames[i],
        dayNumber: date.getDate(),
        monthShort: monthNames[date.getMonth()],
        hasLessons,
        lessonCount: lessonsForDay.length,
        isToday,
        date,
      };
    });
  }, [lessonDates, lessons]);

  // Find today's index for scrolling
  const todayIndex = useMemo(() => weekDays.findIndex((d) => d.isToday), [weekDays]);

  // Scroll to today function with haptics
  const scrollToToday = useCallback(() => {
    const index = weekDays.findIndex((d) => d.isToday);
    if (index !== -1 && index !== selectedDayIndex) {
      handleDaySelect(index);
    }
  }, [weekDays, selectedDayIndex, handleDaySelect]);

  // Set initial selected day to today
  useEffect(() => {
    const todayIndex = weekDays.findIndex((d) => d.isToday);
    if (todayIndex !== -1) {
      setSelectedDayIndex(todayIndex);
    }
  }, [weekDays]);

  // Get the selected day's date object
  const selectedDay = weekDays[selectedDayIndex];
  const selectedDate = useMemo(() => selectedDay?.date || new Date(), [selectedDay?.date]);
  const isSelectedDayToday = selectedDay?.isToday || false;

  // Get formatted date for the selected day
  const formattedDate = useMemo(() => {
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "short",
    };
    return selectedDate.toLocaleDateString("de-DE", options);
  }, [selectedDate]);

  // Filter lessons for the selected day
  const selectedDayLessons = useMemo(() => {
    const dayStart = startOfDay(selectedDate);
    const dayEnd = endOfDay(selectedDate);

    return lessons
      .filter((lesson) => {
        const lessonDate = parseISO(lesson.start);
        return lessonDate >= dayStart && lessonDate <= dayEnd;
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }, [lessons, selectedDate]);

  // Stats for the selected day
  const stats = useMemo(() => {
    const completed = selectedDayLessons.filter((l) => l.status === "COMPLETED").length;
    const remaining = selectedDayLessons.filter(
      (l) => l.status !== "COMPLETED" && l.status !== "CANCELLED"
    ).length;

    return {
      totalLessons: selectedDayLessons.length,
      completed,
      remaining,
    };
  }, [selectedDayLessons]);

  // Display lessons for the selected day
  const displayLessons = selectedDayLessons;

  // Determine if we should show loading state
  const isLoadingContent = isProfileLoading || (showRefreshSkeleton && isLessonsFetching);

  // Show skeleton only while profile is loading initially
  if (isProfileLoading) {
    return <HomeScreenSkeleton />;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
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
        {/* Header */}
        <Animated.View style={[styles.header, getEntryAnimatedStyle(headerEntryAnim)]}>
          <View>
            <Text style={styles.appTitle}>BA Fahrschule</Text>
            <Text style={styles.greeting}>{t("instructor.home.welcomeBack")}</Text>
          </View>
          <Pressable onPress={debounce(() => navigateWithHaptic("/(instructor)/profile"))}>
            <View style={styles.avatarContainer}>
              <Avatar source={profile?.image?.url} name={fullName} size="lg" />
              <View style={styles.onlineIndicator} />
            </View>
          </Pressable>
        </Animated.View>

        {/* Day Summary Card */}
        <Animated.View style={[styles.daySummaryCard, getEntryAnimatedStyle(summaryEntryAnim)]}>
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
            <Animated.View
              style={{
                opacity: statsOpacity,
                transform: [{ translateY: statsTranslateY }],
              }}
            >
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
            </Animated.View>
          )}
        </Animated.View>

        {/* Week Calendar */}
        <Animated.View style={[styles.weekSection, getEntryAnimatedStyle(weekEntryAnim)]}>
          <View style={styles.weekHeader}>
            <Text style={styles.weekTitle}>{t("instructor.home.thisWeek")}</Text>
            <View style={styles.weekHeaderActions}>
              <AnimatedTodayButton
                visible={selectedDayIndex !== todayIndex}
                onPress={() => {
                  triggerHaptic("light");
                  scrollToToday();
                }}
                label={t("instructor.home.today")}
              />
              <Pressable
                onPress={debounce(() => navigateWithHaptic("/(instructor)/(tabs)/schedule"))}
              >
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
                onPress={() => handleDaySelect(index)}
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
                <Text
                  style={[styles.dayMonth, selectedDayIndex === index && styles.dayTextSelected]}
                >
                  {day.monthShort}
                </Text>
                {day.hasLessons && (
                  <View style={styles.lessonIndicator}>
                    {day.lessonCount > 1 ? (
                      <View
                        style={[
                          styles.lessonCountBadge,
                          selectedDayIndex === index && styles.lessonCountBadgeSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.lessonCountText,
                            selectedDayIndex === index && styles.lessonCountTextSelected,
                          ]}
                        >
                          {day.lessonCount}
                        </Text>
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.lessonDot,
                          selectedDayIndex === index && styles.lessonDotSelected,
                        ]}
                      />
                    )}
                  </View>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

        {/* Dashboard Stats */}
        <Animated.View
          style={[styles.dashboardStats, getEntryAnimatedStyle(dashboardStatsEntryAnim)]}
        >
          {/* Pending Requests */}
          <Pressable
            style={styles.statCard}
            onPress={debounce(() => navigateWithHaptic("/(instructor)/requests-offers"))}
          >
            <View style={[styles.statCardIcon, { backgroundColor: colors.error + "15" }]}>
              <MessageSquare size={20} color={colors.error} />
            </View>
            <View style={styles.statCardContent}>
              <Text style={styles.statCardValue}>{dashboardStats.pendingRequestsCount}</Text>
              <Text style={styles.statCardLabel}>{t("instructor.home.pendingRequests")}</Text>
            </View>
            {dashboardStats.pendingRequestsCount > 0 && (
              <View style={[styles.statCardBadge, { backgroundColor: colors.error }]}>
                <Text style={styles.statCardBadgeText}>!</Text>
              </View>
            )}
          </Pressable>

          {/* Active Students */}
          <Pressable
            style={styles.statCard}
            onPress={debounce(() => navigateWithHaptic("/(instructor)/(tabs)/students"))}
          >
            <View style={[styles.statCardIcon, { backgroundColor: colors.primary + "15" }]}>
              <Users size={20} color={colors.primary} />
            </View>
            <View style={styles.statCardContent}>
              <Text style={styles.statCardValue}>{dashboardStats.activeStudentsCount}</Text>
              <Text style={styles.statCardLabel}>{t("instructor.home.activeStudents")}</Text>
            </View>
          </Pressable>

          {/* Weekly Hours */}
          <Pressable
            style={styles.statCard}
            onPress={debounce(() => navigateWithHaptic("/(instructor)/(tabs)/schedule"))}
          >
            <View style={[styles.statCardIcon, { backgroundColor: colors.warning + "15" }]}>
              <Clock size={20} color={colors.warning} />
            </View>
            <View style={styles.statCardContent}>
              <Text style={styles.statCardValue}>{dashboardStats.weeklyHours}h</Text>
              <Text style={styles.statCardLabel}>{t("instructor.home.weeklyHours")}</Text>
            </View>
            {dashboardStats.weeklyHoursTrend !== 0 && (
              <View
                style={[
                  styles.trendBadge,
                  {
                    backgroundColor:
                      dashboardStats.weeklyHoursTrend > 0
                        ? colors.success + "15"
                        : colors.error + "15",
                  },
                ]}
              >
                {dashboardStats.weeklyHoursTrend > 0 ? (
                  <TrendingUp size={12} color={colors.success} />
                ) : (
                  <TrendingDown size={12} color={colors.error} />
                )}
                <Text
                  style={[
                    styles.trendText,
                    { color: dashboardStats.weeklyHoursTrend > 0 ? colors.success : colors.error },
                  ]}
                >
                  {Math.abs(dashboardStats.weeklyHoursTrend)}h
                </Text>
              </View>
            )}
          </Pressable>

          {/* Unread Notifications */}
          <Pressable
            style={styles.statCard}
            onPress={debounce(() => navigateWithHaptic("/(instructor)/notifications"))}
          >
            <View style={[styles.statCardIcon, { backgroundColor: colors.primaryNavy + "15" }]}>
              <Bell size={20} color={colors.primaryNavy} />
            </View>
            <View style={styles.statCardContent}>
              <Text style={styles.statCardValue}>{dashboardStats.unreadNotificationsCount}</Text>
              <Text style={styles.statCardLabel}>{t("instructor.home.unreadNotifications")}</Text>
            </View>
            {dashboardStats.unreadNotificationsCount > 0 && (
              <View style={[styles.statCardBadge, { backgroundColor: colors.primaryNavy }]}>
                <Text style={styles.statCardBadgeText}>
                  {dashboardStats.unreadNotificationsCount > 9
                    ? "9+"
                    : dashboardStats.unreadNotificationsCount}
                </Text>
              </View>
            )}
          </Pressable>
        </Animated.View>

        {/* Quick Actions - Row 1 */}
        <Animated.View style={[styles.quickActions, getEntryAnimatedStyle(quickActionsEntryAnim)]}>
          <Pressable
            style={styles.quickActionCard}
            onPress={debounce(() => navigateWithHaptic("/(instructor)/lessons/new"))}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.primary }]}>
              <Plus size={28} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabel}>{t("instructor.home.newLesson")}</Text>
          </Pressable>

          <Pressable
            style={styles.quickActionCard}
            onPress={debounce(() => navigateWithHaptic("/(instructor)/(tabs)/students"))}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.primaryNavy }]}>
              <Users size={28} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabel}>{t("instructor.home.students")}</Text>
          </Pressable>

          <Pressable
            style={styles.quickActionCard}
            onPress={debounce(() => navigateWithHaptic("/(instructor)/availability"))}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.warning }]}>
              <Clock size={28} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabel}>{t("instructor.home.availability")}</Text>
          </Pressable>
        </Animated.View>

        {/* Quick Actions - Row 2 */}
        <Animated.View
          style={[
            styles.quickActionsSecondary,
            getEntryAnimatedStyle(quickActionsSecondaryEntryAnim),
          ]}
        >
          <Pressable
            style={styles.quickActionCardSmall}
            onPress={debounce(() => navigateWithHaptic("/(instructor)/requests-offers"))}
          >
            <View style={[styles.quickActionIconSmall, { backgroundColor: colors.error }]}>
              <Bell size={22} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabelSmall}>{t("instructor.home.requests")}</Text>
          </Pressable>

          <Pressable
            style={styles.quickActionCardSmall}
            onPress={debounce(() => navigateWithHaptic("/(instructor)/settings/booking"))}
          >
            <View style={[styles.quickActionIconSmall, { backgroundColor: colors.success }]}>
              <Settings size={22} color="#FFFFFF" />
            </View>
            <Text style={styles.quickActionLabelSmall}>{t("instructor.home.bookingSettings")}</Text>
          </Pressable>
        </Animated.View>

        {/* Lessons for Selected Day */}
        <Animated.View style={[styles.upcomingSection, getEntryAnimatedStyle(upcomingEntryAnim)]}>
          <View style={styles.upcomingHeader}>
            <Text style={styles.upcomingTitle}>
              {isSelectedDayToday
                ? t("instructor.home.todaysLessons")
                : t("instructor.home.lessonsFor", {
                    date: format(selectedDate, "d. MMM", { locale: de }),
                  })}
            </Text>
            <Pressable
              onPress={debounce(() => navigateWithHaptic("/(instructor)/(tabs)/schedule"))}
            >
              <Text style={styles.viewAllText}>{t("instructor.home.viewAll")}</Text>
            </Pressable>
          </View>

          <Animated.View
            style={[
              styles.lessonsList,
              {
                opacity: lessonsOpacity,
                transform: [{ translateY: lessonsTranslateY }],
              },
            ]}
          >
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
              <AnimatedEmptyState isToday={isSelectedDayToday} t={t} colors={colors} />
            ) : (
              displayLessons.map((lesson, index) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  index={index}
                  isNow={isLessonNow(lesson)}
                  onPress={() => {
                    triggerHaptic("light");
                    router.push(`/(instructor)/lessons/${lesson.id}`);
                  }}
                  getLessonTypeLabel={getLessonTypeLabel}
                />
              ))
            )}
          </Animated.View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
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
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: 2,
  },
  dayNumber: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  dayMonth: {
    fontSize: 10,
    color: colors.textTertiary,
    marginBottom: 4,
  },
  dayTextSelected: {
    color: "#FFFFFF",
  },
  lessonIndicator: {
    marginTop: 2,
    height: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  lessonCountBadge: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  lessonCountBadgeSelected: {
    backgroundColor: "#FFFFFF",
  },
  lessonCountText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  lessonCountTextSelected: {
    color: colors.primaryNavy,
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
  // Dashboard Stats
  dashboardStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 20,
    gap: 10,
  },
  statCard: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  statCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statCardContent: {
    flex: 1,
    marginLeft: 10,
  },
  statCardValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  statCardLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  statCardBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  statCardBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 2,
  },
  trendText: {
    fontSize: 10,
    fontWeight: "600",
  },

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
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: colors.surface,
    borderRadius: 16,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
  },
}));
