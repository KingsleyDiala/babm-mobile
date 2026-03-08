/**
 * Student Dashboard
 * Overview with stats, quick actions, next lesson, instructor, and upcoming lessons
 * Design matches the mockup with enhanced UI
 */

import { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, RefreshControl, Animated, Pressable, Linking } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
// SafeAreaView replaced by BlurredHeaderScreen
import {
  Clock,
  Calendar,
  TrendingUp,
  CalendarPlus,
  Eye,
  Inbox,
  MapPin,
  Gift,
  Phone,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { useStudentLessons } from "@/hooks/useStudentLessons";
import { useStudentLessonOffersCount } from "@/hooks/useStudentLessonOffers";
import { useStudentRequests } from "@/hooks/useStudentRequests";
import { useStudentInstructors } from "@/hooks/useStudentInstructors";
import { useScreenEntryAnimation } from "@/hooks/useScreenEntryAnimation";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useFeedback } from "@/hooks/useFeedback";
import { createThemedStyles, useStyles } from "@/styles";
import {
  Avatar,
  SectionHeader,
  Badge,
  Skeleton,
  SkeletonText,
  SkeletonBox,
  EmptyState,
  Button,
  BlurredHeaderScreen,
} from "@/components/ui";
import { LessonListItem, InstructorCard, DocumentAlertBanner } from "@/components/student";
import type { StudentInstructor } from "@/types/student";

// ============================================================================
// Constants
// ============================================================================

const ANIMATION_SECTIONS = {
  HEADER: 0,
  STATS: 1,
  ACTIONS: 2,
  NEXT_LESSON: 3,
  INSTRUCTOR: 4,
  UPCOMING: 5,
} as const;

const SECTION_COUNT = Object.keys(ANIMATION_SECTIONS).length;
const MAX_UPCOMING_LESSONS = 3;

// ============================================================================
// Types
// ============================================================================

interface TransformedLesson {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: string;
  status: "planned" | "important";
  startTime?: string;
  endTime?: string;
}

interface TransformedNextLesson {
  id: string;
  date: string;
  isTomorrow: boolean;
  time: string;
  type: string;
  duration: string;
  location: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get formatted current date in German locale
 */
function getCurrentDate(): string {
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  return new Date().toLocaleDateString("de-DE", options);
}

/**
 * Navigate with haptic feedback
 */
function navigateWithHaptic(path: string): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  router.push(path as never);
}

// ============================================================================
// Main Component
// ============================================================================

