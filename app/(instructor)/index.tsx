/**
 * Instructor Dashboard
 * Overview with today's schedule and pending requests
 */

import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { useAtomValue } from "jotai";
import { SafeAreaView } from "react-native-safe-area-context";
import { Calendar, Users, Clock, Bell, ChevronRight } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { authUserAtom } from "@/store";
import { Card, Button, Avatar, Badge } from "@/components/ui";
import { spacing, textStyles, iconSizes, borderRadius } from "@/theme";

export default function InstructorDashboard() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const user = useAtomValue(authUserAtom);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // TODO: Refetch data
    setTimeout(() => setRefreshing(false), 1500);
  }, []);

  // Mock data - replace with actual API data
  const stats = {
    pendingRequests: 3,
    activeStudents: 12,
    lessonsThisWeek: 15,
  };

  const todaySchedule = [
    {
      id: "1",
      time: "09:00 - 10:30",
      student: "Anna Schmidt",
      type: "Normale Fahrstunde",
      status: "confirmed",
    },
    {
      id: "2",
      time: "11:00 - 12:30",
      student: "Max Weber",
      type: "Autobahnfahrt",
      status: "confirmed",
    },
    {
      id: "3",
      time: "14:00 - 15:30",
      student: "Lisa Müller",
      type: "Nachtfahrt",
      status: "confirmed",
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
              {t("instructor.dashboard.greeting", {
                name: user?.firstName || "",
              })}
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("instructor.dashboard.title")}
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
          <Card
            style={styles.statCard}
            padding="base"
            onPress={() => router.push("/(instructor)/requests")}
          >
            <View style={[styles.statIcon, { backgroundColor: colors.warning + "20" }]}>
              <Bell size={iconSizes.md} color={colors.warning} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.pendingRequests}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t("instructor.dashboard.pendingRequests")}
            </Text>
          </Card>

          <Card
            style={styles.statCard}
            padding="base"
            onPress={() => router.push("/(instructor)/students")}
          >
            <View style={[styles.statIcon, { backgroundColor: colors.primary + "20" }]}>
              <Users size={iconSizes.md} color={colors.primary} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.activeStudents}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t("instructor.dashboard.studentsActive")}
            </Text>
          </Card>

          <Card
            style={styles.statCard}
            padding="base"
            onPress={() => router.push("/(instructor)/schedule")}
          >
            <View style={[styles.statIcon, { backgroundColor: colors.success + "20" }]}>
              <Clock size={iconSizes.md} color={colors.success} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.lessonsThisWeek}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t("instructor.dashboard.lessonsThisWeek")}
            </Text>
          </Card>
        </View>

        {/* Today's Schedule */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("instructor.dashboard.todaySchedule")}
            </Text>
            <Card
              padding="none"
              variant="ghost"
              onPress={() => router.push("/(instructor)/schedule")}
              style={styles.viewAllButton}
            >
              <Text style={[styles.viewAllText, { color: colors.secondary }]}>
                {t("common.all")}
              </Text>
              <ChevronRight size={iconSizes.sm} color={colors.secondary} />
            </Card>
          </View>

          {todaySchedule.length > 0 ? (
            <View style={styles.lessonsList}>
              {todaySchedule.map((lesson, index) => (
                <Card
                  key={lesson.id}
                  style={styles.lessonCard}
                  onPress={() => router.push(`/(instructor)/lessons/${lesson.id}`)}
                >
                  <View style={styles.lessonRow}>
                    <View style={[styles.timeIndicator, { backgroundColor: colors.secondary }]} />
                    <View style={styles.lessonContent}>
                      <Text style={[styles.lessonTime, { color: colors.text }]}>{lesson.time}</Text>
                      <Text style={[styles.lessonStudent, { color: colors.textSecondary }]}>
                        {lesson.student}
                      </Text>
                      <Text style={[styles.lessonType, { color: colors.textTertiary }]}>
                        {lesson.type}
                      </Text>
                    </View>
                    <Badge label={t("status.confirmed")} variant="success" size="sm" />
                  </View>
                </Card>
              ))}
            </View>
          ) : (
            <Card style={styles.emptyCard}>
              <Calendar size={iconSizes["2xl"]} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t("instructor.dashboard.noToday")}
              </Text>
            </Card>
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t("instructor.dashboard.quickActions")}
          </Text>
          <View style={styles.quickActions}>
            <Button
              title={t("instructor.availability.title")}
              variant="outline"
              onPress={() => router.push("/(instructor)/availability")}
              style={styles.actionButton}
            />
            <Button
              title={t("instructor.requests.title")}
              variant="outline"
              onPress={() => router.push("/(instructor)/requests")}
              style={styles.actionButton}
            />
          </View>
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
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  statValue: {
    ...textStyles.h4,
  },
  statLabel: {
    ...textStyles.captionSmall,
    textAlign: "center",
    marginTop: spacing["2xs"],
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...textStyles.h5,
  },
  viewAllButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.xs,
  },
  viewAllText: {
    ...textStyles.bodySmall,
    fontWeight: "500",
  },
  lessonsList: {
    gap: spacing.sm,
  },
  lessonCard: {
    padding: spacing.md,
  },
  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  timeIndicator: {
    width: 4,
    height: "100%",
    minHeight: 50,
    borderRadius: 2,
    marginRight: spacing.md,
  },
  lessonContent: {
    flex: 1,
  },
  lessonTime: {
    ...textStyles.label,
    marginBottom: spacing["2xs"],
  },
  lessonStudent: {
    ...textStyles.body,
    fontWeight: "500",
  },
  lessonType: {
    ...textStyles.caption,
    marginTop: spacing["2xs"],
  },
  emptyCard: {
    padding: spacing["2xl"],
    alignItems: "center",
    gap: spacing.md,
  },
  emptyText: {
    ...textStyles.body,
    textAlign: "center",
  },
  quickActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
