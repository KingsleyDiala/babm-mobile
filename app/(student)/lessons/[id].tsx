/**
 * Lesson Detail Screen
 * Modern, refined UI showing all lesson information
 */

import { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, Pressable, Linking, Alert, RefreshControl } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSetAtom } from "jotai";
import {
  Calendar,
  Clock,
  MapPin,
  Car,
  Euro,
  Phone,
  Mail,
  AlertCircle,
  Route,
  Map,
  Moon,
  Sparkles,
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
  FileText,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Timer,
  CreditCard,
  RotateCcw,
  BookOpen,
  MoreHorizontal,
  MessageCircle,
  CalendarPlus,
  Star,
  type LucideIcon,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO } from "date-fns";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import {
  EmptyState,
  Badge,
  Button,
  Avatar,
  Skeleton,
  SkeletonText,
  SkeletonBox,
  BottomSheet,
} from "@/components/ui";
import { CancellationModal } from "@/components/lessons";
import { LessonRatingSheet } from "@/components/student";
import { useStudentLessonDetail, useStudentLessons } from "@/hooks/useStudentLessons";
import { createRating, skipRating } from "@/api";
import { getLocalizedLessonTypeLabel } from "@/types/booking";
import { prefillBookingAtom } from "@/store";
import type { LessonType } from "@/types/common";
import { getDateLocale } from "@/utils/date";

// ============================================================================
// Constants
// ============================================================================

/**
 * Mapping of lesson types to their corresponding icons
 */
const LESSON_TYPE_ICONS: Readonly<Record<LessonType, LucideIcon>> = {
  NORMAL: Car,
  HIGHWAY: Route,
  OVERLAND: Map,
  NIGHT: Moon,
  SPECIAL: Sparkles,
  EXAM: ClipboardCheck,
  THEORY: BookOpen,
} as const;

// ============================================================================
// Types
// ============================================================================

type StatusKey = "PLANNED" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
type BadgeVariant = "info" | "success" | "error" | "warning" | "primary";

interface StatusConfig {
  readonly variant: BadgeVariant;
  readonly icon: LucideIcon;
  readonly color: string;
}

interface StatusInfo extends StatusConfig {
  label: string;
}

// ============================================================================
// Status Configuration
// ============================================================================

/**
 * Status configuration with visual styling for each lesson status
 */
const STATUS_CONFIG_MAP: Readonly<Record<StatusKey, StatusConfig>> = {
  PLANNED: { variant: "info", icon: Calendar, color: "#3B82F6" },
  CONFIRMED: { variant: "success", icon: CheckCircle, color: "#10B981" },
  IN_PROGRESS: { variant: "primary", icon: Clock, color: "#8B5CF6" },
  COMPLETED: { variant: "success", icon: CheckCircle, color: "#10B981" },
  CANCELLED: { variant: "error", icon: XCircle, color: "#EF4444" },
  NO_SHOW: { variant: "warning", icon: AlertTriangle, color: "#F59E0B" },
} as const;

const DEFAULT_STATUS_CONFIG: StatusConfig = {
  variant: "info",
  icon: Calendar,
  color: "#6B7280",
} as const;

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get status info with localized label
 */
function getStatusInfo(status: string, t: (key: string) => string): StatusInfo {
  const config = STATUS_CONFIG_MAP[status as StatusKey] ?? DEFAULT_STATUS_CONFIG;
  const label =
    t(`student.lessons.detail.status.${status}`) || t("student.lessons.detail.status.unknown");
  return { ...config, label };
}

/**
 * Get the appropriate icon component for a lesson type
 */
function getLessonTypeIcon(type: LessonType): LucideIcon {
  return LESSON_TYPE_ICONS[type] ?? Car;
}

// ============================================================================
// More Options Bottom Sheet Component
// ============================================================================

interface MoreOptionItem {
  icon: LucideIcon;
  label: string;
  description: string;
  onPress: () => void;
  color: string;
  danger?: boolean;
}

