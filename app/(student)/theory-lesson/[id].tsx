/**
 * Theory Lesson Detail Screen
 * Shows comprehensive information about a theory lesson
 * Including topics (chapters) covered, instructor, attendance status
 */

import { useState, useCallback } from "react";
import { View, Text, ScrollView, Pressable, Linking, RefreshControl } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Calendar,
  Clock,
  ChevronLeft,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileText,
  Phone,
  Mail,
  GraduationCap,
  User,
  Timer,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation, getCurrentLocale } from "@/i18n";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useFeedback } from "@/hooks/useFeedback";
import {
  EmptyState,
  Badge,
  Button,
  Avatar,
  Skeleton,
  SkeletonText,
  SkeletonBox,
} from "@/components/ui";
import { bookingApi } from "@/api/booking.api";
import { bookingQueryKeys } from "@/types/booking";
import { useAuth } from "@/hooks/useAuth";
import { stripHtml } from "@/utils";

// Status configurations (labels are translation keys)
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

// Attendance status configurations (labels are translation keys)
const attendanceConfig: Record<
  string,
  {
    labelKey: string;
    variant: "info" | "success" | "error" | "warning";
    color: string;
  }
> = {
  PENDING: {
    labelKey: "attendanceStatus.pending",
    variant: "warning",
    color: "#F59E0B",
  },
  PRESENT: {
    labelKey: "attendanceStatus.present",
    variant: "success",
    color: "#10B981",
  },
  ABSENT: {
    labelKey: "attendanceStatus.absent",
    variant: "error",
    color: "#EF4444",
  },
  EXCUSED: {
    labelKey: "attendanceStatus.excused",
    variant: "info",
    color: "#3B82F6",
  },
};

// Default status for unknown values
const defaultStatusConfig = {
  labelKey: "lessonStatus.unknown",
  variant: "info" as const,
  icon: Calendar,
  color: "#6B7280",
};

const defaultAttendanceConfig = {
  labelKey: "attendanceStatus.unknown",
  variant: "info" as const,
  color: "#6B7280",
};

