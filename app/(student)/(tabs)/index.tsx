/**
 * Student Dashboard
 * Overview with stats, quick actions, next lesson, instructor, and upcoming lessons
 * Design matches the mockup with enhanced UI
 */

import { useRef, useEffect, useState, useCallback } from "react";
import { View, Text, ScrollView, RefreshControl, Animated, Pressable } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Clock,
  Calendar,
  TrendingUp,
  CalendarPlus,
  Eye,
  Phone,
  MapPin,
  MessageSquare,
  Award,
  Gift,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useStudentLessons } from "@/hooks/useStudentLessons";
import { useStudentLessonOffersCount } from "@/hooks/useStudentLessonOffers";
import { createThemedStyles, useStyles } from "@/styles";
import {
  Avatar,
  SectionHeader,
  Badge,
  StarRating,
  Skeleton,
  SkeletonText,
  SkeletonBox,
  EmptyState,
} from "@/components/ui";
import { LessonListItem } from "@/components/student";

export default function StudentDashboard() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();

  const [refreshing, setRefreshing] = useState(false);

  // Fetch lessons data from API
  const {
    nextLesson: apiNextLesson,
    upcomingLessons: apiUpcomingLessons,
    isLoading,
    refetch,
    formatLessonDate,
    formatLessonTime,
    getLessonTypeLabel,
  } = useStudentLessons();

  // Fetch lesson offers count for badge
  const { count: offersCount, refetch: refetchOffers } = useStudentLessonOffersCount();

  // Animation values for staggered entrance
  const headerAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const actionsAnim = useRef(new Animated.Value(0)).current;
  const nextLessonAnim = useRef(new Animated.Value(0)).current;
  const instructorAnim = useRef(new Animated.Value(0)).current;
  const upcomingAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations with bottom-to-top slide
  useEffect(() => {
    if (isLoading) return;

    const animations = [
      headerAnim,
      statsAnim,
      actionsAnim,
      nextLessonAnim,
      instructorAnim,
      upcomingAnim,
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
  }, [isLoading, headerAnim, statsAnim, actionsAnim, nextLessonAnim, instructorAnim, upcomingAnim]);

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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Promise.all([refetch(), refetchOffers()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetch, refetchOffers]);

  // Navigation handlers
  const handleBookLesson = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/booking" as never);
  };
  const handleViewOffers = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/offers" as never);
  };
  const handleViewProgress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/progress" as never);
  };
  const handleContactInstructor = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Open contact options
  };
  const handleCallInstructor = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // TODO: Initiate call
  };
  const handleMessageInstructor = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Open messaging
  };
  const handleLessonPress = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/lessons/${id}` as never);
  };

  // Get formatted current date
  const getCurrentDate = () => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return now.toLocaleDateString("de-DE", options);
  };

  // Stats - calculated from API data
  const stats = {
    hoursCompleted: Math.floor(
      apiUpcomingLessons.filter((l) => l.is_past).reduce((acc, l) => acc + l.duration_minutes, 0) /
        60
    ),
    lessonsRemaining: apiUpcomingLessons.filter((l) => !l.is_past).length,
    progress: apiUpcomingLessons.length > 0 ? 60 : 0, // TODO: Get actual progress from training details
  };

  // Transform next lesson for display
  const nextLesson = apiNextLesson
    ? {
        id: apiNextLesson.id,
        date: formatLessonDate(apiNextLesson),
        isTomorrow: formatLessonDate(apiNextLesson).toLowerCase().includes("morgen"),
        time: formatLessonTime(apiNextLesson),
        type: getLessonTypeLabel(apiNextLesson.type),
        duration: `${apiNextLesson.duration_minutes} Min.`,
        location: apiNextLesson.pickup_location || t("student.lessons.noLocation"),
      }
    : null;

  // Instructor from next lesson
  const instructor = apiNextLesson?.instructor
    ? {
        name: `${apiNextLesson.instructor.first_name} ${apiNextLesson.instructor.last_name}`,
        image: apiNextLesson.instructor.image?.url,
        rating: 5.0, // TODO: Get actual rating
        yearsExperience: 8, // TODO: Get from instructor profile
        isCertified: true, // TODO: Get from instructor profile
        phone: apiNextLesson.instructor.telephone,
        email: apiNextLesson.instructor.email,
      }
    : null;

  // Transform upcoming lessons for display (skip the first one which is nextLesson)
  const upcomingLessons = apiUpcomingLessons.slice(1, 4).map((lesson) => ({
    id: lesson.id,
    title: getLessonTypeLabel(lesson.type),
    date: formatLessonDate(lesson),
    time: formatLessonTime(lesson).split(" - ")[0] + " Uhr",
    duration: `${lesson.duration_minutes} Min.`,
    status: lesson.status === "PLANNED" ? ("planned" as const) : ("important" as const),
  }));

  // Skeleton loading state
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Skeleton */}
          <View style={styles.header}>
            <View>
              <SkeletonText width={120} height={24} style={{ marginBottom: 8 }} />
              <SkeletonText width={180} height={14} />
            </View>
            <Skeleton circle height={48} />
          </View>

          {/* Stats Skeleton */}
          <View style={styles.statsContainer}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={styles.statCard}>
                <SkeletonBox width={32} height={32} borderRadius={8} />
                <SkeletonText width={40} height={24} style={{ marginTop: 12 }} />
                <SkeletonText width={60} height={12} style={{ marginTop: 4 }} />
              </View>
            ))}
          </View>

          {/* Quick Actions Skeleton */}
          <View style={styles.section}>
            <SkeletonText width={120} height={16} style={{ marginBottom: 12 }} />
            <View style={styles.actionsContainer}>
              {[1, 2, 3].map((i) => (
                <SkeletonBox
                  key={i}
                  width={100}
                  height={90}
                  borderRadius={12}
                  style={{ flex: 1 }}
                />
              ))}
            </View>
          </View>

          {/* Next Lesson Skeleton */}
          <View style={styles.section}>
            <SkeletonText width={100} height={16} style={{ marginBottom: 12 }} />
            <SkeletonBox height={180} borderRadius={12} />
          </View>

          {/* Instructor Skeleton */}
          <View style={styles.section}>
            <SkeletonText width={100} height={16} style={{ marginBottom: 12 }} />
            <SkeletonBox height={140} borderRadius={12} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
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
        {/* Header */}
        <Animated.View style={[styles.header, getAnimatedStyle(headerAnim)]}>
          <View>
            <Text style={styles.title}>{t("student.dashboard.title")}</Text>
            <Text style={styles.subtitle}>{getCurrentDate()}</Text>
          </View>
          <View style={styles.avatarContainer}>
            <Avatar source={user?.profileImage} name={fullName} size="lg" isLoading={isLoading} />
            <View style={styles.onlineIndicator} />
          </View>
        </Animated.View>

        {/* Stats Section - Matching mockup design */}
        <Animated.View style={[styles.statsContainer, getAnimatedStyle(statsAnim)]}>
          <View style={styles.statCard}>
            <View style={[styles.statIconBg, { backgroundColor: `${colors.primary}15` }]}>
              <Calendar size={18} color={colors.primary} />
            </View>
            <Text style={styles.statValue}>{stats.hoursCompleted}</Text>
            <Text style={styles.statLabel}>{t("student.dashboard.hoursCompleted")}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIconBg, { backgroundColor: `${colors.warning}15` }]}>
              <Clock size={18} color={colors.warning} />
            </View>
            <Text style={styles.statValue}>{stats.lessonsRemaining}</Text>
            <Text style={styles.statLabel}>{t("student.dashboard.lessonsRemaining")}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIconBg, { backgroundColor: `${colors.success}15` }]}>
              <TrendingUp size={18} color={colors.success} />
            </View>
            <Text style={styles.statValue}>{stats.progress}%</Text>
            <Text style={styles.statLabel}>{t("student.dashboard.progress")}</Text>
          </View>
        </Animated.View>

        {/* Lesson Offers Banner - Only show when there are offers */}
        {offersCount > 0 && (
          <Animated.View style={[styles.section, getAnimatedStyle(actionsAnim)]}>
            <Pressable
              style={({ pressed }) => [styles.offersBanner, pressed && { opacity: 0.9 }]}
              onPress={handleViewOffers}
            >
              <View style={styles.offersBannerIcon}>
                <Gift size={20} color="#FFFFFF" />
              </View>
              <View style={styles.offersBannerContent}>
                <Text style={styles.offersBannerTitle}>
                  {t("student.dashboard.newOffers", { count: offersCount })}
                </Text>
                <Text style={styles.offersBannerSubtitle}>{t("student.dashboard.tapToView")}</Text>
              </View>
              <View style={styles.offersBannerBadge}>
                <Text style={styles.offersBannerBadgeText}>{offersCount}</Text>
              </View>
            </Pressable>
          </Animated.View>
        )}

        {/* Quick Actions Section */}
        <Animated.View style={[styles.section, getAnimatedStyle(actionsAnim)]}>
          <SectionHeader title={t("student.dashboard.quickActions")} />
          <View style={styles.actionsContainer}>
            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                styles.actionButtonPrimary,
                pressed && styles.actionButtonPressed,
              ]}
              onPress={handleBookLesson}
            >
              <CalendarPlus size={24} color="#FFFFFF" />
              <Text style={styles.actionTextPrimary}>{t("student.dashboard.bookLesson")}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                styles.actionButtonOutline,
                pressed && styles.actionButtonPressed,
              ]}
              onPress={handleViewProgress}
            >
              <Eye size={24} color={colors.text} />
              <Text style={styles.actionTextOutline}>{t("student.dashboard.viewProgress")}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                styles.actionButtonOutline,
                pressed && styles.actionButtonPressed,
              ]}
              onPress={handleContactInstructor}
            >
              <Phone size={24} color={colors.text} />
              <Text style={styles.actionTextOutline}>
                {t("student.dashboard.contactInstructor")}
              </Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Next Lesson Section */}
        <Animated.View style={[styles.section, getAnimatedStyle(nextLessonAnim)]}>
          <SectionHeader title={t("student.dashboard.nextLesson")} />
          {nextLesson ? (
            <Pressable
              style={({ pressed }) => [styles.nextLessonCard, pressed && { opacity: 0.9 }]}
              onPress={() => handleLessonPress(nextLesson.id)}
            >
              <View style={styles.nextLessonIndicator} />
              <View style={styles.nextLessonContent}>
                {/* Header row */}
                <View style={styles.nextLessonHeader}>
                  <Text style={styles.nextLessonLabel}>
                    {nextLesson.isTomorrow ? t("common.tomorrow") : nextLesson.date}
                  </Text>
                  <Text style={styles.nextLessonDate}>{nextLesson.date}</Text>
                </View>

                {/* Time row */}
                <View style={styles.nextLessonTimeRow}>
                  <Clock size={20} color={colors.text} />
                  <Text style={styles.nextLessonTime}>{nextLesson.time}</Text>
                </View>

                {/* Badges row */}
                <View style={styles.nextLessonBadges}>
                  <Badge label={nextLesson.type} variant="info" size="sm" />
                  <Badge label={nextLesson.duration} variant="default" size="sm" />
                </View>

                {/* Location */}
                <View style={styles.nextLessonLocation}>
                  <Text style={styles.nextLessonLocationLabel}>
                    {t("student.dashboard.pickupLocation")}
                  </Text>
                  <View style={styles.nextLessonLocationRow}>
                    <MapPin size={16} color={colors.warning} />
                    <Text style={styles.nextLessonLocationText}>{nextLesson.location}</Text>
                  </View>
                </View>
              </View>
            </Pressable>
          ) : (
            <EmptyState
              icon={<Calendar size={48} color={colors.textSecondary} />}
              title={t("student.lessons.noUpcoming")}
              description={t("student.lessons.noUpcomingDesc")}
              asCard
            />
          )}
        </Animated.View>

        {/* Your Instructor Section */}
        {instructor && (
          <Animated.View style={[styles.section, getAnimatedStyle(instructorAnim)]}>
            <SectionHeader title={t("student.dashboard.yourInstructor")} />
            <View style={styles.instructorCard}>
              <View style={styles.instructorInfo}>
                <Avatar name={instructor.name} size="lg" />
                <View style={styles.instructorDetails}>
                  <Text style={styles.instructorName}>{instructor.name}</Text>
                  <View style={styles.instructorRating}>
                    <StarRating rating={instructor.rating} size="sm" showValue />
                  </View>
                  <View style={styles.instructorBadges}>
                    <Badge
                      label={t("student.dashboard.yearsExperience", {
                        years: instructor.yearsExperience,
                      })}
                      variant="default"
                      size="sm"
                      icon={<Calendar size={10} color={colors.textSecondary} />}
                    />
                    {instructor.isCertified && (
                      <Badge
                        label={t("student.dashboard.certified")}
                        variant="success"
                        size="sm"
                        icon={<Award size={10} color={colors.success} />}
                      />
                    )}
                  </View>
                </View>
              </View>

              {/* Action buttons */}
              <View style={styles.instructorActions}>
                <Pressable
                  style={({ pressed }) => [
                    styles.instructorButton,
                    styles.instructorButtonCall,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={handleCallInstructor}
                >
                  <Phone size={16} color="#FFFFFF" />
                  <Text style={styles.instructorButtonTextCall}>{t("student.dashboard.call")}</Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.instructorButton,
                    styles.instructorButtonMessage,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={handleMessageInstructor}
                >
                  <MessageSquare size={16} color={colors.text} />
                  <Text style={styles.instructorButtonTextMessage}>
                    {t("student.dashboard.message")}
                  </Text>
                </Pressable>
              </View>
            </View>
          </Animated.View>
        )}

        {/* Upcoming Lessons Section */}
        <Animated.View style={[styles.section, getAnimatedStyle(upcomingAnim)]}>
          <SectionHeader
            title={t("student.dashboard.upcomingLessons")}
            actionText={t("common.all")}
            onAction={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/(student)/(tabs)/lessons" as never);
            }}
          />
          <View style={styles.lessonsContainer}>
            {upcomingLessons.map((lesson) => (
              <LessonListItem
                key={lesson.id}
                lesson={lesson}
                onPress={() => handleLessonPress(lesson.id)}
              />
            ))}
          </View>
        </Animated.View>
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  avatarContainer: {
    position: "relative",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.background,
    backgroundColor: colors.success,
  },

  // Stats section - matching mockup
  statsContainer: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIconBg: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
  },

  // Actions section
  section: {
    marginBottom: 24,
  },

  // Offers banner
  offersBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  offersBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  offersBannerContent: {
    flex: 1,
  },
  offersBannerTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  offersBannerSubtitle: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.8)",
    marginTop: 2,
  },
  offersBannerBadge: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 28,
    alignItems: "center",
  },
  offersBannerBadgeText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
  },

  actionsContainer: {
    flexDirection: "row",
    gap: 10,
  },
  actionButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    paddingHorizontal: 8,
    borderRadius: 16,
    gap: 10,
    minHeight: 100,
  },
  actionButtonPrimary: {
    backgroundColor: colors.primary,
  },
  actionButtonOutline: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionButtonPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  actionTextPrimary: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
    textAlign: "center",
  },
  actionTextOutline: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.text,
    textAlign: "center",
  },

  // Next lesson card
  nextLessonCard: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  nextLessonIndicator: {
    width: 4,
    backgroundColor: colors.success,
  },
  nextLessonContent: {
    flex: 1,
    padding: 16,
  },
  nextLessonHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  nextLessonLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.success,
  },
  nextLessonDate: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  nextLessonTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  nextLessonTime: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  nextLessonBadges: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  nextLessonLocation: {
    marginTop: 4,
  },
  nextLessonLocationLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  nextLessonLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  nextLessonLocationText: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },

  // Instructor card
  instructorCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  instructorInfo: {
    flexDirection: "row",
    marginBottom: 16,
  },
  instructorDetails: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  instructorName: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  instructorRating: {
    marginBottom: 8,
  },
  instructorBadges: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  instructorActions: {
    flexDirection: "row",
    gap: 10,
  },
  instructorButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  instructorButtonCall: {
    backgroundColor: colors.primary,
  },
  instructorButtonMessage: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.border,
  },
  instructorButtonTextCall: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  instructorButtonTextMessage: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },

  // Lessons list
  lessonsContainer: {
    gap: 12,
  },
}));