interface MoreOptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  options: MoreOptionItem[];
}

function MoreOptionsSheet({ visible, onClose, options }: MoreOptionsSheetProps) {
  const styles = useDetailStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t("student.lessons.detail.options.title")}
      showCloseButton={false}
      showHandle={true}
    >
      <View style={styles.optionsContainer}>
        {options.map((option, index) => (
          <Pressable
            key={index}
            style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              option.onPress();
            }}
          >
            <View style={[styles.optionIconContainer, { backgroundColor: option.color + "15" }]}>
              <option.icon size={22} color={option.color} />
            </View>
            <View style={styles.optionContent}>
              <Text style={[styles.optionLabel, option.danger && { color: colors.error }]}>
                {option.label}
              </Text>
              <Text style={styles.optionDescription}>{option.description}</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const styles = useDetailStyles();
  const insets = useSafeAreaInsets();

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [showRatingSheet, setShowRatingSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [isSkippingRating, setIsSkippingRating] = useState(false);

  // Fetch lesson detail
  const { lesson, isLoading, error, refetch } = useStudentLessonDetail(id);

  // For cancellation
  const { requestCancellation, isCancelling } = useStudentLessons({
    enabled: false,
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

  const handleCall = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (lesson?.instructor?.telephone) {
      const instructorName = `${lesson.instructor.first_name} ${lesson.instructor.last_name}`;
      const phone = lesson.instructor.telephone;
      Alert.alert(
        t("student.lessons.detail.contact.callTitle"),
        t("student.lessons.detail.contact.callMessage", { name: instructorName }),
        [
          {
            text: t("common.cancel"),
            style: "cancel",
          },
          {
            text: t("student.lessons.detail.contact.callConfirm"),
            onPress: () => Linking.openURL(`tel:${phone}`),
          },
        ]
      );
    } else {
      Alert.alert(t("common.error"), t("student.lessons.detail.errors.noPhone"));
    }
  }, [lesson?.instructor, t]);

  const handleEmail = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (lesson?.instructor?.email) {
      const instructorName = `${lesson.instructor.first_name} ${lesson.instructor.last_name}`;
      const email = lesson.instructor.email;
      Alert.alert(
        t("student.lessons.detail.contact.emailTitle"),
        t("student.lessons.detail.contact.emailMessage", { name: instructorName }),
        [
          {
            text: t("common.cancel"),
            style: "cancel",
          },
          {
            text: t("student.lessons.detail.contact.emailConfirm"),
            onPress: () => Linking.openURL(`mailto:${email}`),
          },
        ]
      );
    } else {
      Alert.alert(t("common.error"), t("student.lessons.detail.errors.noEmail"));
    }
  }, [lesson?.instructor, t]);

  // Handle open map - opens native maps app with pickup location
  const handleOpenMap = useCallback(() => {
    if (!lesson?.pickup_location) {
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const address = encodeURIComponent(lesson.pickup_location);

    // Platform-specific map URL
    const Platform = require("react-native").Platform;
    const mapUrl = Platform.select({
      ios: `maps://maps.apple.com/?q=${address}`,
      android: `geo:0,0?q=${address}`,
      default: `https://www.google.com/maps/search/?api=1&query=${address}`,
    });

    Linking.canOpenURL(mapUrl).then((supported: boolean) => {
      if (supported) {
        Linking.openURL(mapUrl);
      } else {
        // Fallback to Google Maps web URL
        Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${address}`).catch(() => {
          Alert.alert(t("common.error"), t("student.lessons.detail.errors.mapError"));
        });
      }
    });
  }, [lesson?.pickup_location, t]);

  const handleCancelConfirm = (reason: string) => {
    if (!lesson) return;

    requestCancellation.mutate(
      {
        appointment_id: lesson.id,
        reason,
      },
      {
        onSuccess: () => {
          setShowCancelModal(false);
          setTimeout(() => {
            router.back();
          }, 1500);
        },
      }
    );
  };

  // Book Again handler
  const prefillBooking = useSetAtom(prefillBookingAtom);

  const handleBookAgain = useCallback(() => {
    if (!lesson || !lesson.instructor) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Prefill booking state with lesson data
    prefillBooking({
      lessonType: lesson.type,
      instructor: {
        id: lesson.instructor.id,
        firstName: lesson.instructor.first_name,
        lastName: lesson.instructor.last_name,
        profileImage: lesson.instructor.image?.url,
      },
      pickupLocation: lesson.pickup_location ?? undefined,
    });

    // Navigate to booking screen (datetime step since lesson type and instructor are prefilled)
    router.push("/(student)/booking" as never);
  }, [lesson, prefillBooking]);

  // Handle more button press
  const handleMorePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowMoreOptions(true);
  }, []);

  // Handle contact instructor
  const handleContactInstructor = useCallback(() => {
    if (!lesson?.instructor) return;
    setShowMoreOptions(false);
    // Show options for call or email
    setTimeout(() => {
      Alert.alert(
        t("student.lessons.detail.options.contactInstructor"),
        t("student.lessons.detail.options.contactInstructorDescription"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("student.lessons.detail.actions.call"),
            onPress: handleCall,
          },
          {
            text: t("student.lessons.detail.actions.email"),
            onPress: handleEmail,
          },
        ]
      );
    }, 300);
  }, [lesson?.instructor, t, handleCall, handleEmail]);

  // Handle rate lesson
  const handleRateLesson = useCallback(() => {
    setShowMoreOptions(false);
    setTimeout(() => setShowRatingSheet(true), 300);
  }, []);

  // Handle submit rating
  const handleSubmitRating = useCallback(
    async (rating: number, feedback?: string) => {
      if (!lesson) return;
      setIsSubmittingRating(true);
      try {
        await createRating({
          appointment_id: lesson.id,
          rating,
          feedback,
        });
        setShowRatingSheet(false);
        Alert.alert(t("common.success"), t("rating.success"));
        // Refetch to update any rating status
        refetch();
      } catch {
        Alert.alert(t("common.error"), t("rating.error.submissionFailed"));
      } finally {
        setIsSubmittingRating(false);
      }
    },
    [lesson, t, refetch]
  );

  // Handle skip rating
  const handleSkipRating = useCallback(async () => {
    if (!lesson) return;
    setIsSkippingRating(true);
    try {
      await skipRating({ appointment_id: lesson.id });
      setShowRatingSheet(false);
    } catch {
      setShowRatingSheet(false);
    } finally {
      setIsSkippingRating(false);
    }
  }, [lesson]);

  // Memoized computed values
  const canCancel = useMemo(() => {
    return lesson && !lesson.is_past && lesson.status === "PLANNED" && !lesson.cancellation_request;
  }, [lesson]);

  const hasPendingCancellation = useMemo(() => {
    return lesson?.cancellation_request?.status === "PENDING";
  }, [lesson?.cancellation_request?.status]);

  // Check if lesson can be rated (completed, has instructor, not yet rated)
  const canRate = useMemo(() => {
    return lesson?.status === "COMPLETED" && lesson?.instructor;
  }, [lesson?.status, lesson?.instructor]);

  // Memoized more options based on lesson state
  const moreOptions = useMemo((): MoreOptionItem[] => {
    const options: MoreOptionItem[] = [];

    // Book Again - available for all lessons with an instructor
    if (lesson?.instructor) {
      options.push({
        icon: CalendarPlus,
        label: t("student.lessons.detail.options.bookAgain"),
        description: t("student.lessons.detail.options.bookAgainDescription"),
        onPress: () => {
          setShowMoreOptions(false);
          setTimeout(handleBookAgain, 300);
        },
        color: colors.primary,
      });
    }

    // Contact Instructor - available when instructor exists
    if (lesson?.instructor) {
      options.push({
        icon: MessageCircle,
        label: t("student.lessons.detail.options.contactInstructor"),
        description: t("student.lessons.detail.options.contactInstructorDescription"),
        onPress: handleContactInstructor,
        color: colors.info,
      });
    }

    // Rate Lesson - available for completed lessons with instructor
    if (canRate) {
      options.push({
        icon: Star,
        label: t("student.lessons.detail.options.rateLesson"),
        description: t("student.lessons.detail.options.rateLessonDescription"),
        onPress: handleRateLesson,
        color: colors.warning,
      });
    }

    // Cancel Lesson - only for upcoming, planned lessons without pending cancellation
    if (canCancel) {
      options.push({
        icon: XCircle,
        label: t("student.lessons.detail.options.cancelLesson"),
        description: t("student.lessons.detail.options.cancelLessonDescription"),
        onPress: () => {
          setShowMoreOptions(false);
          setTimeout(() => setShowCancelModal(true), 300);
        },
        color: colors.error,
        danger: true,
      });
    }

    return options;
  }, [
    lesson,
    canCancel,
    canRate,
    colors,
    t,
    handleBookAgain,
    handleContactInstructor,
    handleRateLesson,
  ]);

  const LessonIcon = useMemo(() => {
    return lesson ? getLessonTypeIcon(lesson.type) : Car;
  }, [lesson]);

  const statusInfo = useMemo(() => {
    return lesson ? getStatusInfo(lesson.status, t) : getStatusInfo("PLANNED", t);
  }, [lesson, t]);

  // Get date locale for formatting
  const dateLocale = useMemo(() => getDateLocale(), []);

  // Memoized date formatting functions
  const formatFullDate = useCallback(
    (dateStr: string) => {
      return format(parseISO(dateStr), "EEEE, dd. MMMM yyyy", { locale: dateLocale });
    },
    [dateLocale]
  );

  const formatTime = useCallback(
    (dateStr: string) => {
      return format(parseISO(dateStr), "HH:mm", { locale: dateLocale });
    },
    [dateLocale]
  );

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
          <Text style={styles.headerTitle}>{t("student.lessons.details")}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.errorContainer}>
          <EmptyState
            icon={<AlertCircle size={56} color={colors.textSecondary} />}
            title={t("common.error")}
            description={error?.message || t("student.lessons.detail.errors.notFound")}
            action={
              <Button title={t("common.retry")} onPress={() => refetch()} variant="outline" />
            }
            asCard={false}
          />
        </View>
      </View>
    );
  }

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
        <Text style={styles.headerTitle}>{getLocalizedLessonTypeLabel(lesson.type, t)}</Text>
        {moreOptions.length > 0 ? (
          <Pressable
            style={({ pressed }) => [styles.moreButton, pressed && styles.moreButtonPressed]}
            onPress={handleMorePress}
          >
            <MoreHorizontal size={20} color={colors.text} />
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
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
        {/* Pending Cancellation Warning */}
        {hasPendingCancellation && (
          <View style={styles.warningBanner}>
            <AlertTriangle size={20} color={colors.warning} />
            <Text style={styles.warningText}>
              {t("student.lessons.detail.cancellation.pendingWarning")}
            </Text>
          </View>
        )}

        {/* Hero Card - Main Info */}
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <View style={[styles.heroIconContainer, { backgroundColor: `${statusInfo.color}15` }]}>
              <LessonIcon size={28} color={statusInfo.color} />
            </View>
            <View style={styles.heroInfo}>
              <View style={styles.heroTitleRow}>
                <Text style={styles.heroTitle}>{getLocalizedLessonTypeLabel(lesson.type, t)}</Text>
                <Badge label={statusInfo.label} variant={statusInfo.variant} size="sm" />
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
              <Text style={styles.statLabel}>{t("student.lessons.detail.stats.start")}</Text>
            </View>
            <View style={styles.heroStat}>
              <View style={[styles.statIcon, { backgroundColor: `${colors.success}15` }]}>
                <Timer size={18} color={colors.success} />
              </View>
              <Text style={styles.statValue}>{lesson.duration_minutes}</Text>
              <Text style={styles.statLabel}>{t("student.lessons.detail.stats.minutes")}</Text>
            </View>
            {lesson.price !== null && lesson.price !== undefined && (
              <View style={styles.heroStat}>
                <View style={[styles.statIcon, { backgroundColor: `${colors.warning}15` }]}>
                  <Euro size={18} color={colors.warning} />
                </View>
                <Text style={styles.statValue}>{Number(lesson.price).toFixed(0)}€</Text>
                <Text style={styles.statLabel}>{t("student.lessons.detail.stats.price")}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Time & Location Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("student.lessons.detail.sections.timeLocation")}</Text>

          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Clock size={18} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("student.lessons.detail.sections.time")}</Text>
              <Text style={styles.infoValue}>
                {formatTime(lesson.start)} - {formatTime(lesson.end)}
              </Text>
            </View>
          </View>

          {lesson.pickup_location && (
            <Pressable
              style={({ pressed }) => [styles.infoRow, pressed && styles.infoRowPressed]}
              onPress={handleOpenMap}
            >
              <View style={[styles.infoIcon, { backgroundColor: `${colors.warning}15` }]}>
                <MapPin size={18} color={colors.warning} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>
                  {t("student.lessons.detail.sections.pickupLocation")}
                </Text>
                <Text style={styles.infoValue}>{lesson.pickup_location}</Text>
                <Text style={styles.mapHint}>{t("student.lessons.detail.tapToOpenMaps")}</Text>
              </View>
              <View style={styles.mapButtonSmall}>
                <Map size={16} color={colors.primary} />
              </View>
            </Pressable>
          )}
        </View>

        {/* Instructor Card */}
        {lesson.instructor && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("student.lessons.detail.sections.instructor")}</Text>

            <View style={styles.instructorRow}>
              <Avatar
                source={lesson.instructor.image?.url}
                name={`${lesson.instructor.first_name} ${lesson.instructor.last_name}`}
                size="lg"
              />
              <View style={styles.instructorInfo}>
                <Text style={styles.instructorName}>
                  {lesson.instructor.first_name} {lesson.instructor.last_name}
                </Text>
                <Text style={styles.instructorRole}>
                  {t("student.lessons.detail.sections.yourInstructor")}
                </Text>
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
                <Text style={styles.contactButtonTextLight}>
                  {t("student.lessons.detail.actions.call")}
                </Text>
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
                  {t("student.lessons.detail.actions.email")}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Vehicle Card */}
        {lesson.vehicle && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("student.lessons.detail.sections.vehicle")}</Text>
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: `${colors.textSecondary}15` }]}>
                <Car size={18} color={colors.textSecondary} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoValue}>{lesson.vehicle.name}</Text>
                {lesson.vehicle.license_plate && (
                  <Text style={styles.infoLabel}>{lesson.vehicle.license_plate}</Text>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Class Card */}
        {lesson.class && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {t("student.lessons.detail.sections.licenseClass")}
            </Text>
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: `${colors.success}15` }]}>
                <CreditCard size={18} color={colors.success} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoValue}>{lesson.class.name}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Notes Card */}
        {lesson.notes && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("student.lessons.detail.sections.notes")}</Text>
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: `${colors.info}15` }]}>
                <FileText size={18} color={colors.info} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.notesText}>{lesson.notes}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Free Cancellation Info */}
        {lesson.can_cancel_free && canCancel && (
          <View style={styles.cancelRequestCard}>
            <CheckCircle size={18} color={colors.success} />
            <Text style={styles.cancelRequestCardText}>
              {t("student.lessons.detail.cancellation.freeCancellation")}
            </Text>
          </View>
        )}

        {!lesson.can_cancel_free && canCancel && (
          <View style={[styles.cancelRequestCard, styles.cancelRequestCardWarning]}>
            <AlertTriangle size={18} color={colors.warning} />
            <Text style={[styles.cancelRequestCardText, { color: colors.warning }]}>
              {t("student.lessons.detail.cancellation.requiresApproval")}
            </Text>
          </View>
        )}

        {/* Cancel Button */}
        {canCancel && (
          <Button
            title={t("student.lessons.detail.actions.cancelLesson")}
            variant="outline"
            color="danger"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowCancelModal(true);
            }}
            style={styles.cancelButton}
          />
        )}

        {/* Book Again Button - for past lessons */}
        {lesson?.is_past && lesson?.instructor && (
          <Pressable
            style={({ pressed }) => [
              styles.bookAgainButton,
              pressed && styles.bookAgainButtonPressed,
            ]}
            onPress={handleBookAgain}
          >
            <RotateCcw size={20} color={colors.primary} />
            <Text style={styles.bookAgainButtonText}>{t("student.lessons.bookAgain")}</Text>
          </Pressable>
        )}

        {/* Bottom Spacing */}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* More Options Bottom Sheet */}
      <MoreOptionsSheet
        visible={showMoreOptions}
        onClose={() => setShowMoreOptions(false)}
        options={moreOptions}
      />

      {/* Cancellation Modal */}
      <CancellationModal
        visible={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        lesson={lesson}
        onConfirm={handleCancelConfirm}
        isLoading={isCancelling}
      />

      {/* Rating Sheet */}
      {lesson && lesson.instructor && (
        <LessonRatingSheet
          visible={showRatingSheet}
          lesson={{
            id: lesson.id,
            type: lesson.type,
            start: lesson.start,
            end: lesson.end,
            completed_at: lesson.end,
            instructor: {
              id: lesson.instructor.id,
              first_name: lesson.instructor.first_name,
              last_name: lesson.instructor.last_name,
              email: lesson.instructor.email || "",
              telephone: lesson.instructor.telephone || null,
              image: lesson.instructor.image,
            },
            class: lesson.class,
            skipped_count: 0,
          }}
          onSubmit={handleSubmitRating}
          onSkip={handleSkipRating}
          onClose={() => setShowRatingSheet(false)}
          isSubmitting={isSubmittingRating}
          isSkipping={isSkippingRating}
        />
      )}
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
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: `${colors.warning}15`,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: colors.warning,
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
  infoRowPressed: {
    opacity: 0.7,
    backgroundColor: colors.surface,
  },
  mapHint: {
    fontSize: 11,
    color: colors.primary,
    marginTop: 2,
  },
  mapButtonSmall: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: `${colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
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
    borderRadius: 999,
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
  cancelRequestCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: `${colors.success}10`,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  cancelRequestCardWarning: {
    backgroundColor: `${colors.warning}10`,
  },
  cancelRequestCardPressed: {
    opacity: 0.7,
  },
  cancelRequestCardText: {
    flex: 1,
    fontSize: 14,
    color: colors.success,
    fontWeight: "500",
  },
  cancelButton: {
    marginTop: 4,
    marginBottom: 12,
  },
  bookAgainButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: `${colors.primary}12`,
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 12,
  },
  bookAgainButtonPressed: {
    opacity: 0.8,
    backgroundColor: `${colors.primary}20`,
  },
  bookAgainButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.primary,
  },

  // More Button Styles
  moreButton: {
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
  moreButtonPressed: {
    opacity: 0.7,
  },

  // More Options Sheet Styles
  optionsContainer: {
    gap: 8,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: colors.background,
    borderRadius: 12,
  },
  optionItemPressed: {
    opacity: 0.7,
  },
  optionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  optionContent: {
    flex: 1,
    marginLeft: 14,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 13,
    color: colors.textSecondary,
  },
}));
