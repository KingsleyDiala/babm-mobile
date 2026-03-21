/**
 * Student Progress Screen
 * Shows overall progress, skills, milestones, and areas for improvement
 * Uses real data from the backend via useStudentProgress hook
 */

import { useRef, useEffect, useCallback, useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  Animated,
  RefreshControl,
  Pressable,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import Svg, { Circle } from "react-native-svg";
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
  BarChart3,
  XCircle,
  UserX,
  Calendar,
  ChevronRight,
  ClipboardList,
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
import {
  SkillProgressCard,
  MilestoneCard,
  ImprovementCard,
  RegulatoryStatusCard,
  RegulatoryStatusCardSkeleton,
} from "@/components/student";
import { useAuth } from "@/hooks/useAuth";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import {
  useStudentProgress,
  getMilestoneIconColor,
  type SkillProgress,
  type Milestone,
  type MilestoneIconType,
} from "@/hooks/useStudentProgress";
import { useStudentClassesProgress } from "@/hooks/useStudentClassesProgress";
import { useStudentLessons } from "@/hooks/useStudentLessons";
import { useRegulatoryStatus } from "@/hooks/useRegulatoryStatus";
import { useAdkSettings } from "@/hooks/useAdkProgress";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Circular Progress Component
function CircularProgress({
  progress,
  size = 80,
  strokeWidth = 8,
  progressColor,
  backgroundColor,
}: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  progressColor: string;
  backgroundColor: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <Svg width={size} height={size}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={backgroundColor}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={progressColor}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        rotation="-90"
        origin={`${size / 2}, ${size / 2}`}
      />
    </Svg>
  );
}

