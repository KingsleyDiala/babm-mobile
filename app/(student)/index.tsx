/**
 * Student Dashboard
 * Overview with stats, quick actions, next lesson, instructor, and upcoming lessons
 */

import { View, Text, StyleSheet, ScrollView, RefreshControl, Animated } from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { useAtomValue } from "jotai";
import { SafeAreaView } from "react-native-safe-area-context";
import { Clock, Calendar, TrendingUp, CalendarPlus, Eye, Phone } from "lucide-react-native";

import { useTheme, useStaggeredAnimation } from "@/hooks";
import { useTranslation } from "@/i18n";
import { authUserAtom } from "@/store";
import {
  Avatar,
  StatCard,
  SectionHeader,
  QuickActionButton,
  EmptyState,
  Button,
} from "@/components/ui";
import { NextLessonCard, InstructorCard, LessonListItem } from "@/components/student";
import { spacing, textStyles, iconSizes } from "@/theme";

export default function StudentDashboard() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const user = useAtomValue(authUserAtom);

  const [refreshing, setRefreshing] = useState(false);

  // Staggered entrance animations for 6 sections
  const { animations } = useStaggeredAnimation({ count: 6 });
  const [headerAnim, statsAnim, actionsAnim, nextLessonAnim, instructorAnim, upcomingAnim] =
    animations;

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // TODO: Refetch data
    setTimeout(() => setRefreshing(false), 1500);
  }, []);

  // Navigation handlers
  const handleBookLesson = () => router.push("/(student)/booking");
  const handleViewProgress = () => router.push("/(student)/progress");
  const handleContactInstructor = () => {
    // TODO: Navigate to chat or call instructor
  };
  const handleCallInstructor = () => {
    // TODO: Initiate phone call
  };
  const handleMessageInstructor = () => {
    // TODO: Open messaging
  };
  const handleLessonPress = (id: string) => {
    router.push(`/(student)/lessons/${id}`);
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

  // Mock data - replace with actual API data
  const stats = {
    hoursCompleted: 12,
    lessonsRemaining: 8,
    progress: 60,
  };

  const nextLesson = {
    date: "Dienstag, 24. Oktober 2023",
    isTomorrow: true,
    isToday: false,
    time: "10:00 - 11:30",
    type: "Autobahnpraxis",
    duration: "1.5 Stunden",
    location: "Hauptstraße 42, 10115 Berlin",
  };

  const instructor = {
    name: "James Mitchell",
    image: undefined,
    rating: 5.0,
    yearsExperience: 8,
    isCertified: true,
  };

  const upcomingLessons = [
    {
      id: "1",
      title: "Stadtfahrt",
      date: "Mo, 25. Dez",
      time: "10:00",
      duration: "1.5 Stunden",
      status: "planned" as const,
    },
    {
      id: "2",
      title: "Autobahnfahrt",
      date: "Mi, 27. Dez",
      time: "14:00",
      duration: "2 Stunden",
      status: "important" as const,
    },
    {
      id: "3",
      title: "Nachtfahrt",
      date: "Fr, 29. Dez",
      time: "19:00",
      duration: "1.5 Stunden",
      status: "confirmed" as const,
    },
  ];

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <Animated.View style={[styles.header, { opacity: headerAnim }]}>
          <View style={styles.headerLeft}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("student.dashboard.title")}
            </Text>
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>
              {getCurrentDate()}
            </Text>
          </View>
          <View style={styles.avatarWrapper}>
            <Avatar
              source={user?.profileImage}
              name={`${user?.firstName || ""} ${user?.lastName || ""}`}
              size="lg"
            />
            {/* Online indicator */}
            <View style={[styles.onlineIndicator, { backgroundColor: colors.success }]} />
          </View>
        </Animated.View>

        {/* Stats Section */}
        <Animated.View style={[styles.statsContainer, { opacity: statsAnim }]}>
          <StatCard
            icon={<Clock size={iconSizes.lg} color={colors.info} />}
            value={stats.hoursCompleted}
            label={t("student.dashboard.hoursCompleted")}
            iconBackgroundColor={colors.info + "20"}
            showIconBackground
          />
          <StatCard
            icon={<Calendar size={iconSizes.lg} color={colors.warning} />}
            value={stats.lessonsRemaining}
            label={t("student.dashboard.lessonsRemaining")}
            iconBackgroundColor={colors.warning + "20"}
            showIconBackground
          />
          <StatCard
            icon={<TrendingUp size={iconSizes.lg} color={colors.success} />}
            value={`${stats.progress}%`}
            label={t("student.dashboard.progress")}
            iconBackgroundColor={colors.success + "20"}
            showIconBackground
          />
        </Animated.View>

        {/* Quick Actions Section */}
        <Animated.View style={[styles.section, { opacity: actionsAnim }]}>
          <SectionHeader title={t("student.dashboard.quickActions")} />
          <View style={styles.actionsRow}>
            <QuickActionButton
              icon={<CalendarPlus size={iconSizes.lg} color={colors.common.white} />}
              label={t("student.dashboard.bookLesson")}
              onPress={handleBookLesson}
              variant="primary"
            />
            <QuickActionButton
              icon={<Eye size={iconSizes.lg} color={colors.text} />}
              label={t("student.dashboard.viewProgress")}
              onPress={handleViewProgress}
              variant="outline"
            />
            <QuickActionButton
              icon={<Phone size={iconSizes.lg} color={colors.text} />}
              label={t("student.dashboard.contactInstructor")}
              onPress={handleContactInstructor}
              variant="outline"
            />
          </View>
        </Animated.View>

        {/* Next Lesson Section */}
        <Animated.View style={[styles.section, { opacity: nextLessonAnim }]}>
          <SectionHeader title={t("student.dashboard.nextLesson")} />
          <NextLessonCard lesson={nextLesson} onPress={() => handleLessonPress("next")} />
        </Animated.View>

        {/* Your Instructor Section */}
        <Animated.View style={[styles.section, { opacity: instructorAnim }]}>
          <SectionHeader title={t("student.dashboard.yourInstructor")} />
          <InstructorCard
            instructor={instructor}
            onCall={handleCallInstructor}
            onMessage={handleMessageInstructor}
          />
        </Animated.View>

        {/* Upcoming Lessons Section */}
        <Animated.View style={[styles.section, { opacity: upcomingAnim }]}>
          <SectionHeader
            title={t("student.dashboard.upcomingLessons")}
            actionText={t("common.all")}
            onAction={() => router.push("/(student)/lessons")}
          />
          {upcomingLessons.length > 0 ? (
            <View style={styles.lessonsList}>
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
              title={t("student.dashboard.noUpcoming")}
              description={t("student.booking.noSlots")}
              action={
                <Button
                  title={t("student.dashboard.bookNow")}
                  onPress={handleBookLesson}
                  size="md"
                />
              }
            />
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing["3xl"],
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  headerLeft: {},
  title: {
    ...textStyles.h3,
  },
  dateText: {
    ...textStyles.bodySmall,
    marginTop: spacing.xs,
  },
  avatarWrapper: {
    position: "relative",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "white",
  },
  statsContainer: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  section: {
    marginBottom: spacing.xl,
  },
  actionsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  lessonsList: {
    gap: spacing.md,
  },
});
