/**
 * Student Theory Screen
 * Shows upcoming and past theory lessons with tab navigation
 * Supports filtering by class when student has multiple classes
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  BookOpen,
  Calendar,
  Clock,
  GraduationCap,
  Filter,
  PenLine,
  ScanLine,
} from "lucide-react-native";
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
import { TheoryProgressCard } from "@/components/student";
import { useAuth } from "@/hooks/useAuth";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { useStudentTheoryLessons } from "@/hooks/useStudentTheoryLessons";
import { useStudentClasses } from "@/hooks/useStudentClasses";
import type { StudentTheoryLesson } from "@/types/booking";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type TabType = "upcoming" | "past";

type LessonCardStatus = "scheduled" | "attended" | "missed" | "cancelled" | "pending";

interface TheoryLessonCardData {
  id: string;
  dateLabel: string;
  fullDate: string;
  timeRange: string;
  duration: string;
  status: LessonCardStatus;
  statusColor: string;
  isSigned: boolean;
}

export default function StudentTheoryScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();
  const { profile } = useStudentProfile();
  const profileImageUrl = profile?.image?.url || user?.profileImage;
  const locale = getCurrentLocale();
  const insets = useSafeAreaInsets();
  const dateLocale = locale === "de" ? de : enUS;

  const [activeTab, setActiveTab] = useState<TabType>("upcoming");
  const [selectedClassId, setSelectedClassId] = useState<string | undefined>(undefined);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch student's classes for the filter (includes TrainingProgress)
  const { classes, isLoading: classesLoading } = useStudentClasses();

  // Show class filter only if student has multiple classes
  const showClassFilter = classes.length > 1;

  // Fetch theory lessons with optional class filter
  const {
    upcomingLessons: apiUpcomingLessons,
    pastLessons: apiPastLessons,
    completedCount,
    isLoading: lessonsLoading,
    refetch,
    formatLessonDate,
    formatLessonTime,
  } = useStudentTheoryLessons({ classId: selectedClassId });

  const isLoading = classesLoading || lessonsLoading;

  // Calculate required theory hours based on selected class filter
  const { requiredTheoryHours, completedTheoryHours } = useMemo(() => {
    if (!classes.length) {
      return { requiredTheoryHours: 14, completedTheoryHours: completedCount };
    }

    if (selectedClassId) {
      // Single class selected - use that class's progress
      const selectedClass = classes.find((cls) => cls.id === selectedClassId);
      const progress = selectedClass?.progress;
      return {
        requiredTheoryHours: progress?.theory_hours_required ?? 14,
        completedTheoryHours: progress?.theory_hours_completed ?? completedCount,
      };
    } else {
      // All classes - combine progress from all classes
      const totalRequired = classes.reduce(
        (acc, cls) => acc + (cls.progress?.theory_hours_required ?? 0),
        0
      );
      const totalCompleted = classes.reduce(
        (acc, cls) => acc + (cls.progress?.theory_hours_completed ?? 0),
        0
      );
      return {
        requiredTheoryHours: totalRequired || 14,
        completedTheoryHours: totalCompleted || completedCount,
      };
    }
  }, [classes, selectedClassId, completedCount]);

  // Handle class filter selection
  const handleClassSelect = useCallback((classId: string | undefined) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedClassId(classId);
  }, []);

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
    router.push(`/(student)/theory-lesson/${lessonId}` as never);
  };

  // Navigate to profile screen
  const handleAvatarPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(student)/profile/personal-info" as never);
  }, []);

  // Navigate to QR scanner for attendance
  const handleScanPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(student)/scan-attendance" as never);
  }, []);

  // Map attendance status to card status
  const mapStatus = useCallback(
    (attendanceStatus: string, lessonStatus: string, isPast: boolean): LessonCardStatus => {
      // Check lesson status first
      if (lessonStatus.toUpperCase() === "CANCELLED") return "cancelled";

      // For past lessons, check attendance status
      if (isPast) {
        switch (attendanceStatus.toUpperCase()) {
          case "PRESENT":
            return "attended";
          case "ABSENT":
            return "missed";
          case "EXCUSED":
            return "attended";
          case "PENDING":
          default:
            return "pending";
        }
      }

      return "scheduled";
    },
    []
  );

  // Get status color
  const getStatusColor = useCallback(
    (status: LessonCardStatus): string => {
      switch (status) {
        case "attended":
          return colors.success;
        case "missed":
        case "cancelled":
          return colors.error;
        case "pending":
          return colors.warning ?? "#FF9500";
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

  // Calculate duration in minutes from start/end
  const calculateDuration = useCallback((lesson: StudentTheoryLesson): number => {
    const start = parseISO(lesson.start);
    const end = parseISO(lesson.end);
    return Math.round((end.getTime() - start.getTime()) / (1000 * 60));
  }, []);

  // Transform API lessons to card format
  const transformLesson = useCallback(
    (lesson: StudentTheoryLesson): TheoryLessonCardData => {
      const status = mapStatus(lesson.attendance_status, lesson.status, lesson.is_past);
      const durationMinutes = calculateDuration(lesson);
      return {
        id: lesson.id,
        dateLabel: formatLessonDate(lesson),
        fullDate: format(parseISO(lesson.start), "EEEE, dd. MMM yyyy", { locale: dateLocale }),
        timeRange: `${formatLessonTime(lesson)} Uhr`,
        duration: formatDuration(durationMinutes),
        status,
        statusColor: getStatusColor(status),
        isSigned: lesson.signed_at !== null,
      };
    },
    [
      formatLessonDate,
      formatLessonTime,
      formatDuration,
      getStatusColor,
      mapStatus,
      calculateDuration,
      dateLocale,
    ]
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
  const getStatusLabel = (status: LessonCardStatus): string => {
    switch (status) {
      case "attended":
        return t("student.theory.attended");
      case "missed":
        return t("student.theory.missed");
      case "cancelled":
        return t("status.cancelled");
      case "pending":
        return t("status.pending");
      case "scheduled":
      default:
        return t("student.theory.scheduled");
    }
  };

  // Only show full skeleton on initial load, not during pull-to-refresh
  const showFullSkeleton = isLoading && !refreshing;

  // Skeleton loading state - only on initial load
  if (showFullSkeleton) {
    return (
      <BlurredHeaderScreen showHeader={false} scrollable={false} contentPadding={0}>
        <View style={[styles.headerSection, { paddingTop: insets.top + 8 }]}>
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
          <Text style={styles.title}>{t("student.theory.title")}</Text>
          <Text style={styles.subtitle}>{t("student.theory.subtitle")}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [styles.scanButton, pressed && { opacity: 0.7 }]}
            onPress={handleScanPress}
            accessibilityRole="button"
            accessibilityLabel={t("student.attendance.scanTitle")}
          >
            <ScanLine size={20} color={colors.primary} />
          </Pressable>
          <Pressable style={styles.avatarContainer} onPress={handleAvatarPress}>
            <Avatar source={profileImageUrl} name={fullName} size="lg" isLoading={isLoading} />
          </Pressable>
        </View>
      </Animated.View>

      {/* Progress Card - Uses required hours from TrainingProgress */}
      <Animated.View style={[styles.progressContainer, getAnimatedStyle(progressAnim)]}>
        <TheoryProgressCard completed={completedTheoryHours} total={requiredTheoryHours} />
      </Animated.View>

      {/* Class Filter - Only show if student has multiple classes */}
      {showClassFilter && (
        <Animated.View style={[styles.classFilterContainer, getAnimatedStyle(tabsAnim)]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.classFilterContent}
          >
            {/* All Classes chip */}
            <Pressable
              style={[
                styles.classChip,
                !selectedClassId && styles.classChipActive,
                { borderColor: !selectedClassId ? colors.primary : colors.border },
              ]}
              onPress={() => handleClassSelect(undefined)}
            >
              <Filter size={14} color={!selectedClassId ? colors.primary : colors.textSecondary} />
              <Text style={[styles.classChipText, !selectedClassId && styles.classChipTextActive]}>
                {t("student.theory.allClasses")}
              </Text>
            </Pressable>

            {/* Individual class chips */}
            {classes.map((cls) => (
              <Pressable
                key={cls.id}
                style={[
                  styles.classChip,
                  selectedClassId === cls.id && styles.classChipActive,
                  { borderColor: selectedClassId === cls.id ? colors.primary : colors.border },
                ]}
                onPress={() => handleClassSelect(cls.id)}
              >
                <Text
                  style={[
                    styles.classChipText,
                    selectedClassId === cls.id && styles.classChipTextActive,
                  ]}
                >
                  {cls.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>
      )}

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
                  <View style={styles.lessonFooter}>
                    <View style={styles.lessonTimeRow}>
                      <Clock size={14} color={colors.textSecondary} />
                      <Text style={styles.lessonTimeText}>
                        {lesson.timeRange} • {lesson.duration}
                      </Text>
                    </View>
                    {lesson.isSigned && (
                      <View
                        style={[styles.signedBadge, { backgroundColor: `${colors.success}15` }]}
                      >
                        <PenLine size={12} color={colors.success} />
                        <Text style={[styles.signedBadgeText, { color: colors.success }]}>
                          {t("student.theory.signed")}
                        </Text>
                      </View>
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
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  scanButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${colors.primary}12`,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarContainer: {},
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
  classFilterContainer: {
    marginBottom: 12,
  },
  classFilterContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  classChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    backgroundColor: colors.card,
    gap: 6,
  },
  classChipActive: {
    backgroundColor: `${colors.primary}10`,
  },
  classChipText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  classChipTextActive: {
    color: colors.primary,
    fontWeight: "600",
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
  lessonFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  signedBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  signedBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
}));