export default function TheoryLessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const styles = useDetailStyles();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const [refreshing, setRefreshing] = useState(false);

  const { confirm, ConfirmationModalComponent } = useConfirmation();
  const { showError, FeedbackModalComponent } = useFeedback();

  const studentId = user?.entityId || "";

  // Fetch theory lesson detail
  const {
    data: lesson,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: bookingQueryKeys.studentTheoryLessons(studentId, "detail", id),
    queryFn: () => bookingApi.getStudentTheoryLessonDetail(studentId, id || ""),
    enabled: !!studentId && !!id,
    staleTime: 1000 * 60 * 2, // 2 minutes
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

  const handleCall = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const instructor = lesson?.instructor;
    const phone = instructor?.telephone;
    if (instructor && phone) {
      const instructorName = `${instructor.first_name} ${instructor.last_name}`;
      const confirmed = await confirm({
        type: "info",
        title: t("student.dashboard.callConfirmTitle"),
        message: t("student.dashboard.callConfirmMessage", { name: instructorName }),
        confirmText: t("common.call"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        Linking.openURL(`tel:${phone}`);
      }
    } else {
      showError({ title: t("common.error"), message: t("student.instructorDetail.callError") });
    }
  };

  const handleEmail = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const instructor = lesson?.instructor;
    const email = instructor?.email;
    if (instructor && email) {
      const instructorName = `${instructor.first_name} ${instructor.last_name}`;
      const confirmed = await confirm({
        type: "info",
        title: t("student.dashboard.messageConfirmTitle"),
        message: t("student.dashboard.messageConfirmMessage", { name: instructorName }),
        confirmText: t("common.email"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        Linking.openURL(`mailto:${email}`);
      }
    } else {
      showError({ title: t("common.error"), message: t("student.instructorDetail.messageError") });
    }
  };

  // Get status and attendance config (labels are translation keys)
  const statusConf = lesson
    ? statusConfig[lesson.status] || defaultStatusConfig
    : defaultStatusConfig;
  const attendanceConf = lesson
    ? attendanceConfig[lesson.attendance_status] || defaultAttendanceConfig
    : defaultAttendanceConfig;

  // Translate labels
  const statusLabel = t(statusConf.labelKey);
  const attendanceLabel = t(attendanceConf.labelKey);

  // Format dates
  const formatFullDate = (dateStr: string) => {
    return format(parseISO(dateStr), "EEEE, dd. MMMM yyyy", { locale: dateLocale });
  };

  const formatTime = (dateStr: string) => {
    return format(parseISO(dateStr), "HH:mm", { locale: dateLocale });
  };

  // Calculate duration
  const calculateDuration = (start: string, end: string): number => {
    return Math.round((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60));
  };

  // Loading skeleton
  if (isLoading) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        {/* Header Skeleton */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBack}>
            <ChevronLeft size={24} color={colors.text} />
          </Pressable>
          <SkeletonText width={150} height={20} />
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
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
              <View style={styles.heroStat}>
                <SkeletonBox width={40} height={40} borderRadius={20} />
                <SkeletonText width={60} height={12} style={{ marginTop: 8 }} />
              </View>
              <View style={styles.heroStat}>
                <SkeletonBox width={40} height={40} borderRadius={20} />
                <SkeletonText width={60} height={12} style={{ marginTop: 8 }} />
              </View>
              <View style={styles.heroStat}>
                <SkeletonBox width={40} height={40} borderRadius={20} />
                <SkeletonText width={60} height={12} style={{ marginTop: 8 }} />
              </View>
            </View>
          </View>

          {/* Info Cards Skeleton */}
          <SkeletonBox width="100%" height={100} borderRadius={16} style={{ marginBottom: 12 }} />
          <SkeletonBox width="100%" height={140} borderRadius={16} style={{ marginBottom: 12 }} />
          <SkeletonBox width="100%" height={80} borderRadius={16} />
        </ScrollView>
      </View>
    );
  }

  // Error state
  if (error || !lesson) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBack}>
            <ChevronLeft size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>{t("student.theory.lessonDetails")}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.errorContainer}>
          <EmptyState
            icon={<BookOpen size={56} color={colors.textSecondary} />}
            title={t("common.error")}
            description={error?.message || t("student.theory.lessonNotFound")}
            action={
              <Button title={t("common.retry")} onPress={() => refetch()} variant="outline" />
            }
            asCard={false}
          />
        </View>
      </View>
    );
  }

  const durationMinutes = calculateDuration(lesson.start, lesson.end);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Compact Header */}
      <View style={styles.header}>
        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
          onPress={handleBack}
        >
          <ChevronLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("student.theory.lessonDetails")}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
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
        {/* Hero Card - Main Info */}
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <View style={[styles.heroIconContainer, { backgroundColor: `${statusConf.color}15` }]}>
              <BookOpen size={28} color={statusConf.color} />
            </View>
            <View style={styles.heroInfo}>
              <View style={styles.heroTitleRow}>
                <Text style={styles.heroTitle}>{t("student.theory.theoryLesson")}</Text>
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
              <Text style={styles.statLabel}>{t("student.theory.startTime")}</Text>
            </View>
            <View style={styles.heroStat}>
              <View style={[styles.statIcon, { backgroundColor: `${colors.success}15` }]}>
                <Timer size={18} color={colors.success} />
              </View>
              <Text style={styles.statValue}>{durationMinutes}</Text>
              <Text style={styles.statLabel}>{t("student.theory.minutes")}</Text>
            </View>
            <View style={styles.heroStat}>
              <View style={[styles.statIcon, { backgroundColor: `${attendanceConf.color}15` }]}>
                <User size={18} color={attendanceConf.color} />
              </View>
              <Text style={[styles.statValue, { color: attendanceConf.color }]}>
                {attendanceLabel.charAt(0)}
              </Text>
              <Text style={styles.statLabel}>{t("student.theory.attendance")}</Text>
            </View>
          </View>
        </View>

        {/* Attendance Status Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("student.theory.attendanceStatus")}</Text>
          <View style={styles.attendanceRow}>
            <View
              style={[styles.attendanceBadge, { backgroundColor: `${attendanceConf.color}15` }]}
            >
              {lesson.attendance_status === "PRESENT" && (
                <CheckCircle size={20} color={attendanceConf.color} />
              )}
              {lesson.attendance_status === "ABSENT" && (
                <XCircle size={20} color={attendanceConf.color} />
              )}
              {lesson.attendance_status === "PENDING" && (
                <Clock size={20} color={attendanceConf.color} />
              )}
              {lesson.attendance_status === "EXCUSED" && (
                <AlertTriangle size={20} color={attendanceConf.color} />
              )}
            </View>
            <View style={styles.attendanceInfo}>
              <Text style={[styles.attendanceLabel, { color: attendanceConf.color }]}>
                {attendanceLabel}
              </Text>
              {lesson.signed_at && (
                <Text style={styles.signedAtText}>
                  {t("student.theory.signedAt")}:{" "}
                  {format(parseISO(lesson.signed_at), "dd.MM.yyyy HH:mm", { locale: dateLocale })}
                </Text>
              )}
              {lesson.progress_counted && (
                <View style={styles.progressCountedBadge}>
                  <CheckCircle size={12} color={colors.success} />
                  <Text style={styles.progressCountedText}>
                    {t("student.theory.countedForProgress")}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Time & Class Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("student.theory.timeAndClass")}</Text>

          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Clock size={18} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("student.theory.time")}</Text>
              <Text style={styles.infoValue}>
                {formatTime(lesson.start)} - {formatTime(lesson.end)} Uhr
              </Text>
            </View>
          </View>

          {lesson.class && (
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: `${colors.success}15` }]}>
                <GraduationCap size={18} color={colors.success} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t("student.theory.licenseClass")}</Text>
                <Text style={styles.infoValue}>{lesson.class.name}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Topics Covered Card (Chapters) */}
        {lesson.chapters && lesson.chapters.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {t("student.theory.topicsCovered")} ({lesson.chapters.length})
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
                      <Text style={styles.chapterDescription}>
                        {stripHtml(chapter.description)}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Instructor Card */}
        {lesson.instructor && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("student.theory.instructor")}</Text>

            <View style={styles.instructorRow}>
              <Avatar
                name={`${lesson.instructor.first_name} ${lesson.instructor.last_name}`}
                source={lesson.instructor.image?.url}
                size="lg"
              />
              <View style={styles.instructorInfo}>
                <Text style={styles.instructorName}>
                  {lesson.instructor.first_name} {lesson.instructor.last_name}
                </Text>
                <Text style={styles.instructorRole}>{t("student.theory.theoryInstructor")}</Text>
              </View>
            </View>

            <View style={styles.contactRow}>
              <Pressable
                style={({ pressed }) => [
                  styles.contactButton,
                  styles.contactButtonCall,
                  pressed && styles.contactButtonPressed,
                ]}
                onPress={handleCall}
              >
                <Phone size={18} color="#FFFFFF" />
                <Text style={styles.contactButtonTextLight}>{t("common.call")}</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.contactButton,
                  styles.contactButtonEmail,
                  pressed && styles.contactButtonPressed,
                ]}
                onPress={handleEmail}
              >
                <Mail size={18} color={colors.primary} />
                <Text style={[styles.contactButtonText, { color: colors.primary }]}>
                  {t("common.email")}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Description Card */}
        {lesson.description && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("student.theory.notes")}</Text>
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

        {/* Bottom Spacing */}
        <View style={{ height: 40 }} />
      </ScrollView>

      <ConfirmationModalComponent />
      <FeedbackModalComponent />
    </View>
  );
}

const useDetailStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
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
  attendanceRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  attendanceBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  attendanceInfo: {
    flex: 1,
    marginLeft: 14,
  },
  attendanceLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  signedAtText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  progressCountedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  progressCountedText: {
    fontSize: 12,
    color: colors.success,
    fontWeight: "500",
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
  instructorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  instructorInfo: {
    flex: 1,
    marginLeft: 12,
  },
  instructorName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  instructorRole: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  contactRow: {
    flexDirection: "row",
    gap: 10,
  },
  contactButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  contactButtonCall: {
    backgroundColor: colors.primary,
  },
  contactButtonEmail: {
    backgroundColor: `${colors.primary}15`,
  },
  contactButtonPressed: {
    opacity: 0.8,
  },
  contactButtonTextLight: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  contactButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  notesText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
}));
