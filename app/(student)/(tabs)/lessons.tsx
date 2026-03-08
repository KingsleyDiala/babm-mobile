/**
 * Student Lessons Screen
 * Shows upcoming and past lessons with tab navigation
 * Matches the mockup with tabs: "Anstehend" (Upcoming) and "Vergangene" (Past)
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
import { BookOpen, Calendar, Clock, Plus } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";
import { useSetAtom } from "jotai";

import { useTranslation, getCurrentLocale } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import {
  EmptyState,
  Skeleton,
  SkeletonText,
  SkeletonBox,
  Avatar,
  BlurredHeaderScreen,
} from "@/components/ui";
import { StudentLessonCard } from "@/components/student";
import { useAuth } from "@/hooks/useAuth";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { useStudentLessons } from "@/hooks/useStudentLessons";
import { prefillBookingAtom } from "@/store";
import type { StudentLesson, LessonType } from "@/types/booking";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type TabType = "upcoming" | "past";

interface LessonCardData {
  id: string;
  dateLabel: string;
  fullDate: string;
  timeRange: string;
  type: string;
  duration: string;
  instructor: {
    name: string;
    image?: string;
    role?: string;
  };
  location: string;
  status: "planned" | "important" | "confirmed" | "pending" | "completed" | "cancelled";
  indicatorColor?: string;
  startTime?: string;
  endTime?: string;
  rating?: number;
}

export default function StudentLessonsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();
  const { profile } = useStudentProfile();
  const profileImageUrl = profile?.image?.url || user?.profileImage;
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<TabType>("upcoming");
  const [refreshing, setRefreshing] = useState(false);

  // Fetch lessons data
  const {
    upcomingLessons: apiUpcomingLessons,
    pastLessons: apiPastLessons,
    isLoading,
    refetch,
    formatLessonDate,
    formatLessonTime,
    getLessonTypeLabel,
  } = useStudentLessons();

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
      // Success haptic on refresh complete
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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

  // Get the prefillBooking setter
  const prefillBooking = useSetAtom(prefillBookingAtom);

  // Handle Book Again - prefills booking with lesson data and navigates to booking
  const handleBookAgain = useCallback(
    (lesson: StudentLesson) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      // Prefill booking state with lesson data
      if (lesson.instructor) {
        prefillBooking({
          lessonType: lesson.type as LessonType,
          instructor: {
            id: lesson.instructor.id,
            firstName: lesson.instructor.first_name,
            lastName: lesson.instructor.last_name,
            profileImage: lesson.instructor.image?.url,
          },
          pickupLocation: lesson.pickup_location ?? undefined,
        });
      }

      // Navigate to booking screen (datetime step since lesson type and instructor are prefilled)
      router.push("/(student)/booking" as never);
    },
    [prefillBooking]
  );

  // Navigate to booking screen
  const handleNewBooking = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/(student)/booking" as never);
  }, []);

  // Navigate to profile screen
  const handleAvatarPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(student)/profile/personal-info" as never);
  }, []);

  // Map API lesson status to card status
  const mapStatus = useCallback(
    (
      status: string,
      _isPast: boolean
    ): "planned" | "important" | "confirmed" | "pending" | "completed" | "cancelled" => {
      const upperStatus = status.toUpperCase();
      // Map based on actual status only - don't assume completed just because it's past
      switch (upperStatus) {
        case "COMPLETED":
          return "completed";
        case "CONFIRMED":
          return "confirmed";
        case "CANCELLED":
          return "cancelled";
        case "PLANNED":
          return "planned";
        case "IN_PROGRESS":
          return "important";
        case "PENDING":
          return "pending";
        default:
          return "planned";
      }
    },
    []
  );

  // Get indicator color based on status
  const getIndicatorColor = useCallback(
    (status: string, isPast: boolean): string => {
      if (isPast) return colors.textSecondary;
      switch (status.toUpperCase()) {
        case "CONFIRMED":
          return colors.success;
        case "CANCELLED":
          return colors.error;
        case "PLANNED":
          return colors.primary;
        case "IN_PROGRESS":
          return colors.warning;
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
    (lesson: StudentLesson): LessonCardData => {
      const instructorName = lesson.instructor
        ? `${lesson.instructor.first_name} ${lesson.instructor.last_name}`
        : t("student.lessons.noInstructor");

      return {
        id: lesson.id,
        dateLabel: formatLessonDate(lesson),
        fullDate: format(parseISO(lesson.start), "dd. MMM yyyy", { locale: dateLocale }),
        timeRange: `${formatLessonTime(lesson)} Uhr`,
        type: getLessonTypeLabel(lesson.type),
        duration: formatDuration(lesson.duration_minutes),
        instructor: {
          name: instructorName,
          image: lesson.instructor?.image?.url,
          role: t("student.lessons.instructor"),
        },
        location: lesson.pickup_location || t("student.lessons.noLocation"),
        status: mapStatus(lesson.status, lesson.is_past),
        indicatorColor: getIndicatorColor(lesson.status, lesson.is_past),
        startTime: lesson.start,
        endTime: lesson.end,
        rating: lesson.rating?.rating,
      };
    },
    [
      formatLessonDate,
      formatLessonTime,
      getLessonTypeLabel,
      dateLocale,
      t,
      formatDuration,
      getIndicatorColor,
      mapStatus,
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
  const tabContainerWidth = SCREEN_WIDTH - 32; // Container width minus horizontal padding
  const tabWrapperPadding = 4; // Padding inside the wrapper
  const tabWidth = (tabContainerWidth - tabWrapperPadding * 2) / 2; // Width for each tab inside wrapper

  // Tab indicator translation
  const indicatorTranslateX = tabIndicatorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });

  // Skeleton loading state
  if (isLoading) {
    return (
      <BlurredHeaderScreen showHeader={false} scrollable={false} contentPadding={0}>
        <View style={[styles.headerSection, { paddingTop: insets.top + 8 }]}>
          <SkeletonText width={100} height={28} style={{ marginBottom: 4 }} />
          <SkeletonText width={200} height={14} />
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
              <View style={{ flexDirection: "row" }}>
                <SkeletonBox width={4} height={180} borderRadius={0} />
                <View style={{ flex: 1, padding: 16 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginBottom: 12,
                    }}
                  >
                    <SkeletonText width={60} height={14} />
                    <SkeletonText width={80} height={14} />
                  </View>
                  <SkeletonText width={160} height={20} style={{ marginBottom: 12 }} />
                  <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
                    <SkeletonBox width={100} height={24} borderRadius={12} />
                    <SkeletonBox width={60} height={24} borderRadius={12} />
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
                    <Skeleton circle height={36} />
                    <View style={{ marginLeft: 12 }}>
                      <SkeletonText width={100} height={14} style={{ marginBottom: 4 }} />
                      <SkeletonText width={60} height={12} />
                    </View>
                  </View>
                  <SkeletonText width="80%" height={14} />
                </View>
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
          <Text style={styles.title}>{t("student.lessons.title")}</Text>
          <Text style={styles.subtitle}>{t("student.lessons.subtitle")}</Text>
        </View>
        <Pressable style={styles.avatarContainer} onPress={handleAvatarPress}>
          <Avatar source={profileImageUrl} name={fullName} size="lg" isLoading={isLoading} />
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
              {t("student.lessons.upcoming")}
            </Text>
          </Pressable>

          {/* Past tab */}
          <Pressable
            style={[styles.tab, { width: tabWidth }]}
            onPress={() => handleTabPress("past")}
          >
            <Clock size={18} color={activeTab === "past" ? colors.primary : colors.textSecondary} />
            <Text style={[styles.tabText, activeTab === "past" && styles.tabTextActive]}>
              {t("student.lessons.past")}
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
          {refreshing ? (
            // Show skeleton cards during refresh
            [1, 2, 3].map((i) => (
              <View key={i} style={styles.lessonCardSkeleton}>
                <View style={{ flexDirection: "row" }}>
                  <SkeletonBox width={4} height={180} borderRadius={0} />
                  <View style={{ flex: 1, padding: 16 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        marginBottom: 12,
                      }}
                    >
                      <SkeletonText width={60} height={14} />
                      <SkeletonText width={80} height={14} />
                    </View>
                    <SkeletonText width={160} height={20} style={{ marginBottom: 12 }} />
                    <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
                      <SkeletonBox width={100} height={24} borderRadius={12} />
                      <SkeletonBox width={60} height={24} borderRadius={12} />
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
                      <Skeleton circle height={36} />
                      <View style={{ marginLeft: 12 }}>
                        <SkeletonText width={100} height={14} style={{ marginBottom: 4 }} />
                        <SkeletonText width={60} height={12} />
                      </View>
                    </View>
                    <SkeletonText width="80%" height={14} />
                  </View>
                </View>
              </View>
            ))
          ) : currentLessons.length === 0 ? (
            <View style={styles.emptyContainer}>
              <EmptyState
                icon={<BookOpen size={48} color={colors.textSecondary} />}
                title={
                  activeTab === "upcoming"
                    ? t("student.lessons.noUpcoming")
                    : t("student.lessons.noPast")
                }
                description={
                  activeTab === "upcoming"
                    ? t("student.lessons.noUpcomingDesc")
                    : t("student.lessons.noPastDesc")
                }
                asCard={false}
              />
            </View>
          ) : activeTab === "past" ? (
            // Past lessons - show Book Again button
            apiPastLessons.map((apiLesson, index) => {
              const lesson = transformLesson(apiLesson);
              return (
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
                  <StudentLessonCard
                    lesson={lesson}
                    onPress={() => handleLessonPress(lesson.id)}
                    isPastLesson
                    onBookAgain={() => handleBookAgain(apiLesson)}
                  />
                </Animated.View>
              );
            })
          ) : (
            // Upcoming lessons - no Book Again button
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
                <StudentLessonCard lesson={lesson} onPress={() => handleLessonPress(lesson.id)} />
              </Animated.View>
            ))
          )}
        </ScrollView>
      </Animated.View>

      {/* FAB - New Booking - positioned above the tab bar */}
      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 80, backgroundColor: colors.primary }]}
        onPress={handleNewBooking}
      >
        <Plus size={28} color="#FFFFFF" strokeWidth={2.5} />
      </Pressable>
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
    // Shadow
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
    paddingBottom: 100, // Extra padding to account for FAB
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
  // FAB style
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
}));