export default function StudentDashboard() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();
  const { profile } = useStudentProfile();
  const profileImageUrl = profile?.image?.url || user?.profileImage;
  const insets = useSafeAreaInsets();

  const [refreshing, setRefreshing] = useState(false);

  // Confirmation modal hook
  const { confirm, ConfirmationModalComponent } = useConfirmation();
  const { showError, FeedbackModalComponent } = useFeedback();

  // Data hooks
  const {
    nextLesson: apiNextLesson,
    upcomingLessons: apiUpcomingLessons,
    isLoading,
    refetch,
    formatLessonDate,
    formatLessonTime,
    getLessonTypeLabel,
  } = useStudentLessons();

  const { count: offersCount, refetch: refetchOffers } = useStudentLessonOffersCount();
  const { refetch: refetchRequests } = useStudentRequests();
  const {
    instructors,
    isLoading: instructorsLoading,
    refetch: refetchInstructors,
  } = useStudentInstructors();

  // Animation setup using shared hook
  const { getAnimatedStyle } = useScreenEntryAnimation({
    sectionCount: SECTION_COUNT,
    autoStart: !isLoading,
  });

  // ============================================================================
  // Memoized Data Transformations
  // ============================================================================

  const stats = useMemo(
    () => ({
      hoursCompleted: Math.floor(
        apiUpcomingLessons
          .filter((l) => l.is_past)
          .reduce((acc, l) => acc + l.duration_minutes, 0) / 60
      ),
      lessonsRemaining: apiUpcomingLessons.filter((l) => !l.is_past).length,
      progress: apiUpcomingLessons.length > 0 ? 60 : 0, // TODO: Get actual progress from training details
    }),
    [apiUpcomingLessons]
  );

  const nextLesson = useMemo<TransformedNextLesson | null>(() => {
    if (!apiNextLesson) return null;

    const dateLabel = formatLessonDate(apiNextLesson);
    return {
      id: apiNextLesson.id,
      date: dateLabel,
      isTomorrow: dateLabel.toLowerCase().includes("morgen"),
      time: formatLessonTime(apiNextLesson),
      type: getLessonTypeLabel(apiNextLesson.type),
      duration: `${apiNextLesson.duration_minutes} Min.`,
      location: apiNextLesson.pickup_location || t("student.lessons.noLocation"),
    };
  }, [apiNextLesson, formatLessonDate, formatLessonTime, getLessonTypeLabel, t]);

  const upcomingLessons = useMemo<TransformedLesson[]>(
    () =>
      apiUpcomingLessons.slice(1, MAX_UPCOMING_LESSONS + 1).map((lesson) => ({
        id: lesson.id,
        title: getLessonTypeLabel(lesson.type),
        date: formatLessonDate(lesson),
        time: `${formatLessonTime(lesson).split(" - ")[0]} Uhr`,
        duration: `${lesson.duration_minutes} Min.`,
        status: lesson.status === "PLANNED" ? ("planned" as const) : ("important" as const),
        startTime: lesson.start,
        endTime: lesson.end,
      })),
    [apiUpcomingLessons, formatLessonDate, formatLessonTime, getLessonTypeLabel]
  );

  const instructorSectionTitle = useMemo(
    () =>
      instructors.length > 1
        ? t("student.dashboard.yourInstructors")
        : t("student.dashboard.yourInstructor"),
    [instructors.length, t]
  );

  // ============================================================================
  // Callbacks
  // ============================================================================

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Promise.all([refetch(), refetchOffers(), refetchRequests(), refetchInstructors()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetch, refetchOffers, refetchRequests, refetchInstructors]);

  const handleBookLesson = useCallback(() => navigateWithHaptic("/booking"), []);
  const handleViewOffers = useCallback(() => navigateWithHaptic("/offers"), []);
  const handleViewProgress = useCallback(() => navigateWithHaptic("/progress"), []);
  const handleViewRequestsOffers = useCallback(
    () => navigateWithHaptic("/(student)/requests-offers"),
    []
  );
  const handleLessonPress = useCallback((id: string) => navigateWithHaptic(`/lessons/${id}`), []);
  const handleInstructorPress = useCallback(
    (id: string) => navigateWithHaptic(`/instructor/${id}`),
    []
  );

  const handleCallInstructor = useCallback(
    async (phone: string, name: string) => {
      const confirmed = await confirm({
        type: "info",
        title: t("student.dashboard.callConfirmTitle"),
        message: t("student.dashboard.callConfirmMessage", { name }),
        confirmText: t("student.dashboard.call"),
      });

      if (confirmed) {
        const phoneNumber = phone.replace(/\s/g, "");
        Linking.openURL(`tel:${phoneNumber}`).catch(() => {
          showError({ title: t("common.error"), message: t("student.instructorDetail.callError") });
        });
      }
    },
    [confirm, t, showError]
  );

  const handleMessageInstructor = useCallback(
    async (email: string, name: string) => {
      const confirmed = await confirm({
        type: "info",
        title: t("student.dashboard.messageConfirmTitle"),
        message: t("student.dashboard.messageConfirmMessage", { name }),
        confirmText: t("student.dashboard.message"),
      });

      if (confirmed) {
        Linking.openURL(`mailto:${email}`).catch(() => {
          showError({
            title: t("common.error"),
            message: t("student.instructorDetail.messageError"),
          });
        });
      }
    },
    [confirm, t, showError]
  );

  const handleViewAllLessons = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(student)/(tabs)/lessons" as never);
  }, []);

  const handleAvatarPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(student)/profile/personal-info" as never);
  }, []);

  // ============================================================================
  // Loading State
  // ============================================================================

  if (isLoading) {
    return (
      <BlurredHeaderScreen showHeader={false} scrollable={false} contentPadding={0}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
          showsVerticalScrollIndicator={false}
        >
          <DashboardSkeleton styles={styles} />
        </ScrollView>
      </BlurredHeaderScreen>
    );
  }

  // ============================================================================
  // Main Render
  // ============================================================================

  return (
    <BlurredHeaderScreen showHeader={false} scrollable={false} contentPadding={0}>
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
        <Animated.View style={[styles.header, getAnimatedStyle(ANIMATION_SECTIONS.HEADER)]}>
          <View>
            <Text style={styles.title}>{t("student.dashboard.title")}</Text>
            <Text style={styles.subtitle}>{getCurrentDate()}</Text>
          </View>
          <Pressable style={styles.avatarContainer} onPress={handleAvatarPress}>
            <Avatar source={profileImageUrl} name={fullName} size="lg" isLoading={isLoading} />
            <View style={styles.onlineIndicator} />
          </Pressable>
        </Animated.View>

        {/* Document Alert Banner */}
        <DocumentAlertBanner animatedStyle={getAnimatedStyle(ANIMATION_SECTIONS.STATS)} />

        {/* Stats Section */}
        <Animated.View style={[styles.statsContainer, getAnimatedStyle(ANIMATION_SECTIONS.STATS)]}>
          <StatCard
            icon={Calendar}
            iconColor={colors.primary}
            value={stats.hoursCompleted}
            label={t("student.dashboard.hoursCompleted")}
            styles={styles}
          />
          <StatCard
            icon={Clock}
            iconColor={colors.warning}
            value={stats.lessonsRemaining}
            label={t("student.dashboard.lessonsRemaining")}
            styles={styles}
          />
          <StatCard
            icon={TrendingUp}
            iconColor={colors.success}
            value={`${stats.progress}%`}
            label={t("student.dashboard.progress")}
            styles={styles}
          />
        </Animated.View>

        {/* Lesson Offers Banner */}
        {offersCount > 0 && (
          <Animated.View style={[styles.section, getAnimatedStyle(ANIMATION_SECTIONS.ACTIONS)]}>
            <OffersBanner count={offersCount} onPress={handleViewOffers} t={t} styles={styles} />
          </Animated.View>
        )}

        {/* Quick Actions Section */}
        <Animated.View style={[styles.section, getAnimatedStyle(ANIMATION_SECTIONS.ACTIONS)]}>
          <SectionHeader title={t("student.dashboard.quickActions")} />
          <View style={styles.actionsContainer}>
            <QuickActionButton
              icon={CalendarPlus}
              label={t("student.dashboard.bookLesson")}
              variant="primary"
              onPress={handleBookLesson}
              styles={styles}
              colors={colors}
            />
            <QuickActionButton
              icon={Eye}
              label={t("student.dashboard.viewProgress")}
              variant="outline"
              onPress={handleViewProgress}
              styles={styles}
              colors={colors}
            />
            <QuickActionButton
              icon={Inbox}
              label={t("student.dashboard.requestsOffers")}
              variant="outline"
              onPress={handleViewRequestsOffers}
              badge={offersCount > 0 ? offersCount : undefined}
              styles={styles}
              colors={colors}
            />
          </View>
        </Animated.View>

        {/* Next Lesson Section */}
        <Animated.View style={[styles.section, getAnimatedStyle(ANIMATION_SECTIONS.NEXT_LESSON)]}>
          <SectionHeader title={t("student.dashboard.nextLesson")} />
          {nextLesson ? (
            <NextLessonCard
              lesson={nextLesson}
              onPress={() => handleLessonPress(nextLesson.id)}
              t={t}
              colors={colors}
              styles={styles}
            />
          ) : (
            <EmptyState
              icon={<Calendar size={48} color={colors.textSecondary} />}
              title={t("student.lessons.noUpcoming")}
              description={t("student.lessons.noUpcomingDesc")}
              asCard
            />
          )}
        </Animated.View>

        {/* Instructor(s) Section */}
        <Animated.View style={[styles.section, getAnimatedStyle(ANIMATION_SECTIONS.INSTRUCTOR)]}>
          <SectionHeader title={instructorSectionTitle} />
          <InstructorSection
            instructors={instructors}
            isLoading={instructorsLoading}
            onPress={handleInstructorPress}
            onCall={handleCallInstructor}
            onMessage={handleMessageInstructor}
            t={t}
            colors={colors}
            styles={styles}
          />
        </Animated.View>

        {/* Upcoming Lessons Section */}
        <Animated.View style={[styles.section, getAnimatedStyle(ANIMATION_SECTIONS.UPCOMING)]}>
          <SectionHeader
            title={t("student.dashboard.upcomingLessons")}
            actionText={upcomingLessons.length > 0 ? t("common.all") : undefined}
            onAction={upcomingLessons.length > 0 ? handleViewAllLessons : undefined}
          />
          {upcomingLessons.length > 0 ? (
            <View style={styles.lessonsContainer}>
              {upcomingLessons.map((lesson) => (
                <LessonListItem
                  key={lesson.id}
                  lesson={lesson}
                  onPress={() => handleLessonPress(lesson.id)}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              icon={<CalendarPlus size={48} color={colors.textSecondary} />}
              title={t("student.dashboard.noUpcomingLessons")}
              description={t("student.dashboard.noUpcomingLessonsDesc")}
              action={
                <Button
                  title={t("student.dashboard.bookLesson")}
                  variant="solid"
                  color="primary"
                  size="md"
                  onPress={handleBookLesson}
                />
              }
              asCard
            />
          )}
        </Animated.View>
      </ScrollView>

      {/* Confirmation Modal */}
      <ConfirmationModalComponent />
      <FeedbackModalComponent />
    </BlurredHeaderScreen>
  );
}

// ============================================================================
// Sub-Components
// ============================================================================

interface StatCardProps {
  icon: React.ComponentType<{ size: number; color: string }>;
  iconColor: string;
  value: number | string;
  label: string;
  styles: ReturnType<typeof useScreenStyles>;
}

function StatCard({ icon: Icon, iconColor, value, label, styles }: StatCardProps) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconBg, { backgroundColor: `${iconColor}15` }]}>
        <Icon size={18} color={iconColor} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

