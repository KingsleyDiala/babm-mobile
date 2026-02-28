/**
 * Lesson Detail Screen
 * Modern, refined UI showing all lesson information
 */

import { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, Pressable, Linking, RefreshControl } from "react-native";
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
  Receipt,
  Wallet,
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
  InvoicePDFViewer,
} from "@/components/ui";
import { CancellationModal } from "@/components/lessons";
import { LessonRatingSheet, ViewRatingSheet } from "@/components/student";
import { useStudentLessonDetail, useStudentLessons } from "@/hooks/useStudentLessons";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useStripeEnabled } from "@/hooks/useStripeConfig";
import { createRating, skipRating } from "@/api";
import { getLocalizedLessonTypeLabel } from "@/types/booking";
import { isInvoicePayable, getInvoiceStatusColor, type InvoiceStatus } from "@/types/invoice";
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
  const [showViewRatingSheet, setShowViewRatingSheet] = useState(false);
  const [showInvoiceViewer, setShowInvoiceViewer] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [isSkippingRating, setIsSkippingRating] = useState(false);

  // Feedback and confirmation hooks
  const { showError, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Check if Stripe payments are enabled
  const { isEnabled: isStripeEnabled } = useStripeEnabled();

  // Fetch lesson detail
  const { lesson, isLoading, error, refetch } = useStudentLessonDetail(id);

  // For cancellation
  const {
    requestCancellation,
    isCancelling,
    FeedbackModalComponent: LessonsFeedbackModal,
  } = useStudentLessons({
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

  const handleCall = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (lesson?.instructor?.telephone) {
      const instructorName = `${lesson.instructor.first_name} ${lesson.instructor.last_name}`;
      const phone = lesson.instructor.telephone;

      const confirmed = await confirm({
        type: "info",
        title: t("student.lessons.detail.contact.callTitle"),
        message: t("student.lessons.detail.contact.callMessage", { name: instructorName }),
        confirmText: t("student.lessons.detail.contact.callConfirm"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        Linking.openURL(`tel:${phone}`);
      }
    } else {
      showError({
        title: t("common.error"),
        message: t("student.lessons.detail.errors.noPhone"),
      });
    }
  }, [lesson?.instructor, t, confirm, showError]);

  const handleEmail = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (lesson?.instructor?.email) {
      const instructorName = `${lesson.instructor.first_name} ${lesson.instructor.last_name}`;
      const email = lesson.instructor.email;

      const confirmed = await confirm({
        type: "info",
        title: t("student.lessons.detail.contact.emailTitle"),
        message: t("student.lessons.detail.contact.emailMessage", { name: instructorName }),
        confirmText: t("student.lessons.detail.contact.emailConfirm"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        Linking.openURL(`mailto:${email}`);
      }
    } else {
      showError({
        title: t("common.error"),
        message: t("student.lessons.detail.errors.noEmail"),
      });
    }
  }, [lesson?.instructor, t, confirm, showError]);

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
          showError({
            title: t("common.error"),
            message: t("student.lessons.detail.errors.mapError"),
          });
        });
      }
    });
  }, [lesson?.pickup_location, t, showError]);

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

  // Handle contact instructor - ask user preference
  const handleContactInstructor = useCallback(async () => {
    if (!lesson?.instructor) return;
    setShowMoreOptions(false);

    // Wait for sheet to close before showing confirmation
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Ask if user wants to call
    const wantsToCall = await confirm({
      type: "info",
      title: t("student.lessons.detail.options.contactInstructor"),
      message: t("student.lessons.detail.contact.callOption"),
      confirmText: t("student.lessons.detail.actions.call"),
      cancelText: t("student.lessons.detail.contact.otherOptions"),
    });

    if (wantsToCall) {
      handleCall();
      return;
    }

    // Ask if user wants to email
    const wantsToEmail = await confirm({
      type: "info",
      title: t("student.lessons.detail.options.contactInstructor"),
      message: t("student.lessons.detail.contact.emailOption"),
      confirmText: t("student.lessons.detail.actions.email"),
      cancelText: t("common.cancel"),
    });

    if (wantsToEmail) {
      handleEmail();
    }
  }, [lesson?.instructor, t, handleCall, handleEmail, confirm]);

  // Handle rate lesson
  const handleRateLesson = useCallback(() => {
    setShowMoreOptions(false);
    setTimeout(() => setShowRatingSheet(true), 300);
  }, []);

  // Handle view invoice
  const handleViewInvoice = useCallback(() => {
    setShowMoreOptions(false);
    setTimeout(() => setShowInvoiceViewer(true), 300);
  }, []);

  // Handle pay invoice - navigate to payment screen
  const handlePayInvoice = useCallback(() => {
    if (!lesson?.invoice) return;
    setShowMoreOptions(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTimeout(() => {
      router.push(`/(student)/payments/pay-invoice?invoiceId=${lesson.invoice?.id ?? ""}` as never);
    }, 300);
  }, [lesson?.invoice]);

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
        // Don't close sheet or show feedback modal here - LessonRatingSheet
        // handles its own success animation and auto-closes after 2.5 seconds
        // Refetch to update rating status
        refetch();
      } catch {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showError({
          title: t("common.error"),
          message: t("rating.error.submissionFailed"),
        });
      } finally {
        setIsSubmittingRating(false);
      }
    },
    [lesson, t, refetch, showError]
  );

  // Handle skip rating
  const handleSkipRating = useCallback(async () => {
    if (!lesson) return;
    setIsSkippingRating(true);
    try {
      await skipRating({ appointment_id: lesson.id });
      // Don't set showRatingSheet here - let onClose handle animated close
    } catch {
      // Error is handled silently, onClose will be called by the sheet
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
    return lesson?.status === "COMPLETED" && lesson?.instructor && !lesson?.rating;
  }, [lesson?.status, lesson?.instructor, lesson?.rating]);

  // Check if lesson has already been rated
  const hasRating = useMemo(() => {
    return lesson?.rating !== null && lesson?.rating !== undefined;
  }, [lesson?.rating]);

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

    // View Invoice - available when lesson has an invoice
    if (lesson?.invoice) {
      options.push({
        icon: Receipt,
        label: t("student.lessons.detail.options.viewInvoice"),
        description: t("student.lessons.detail.options.viewInvoiceDescription"),
        onPress: handleViewInvoice,
        color: colors.success,
      });

      // Pay Invoice - available when invoice status allows payment AND Stripe is enabled
      if (isStripeEnabled && isInvoicePayable(lesson.invoice.status as InvoiceStatus)) {
        options.push({
          icon: Wallet,
          label: t("student.lessons.detail.options.payInvoice"),
          description: t("student.lessons.detail.options.payInvoiceDescription"),
          onPress: handlePayInvoice,
          color: colors.primary,
        });
      }
    }

    // Rate Lesson - available for completed lessons with instructor (not yet rated)
    if (canRate) {
      options.push({
        icon: Star,
        label: t("student.lessons.detail.options.rateLesson"),
        description: t("student.lessons.detail.options.rateLessonDescription"),
        onPress: handleRateLesson,
        color: colors.warning,
      });
    }

    // View Rating - shown for already rated lessons
    if (hasRating && lesson?.rating) {
      options.push({
        icon: Star,
        label: t("student.lessons.detail.options.viewRating"),
        description: t("student.lessons.detail.options.viewRatingDescription", {
          rating: lesson.rating.rating,
        }),
        onPress: () => {
          setShowMoreOptions(false);
          setTimeout(() => setShowViewRatingSheet(true), 300);
        },
        color: colors.success,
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
    hasRating,
    isStripeEnabled,
    colors,
    t,
    handleBookAgain,
    handleContactInstructor,
    handleViewInvoice,
    handlePayInvoice,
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

        {/* Quick Rating Card - For already-rated lessons */}
        {hasRating && lesson.rating && (
          <Pressable
            style={({ pressed }) => [styles.ratingCard, pressed && styles.ratingCardPressed]}
            onPress={() => setShowViewRatingSheet(true)}
          >
            <View style={styles.ratingCardHeader}>
              <View style={styles.ratingStarsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={20}
                    color="#F59E0B"
                    fill={star <= (lesson.rating?.rating ?? 0) ? "#F59E0B" : "transparent"}
                    strokeWidth={1.5}
                  />
                ))}
              </View>
              <Text style={styles.ratingValue}>{lesson.rating.rating}/5</Text>
            </View>
            {lesson.rating.feedback && (
              <Text style={styles.ratingFeedbackPreview} numberOfLines={2}>
                "{lesson.rating.feedback}"
              </Text>
            )}
            <View style={styles.ratingCardFooter}>
              <Text style={styles.ratingViewMore}>
                {t("student.lessons.detail.rating.viewDetails")}
              </Text>
              <ChevronRight size={16} color={colors.primary} />
            </View>
          </Pressable>
        )}

        {/* Payment Status Card */}
        {lesson.invoice && (
          <View style={styles.paymentCard}>
            <View style={styles.paymentCardHeader}>
              <View style={styles.paymentCardTitleRow}>
                <View
                  style={[
                    styles.paymentIcon,
                    {
                      backgroundColor: `${getInvoiceStatusColor(lesson.invoice.status as InvoiceStatus)}15`,
                    },
                  ]}
                >
                  <Receipt
                    size={18}
                    color={getInvoiceStatusColor(lesson.invoice.status as InvoiceStatus)}
                  />
                </View>
                <Text style={styles.paymentCardTitle}>
                  {t("student.lessons.detail.payment.title")}
                </Text>
              </View>
              <View
                style={[
                  styles.paymentStatusBadge,
                  {
                    backgroundColor: `${getInvoiceStatusColor(lesson.invoice.status as InvoiceStatus)}15`,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.paymentStatusText,
                    { color: getInvoiceStatusColor(lesson.invoice.status as InvoiceStatus) },
                  ]}
                >
                  {t(`student.lessons.detail.payment.status.${lesson.invoice.status}`)}
                </Text>
              </View>
            </View>

            <View style={styles.paymentCardDivider} />

            <View style={styles.paymentDetails}>
              <View style={styles.paymentDetailRow}>
                <Text style={styles.paymentDetailLabel}>
                  {t("student.lessons.detail.payment.invoiceNumber")}
                </Text>
                <Text style={styles.paymentDetailValue}>{lesson.invoice.invoice_number}</Text>
              </View>
              <View style={styles.paymentDetailRow}>
                <Text style={styles.paymentDetailLabel}>
                  {t("student.lessons.detail.payment.amount")}
                </Text>
                <Text style={styles.paymentDetailValue}>
                  {Number(lesson.invoice.total_amount).toFixed(2)} €
                </Text>
              </View>
              <View style={styles.paymentDetailRow}>
                <Text style={styles.paymentDetailLabel}>
                  {t("student.lessons.detail.payment.issueDate")}
                </Text>
                <Text style={styles.paymentDetailValue}>
                  {format(parseISO(lesson.invoice.issue_date), "dd.MM.yyyy", {
                    locale: dateLocale,
                  })}
                </Text>
              </View>
            </View>

            {isStripeEnabled && isInvoicePayable(lesson.invoice.status as InvoiceStatus) && (
              <Pressable
                style={({ pressed }) => [
                  styles.payNowButton,
                  pressed && styles.payNowButtonPressed,
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  router.push(
                    `/(student)/payments/pay-invoice?invoiceId=${lesson.invoice?.id ?? ""}` as never
                  );
                }}
              >
                <Wallet size={18} color="#FFFFFF" />
                <Text style={styles.payNowButtonText}>
                  {t("student.lessons.detail.payment.payNow")}
                </Text>
              </Pressable>
            )}

            {lesson.invoice.status === "PAID" && (
              <View style={styles.paidBanner}>
                <CheckCircle size={16} color={colors.success} />
                <Text style={styles.paidBannerText}>
                  {t("student.lessons.detail.payment.paidMessage")}
                </Text>
              </View>
            )}
          </View>
        )}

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
            {(lesson.vehicle.brand || lesson.vehicle.model) && (
              <View style={styles.infoRow}>
                <View style={[styles.infoIcon, { backgroundColor: `${colors.textSecondary}15` }]}>
                  <Car size={18} color={colors.textSecondary} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>
                    {t("student.lessons.detail.sections.vehicleBrandModel")}
                  </Text>
                  <Text style={styles.infoValue}>
                    {[lesson.vehicle.brand, lesson.vehicle.model].filter(Boolean).join(" ")}
                  </Text>
                </View>
              </View>
            )}
            {lesson.vehicle.transmission && (
              <View style={styles.infoRow}>
                <View style={[styles.infoIcon, { backgroundColor: `${colors.textSecondary}15` }]}>
                  <Car size={18} color={colors.textSecondary} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>
                    {t("student.lessons.detail.sections.vehicleTransmission")}
                  </Text>
                  <Text style={styles.infoValue}>{lesson.vehicle.transmission}</Text>
                </View>
              </View>
            )}
            {lesson.vehicle.color && (
              <View style={styles.infoRow}>
                <View style={[styles.infoIcon, { backgroundColor: `${colors.textSecondary}15` }]}>
                  <Car size={18} color={colors.textSecondary} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>
                    {t("student.lessons.detail.sections.vehicleColor")}
                  </Text>
                  <Text style={styles.infoValue}>{lesson.vehicle.color}</Text>
                </View>
              </View>
            )}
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

      {/* View Rating Sheet */}
      <ViewRatingSheet
        visible={showViewRatingSheet}
        lesson={lesson}
        onClose={() => setShowViewRatingSheet(false)}
      />

      {/* Invoice PDF Viewer */}
      {lesson?.invoice && (
        <InvoicePDFViewer
          visible={showInvoiceViewer}
          invoice={lesson.invoice}
          onClose={() => setShowInvoiceViewer(false)}
        />
      )}

      {/* Feedback and Confirmation Modals */}
      <FeedbackModalComponent />
      <LessonsFeedbackModal />
      <ConfirmationModalComponent />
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

  // Quick Rating Card Styles
  ratingCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F59E0B30",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  ratingCardPressed: {
    opacity: 0.8,
    backgroundColor: colors.surface,
  },
  ratingCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  ratingStarsRow: {
    flexDirection: "row",
    gap: 4,
  },
  ratingValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  ratingFeedbackPreview: {
    fontSize: 14,
    fontStyle: "italic",
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  ratingCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  ratingViewMore: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.primary,
    marginRight: 4,
  },

  // Payment Status Card Styles
  paymentCard: {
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
  paymentCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  paymentCardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  paymentIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentCardTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  paymentStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paymentStatusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  paymentCardDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  paymentDetails: {
    gap: 10,
  },
  paymentDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  paymentDetailLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  paymentDetailValue: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  payNowButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 16,
  },
  payNowButtonPressed: {
    opacity: 0.8,
  },
  payNowButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  paidBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: `${colors.success}10`,
    borderRadius: 10,
    padding: 12,
    marginTop: 14,
  },
  paidBannerText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.success,
    flex: 1,
  },
}));
