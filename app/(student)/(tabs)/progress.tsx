/**
 * Student Progress Screen
 * Shows overall progress, skills, milestones, and areas for improvement
 * Uses real data from the backend via useStudentProgress hook
 */

import { useRef, useEffect, useCallback } from "react";
import { View, Text, ScrollView, Animated, RefreshControl, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  TrendingUp,
  Clock,
  Award,
  Target,
  Car,
  CheckCircle,
  Navigation,
  ParkingSquare,
  Moon,
  TreePine,
  BookOpen,
  Trophy,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import {
  SectionHeader,
  ProgressBar,
  Skeleton,
  SkeletonText,
  SkeletonBox,
  Avatar,
  BlurredHeaderScreen,
} from "@/components/ui";
import { SkillProgressCard, MilestoneCard, ImprovementCard } from "@/components/student";
import { useAuth } from "@/hooks/useAuth";
import {
  useStudentProgress,
  getMilestoneIconColor,
  type SkillProgress,
  type Milestone,
  type MilestoneIconType,
} from "@/hooks/useStudentProgress";

// Get icon component for skill type
function getSkillIcon(type: string, color: string, size = 18) {
  switch (type) {
    case "PRACTICAL":
      return <Car size={size} color={color} />;
    case "SPECIAL_HIGHWAY":
      return <Navigation size={size} color={color} />;
    case "SPECIAL_RURAL":
      return <TreePine size={size} color={color} />;
    case "SPECIAL_NIGHT":
      return <Moon size={size} color={color} />;
    default:
      return <Car size={size} color={color} />;
  }
}

// Get icon component for milestone type
function getMilestoneIcon(iconType: MilestoneIconType, size = 20) {
  const color = "#FFFFFF";
  switch (iconType) {
    case "car":
      return <Car size={size} color={color} />;
    case "highway":
      return <Navigation size={size} color={color} />;
    case "moon":
      return <Moon size={size} color={color} />;
    case "tree":
      return <TreePine size={size} color={color} />;
    case "book":
      return <BookOpen size={size} color={color} />;
    case "trophy":
      return <Trophy size={size} color={color} />;
    default:
      return <Car size={size} color={color} />;
  }
}

export default function StudentProgressScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();
  const insets = useSafeAreaInsets();

  // Fetch real progress data
  const {
    overallProgress,
    drivingHours,
    lessonsCompleted,
    skillsMastered,
    examReadiness,
    skills,
    milestones,
    focusAreas,
    isLoading,
    isFetching,
    refetch,
    getSkillName,
    getSkillStatusLabel,
    getSkillStatusColor,
    getMilestoneTitle,
    getMilestoneMessage,
    formatMilestoneDate,
    getFocusAreaName,
    getProgressMessage,
  } = useStudentProgress();

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const overallAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const skillsAnim = useRef(new Animated.Value(0)).current;
  const milestonesAnim = useRef(new Animated.Value(0)).current;
  const focusAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations when data is loaded
  useEffect(() => {
    if (!isLoading) {
      const animations = [
        headerAnim,
        overallAnim,
        statsAnim,
        skillsAnim,
        milestonesAnim,
        focusAnim,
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
    }
  }, [isLoading, headerAnim, overallAnim, statsAnim, skillsAnim, milestonesAnim, focusAnim]);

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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
  }, [refetch]);

  const handlePracticePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/booking" as never);
  };

  // Navigate to profile screen
  const handleAvatarPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(student)/profile/personal-info" as never);
  }, []);

  // Transform skill data for display
  const transformedSkills = skills.map((skill: SkillProgress) => ({
    id: skill.id,
    icon: getSkillIcon(skill.type, getSkillStatusColor(skill.status)),
    name: getSkillName(skill),
    status: getSkillStatusLabel(skill.status),
    progress: skill.progress,
    skillStatus: skill.status,
  }));

  // Transform milestone data for display
  const transformedMilestones = milestones.map((milestone: Milestone) => ({
    id: milestone.id,
    icon: getMilestoneIcon(milestone.iconType),
    iconBgColor: getMilestoneIconColor(milestone.iconType),
    title: getMilestoneTitle(milestone),
    completedDate: formatMilestoneDate(milestone.completedAt),
    message: getMilestoneMessage(milestone),
  }));

  // Transform focus areas for display
  const transformedFocusAreas = focusAreas.map((area) => ({
    icon: <ParkingSquare size={14} color={colors.error} />,
    name: getFocusAreaName(area),
    progress: area.progress,
  }));

  // Skeleton loading state
  if (isLoading) {
    return (
      <BlurredHeaderScreen showHeader={false} scrollable={false} contentPadding={0}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Skeleton */}
          <View style={styles.headerSection}>
            <SkeletonText width={120} height={28} style={{ marginBottom: 4 }} />
            <SkeletonText width={200} height={14} />
          </View>

          {/* Overall Progress Skeleton */}
          <View style={styles.overallCard}>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 16 }}
            >
              <SkeletonText width={120} height={18} />
              <SkeletonText width={40} height={18} />
            </View>
            <SkeletonBox width="100%" height={12} borderRadius={6} />
            <SkeletonText width={160} height={14} style={{ marginTop: 12 }} />
          </View>

          {/* Stats Skeleton */}
          <View style={styles.statsGrid}>
            {[1, 2, 3, 4].map((i) => (
              <View key={i} style={styles.statCard}>
                <SkeletonBox width={36} height={36} borderRadius={18} />
                <SkeletonText width={30} height={24} style={{ marginTop: 8 }} />
                <SkeletonText width={60} height={12} style={{ marginTop: 4 }} />
              </View>
            ))}
          </View>

          {/* Skills Skeleton */}
          <View style={styles.section}>
            <SkeletonText width={100} height={18} style={{ marginBottom: 12 }} />
            {[1, 2, 3].map((i) => (
              <View key={i} style={styles.skillCardSkeleton}>
                <View
                  style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Skeleton circle height={36} style={{ marginRight: 12 }} />
                    <View>
                      <SkeletonText width={100} height={14} style={{ marginBottom: 4 }} />
                      <SkeletonText width={60} height={12} />
                    </View>
                  </View>
                  <SkeletonText width={40} height={14} />
                </View>
                <SkeletonBox width="100%" height={6} borderRadius={3} />
              </View>
            ))}
          </View>
        </ScrollView>
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen showHeader={false} scrollable={false} contentPadding={0}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Header */}
        <Animated.View style={[styles.headerSection, getAnimatedStyle(headerAnim)]}>
          <View style={styles.headerContent}>
            <Text style={styles.title}>{t("student.progress.title")}</Text>
            <Text style={styles.subtitle}>{t("student.progress.subtitle")}</Text>
          </View>
          <Pressable style={styles.avatarContainer} onPress={handleAvatarPress}>
            <Avatar source={user?.profileImage} name={fullName} size="lg" isLoading={false} />
          </Pressable>
        </Animated.View>

        {/* Overall Progress Card */}
        <Animated.View style={[styles.overallCard, getAnimatedStyle(overallAnim)]}>
          <View style={styles.overallHeader}>
            <Text style={styles.overallTitle}>{t("student.progress.overallProgress")}</Text>
            <Text style={styles.overallValue}>{overallProgress}%</Text>
          </View>
          <ProgressBar progress={overallProgress} size="lg" variant="primary" />
          <Text style={styles.overallMessage}>{getProgressMessage()}</Text>
        </Animated.View>

        {/* Stats Grid */}
        <Animated.View style={[styles.statsGrid, getAnimatedStyle(statsAnim)]}>
          <View style={styles.statCard}>
            <View style={[styles.statIconBg, { backgroundColor: `${colors.primary}15` }]}>
              <Clock size={18} color={colors.primary} />
            </View>
            <Text style={styles.statValue}>{drivingHours}</Text>
            <Text style={styles.statLabel}>{t("student.progress.drivingHours")}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIconBg, { backgroundColor: `${colors.success}15` }]}>
              <CheckCircle size={18} color={colors.success} />
            </View>
            <Text style={styles.statValue}>{lessonsCompleted}</Text>
            <Text style={styles.statLabel}>{t("student.progress.lessonsCompleted")}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIconBg, { backgroundColor: `${colors.warning}15` }]}>
              <Award size={18} color={colors.warning} />
            </View>
            <Text style={styles.statValue}>{skillsMastered}</Text>
            <Text style={styles.statLabel}>{t("student.progress.skillsMastered")}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIconBg, { backgroundColor: `${colors.info}15` }]}>
              <Target size={18} color={colors.info} />
            </View>
            <Text style={styles.statValue}>{examReadiness}%</Text>
            <Text style={styles.statLabel}>{t("student.progress.examReadiness")}</Text>
          </View>
        </Animated.View>

        {/* Skills Section */}
        {transformedSkills.length > 0 && (
          <Animated.View style={[styles.section, getAnimatedStyle(skillsAnim)]}>
            <SectionHeader title={t("student.progress.skills")} />
            {transformedSkills.map((skill) => (
              <SkillProgressCard
                key={skill.id}
                icon={skill.icon}
                name={skill.name}
                status={skill.status}
                progress={skill.progress}
                skillStatus={skill.skillStatus}
              />
            ))}
          </Animated.View>
        )}

        {/* Milestones Section */}
        {transformedMilestones.length > 0 && (
          <Animated.View style={[styles.section, getAnimatedStyle(milestonesAnim)]}>
            <SectionHeader title={t("student.progress.milestonesTitle")} />
            {transformedMilestones.map((milestone) => (
              <MilestoneCard
                key={milestone.id}
                icon={milestone.icon}
                iconBgColor={milestone.iconBgColor}
                title={milestone.title}
                completedDate={milestone.completedDate}
                message={milestone.message}
              />
            ))}
          </Animated.View>
        )}

        {/* Focus Areas Section */}
        {transformedFocusAreas.length > 0 && (
          <Animated.View style={[styles.section, getAnimatedStyle(focusAnim)]}>
            <SectionHeader title={t("student.progress.focusAreas")} />
            <ImprovementCard
              title={t("student.progress.needsPractice")}
              subtitle={t("student.progress.focusAreasSubtitle")}
              areas={transformedFocusAreas}
              actionText={t("student.progress.practiceNow")}
              onAction={handlePracticePress}
            />
          </Animated.View>
        )}

        {/* Empty state when no data */}
        {transformedSkills.length === 0 &&
          transformedMilestones.length === 0 &&
          transformedFocusAreas.length === 0 && (
            <View style={styles.emptyState}>
              <TrendingUp size={48} color={colors.textSecondary} />
              <Text style={styles.emptyStateTitle}>{t("student.progress.justGettingStarted")}</Text>
              <Text style={styles.emptyStateSubtitle}>{t("student.progress.subtitle")}</Text>
            </View>
          )}
      </ScrollView>
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
  },
  headerSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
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
  overallCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  overallHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  overallTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  overallValue: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.primary,
  },
  overallMessage: {
    fontSize: 14,
    color: colors.success,
    fontWeight: "500",
    marginTop: 12,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: "47%",
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  statIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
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
    textAlign: "center",
  },
  section: {
    marginBottom: 24,
  },
  skillCardSkeleton: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginTop: 16,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
    textAlign: "center",
  },
}));