interface OffersBannerProps {
  count: number;
  onPress: () => void;
  t: (key: string, options?: Record<string, string | number>) => string;
  styles: ReturnType<typeof useScreenStyles>;
}

function OffersBanner({ count, onPress, t, styles }: OffersBannerProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.offersBanner, pressed && { opacity: 0.9 }]}
      onPress={onPress}
    >
      <View style={styles.offersBannerIcon}>
        <Gift size={20} color="#FFFFFF" />
      </View>
      <View style={styles.offersBannerContent}>
        <Text style={styles.offersBannerTitle}>{t("student.dashboard.newOffers", { count })}</Text>
        <Text style={styles.offersBannerSubtitle}>{t("student.dashboard.tapToView")}</Text>
      </View>
      <View style={styles.offersBannerBadge}>
        <Text style={styles.offersBannerBadgeText}>{count}</Text>
      </View>
    </Pressable>
  );
}

interface QuickActionButtonProps {
  icon: React.ComponentType<{ size: number; color: string }>;
  label: string;
  variant: "primary" | "outline";
  onPress: () => void;
  badge?: number;
  styles: ReturnType<typeof useScreenStyles>;
  colors: ReturnType<typeof useStyles>["colors"];
}

function QuickActionButton({
  icon: Icon,
  label,
  variant,
  onPress,
  badge,
  styles,
  colors,
}: QuickActionButtonProps) {
  const isPrimary = variant === "primary";
  const iconColor = isPrimary ? "#FFFFFF" : colors.text;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.actionButton,
        isPrimary ? styles.actionButtonPrimary : styles.actionButtonOutline,
        pressed && styles.actionButtonPressed,
      ]}
      onPress={onPress}
    >
      <View style={badge !== undefined ? styles.actionButtonWithBadge : undefined}>
        <Icon size={24} color={iconColor} />
        {badge !== undefined && badge > 0 && (
          <View style={styles.actionBadge}>
            <Text style={styles.actionBadgeText}>{badge > 99 ? "99+" : badge}</Text>
          </View>
        )}
      </View>
      <Text style={isPrimary ? styles.actionTextPrimary : styles.actionTextOutline}>{label}</Text>
    </Pressable>
  );
}