// Animated Progress Bar Component
function AnimatedProgressBar({
  progress,
  color,
  height = 8,
  borderRadius = 4,
}: {
  progress: number;
  color: string;
  height?: number;
  borderRadius?: number;
}) {
  const animatedWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(animatedWidth, {
      toValue: Math.min(progress, 100),
      useNativeDriver: false,
      tension: 50,
      friction: 8,
    }).start();
  }, [progress, animatedWidth]);

  return (
    <Animated.View
      style={{
        height,
        borderRadius,
        backgroundColor: color,
        width: animatedWidth.interpolate({
          inputRange: [0, 100],
          outputRange: ["0%", "100%"],
        }),
      }}
    />
  );
}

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
  const { profile } = useStudentProfile();
  const { settings: adkSettings } = useAdkSettings();
  const profileImageUrl = profile?.image?.url || user?.profileImage;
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

  // Training progress per class
  const {
    classBreakdowns,
    overallProgress: trainingOverallProgress,
    isFetching: isTrainingFetching,
    refetch: refetchTraining,
    getStatusColor,
  } = useStudentClassesProgress({
    studentId: user?.entityId || "",
    enabled: !!user?.entityId,
  });

  // Lessons for attendance stats
  const {
    lessons: allLessons,
    isFetching: isLessonsFetching,
    refetch: refetchLessons,
  } = useStudentLessons({ status: "all" });

  // Selected class index for training progress tabs
  const [selectedClassIndex, setSelectedClassIndex] = useState(0);

  // Regulatory status for currently selected class
  const selectedClassId = classBreakdowns[selectedClassIndex]?.classId || "";
  const {
    status: regulatoryStatus,
    isLoading: isRegulatoryLoading,
    refetch: refetchRegulatory,
  } = useRegulatoryStatus({
    studentId: user?.entityId || "",
    classId: selectedClassId,
    enabled: !!user?.entityId && !!selectedClassId,
  });

  // Compute attendance statistics from lessons
  const attendanceStats = useMemo(() => {
    const completed = allLessons.filter((l) => l.status === "COMPLETED").length;
    const cancelled = allLessons.filter((l) => l.status === "CANCELLED").length;
    const noShow = allLessons.filter((l) => l.status === "NO_SHOW").length;
    const past = completed + cancelled + noShow;
    return {
      completedLessons: completed,
      cancelledLessons: cancelled,
      noShowLessons: noShow,
      totalLessons: allLessons.length,
      attendanceRate: past > 0 ? Math.round((completed / past) * 100) : 100,
    };
  }, [allLessons]);

  // Compute course hours from training progress
  const courseHours = useMemo(() => {
    const totalCompleted = classBreakdowns.reduce((sum, b) => sum + b.totalCompleted, 0);
    const totalMandatory = classBreakdowns.reduce((sum, b) => sum + b.totalMandatory, 0);
    const remaining = Math.max(totalMandatory - totalCompleted, 0);
    const progressPct =
      totalMandatory > 0 ? Math.min(Math.round((totalCompleted / totalMandatory) * 100), 100) : 0;
    return { totalCompleted, totalMandatory, remaining, progressPct };
  }, [classBreakdowns]);

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const overallAnim = useRef(new Animated.Value(0)).current;
  const courseOverviewAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const trainingProgressAnim = useRef(new Animated.Value(0)).current;
  const attendanceAnim = useRef(new Animated.Value(0)).current;
  const skillsAnim = useRef(new Animated.Value(0)).current;
  const milestonesAnim = useRef(new Animated.Value(0)).current;
  const focusAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations when data is loaded
  useEffect(() => {
    if (!isLoading) {
      const animations = [
        headerAnim,
        overallAnim,
        courseOverviewAnim,
        statsAnim,
        trainingProgressAnim,
        attendanceAnim,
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
  }, [
    isLoading,
    headerAnim,
    overallAnim,
    courseOverviewAnim,
    statsAnim,
    trainingProgressAnim,
    attendanceAnim,
    skillsAnim,
    milestonesAnim,
    focusAnim,
  ]);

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
    await Promise.all([refetch(), refetchTraining(), refetchLessons(), refetchRegulatory()]);
  }, [refetch, refetchTraining, refetchLessons, refetchRegulatory]);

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

          {/* Course Overview Skeleton */}
          <View style={styles.courseOverviewCard}>
            <SkeletonText width={140} height={18} style={{ marginBottom: 16 }} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 20 }}>
              <SkeletonBox width={100} height={100} borderRadius={50} />
              <View style={{ flex: 1 }}>
                <SkeletonText width={120} height={32} style={{ marginBottom: 8 }} />
                <SkeletonText width={100} height={14} />
              </View>
            </View>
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

          {/* Training Progress Skeleton */}
          <View style={styles.trainingProgressCard}>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 16 }}
            >
              <SkeletonText width={160} height={18} />
              <SkeletonBox width={50} height={28} borderRadius={12} />
            </View>
            {[1, 2, 3].map((i) => (
              <View key={i} style={{ marginBottom: 16 }}>
                <View
                  style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}
                >
                  <SkeletonText width={120} height={14} />
                  <SkeletonText width={40} height={14} />
                </View>
                <SkeletonBox width="100%" height={8} borderRadius={4} />
              </View>
            ))}
          </View>

          {/* Attendance Skeleton */}
          <View style={styles.attendanceCard}>
            <SkeletonText width={180} height={18} style={{ marginBottom: 16 }} />
            <SkeletonBox width="100%" height={10} borderRadius={5} style={{ marginBottom: 16 }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={{ alignItems: "center", flex: 1 }}>
                  <SkeletonBox width={40} height={40} borderRadius={12} />
                  <SkeletonText width={24} height={18} style={{ marginTop: 8 }} />
                  <SkeletonText width={50} height={11} style={{ marginTop: 4 }} />
                </View>
              ))}
            </View>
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
            refreshing={(isFetching || isTrainingFetching || isLessonsFetching) && !isLoading}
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
            <Avatar source={profileImageUrl} name={fullName} size="lg" isLoading={false} />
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

        {/* Course Overview Card */}
        {classBreakdowns.length > 0 && (
          <Animated.View style={[styles.courseOverviewCard, getAnimatedStyle(courseOverviewAnim)]}>
            <Text style={styles.courseOverviewTitle}>
              {t("student.progress.courseOverview.title")}
            </Text>
            <View style={styles.courseOverviewContent}>
              <View style={styles.circularProgressContainer}>
                <CircularProgress
                  progress={courseHours.progressPct}
                  size={100}
                  strokeWidth={10}
                  progressColor={colors.primary}
                  backgroundColor={colors.border}
                />
                <View style={styles.progressTextOverlay}>
                  <Text style={styles.progressPercentageText}>{courseHours.progressPct}%</Text>
                </View>
              </View>
              <View style={styles.courseOverviewDetails}>
                <Text style={styles.courseOverviewHours}>
                  <Text style={styles.courseOverviewHoursLarge}>{courseHours.totalCompleted}</Text>{" "}
                  {t("student.progress.courseOverview.ofHours", {
                    total: courseHours.totalMandatory,
                  })}
                </Text>
                <Text style={styles.courseOverviewRemaining}>
                  {courseHours.remaining} {t("student.progress.courseOverview.remainingHours")}
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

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

        {/* Regulatory Status Card */}
        {classBreakdowns.length > 0 &&
          (regulatoryStatus ? (
            <RegulatoryStatusCard
              status={regulatoryStatus}
              className={classBreakdowns[selectedClassIndex]?.className}
              style={{ marginBottom: 24 }}
            />
          ) : isRegulatoryLoading ? (
            <View style={{ marginBottom: 24 }}>
              <RegulatoryStatusCardSkeleton />
            </View>
          ) : null)}

        {/* ADK Navigation Card */}
        {adkSettings?.adk_enabled !== false && (
          <Pressable
            style={({ pressed }) => [styles.adkCard, pressed && { opacity: 0.85 }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/(student)/adk");
            }}
          >
            <View style={styles.adkCardIcon}>
              <ClipboardList size={22} color={colors.primary} />
            </View>
            <View style={styles.adkCardContent}>
              <Text style={styles.adkCardTitle}>{t("student.progress.adkCard.title")}</Text>
              <Text style={styles.adkCardSubtitle}>{t("student.progress.adkCard.subtitle")}</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        )}

        {/* Training Progress per Class */}
        {classBreakdowns.length > 0 && (
          <Animated.View
            style={[styles.trainingProgressCard, getAnimatedStyle(trainingProgressAnim)]}
          >
            <View style={styles.trainingProgressHeader}>
              <Text style={styles.trainingProgressTitle}>
                {t("student.progress.trainingProgress.title")}
              </Text>
              <View style={styles.trainingOverallBadge}>
                <Text style={styles.trainingOverallText}>{trainingOverallProgress}%</Text>
              </View>
            </View>

            {/* Class Selector Tabs */}
            {classBreakdowns.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.classTabsContainer}
                contentContainerStyle={styles.classTabsContent}
              >
                {classBreakdowns.map((cls, index) => {
                  const isSelected = selectedClassIndex === index;
                  const classComplete = cls.overallProgress >= 100;
                  return (
                    <Pressable
                      key={cls.classId}
                      style={[styles.classTab, isSelected && styles.classTabSelected]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        LayoutAnimation.configureNext({
                          duration: 250,
                          update: { type: LayoutAnimation.Types.spring, springDamping: 0.85 },
                        });
                        setSelectedClassIndex(index);
                      }}
                    >
                      <Text
                        style={[styles.classTabText, isSelected && styles.classTabTextSelected]}
                      >
                        {cls.className}
                      </Text>
                      {isSelected && (
                        <View
                          style={[
                            styles.classStatusBadge,
                            { backgroundColor: getStatusColor(classComplete) + "20" },
                          ]}
                        >
                          <Text
                            style={[
                              styles.classStatusText,
                              { color: getStatusColor(classComplete) },
                            ]}
                          >
                            {cls.overallProgress}%
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {/* Training Breakdown for Selected Class */}
            <View style={styles.trainingList}>
              {(() => {
                const selectedClass = classBreakdowns[selectedClassIndex] || classBreakdowns[0];
                if (!selectedClass || selectedClass.entries.length === 0) {
                  return (
                    <View style={styles.trainingEmptyState}>
                      <Text style={styles.trainingEmptyText}>
                        {t("student.progress.trainingProgress.noData")}
                      </Text>
                    </View>
                  );
                }

                return selectedClass.entries.map((entry) => {
                  if (entry.mandatoryHours === 0) return null;
                  const statusColor = getStatusColor(entry.isComplete);
                  return (
                    <View key={entry.id} style={styles.trainingRow}>
                      <View style={styles.trainingRowTop}>
                        <View style={styles.trainingRowLeft}>
                          <View
                            style={[styles.trainingStatusDot, { backgroundColor: statusColor }]}
                          />
                          <Text style={styles.trainingTypeName}>{entry.typeName}</Text>
                        </View>
                        <Text style={styles.trainingHoursText}>
                          {entry.completedHours}/{entry.mandatoryHours}h
                        </Text>
                      </View>
                      <View style={styles.trainingProgressBarBg}>
                        <AnimatedProgressBar
                          progress={entry.progress}
                          color={statusColor}
                          height={8}
                          borderRadius={4}
                        />
                      </View>
                    </View>
                  );
                });
              })()}
            </View>

            {/* Summary Stats Row */}
            {(() => {
              const selectedClass = classBreakdowns[selectedClassIndex] || classBreakdowns[0];
              if (!selectedClass) return null;
              const classComplete = selectedClass.overallProgress >= 100;
              return (
                <View style={styles.trainingSummaryRow}>
                  <View style={styles.trainingSummaryItem}>
                    <Text style={styles.trainingSummaryValue}>{selectedClass.totalCompleted}h</Text>
                    <Text style={styles.trainingSummaryLabel}>
                      {t("student.progress.trainingProgress.completed")}
                    </Text>
                  </View>
                  <View style={styles.trainingSummaryDivider} />
                  <View style={styles.trainingSummaryItem}>
                    <Text style={styles.trainingSummaryValue}>{selectedClass.totalMandatory}h</Text>
                    <Text style={styles.trainingSummaryLabel}>
                      {t("student.progress.trainingProgress.mandatory")}
                    </Text>
                  </View>
                  <View style={styles.trainingSummaryDivider} />
                  <View style={styles.trainingSummaryItem}>
                    <Text
                      style={[
                        styles.trainingSummaryValue,
                        { color: getStatusColor(classComplete) },
                      ]}
                    >
                      {selectedClass.overallProgress}%
                    </Text>
                    <Text style={styles.trainingSummaryLabel}>
                      {t("student.progress.trainingProgress.progress")}
                    </Text>
                  </View>
                </View>
              );
            })()}
          </Animated.View>
        )}

        {/* Attendance Statistics */}
        {attendanceStats.totalLessons > 0 && (
          <Animated.View style={[styles.attendanceCard, getAnimatedStyle(attendanceAnim)]}>
            <View style={styles.attendanceHeader}>
              <BarChart3 size={20} color={colors.primary} />
              <Text style={styles.attendanceCardTitle}>
                {t("student.progress.attendanceStats.title")}
              </Text>
            </View>

            {/* Attendance Rate Bar */}
            <View style={styles.attendanceRateSection}>
              <View style={styles.attendanceRateHeader}>
                <Text style={styles.attendanceRateLabel}>
                  {t("student.progress.attendanceStats.attendanceRate")}
                </Text>
                <Text
                  style={[
                    styles.attendanceRateValue,
                    {
                      color:
                        attendanceStats.attendanceRate >= 80
                          ? colors.success
                          : attendanceStats.attendanceRate >= 60
                            ? colors.warning
                            : colors.error,
                    },
                  ]}
                >
                  {attendanceStats.attendanceRate}%
                </Text>
              </View>
              <View style={styles.attendanceProgressBar}>
                <View
                  style={[
                    styles.attendanceProgressFill,
                    {
                      width: `${attendanceStats.attendanceRate}%`,
                      backgroundColor:
                        attendanceStats.attendanceRate >= 80
                          ? colors.success
                          : attendanceStats.attendanceRate >= 60
                            ? colors.warning
                            : colors.error,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Stats Grid */}
            <View style={styles.attendanceGrid}>
              <View style={styles.attendanceStat}>
                <View
                  style={[styles.attendanceStatIcon, { backgroundColor: colors.success + "15" }]}
                >
                  <CheckCircle size={18} color={colors.success} />
                </View>
                <Text style={styles.attendanceStatValue}>{attendanceStats.completedLessons}</Text>
                <Text style={styles.attendanceStatLabel}>
                  {t("student.progress.attendanceStats.completed")}
                </Text>
              </View>

              <View style={styles.attendanceStat}>
                <View
                  style={[styles.attendanceStatIcon, { backgroundColor: colors.warning + "15" }]}
                >
                  <XCircle size={18} color={colors.warning} />
                </View>
                <Text style={styles.attendanceStatValue}>{attendanceStats.cancelledLessons}</Text>
                <Text style={styles.attendanceStatLabel}>
                  {t("student.progress.attendanceStats.cancelled")}
                </Text>
              </View>

              <View style={styles.attendanceStat}>
                <View style={[styles.attendanceStatIcon, { backgroundColor: colors.error + "15" }]}>
                  <UserX size={18} color={colors.error} />
                </View>
                <Text style={styles.attendanceStatValue}>{attendanceStats.noShowLessons}</Text>
                <Text style={styles.attendanceStatLabel}>
                  {t("student.progress.attendanceStats.noShows")}
                </Text>
              </View>

              <View style={styles.attendanceStat}>
                <View
                  style={[styles.attendanceStatIcon, { backgroundColor: colors.primary + "15" }]}
                >
                  <Calendar size={18} color={colors.primary} />
                </View>
                <Text style={styles.attendanceStatValue}>{attendanceStats.totalLessons}</Text>
                <Text style={styles.attendanceStatLabel}>
                  {t("student.progress.attendanceStats.total")}
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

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
  // ADK Navigation Card
  adkCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  adkCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  adkCardContent: {
    flex: 1,
  },
  adkCardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  adkCardSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  skillCardSkeleton: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  // Course Overview Card
  courseOverviewCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  courseOverviewTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 16,
  },
  courseOverviewContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  circularProgressContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  progressTextOverlay: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  progressPercentageText: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  courseOverviewDetails: {
    flex: 1,
  },
  courseOverviewHours: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  courseOverviewHoursLarge: {
    fontSize: 32,
    fontWeight: "700",
    color: colors.text,
  },
  courseOverviewRemaining: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },

  // Training Progress Card
  trainingProgressCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  trainingProgressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  trainingProgressTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  trainingOverallBadge: {
    backgroundColor: colors.primary + "15",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  trainingOverallText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
  },
  classTabsContainer: {
    marginBottom: 16,
    marginHorizontal: -4,
  },
  classTabsContent: {
    paddingHorizontal: 4,
    gap: 8,
  },
  classTab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.background,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  classTabSelected: {
    backgroundColor: colors.primary + "15",
  },
  classTabText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  classTabTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  classStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  classStatusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  trainingList: {
    gap: 16,
  },
  trainingRow: {
    gap: 10,
  },
  trainingRowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  trainingRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  trainingStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  trainingTypeName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  trainingHoursText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  trainingProgressBarBg: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: "hidden",
  },
  trainingEmptyState: {
    padding: 20,
    alignItems: "center",
  },
  trainingEmptyText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  trainingSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  trainingSummaryItem: {
    alignItems: "center",
    flex: 1,
  },
  trainingSummaryValue: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  trainingSummaryLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  trainingSummaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },

  // Attendance Card
  attendanceCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  attendanceHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  attendanceCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  attendanceRateSection: {
    marginBottom: 16,
  },
  attendanceRateHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  attendanceRateLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  attendanceRateValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  attendanceProgressBar: {
    height: 10,
    backgroundColor: colors.border,
    borderRadius: 5,
    overflow: "hidden",
  },
  attendanceProgressFill: {
    height: "100%",
    borderRadius: 5,
  },
  attendanceGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  attendanceStat: {
    alignItems: "center",
    flex: 1,
  },
  attendanceStatIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  attendanceStatValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  attendanceStatLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
    textAlign: "center",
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
