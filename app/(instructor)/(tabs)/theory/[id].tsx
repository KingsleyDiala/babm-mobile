/**
 * Instructor Theory Lesson Detail Screen
 * Shows comprehensive information about a theory lesson from the instructor's perspective
 * Including topics (chapters), attendance breakdown, and manage attendance action
 */

import { useState, useCallback } from "react";
import { View, Text, Pressable } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileText,
  GraduationCap,
  Users,
  Timer,
  PenLine,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation, getCurrentLocale } from "@/i18n";
import {
  EmptyState,
  BlurredHeaderScreen,
  Badge,
  Button,
  SkeletonText,
  SkeletonBox,
  Skeleton,
} from "@/components/ui";
import { getInstructorLessonDetail } from "@/api/instructor.api";
import { stripHtml } from "@/utils";

// Status configurations
const statusConfig: Record<
  string,
  {
    labelKey: string;
    variant: "info" | "success" | "error" | "warning" | "primary";
    icon: typeof Calendar;
    color: string;
  }
> = {
  SCHEDULED: {
    labelKey: "lessonStatus.scheduled",
    variant: "info",
    icon: Calendar,
    color: "#3B82F6",
  },
  IN_PROGRESS: {
    labelKey: "lessonStatus.inProgress",
    variant: "primary",
    icon: Clock,
    color: "#8B5CF6",
  },
  COMPLETED: {
    labelKey: "lessonStatus.completed",
    variant: "success",
    icon: CheckCircle,
    color: "#10B981",
  },
  CANCELLED: {
    labelKey: "lessonStatus.cancelled",
    variant: "error",
    icon: XCircle,
    color: "#EF4444",
  },
  RESCHEDULED: {
    labelKey: "lessonStatus.rescheduled",
    variant: "warning",
    icon: AlertTriangle,
    color: "#F59E0B",
  },
};

const defaultStatusConfig = {
  labelKey: "lessonStatus.unknown",
  variant: "info" as const,
  icon: Calendar,
  color: "#6B7280",
};

// Attendance status colors
const attendanceColors = {
  PRESENT: "#10B981",
  ABSENT: "#EF4444",
  EXCUSED: "#3B82F6",
  PENDING: "#F59E0B",
};