interface NextLessonCardProps {
  lesson: TransformedNextLesson;
  onPress: () => void;
  t: (key: string) => string;
  colors: ReturnType<typeof useStyles>["colors"];
  styles: ReturnType<typeof useScreenStyles>;
}

function NextLessonCard({ lesson, onPress, t, colors, styles }: NextLessonCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.nextLessonCard, pressed && { opacity: 0.9 }]}
      onPress={onPress}
    >
      <View style={styles.nextLessonIndicator} />
      <View style={styles.nextLessonContent}>
        <View style={styles.nextLessonHeader}>
          <Text style={styles.nextLessonLabel}>
            {lesson.isTomorrow ? t("common.tomorrow") : lesson.date}
          </Text>
          <Text style={styles.nextLessonDate}>{lesson.date}</Text>
        </View>
        <View style={styles.nextLessonTimeRow}>
          <Clock size={20} color={colors.text} />
          <Text style={styles.nextLessonTime}>{lesson.time}</Text>
        </View>
        <View style={styles.nextLessonBadges}>
          <Badge label={lesson.type} variant="info" size="sm" />
          <Badge label={lesson.duration} variant="default" size="sm" />
        </View>
        <View style={styles.nextLessonLocation}>
          <Text style={styles.nextLessonLocationLabel}>
            {t("student.dashboard.pickupLocation")}
          </Text>
          <View style={styles.nextLessonLocationRow}>
            <MapPin size={16} color={colors.warning} />
            <Text style={styles.nextLessonLocationText}>{lesson.location}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

