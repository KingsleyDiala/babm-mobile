/**
 * Student Lessons Screen
 * Shows upcoming and past lessons with tab navigation
 * Matches the mockup with tabs: "Anstehend" (Upcoming) and "Vergangene" (Past)
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  RefreshControl,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { BookOpen, Calendar, Clock } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { EmptyState, Skeleton, SkeletonText, SkeletonBox, Avatar } from "@/components/ui";
import { StudentLessonCard } from "@/components/student";
import { useAuth } from "@/hooks/useAuth";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type TabType = "upcoming" | "past";

interface LessonData {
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
}

export default function StudentLessonsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();

  const [activeTab, setActiveTab] = useState<TabType>("upcoming");
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const tabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations
  useEffect(() => {
    const animations = [headerAnim, tabsAnim, contentAnim];

    const createFadeIn = (anim: Animated.Value, delay: number) => {
      return Animated.timing(anim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      });
    };

    Animated.parallel(animations.map((anim, index) => createFadeIn(anim, index * 80))).start();

    // Simulate loading
    setTimeout(() => setIsLoading(false), 600);
  }, [headerAnim, tabsAnim, contentAnim]);

  // Animate tab indicator when active tab changes
  useEffect(() => {
    Animated.spring(tabIndicatorAnim, {
      toValue: activeTab === "upcoming" ? 0 : 1,
      tension: 300,
      friction: 30,
      useNativeDriver: true,
    }).start();
  }, [activeTab, tabIndicatorAnim]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Refetch lessons data
    setTimeout(() => setRefreshing(false), 1500);
  }, []);

  const handleTabPress = (tab: TabType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveTab(tab);
  };

  const handleLessonPress = (lessonId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/lessons/${lessonId}` as never);
  };

  // Mock data - replace with actual API data
  const upcomingLessons: LessonData[] = [
    {
      id: "1",
      dateLabel: t("common.tomorrow"),
      fullDate: "25. Okt. 2023",
      timeRange: "14:00 - 15:30 Uhr",
      type: "Autobahnpraxis",
      duration: "1,5 Std.",
      instructor: {
        name: "James Mitchell",
        role: t("student.lessons.instructor"),
      },
      location: "Hauptstraße 123, Innenstadt",
      status: "confirmed",
      indicatorColor: colors.success,
    },
    {
      id: "2",
      dateLabel: "Freitag",
      fullDate: "27. Okt. 2023",
      timeRange: "10:00 - 11:00 Uhr",
      type: "Stadtfahrpraxis",
      duration: "1 Std.",
      instructor: {
        name: "James Mitchell",
        role: t("student.lessons.instructor"),
      },
      location: "Bahnhofstraße 45, Zentrum",
      status: "planned",
      indicatorColor: colors.primary,
    },
    {
      id: "3",
      dateLabel: "Sonntag",
      fullDate: "29. Okt. 2023",
      timeRange: "15:00 - 16:00 Uhr",
      type: "Parallelparken",
      duration: "1 Std.",
      instructor: {
        name: "James Mitchell",
        role: t("student.lessons.instructor"),
      },
      location: "Parkplatz Mitte, Einkaufszentrum",
      status: "planned",
      indicatorColor: colors.primary,
    },
    {
      id: "4",
      dateLabel: "Mittwoch",
      fullDate: "1. Nov. 2023",
      timeRange: "16:00 - 18:00 Uhr",
      type: "Prüfungsvorbereitung",
      duration: "2 Std.",
      instructor: {
        name: "James Mitchell",
        role: t("student.lessons.instructor"),
      },
      location: "Hauptstraße 123, Innenstadt",
      status: "important",
      indicatorColor: colors.warning,
    },
  ];

  const pastLessons: LessonData[] = [
    {
      id: "p1",
      dateLabel: "Montag",
      fullDate: "16. Okt. 2023",
      timeRange: "10:00 - 11:30 Uhr",
      type: "Grundfahrstunde",
      duration: "1,5 Std.",
      instructor: {
        name: "James Mitchell",
        role: t("student.lessons.instructor"),
      },
      location: "Hauptstraße 123, Innenstadt",
      status: "completed",
      indicatorColor: colors.textSecondary,
    },
    {
      id: "p2",
      dateLabel: "Donnerstag",
      fullDate: "12. Okt. 2023",
      timeRange: "14:00 - 15:30 Uhr",
      type: "Stadtfahrpraxis",
      duration: "1,5 Std.",
      instructor: {
        name: "James Mitchell",
        role: t("student.lessons.instructor"),
      },
      location: "Bahnhofstraße 45, Zentrum",
      status: "completed",
      indicatorColor: colors.textSecondary,
    },
    {
      id: "p3",
      dateLabel: "Dienstag",
      fullDate: "10. Okt. 2023",
      timeRange: "09:00 - 10:00 Uhr",
      type: "Einparken",
      duration: "1 Std.",
      instructor: {
        name: "James Mitchell",
        role: t("student.lessons.instructor"),
      },
      location: "Parkplatz Nord",
      status: "completed",
      indicatorColor: colors.textSecondary,
    },
  ];

  const currentLessons = activeTab === "upcoming" ? upcomingLessons : pastLessons;
  const tabWidth = (SCREEN_WIDTH - 32) / 2;

  // Tab indicator translation
  const indicatorTranslateX = tabIndicatorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });

  // Skeleton loading state
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.headerSection}>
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
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <Animated.View style={[styles.headerSection, { opacity: headerAnim }]}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>{t("student.lessons.title")}</Text>
          <Text style={styles.subtitle}>{t("student.lessons.subtitle")}</Text>
        </View>
        <View style={styles.avatarContainer}>
          <Avatar source={user?.profileImage} name={fullName} size="lg" isLoading={isLoading} />
        </View>
      </Animated.View>

      {/* Tabs */}
      <Animated.View style={[styles.tabsContainer, { opacity: tabsAnim }]}>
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
      <Animated.View style={[styles.contentContainer, { opacity: contentAnim }]}>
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
          {currentLessons.length === 0 ? (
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
                <StudentLessonCard lesson={lesson} onPress={() => handleLessonPress(lesson.id)} />
              </Animated.View>
            ))
          )}
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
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
    paddingBottom: 32,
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
}));
