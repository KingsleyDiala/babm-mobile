/**
 * Instructor Home Screen
 * Dashboard with day summary, weekly calendar, quick actions, and upcoming lessons
 */

import { View, Text, ScrollView, RefreshControl, Pressable } from "react-native";
import { useState, useCallback, useMemo } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Calendar, Users, Clock, Plus, MoreHorizontal } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useInstructorProfile, useDebouncePress } from "@/hooks";
import { Avatar } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";

// Mock lesson data - replace with actual API data
const MOCK_LESSONS = [
  {
    id: "1",
    studentName: "Sarah Jenkins",
    studentImage: null,
    startTime: "13:00",
    endTime: "14:30",
    type: "highway",
    typeLabel: "Autobahnfahrt",
    isNow: true,
  },
  {
    id: "2",
    studentName: "Michael Torres",
    studentImage: null,
    startTime: "15:00",
    endTime: "16:00",
    type: "parking",
    typeLabel: "Einparken",
    isNow: false,
  },
  {
    id: "3",
    studentName: "Emma Wilson",
    studentImage: null,
    startTime: "16:30",
    endTime: "17:30",
    type: "first",
    typeLabel: "Erste Fahrstunde",
    isNow: false,
  },
];

// Lesson type colors
const LESSON_TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  highway: { bg: "#16A085", text: "#FFFFFF" },
  parking: { bg: "#3498DB", text: "#FFFFFF" },
  first: { bg: "#E74C3C", text: "#FFFFFF" },
  normal: { bg: "#003D82", text: "#FFFFFF" },
  night: { bg: "#2C3E50", text: "#FFFFFF" },
  overland: { bg: "#8E44AD", text: "#FFFFFF" },
  exam: { bg: "#C0392B", text: "#FFFFFF" },
};

export default function InstructorHomeScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { profile, fullName } = useInstructorProfile();
  const { debounce } = useDebouncePress();

  const [refreshing, setRefreshing] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(1); // Tuesday selected

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // TODO: Refetch data
    setTimeout(() => setRefreshing(false), 1500);
  }, []);

  // Generate week days
  const weekDays = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

    return Array.from({ length: 5 }, (_, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      const dayNames = ["Mo", "Di", "Mi", "Do", "Fr"];
      const hasLessons = [true, true, true, true, false][i]; // Mock data
      return {
        dayShort: dayNames[i],
        dayNumber: date.getDate(),
        hasLessons,
        isToday: i === 1, // Mock: Tuesday is today
      };
    });
  }, []);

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

  // Mock stats
  const stats = {
    totalLessons: 5,
    completed: 2,
    remaining: 3,
  };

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
        </View>

        {/* Week Calendar */}
        <View style={styles.weekSection}>
          <View style={styles.weekHeader}>
            <Text style={styles.weekTitle}>{t("instructor.home.thisWeek")}</Text>
            <Pressable onPress={debounce(() => router.push("/(instructor)/(tabs)/schedule"))}>
              <Calendar size={22} color={colors.primary} />
            </Pressable>
          </View>

          <View style={styles.weekDays}>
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
          </View>
        </View>

        {/* Quick Actions */}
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

        {/* Upcoming Lessons */}
        <View style={styles.upcomingSection}>
          <View style={styles.upcomingHeader}>
            <Text style={styles.upcomingTitle}>{t("instructor.home.upcomingLessons")}</Text>
            <Pressable onPress={debounce(() => router.push("/(instructor)/(tabs)/schedule"))}>
              <Text style={styles.viewAllText}>{t("instructor.home.viewAll")}</Text>
            </Pressable>
          </View>

          <View style={styles.lessonsList}>
            {MOCK_LESSONS.map((lesson) => (
              <Pressable
                key={lesson.id}
                style={[styles.lessonCard, lesson.isNow && styles.lessonCardActive]}
                onPress={debounce(() => router.push(`/(instructor)/lessons/${lesson.id}`))}
              >
                <Avatar source={lesson.studentImage} name={lesson.studentName} size="lg" />

                <View style={styles.lessonInfo}>
                  <Text style={styles.lessonStudentName}>{lesson.studentName}</Text>
                  <View style={styles.lessonTimeRow}>
                    <Clock size={14} color={colors.textSecondary} />
                    <Text style={styles.lessonTime}>
                      {lesson.startTime} - {lesson.endTime}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.lessonTypeBadge,
                      {
                        backgroundColor: LESSON_TYPE_COLORS[lesson.type]?.bg || colors.primary,
                      },
                    ]}
                  >
                    <Text style={styles.lessonTypeText}>{lesson.typeLabel}</Text>
                  </View>
                </View>

                {lesson.isNow ? (
                  <Text style={styles.nowIndicator}>{t("instructor.home.now")}</Text>
                ) : (
                  <Pressable style={styles.moreButton}>
                    <MoreHorizontal size={20} color={colors.textSecondary} />
                  </Pressable>
                )}
              </Pressable>
            ))}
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
  weekDays: {
    flexDirection: "row",
    justifyContent: "space-between",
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
}));