interface InstructorSectionProps {
  instructors: StudentInstructor[];
  isLoading: boolean;
  onPress: (id: string) => void;
  onCall: (phone: string, name: string) => void;
  onMessage: (email: string, name: string) => void;
  t: (key: string) => string;
  colors: ReturnType<typeof useStyles>["colors"];
  styles: ReturnType<typeof useScreenStyles>;
}

function InstructorSection({
  instructors,
  isLoading,
  onPress,
  onCall,
  onMessage,
  t,
  colors,
  styles,
}: InstructorSectionProps) {
  if (isLoading) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.instructorsScrollContent}
      >
        {[1, 2].map((i) => (
          <SkeletonBox key={i} width={280} height={140} borderRadius={16} />
        ))}
      </ScrollView>
    );
  }

  if (instructors.length === 0) {
    return (
      <EmptyState
        icon={<Phone size={48} color={colors.textSecondary} />}
        title={t("student.dashboard.noInstructor")}
        description={t("student.dashboard.noInstructorDesc")}
        asCard
      />
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.instructorsScrollContent}
    >
      {instructors.map((instructor) => {
        const instructorFullName = `${instructor.first_name} ${instructor.last_name}`;
        return (
          <InstructorCard
            key={instructor.id}
            instructor={instructor}
            onPress={() => onPress(instructor.id)}
            onCall={
              instructor.telephone
                ? () => onCall(instructor.telephone, instructorFullName)
                : undefined
            }
            onMessage={
              instructor.email ? () => onMessage(instructor.email, instructorFullName) : undefined
            }
          />
        );
      })}
    </ScrollView>
  );
}

interface DashboardSkeletonProps {
  styles: ReturnType<typeof useScreenStyles>;
}

function DashboardSkeleton({ styles }: DashboardSkeletonProps) {
  return (
    <>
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
            <SkeletonBox key={i} width={100} height={90} borderRadius={12} style={{ flex: 1 }} />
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
    </>
  );
}

// ============================================================================
// Styles
// ============================================================================

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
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
  section: {
    marginBottom: 24,
  },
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
  actionButtonWithBadge: {
    position: "relative",
  },
  actionBadge: {
    position: "absolute",
    top: -6,
    right: -10,
    backgroundColor: colors.primary,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  actionBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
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
  instructorsScrollContent: {
    gap: 12,
    paddingRight: 4,
  },
  lessonsContainer: {
    gap: 12,
  },
}));
