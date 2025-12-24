/**
 * Instructor Dashboard
 * Overview with today's schedule and pending requests
 */

import { View, Text, ScrollView, RefreshControl } from "react-native";
import { useState, useCallback } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Calendar, Users, Clock, Bell, ChevronRight } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { Card, Button, Avatar, Badge } from "@/components/ui";
import { createThemedStyles } from "@/styles";

export default function InstructorDashboard() {
  const styles = useScreenStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();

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
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              {t("instructor.dashboard.greeting", {
                name: user?.firstName || "",
              })}
            </Text>
            <Text style={styles.title}>{t("instructor.dashboard.title")}</Text>
          </View>
          <Avatar source={user?.profileImage} name={fullName} size="lg" />
        </View>

        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Card padding="base" onPress={() => router.push("/(instructor)/requests")}>
              <View style={styles.statContent}>
                <View style={[styles.statIcon, styles.warningIconBg]}>
                  <Bell size={20} color={styles.warning.color} />
                </View>
                <Text style={styles.statNumber}>{stats.pendingRequests}</Text>
                <Text style={styles.statLabel}>{t("instructor.dashboard.pendingRequests")}</Text>
              </View>
            </Card>
          </View>

          <View style={styles.statItem}>
            <Card padding="base" onPress={() => router.push("/(instructor)/(tabs)/students")}>
              <View style={styles.statContent}>
                <View style={[styles.statIcon, styles.primaryIconBg]}>
                  <Users size={20} color={styles.primary.color} />
                </View>
                <Text style={styles.statNumber}>{stats.activeStudents}</Text>
                <Text style={styles.statLabel}>{t("instructor.dashboard.studentsActive")}</Text>
              </View>
            </Card>
          </View>

          <View style={styles.statItem}>
            <Card padding="base" onPress={() => router.push("/(instructor)/(tabs)/schedule")}>
              <View style={styles.statContent}>
                <View style={[styles.statIcon, styles.successIconBg]}>
                  <Clock size={20} color={styles.success.color} />
                </View>
                <Text style={styles.statNumber}>{stats.lessonsThisWeek}</Text>
                <Text style={styles.statLabel}>{t("instructor.dashboard.lessonsThisWeek")}</Text>
              </View>
            </Card>
          </View>
        </View>

        {/* Today's Schedule */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t("instructor.dashboard.todaySchedule")}</Text>
            <Card
              padding="none"
              variant="ghost"
              onPress={() => router.push("/(instructor)/(tabs)/schedule")}
            >
              <View style={styles.viewAllButton}>
                <Text style={styles.viewAllText}>{t("common.all")}</Text>
                <ChevronRight size={16} color={styles.primary.color} />
              </View>
            </Card>
          </View>

          {todaySchedule.length > 0 ? (
            <View style={styles.lessonsList}>
              {todaySchedule.map((lesson) => (
                <Card
                  key={lesson.id}
                  padding="base"
                  onPress={() => router.push(`/(instructor)/lessons/${lesson.id}`)}
                >
                  <View style={styles.lessonItem}>
                    <View style={styles.lessonIndicator} />
                    <View style={styles.lessonDetails}>
                      <Text style={styles.lessonTime}>{lesson.time}</Text>
                      <Text style={styles.lessonStudent}>{lesson.student}</Text>
                      <Text style={styles.lessonType}>{lesson.type}</Text>
                    </View>
                    <Badge label={t("status.confirmed")} variant="success" size="sm" />
                  </View>
                </Card>
              ))}
            </View>
          ) : (
            <Card padding="xl">
              <View style={styles.emptyState}>
                <Calendar size={40} color={styles.textSecondary.color} />
                <Text style={styles.emptyStateText}>{t("instructor.dashboard.noToday")}</Text>
              </View>
            </Card>
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("instructor.dashboard.quickActions")}</Text>
          <View style={styles.actionsRow}>
            <View style={styles.actionItem}>
              <Button
                title={t("instructor.availability.title")}
                variant="outline"
                onPress={() => router.push("/(instructor)/availability")}
                fullWidth
              />
            </View>
            <View style={styles.actionItem}>
              <Button
                title={t("instructor.requests.title")}
                variant="outline"
                onPress={() => router.push("/(instructor)/requests")}
                fullWidth
              />
            </View>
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
    paddingBottom: 48,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  greeting: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 4,
    color: colors.text,
  },
  statsContainer: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 32,
  },
  statItem: {
    flex: 1,
  },
  statContent: {
    alignItems: "center",
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  warningIconBg: {
    backgroundColor: colors.warning + "20",
  },
  primaryIconBg: {
    backgroundColor: colors.primary + "20",
  },
  successIconBg: {
    backgroundColor: colors.success + "20",
  },
  warning: {
    color: colors.warning,
  },
  primary: {
    color: colors.primary,
  },
  success: {
    color: colors.success,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 2,
    color: colors.textSecondary,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  viewAllButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 4,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.primary,
  },
  lessonsList: {
    gap: 8,
  },
  lessonItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  lessonIndicator: {
    width: 4,
    minHeight: 50,
    borderRadius: 2,
    marginRight: 16,
    backgroundColor: colors.primary,
  },
  lessonDetails: {
    flex: 1,
  },
  lessonTime: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 2,
    color: colors.text,
  },
  lessonStudent: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  lessonType: {
    fontSize: 14,
    marginTop: 2,
    color: colors.textSecondary,
  },
  emptyState: {
    alignItems: "center",
    gap: 16,
  },
  textSecondary: {
    color: colors.textSecondary,
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: "center",
    color: colors.textSecondary,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 8,
  },
  actionItem: {
    flex: 1,
  },
}));
