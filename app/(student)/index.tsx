/**
 * Student Dashboard
 * Overview with upcoming lessons and quick stats
 */

import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { useAtomValue } from "jotai";
import { SafeAreaView } from "react-native-safe-area-context";
import { Calendar, Clock, TrendingUp, Plus } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { authUserAtom } from "@/store";
import { Card, Button, Avatar, Badge } from "@/components/ui";
import { spacing, textStyles, iconSizes, borderRadius } from "@/theme";

export default function StudentDashboard() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const user = useAtomValue(authUserAtom);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // TODO: Refetch data
    setTimeout(() => setRefreshing(false), 1500);
  }, []);

  const handleBookLesson = () => {
    router.push("/(student)/booking");
  };

  // Mock data - replace with actual API data
  const stats = {
    totalHours: 12,
    completedLessons: 8,
    progress: 35,
  };

  const upcomingLessons = [
    {
      id: "1",
      date: "Mo, 25. Dez",
      time: "10:00 - 11:30",
      type: "Normale Fahrstunde",
      instructor: "Hans Müller",
      status: "confirmed",
    },
    {
      id: "2",
      date: "Mi, 27. Dez",
      time: "14:00 - 15:30",
      type: "Autobahnfahrt",
      instructor: "Hans Müller",
      status: "pending",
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
        <View style={styles.header}>
          <View style={styles.greeting}>
            <Text style={[styles.greetingText, { color: colors.textSecondary }]}>
              {t("student.dashboard.greeting", { name: user?.firstName || "" })}
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("student.dashboard.title")}
            </Text>
          </View>
          <Avatar
            source={user?.profileImage}
            name={`${user?.firstName} ${user?.lastName}`}
            size="lg"
          />
        </View>

        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <Card style={styles.statCard} padding="base">
            <Clock size={iconSizes.base} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.totalHours}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t("student.dashboard.totalHours")}
            </Text>
          </Card>

          <Card style={styles.statCard} padding="base">
            <Calendar size={iconSizes.base} color={colors.success} />
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.completedLessons}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t("student.dashboard.completedLessons")}
            </Text>
          </Card>

          <Card style={styles.statCard} padding="base">
            <TrendingUp size={iconSizes.base} color={colors.warning} />
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.progress}%</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t("student.dashboard.progress")}
            </Text>
          </Card>
        </View>

        {/* Book Lesson Button */}
        <Button
          title={t("student.dashboard.bookNow")}
          onPress={handleBookLesson}
          fullWidth
          leftIcon={<Plus size={iconSizes.md} color={colors.common.white} />}
          style={styles.bookButton}
        />

        {/* Upcoming Lessons */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t("student.dashboard.upcomingLessons")}
          </Text>

          {upcomingLessons.length > 0 ? (
            <View style={styles.lessonsList}>
              {upcomingLessons.map((lesson) => (
                <Card
                  key={lesson.id}
                  style={styles.lessonCard}
                  onPress={() => router.push(`/(student)/lessons/${lesson.id}`)}
                >
                  <View style={styles.lessonHeader}>
                    <View>
                      <Text style={[styles.lessonDate, { color: colors.text }]}>{lesson.date}</Text>
                      <Text style={[styles.lessonTime, { color: colors.textSecondary }]}>
                        {lesson.time}
                      </Text>
                    </View>
                    <Badge
                      label={
                        lesson.status === "confirmed" ? t("status.confirmed") : t("status.pending")
                      }
                      variant={lesson.status === "confirmed" ? "success" : "warning"}
                      size="sm"
                    />
                  </View>
                  <View style={styles.lessonDetails}>
                    <Text style={[styles.lessonType, { color: colors.text }]}>{lesson.type}</Text>
                    <Text style={[styles.lessonInstructor, { color: colors.textSecondary }]}>
                      {lesson.instructor}
                    </Text>
                  </View>
                </Card>
              ))}
            </View>
          ) : (
            <Card style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t("student.dashboard.noUpcoming")}
              </Text>
            </Card>
          )}
        </View>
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
  greeting: {},
  greetingText: {
    ...textStyles.bodySmall,
  },
  title: {
    ...textStyles.h3,
    marginTop: spacing.xs,
  },
  statsContainer: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
  },
  statValue: {
    ...textStyles.h3,
    marginTop: spacing.xs,
  },
  statLabel: {
    ...textStyles.captionSmall,
    textAlign: "center",
  },
  bookButton: {
    marginBottom: spacing.xl,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...textStyles.h5,
    marginBottom: spacing.md,
  },
  lessonsList: {
    gap: spacing.md,
  },
  lessonCard: {
    padding: spacing.base,
  },
  lessonHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.md,
  },
  lessonDate: {
    ...textStyles.h6,
  },
  lessonTime: {
    ...textStyles.caption,
    marginTop: spacing["2xs"],
  },
  lessonDetails: {},
  lessonType: {
    ...textStyles.body,
    fontWeight: "500",
  },
  lessonInstructor: {
    ...textStyles.caption,
    marginTop: spacing["2xs"],
  },
  emptyCard: {
    padding: spacing.xl,
    alignItems: "center",
  },
  emptyText: {
    ...textStyles.body,
    textAlign: "center",
  },
});