export default function InstructorTheoryLessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const styles = useDetailStyles();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const [refreshing, setRefreshing] = useState(false);

  const {
    data: lesson,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["lesson", id],
    queryFn: () => getInstructorLessonDetail(id || ""),
    enabled: !!id,
    staleTime: 1000 * 60 * 2,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleManageAttendance = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push(`/(instructor)/lessons/attendance?lessonId=${id}` as never);
  };

  const statusConf = lesson
    ? statusConfig[lesson.status] || defaultStatusConfig
    : defaultStatusConfig;
  const statusLabel = t(statusConf.labelKey);

  const formatFullDate = (dateStr: string) => {
    return format(parseISO(dateStr), "EEEE, dd. MMMM yyyy", { locale: dateLocale });
  };

  const formatTime = (dateStr: string) => {
    return format(parseISO(dateStr), "HH:mm", { locale: dateLocale });
  };

  const calculateDuration = (start: string, end: string): number => {
    return Math.round((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60));
  };

  // Calculate attendance stats from individual records
  const getAttendanceStats = () => {
    if (!lesson?.attendances)
      return { total: 0, present: 0, absent: 0, excused: 0, pending: 0, signed: 0 };
    const attendances = lesson.attendances;
    return {
      total: attendances.length,
      present: attendances.filter((a) => a.status === "PRESENT").length,
      absent: attendances.filter((a) => a.status === "ABSENT").length,
      excused: attendances.filter((a) => a.status === "EXCUSED").length,
      pending: attendances.filter((a) => a.status === "PENDING").length,
      signed: attendances.filter((a) => a.signature_id !== null).length,
    };
  };

  // Loading skeleton
  if (isLoading) {
    return (
      <BlurredHeaderScreen
        title={t("instructor.theory.lessonDetails")}
        onBack={handleBack}
        refreshing={refreshing}
        onRefresh={onRefresh}
      >
        {/* Hero Card Skeleton */}
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <Skeleton circle height={56} />
            <View style={{ flex: 1, gap: 8, marginLeft: 16 }}>
              <SkeletonText width={120} height={18} />
              <SkeletonText width={180} height={14} />
            </View>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStats}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={styles.heroStat}>
                <SkeletonBox width={40} height={40} borderRadius={12} />
                <SkeletonText width={50} height={12} style={{ marginTop: 8 }} />
              </View>
            ))}
          </View>
        </View>

        {/* Info Cards Skeleton */}
        <SkeletonBox width="100%" height={160} borderRadius={16} style={{ marginBottom: 12 }} />
        <SkeletonBox width="100%" height={100} borderRadius={16} style={{ marginBottom: 12 }} />
        <SkeletonBox width="100%" height={140} borderRadius={16} />
      </BlurredHeaderScreen>
    );
  }

  // Error state
  if (error || !lesson) {
    return (
      <BlurredHeaderScreen title={t("instructor.theory.lessonDetails")} onBack={handleBack}>
        <View style={styles.errorContainer}>
          <EmptyState
            icon={<BookOpen size={56} color={colors.textSecondary} />}
            title={t("common.error")}
            description={error?.message || t("instructor.theory.lessonNotFound")}
            action={
              <Button title={t("common.retry")} onPress={() => refetch()} variant="outline" />
            }
            asCard={false}
          />
        </View>
      </BlurredHeaderScreen>
    );
  }

  const durationMinutes = calculateDuration(lesson.start, lesson.end);
  const stats = getAttendanceStats();
  const firstClass = lesson.training_course?.classes?.[0];

  return (
    <BlurredHeaderScreen
      title={t("instructor.theory.lessonDetails")}
      onBack={handleBack}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      {/* Hero Card - Main Info */}
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={[styles.heroIconContainer, { backgroundColor: `${statusConf.color}15` }]}>
            <BookOpen size={28} color={statusConf.color} />
          </View>
          <View style={styles.heroInfo}>
            <View style={styles.heroTitleRow}>
              <Text style={styles.heroTitle}>{t("instructor.theory.theoryLesson")}</Text>
              <Badge label={statusLabel} variant={statusConf.variant} size="sm" />
            </View>
            <Text style={styles.heroDate}>{formatFullDate(lesson.start)}</Text>
          </View>
        </View>

        <View style={styles.heroDivider} />

        {/* Quick Stats */}
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <View style={[styles.statIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Clock size={18} color={colors.primary} />
            </View>
            <Text style={styles.statValue}>{formatTime(lesson.start)}</Text>
            <Text style={styles.statLabel}>{t("instructor.theory.startTime")}</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.statIcon, { backgroundColor: `${colors.success}15` }]}>
              <Timer size={18} color={colors.success} />
            </View>
            <Text style={styles.statValue}>{durationMinutes}</Text>
            <Text style={styles.statLabel}>{t("instructor.theory.minutes")}</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.statIcon, { backgroundColor: `${colors.info}15` }]}>
              <Users size={18} color={colors.info} />
            </View>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>{t("instructor.theory.students")}</Text>
          </View>
        </View>
      </View>

      {/* Attendance Overview Card */}
      {stats.total > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("instructor.theory.attendanceOverview")}</Text>

          {/* Attendance breakdown */}
          <View style={styles.attendanceGrid}>
            <View style={styles.attendanceGridItem}>
              <View style={[styles.attendanceDot, { backgroundColor: attendanceColors.PRESENT }]} />
              <Text style={styles.attendanceGridLabel}>{t("instructor.theory.present")}</Text>
              <Text style={styles.attendanceGridValue}>{stats.present}</Text>
            </View>
            <View style={styles.attendanceGridItem}>
              <View style={[styles.attendanceDot, { backgroundColor: attendanceColors.ABSENT }]} />
              <Text style={styles.attendanceGridLabel}>{t("instructor.theory.absent")}</Text>
              <Text style={styles.attendanceGridValue}>{stats.absent}</Text>
            </View>
            <View style={styles.attendanceGridItem}>
              <View style={[styles.attendanceDot, { backgroundColor: attendanceColors.EXCUSED }]} />
              <Text style={styles.attendanceGridLabel}>{t("instructor.theory.excused")}</Text>
              <Text style={styles.attendanceGridValue}>{stats.excused}</Text>
            </View>
            <View style={styles.attendanceGridItem}>
              <View style={[styles.attendanceDot, { backgroundColor: attendanceColors.PENDING }]} />
              <Text style={styles.attendanceGridLabel}>{t("instructor.theory.pending")}</Text>
              <Text style={styles.attendanceGridValue}>{stats.pending}</Text>
            </View>
          </View>

          {/* Signature progress */}
          <View style={styles.signatureRow}>
            <PenLine size={14} color={colors.textSecondary} />
            <Text style={styles.signatureText}>
              {stats.signed} {t("instructor.theory.of")} {stats.total}{" "}
              {t("instructor.theory.signed")}
            </Text>
            {stats.signed === stats.total && stats.total > 0 && (
              <View style={[styles.allSignedBadge, { backgroundColor: `${colors.success}15` }]}>
                <CheckCircle size={10} color={colors.success} />
                <Text style={[styles.allSignedText, { color: colors.success }]}>
                  {t("instructor.theory.allSigned")}
                </Text>
              </View>
            )}
          </View>

          {/* Progress bar */}
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${stats.total > 0 ? (stats.signed / stats.total) * 100 : 0}%`,
                  backgroundColor: colors.success,
                },
              ]}
            />
          </View>

          {/* Manage Attendance Button */}
          <Pressable
            style={({ pressed }) => [
              styles.manageButton,
              { backgroundColor: colors.primary },
              pressed && { opacity: 0.85 },
            ]}
            onPress={handleManageAttendance}
          >
            <Users size={16} color="#FFFFFF" />
            <Text style={styles.manageButtonText}>{t("instructor.theory.manageAttendance")}</Text>
          </Pressable>
        </View>
      )}

      {/* Enrolled Students Card */}
      {lesson.attendances && lesson.attendances.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {t("instructor.theory.enrolledStudents")} ({lesson.attendances.length})
          </Text>
          <View style={styles.studentsContainer}>
            {lesson.attendances.map((att) => {
              const attColor =
                attendanceColors[att.status as keyof typeof attendanceColors] || "#6B7280";
              return (
                <View key={att.id} style={styles.studentItem}>
                  <View style={[styles.studentAvatar, { backgroundColor: `${colors.primary}15` }]}>
                    <Text style={[styles.studentAvatarText, { color: colors.primary }]}>
                      {att.student.first_name.charAt(0)}
                      {att.student.last_name.charAt(0)}
                    </Text>
                  </View>
                  <View style={styles.studentInfo}>
                    <Text style={styles.studentName} numberOfLines={1}>
                      {att.student.first_name} {att.student.last_name}
                    </Text>
                    <View style={styles.studentStatusRow}>
                      <View style={[styles.attendanceDot, { backgroundColor: attColor }]} />
                      <Text style={[styles.studentStatusText, { color: attColor }]}>
                        {t(`instructor.theory.${att.status.toLowerCase()}`)}
                      </Text>
                      {att.signature_id && (
                        <PenLine size={12} color={colors.success} style={{ marginLeft: 4 }} />
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Time & Class Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("instructor.theory.timeAndClass")}</Text>

        <View style={styles.infoRow}>
          <View style={[styles.infoIcon, { backgroundColor: `${colors.primary}15` }]}>
            <Clock size={18} color={colors.primary} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>{t("instructor.theory.time")}</Text>
            <Text style={styles.infoValue}>
              {formatTime(lesson.start)} - {formatTime(lesson.end)} Uhr
            </Text>
          </View>
        </View>

        {firstClass && (
          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: `${colors.success}15` }]}>
              <GraduationCap size={18} color={colors.success} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("instructor.theory.licenseClass")}</Text>
              <Text style={styles.infoValue}>{firstClass.name}</Text>
            </View>
          </View>
        )}
      </View>

      {/* Topics Covered Card (Chapters) */}
      {lesson.chapters && lesson.chapters.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {t("instructor.theory.topicsCovered")} ({lesson.chapters.length})
          </Text>
          <View style={styles.chaptersContainer}>
            {lesson.chapters.map((chapter, index) => (
              <View key={chapter.id} style={styles.chapterItem}>
                <View style={styles.chapterNumber}>
                  <Text style={styles.chapterNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.chapterContent}>
                  <Text style={styles.chapterName}>{chapter.name}</Text>
                  {chapter.description && (
                    <Text style={styles.chapterDescription}>{stripHtml(chapter.description)}</Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Description Card */}
      {lesson.description && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("instructor.theory.notes")}</Text>
          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: `${colors.info}15` }]}>
              <FileText size={18} color={colors.info} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.notesText}>{stripHtml(lesson.description)}</Text>
            </View>
          </View>
        </View>
      )}
    </BlurredHeaderScreen>
  );
}

const useDetailStyles = createThemedStyles((colors) => ({
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  heroCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  heroHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  heroInfo: {
    flex: 1,
    marginLeft: 16,
  },
  heroTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    flex: 1,
  },
  heroDate: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  heroDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 16,
  },
  heroStats: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  heroStat: {
    alignItems: "center",
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 14,
  },
  attendanceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  attendanceGridItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  attendanceDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  attendanceGridLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  attendanceGridValue: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  signatureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  signatureText: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
  },
  allSignedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  allSignedText: {
    fontSize: 11,
    fontWeight: "600",
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.surface,
    borderRadius: 3,
    marginBottom: 16,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  manageButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  manageButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  infoContent: {
    flex: 1,
    marginLeft: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.text,
  },
  chaptersContainer: {
    gap: 10,
  },
  chapterItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
  },
  chapterNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 2,
  },
  chapterNumberText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  chapterContent: {
    flex: 1,
  },
  chapterName: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  chapterDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  notesText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  studentsContainer: {
    gap: 8,
  },
  studentItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
  },
  studentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  studentAvatarText: {
    fontSize: 14,
    fontWeight: "700",
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 2,
  },
  studentStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  studentStatusText: {
    fontSize: 12,
    fontWeight: "500",
  },
}));
