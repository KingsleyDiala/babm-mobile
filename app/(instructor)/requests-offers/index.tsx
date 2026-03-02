/**
 * Instructor Requests Screen
 * Combined screen with two top-level tabs:
 * - Incoming: Booking requests from students + Admin requests + Incoming student transfer requests
 * - Outgoing: Lesson offers sent by instructor + Reschedule requests + Outgoing student transfer requests
 *
 * Each tab has sub-tabs for status filtering: Pending | Approved | Rejected | Expired
 * Supports deep linking via ?tab=incoming or ?tab=outgoing query param
 */

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  Animated,
  Dimensions,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import {
  ArrowLeft,
  Bell,
  Send,
  Clock,
  CheckCircle,
  XCircle,
  Archive,
  Calendar,
  X,
  ShieldCheck,
  UserMinus,
  UserPlus,
} from "lucide-react-native";
import { format, parseISO, isSameDay, addDays, startOfDay, isPast } from "date-fns";
import { de } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { EmptyState, Skeleton, SkeletonText, SkeletonBox, Avatar } from "@/components/ui";
import {
  RequestCard,
  ApprovalModal,
  RescheduleCard,
  RescheduleCardSkeleton,
} from "@/components/instructor";
import { useInstructorRequests } from "@/hooks/useInstructorRequests";
import { useInstructorLessonOffers } from "@/hooks/useInstructorLessonOffers";
import { useInstructorRescheduleRequests } from "@/hooks/useInstructorRescheduleRequests";
import { useInstructorAdminRequests } from "@/hooks/useInstructorAdminRequests";
import { useInstructorProfile } from "@/hooks/useInstructorProfile";
import {
  useIncomingStudentRequests,
  useOutgoingStudentRequests,
  useStudentRequestCounts,
  useStudentRequestMutations,
} from "@/hooks/useInstructorStudentRequests";
import type { StudentInstructorRequest } from "@/api/student-request.api";
import type {
  InstructorBookingRequest,
  ApproveBookingRequestInput,
  RejectBookingRequestInput,
  InstructorLessonOffer,
} from "@/types/booking";
import type { RescheduleRequest, AdminRequest } from "@/api/booking.api";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useMobileRestrictions } from "@/hooks";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ============================================================================
// Constants
// ============================================================================

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const TOP_TAB_WIDTH = 130; // Fixed width for 2 tabs - fits label + icon + badge
const DATE_RANGE_DAYS = 14;
const STATUS_TAB_COUNT = 4;

/** German day abbreviations */
const GERMAN_DAY_ABBREVIATIONS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"] as const;

/** Animation configuration for smooth tab transitions */
const TAB_SWITCH_ANIMATION = {
  duration: 300,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
  update: { type: LayoutAnimation.Types.easeInEaseOut },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
};

// ============================================================================
// Types
// ============================================================================

type TopTabType = "incoming" | "outgoing";
type StatusTabType = "pending" | "approved" | "rejected" | "expired";

interface StatusTabConfig {
  key: StatusTabType;
  icon: React.ComponentType<{ size: number; color: string }>;
  count: number;
}

interface TopTabButtonProps {
  tab: TopTabType;
  activeTab: TopTabType;
  count: number;
  icon: React.ComponentType<{ size: number; color: string }>;
  label: string;
  onPress: () => void;
}

interface RequestsContentProps {
  requests: InstructorBookingRequest[];
  contentAnim: Animated.Value;
  onPress: (request: InstructorBookingRequest) => void;
}

interface OffersContentProps {
  offers: InstructorLessonOffer[];
  contentAnim: Animated.Value;
}

interface OfferCardProps {
  offer: InstructorLessonOffer;
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get German day abbreviation for a date
 */
function getDayShort(date: Date): string {
  return GERMAN_DAY_ABBREVIATIONS[date.getDay()] || "";
}

/**
 * Check if a date is today
 */
function isToday(date: Date): boolean {
  return isSameDay(date, new Date());
}

/**
 * Check if an offer is expired based on its expires_at field
 */
function isOfferExpired(offer: InstructorLessonOffer): boolean {
  return Boolean(offer.expires_at && isPast(parseISO(offer.expires_at)));
}

/**
 * Generate a date range array starting from today
 */
function generateDateRange(days: number): Date[] {
  const result: Date[] = [];
  const today = startOfDay(new Date());
  for (let i = 0; i < days; i++) {
    result.push(addDays(today, i));
  }
  return result;
}

// ============================================================================
// Skeleton Components
// ============================================================================

function RequestCardSkeleton() {
  const styles = useScreenStyles();

  return (
    <View style={[styles.skeletonCard, styles.skeletonCardShadow]}>
      {/* Header: Expiry badge + Status badge */}
      <View style={[styles.skeletonRow, { marginBottom: 12 }]}>
        <SkeletonBox width={60} height={24} borderRadius={8} />
        <SkeletonBox width={80} height={24} borderRadius={12} />
      </View>
      {/* Student section */}
      <View style={[styles.skeletonRowWithAvatar, { marginBottom: 12 }]}>
        <Skeleton circle height={48} />
        <View style={styles.skeletonTextContainer}>
          <SkeletonText width={120} height={16} style={{ marginBottom: 4 }} />
          <SkeletonText width={80} height={13} />
        </View>
      </View>
      {/* Lesson type badge + duration */}
      <View style={styles.skeletonLessonTypeRow}>
        <SkeletonBox width={90} height={24} borderRadius={12} />
        <SkeletonText width={45} height={13} />
      </View>
      {/* Detail rows: Calendar + Clock */}
      <View style={styles.skeletonDetailsSection}>
        <View style={styles.skeletonDetailRow}>
          <Skeleton width={16} height={16} borderRadius={4} />
          <SkeletonText width="70%" height={14} />
        </View>
        <View style={styles.skeletonDetailRow}>
          <Skeleton width={16} height={16} borderRadius={4} />
          <SkeletonText width="55%" height={14} />
        </View>
      </View>
    </View>
  );
}

function OfferCardSkeleton() {
  const styles = useScreenStyles();

  return (
    <View style={styles.skeletonCard}>
      {/* Header: Status badge + Price */}
      <View style={styles.skeletonRow}>
        <SkeletonBox width={80} height={24} borderRadius={12} />
        <SkeletonText width={60} height={16} />
      </View>
      {/* Student row */}
      <View style={styles.skeletonRowWithAvatar}>
        <Skeleton circle height={48} />
        <View style={styles.skeletonTextContainer}>
          <SkeletonText width={120} height={16} style={{ marginBottom: 4 }} />
          <SkeletonText width={80} height={13} />
        </View>
      </View>
      {/* Detail rows with icons */}
      <View style={styles.skeletonOfferDetailRow}>
        <Skeleton width={16} height={16} borderRadius={4} />
        <SkeletonText width="70%" height={14} />
      </View>
      <View style={styles.skeletonOfferDetailRow}>
        <Skeleton width={16} height={16} borderRadius={4} />
        <SkeletonText width="50%" height={14} />
      </View>
    </View>
  );
}

// ============================================================================
// Components
// ============================================================================

/**
 * Individual offer card component
 */
function OfferCard({ offer }: OfferCardProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Derived values
  const studentName = useMemo(
    () => `${offer.student.first_name} ${offer.student.last_name}`,
    [offer.student.first_name, offer.student.last_name]
  );

  const formattedTime = useMemo(() => {
    const startTime = format(parseISO(offer.requested_start), "HH:mm");
    const endTime = format(parseISO(offer.requested_end), "HH:mm");
    return `${startTime} - ${endTime}`;
  }, [offer.requested_start, offer.requested_end]);

  const dateStr = useMemo(
    () => format(parseISO(offer.requested_start), "EEEE, d. MMMM", { locale: de }),
    [offer.requested_start]
  );

  const isExpired = isOfferExpired(offer);

  // Get status configuration
  const statusConfig = useMemo(() => {
    if (isExpired && offer.status === "PENDING") {
      return {
        label: t("instructor.offers.status.expired"),
        color: colors.textSecondary,
        bgColor: `${colors.textSecondary}15`,
        Icon: Archive,
      };
    }

    switch (offer.status) {
      case "PENDING":
        return {
          label: t("instructor.offers.status.pending"),
          color: colors.warning,
          bgColor: `${colors.warning}15`,
          Icon: Clock,
        };
      case "APPROVED":
        return {
          label: t("instructor.offers.status.accepted"),
          color: colors.success,
          bgColor: `${colors.success}15`,
          Icon: CheckCircle,
        };
      case "REJECTED":
        return {
          label: t("instructor.offers.status.declined"),
          color: colors.error,
          bgColor: `${colors.error}15`,
          Icon: XCircle,
        };
      default:
        return {
          label: t("instructor.offers.status.expired"),
          color: colors.textSecondary,
          bgColor: `${colors.textSecondary}15`,
          Icon: Archive,
        };
    }
  }, [isExpired, offer.status, t, colors]);

  const { Icon: StatusIcon } = statusConfig;

  return (
    <View style={styles.offerCard}>
      {/* Header with status */}
      <View style={styles.offerCardHeader}>
        <View style={[styles.offerStatusBadge, { backgroundColor: statusConfig.bgColor }]}>
          <StatusIcon size={14} color={statusConfig.color} />
          <Text style={[styles.offerStatusText, { color: statusConfig.color }]}>
            {statusConfig.label}
          </Text>
        </View>
        {offer.price !== undefined && offer.price !== null && (
          <Text style={styles.offerPrice}>{Number(offer.price).toFixed(2)} €</Text>
        )}
      </View>

      {/* Student info */}
      <View style={styles.offerStudentRow}>
        <Avatar name={studentName} source={offer.student.image?.url} size="md" />
        <View style={styles.offerStudentInfo}>
          <Text style={styles.offerStudentName}>{studentName}</Text>
          <Text style={styles.offerClassName}>{offer.class?.name || ""}</Text>
        </View>
      </View>

      {/* Date and time */}
      <View style={styles.offerDetailRow}>
        <Calendar size={16} color={colors.textSecondary} />
        <Text style={styles.offerDetailText}>{dateStr}</Text>
      </View>
      <View style={styles.offerDetailRow}>
        <Clock size={16} color={colors.textSecondary} />
        <Text style={styles.offerDetailText}>{formattedTime}</Text>
      </View>

      {/* Vehicle if available */}
      {offer.vehicle && (
        <View style={styles.offerVehicleTag}>
          <Text style={styles.offerVehicleText}>
            {offer.vehicle.name || `${offer.vehicle.make} ${offer.vehicle.model}`}
          </Text>
        </View>
      )}
    </View>
  );
}

/**
 * Top tab button component
 */
function TopTabButton({ tab, activeTab, count, icon: Icon, label, onPress }: TopTabButtonProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const isActive = tab === activeTab;

  return (
    <Pressable style={[styles.topTab, { width: TOP_TAB_WIDTH }]} onPress={onPress}>
      <Icon size={16} color={isActive ? "#FFFFFF" : colors.textSecondary} />
      <Text style={[styles.topTabText, isActive && styles.topTabTextActive]}>{label}</Text>
      {count > 0 && (
        <View style={[styles.topTabBadge, isActive && styles.topTabBadgeActive]}>
          <Text style={[styles.topTabBadgeText, isActive && styles.topTabBadgeTextActive]}>
            {count > 99 ? "99+" : count}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * Requests content component
 */
function RequestsContent({ requests, contentAnim, onPress }: RequestsContentProps) {
  // Return null when empty - parent handles consolidated empty state
  if (requests.length === 0) {
    return null;
  }

  return (
    <>
      {requests.map((request, index) => (
        <Animated.View
          key={request.id}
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
          <RequestCard request={request} onPress={() => onPress(request)} />
        </Animated.View>
      ))}
    </>
  );
}

/**
 * Offers content component
 */
function OffersContent({ offers, contentAnim }: OffersContentProps) {
  // Return null when empty - parent handles consolidated empty state
  if (offers.length === 0) {
    return null;
  }

  return (
    <>
      {offers.map((offer, index) => (
        <Animated.View
          key={offer.id}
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
          <OfferCard offer={offer} />
        </Animated.View>
      ))}
    </>
  );
}

/**
 * Changes (reschedule requests) content component
 */
interface ChangesContentProps {
  reschedules: RescheduleRequest[];
  contentAnim: Animated.Value;
  onWithdraw: (id: string) => Promise<void>;
  isWithdrawing: boolean;
  confirm: (options: {
    type: "danger" | "warning" | "info";
    title: string;
    message: string;
    confirmText: string;
    cancelText: string;
  }) => Promise<boolean>;
  showSuccess: (options: { title: string; message: string }) => void;
}

function ChangesContent({
  reschedules,
  contentAnim,
  onWithdraw,
  isWithdrawing,
  confirm,
  showSuccess,
}: ChangesContentProps) {
  const { t } = useTranslation();

  const handleWithdraw = useCallback(
    async (reschedule: RescheduleRequest) => {
      const confirmed = await confirm({
        type: "danger",
        title: t("instructor.reschedules.withdrawTitle"),
        message: t("instructor.reschedules.withdrawConfirm"),
        confirmText: t("common.confirm"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        try {
          await onWithdraw(reschedule.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showSuccess({
            title: t("common.success"),
            message: t("instructor.reschedules.withdrawSuccessMessage"),
          });
        } catch {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      }
    },
    [onWithdraw, t, confirm, showSuccess]
  );

  // Return null when empty - parent handles consolidated empty state
  if (reschedules.length === 0) {
    return null;
  }

  return (
    <>
      {reschedules.map((reschedule, index) => (
        <Animated.View
          key={reschedule.id}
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
          <RescheduleCard
            reschedule={reschedule}
            onWithdraw={() => handleWithdraw(reschedule)}
            isWithdrawing={isWithdrawing}
          />
        </Animated.View>
      ))}
    </>
  );
}

// ============================================================================
// Admin Request Components
// ============================================================================

/**
 * Admin request card component
 */
interface AdminRequestCardProps {
  request: AdminRequest;
  onApprove: () => void;
  onReject: () => void;
  isProcessing: boolean;
}

function AdminRequestCard({ request, onApprove, onReject, isProcessing }: AdminRequestCardProps) {
  const styles = useAdminCardStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();

  const isExpired = request.expires_at && isPast(parseISO(request.expires_at));
  const studentName = `${request.student.first_name} ${request.student.last_name}`;

  const dateStr = format(parseISO(request.requested_start), "EEEE, d. MMMM", { locale: de });
  const timeStr = `${format(parseISO(request.requested_start), "HH:mm")} - ${format(parseISO(request.requested_end), "HH:mm")}`;

  const getStatusInfo = () => {
    if (isExpired) {
      return { label: t("common.expired"), color: colors.warning };
    }
    switch (request.status) {
      case "APPROVED":
        return { label: t("common.approved"), color: colors.success };
      case "REJECTED":
        return { label: t("common.rejected"), color: colors.error };
      default:
        return { label: t("common.pending"), color: colors.primary };
    }
  };

  const statusInfo = getStatusInfo();

  // Check if waiting for student approval
  const waitingForStudent =
    request.requires_student_approval &&
    request.instructor_approved_at &&
    !request.student_approved_at &&
    request.status === "PENDING";

  return (
    <View style={styles.card}>
      {/* Header with admin badge */}
      <View style={styles.header}>
        <View style={styles.adminBadge}>
          <ShieldCheck size={14} color={colors.primary} />
          <Text style={styles.adminBadgeText}>{t("instructor.adminRequests.adminCreated")}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${statusInfo.color}15` }]}>
          <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
        </View>
      </View>

      {/* Student info */}
      <View style={styles.studentInfo}>
        <Avatar name={studentName} source={request.student.image?.url} size="md" />
        <View style={styles.studentDetails}>
          <Text style={styles.studentName}>{studentName}</Text>
          {request.class && <Text style={styles.classText}>{request.class.name}</Text>}
        </View>
      </View>

      {/* Date and time */}
      <View style={styles.detailRow}>
        <Calendar size={iconSizes.sm} color={colors.textSecondary} />
        <Text style={styles.detailText}>{dateStr}</Text>
      </View>
      <View style={styles.detailRow}>
        <Clock size={iconSizes.sm} color={colors.textSecondary} />
        <Text style={styles.detailText}>{timeStr}</Text>
      </View>

      {/* Price */}
      {request.price !== null && request.price !== undefined && (
        <Text style={styles.priceText}>{Number(request.price).toFixed(2)} EUR</Text>
      )}

      {/* Waiting for student notice */}
      {waitingForStudent && (
        <View style={styles.waitingNotice}>
          <Text style={styles.waitingText}>{t("instructor.adminRequests.waitingForStudent")}</Text>
        </View>
      )}

      {/* Action buttons (only for pending and not yet approved by instructor) */}
      {request.status === "PENDING" && !isExpired && !request.instructor_approved_at && (
        <View style={styles.buttonRow}>
          <Pressable
            style={({ pressed }) => [styles.rejectButton, pressed && styles.buttonPressed]}
            onPress={onReject}
            disabled={isProcessing}
          >
            <XCircle size={16} color={colors.error} />
            <Text style={styles.rejectText}>{t("common.reject")}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.approveButton, pressed && styles.buttonPressed]}
            onPress={onApprove}
            disabled={isProcessing}
          >
            <CheckCircle size={16} color="#FFFFFF" />
            <Text style={styles.approveText}>{t("common.approve")}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const useAdminCardStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  adminBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: `${colors.primary}15`,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  adminBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  studentInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  studentDetails: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  classText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  priceText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginTop: 8,
  },
  waitingNotice: {
    backgroundColor: `${colors.warning}15`,
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
  },
  waitingText: {
    fontSize: 13,
    color: colors.warning,
    textAlign: "center",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  rejectButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: `${colors.error}10`,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  rejectText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.error,
  },
  approveButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: colors.success,
  },
  approveText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  buttonPressed: {
    opacity: 0.7,
  },
}));

/**
 * Admin request card skeleton
 */
function AdminCardSkeleton() {
  const styles = useAdminCardStyles();
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <SkeletonBox width={100} height={24} borderRadius={12} />
        <SkeletonBox width={70} height={24} borderRadius={12} />
      </View>
      <View style={styles.studentInfo}>
        <Skeleton circle height={48} />
        <View style={styles.studentDetails}>
          <SkeletonText width={120} height={16} />
          <SkeletonText width={80} height={12} style={{ marginTop: 4 }} />
        </View>
      </View>
      <View style={styles.detailRow}>
        <Skeleton width={16} height={16} borderRadius={4} />
        <SkeletonText width="70%" height={14} />
      </View>
      <View style={styles.detailRow}>
        <Skeleton width={16} height={16} borderRadius={4} />
        <SkeletonText width="50%" height={14} />
      </View>
    </View>
  );
}

/**
 * Admin content component
 */
interface AdminContentProps {
  requests: AdminRequest[];
  contentAnim: Animated.Value;
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string, reason?: string) => Promise<void>;
  isProcessing: boolean;
  processingId: string | null;
  confirm: (options: {
    type: "danger" | "warning" | "info";
    title: string;
    message: string;
    confirmText: string;
    cancelText: string;
  }) => Promise<boolean>;
  showSuccess: (options: { title: string; message: string }) => void;
}

function AdminContent({
  requests,
  contentAnim,
  onApprove,
  onReject,
  isProcessing,
  processingId,
  confirm,
  showSuccess,
}: AdminContentProps) {
  const { t } = useTranslation();

  const handleApprove = useCallback(
    async (request: AdminRequest) => {
      const confirmed = await confirm({
        type: "info",
        title: t("instructor.adminRequests.approveTitle"),
        message: t("instructor.adminRequests.approveConfirm"),
        confirmText: t("common.approve"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        try {
          await onApprove(request.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showSuccess({
            title: t("common.success"),
            message: t("instructor.adminRequests.approveSuccessMessage"),
          });
        } catch {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      }
    },
    [onApprove, t, confirm, showSuccess]
  );

  const handleReject = useCallback(
    async (request: AdminRequest) => {
      const confirmed = await confirm({
        type: "danger",
        title: t("instructor.adminRequests.rejectTitle"),
        message: t("instructor.adminRequests.rejectConfirm"),
        confirmText: t("common.reject"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        try {
          await onReject(request.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showSuccess({
            title: t("common.success"),
            message: t("instructor.adminRequests.rejectSuccessMessage"),
          });
        } catch {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      }
    },
    [onReject, t, confirm, showSuccess]
  );

  // If no admin requests, return null - RequestsContent handles the combined empty state
  if (requests.length === 0) {
    return null;
  }

  return (
    <>
      {requests.map((request, index) => (
        <Animated.View
          key={request.id}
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
          <AdminRequestCard
            request={request}
            onApprove={() => handleApprove(request)}
            onReject={() => handleReject(request)}
            isProcessing={isProcessing && processingId === request.id}
          />
        </Animated.View>
      ))}
    </>
  );
}

// ============================================================================
// Student Transfer Request Components
// ============================================================================

/**
 * Student transfer request card component
 */
interface StudentRequestCardProps {
  request: StudentInstructorRequest;
  type: "incoming" | "outgoing";
  onApprove?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
  isProcessing: boolean;
}

function StudentRequestCard({
  request,
  type,
  onApprove,
  onReject,
  onCancel,
  isProcessing,
}: StudentRequestCardProps) {
  const styles = useStudentRequestCardStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const studentName = `${request.student.first_name} ${request.student.last_name}`;
  const requestedByName = request.requesting_instructor
    ? `${request.requesting_instructor.first_name} ${request.requesting_instructor.last_name}`
    : t("common.unknown");
  const currentInstructorName = request.current_instructor
    ? `${request.current_instructor.first_name} ${request.current_instructor.last_name}`
    : t("common.unknown");

  const getStatusInfo = () => {
    switch (request.status) {
      case "APPROVED":
        return { label: t("instructor.studentRequests.status.APPROVED"), color: colors.success };
      case "REJECTED":
        return { label: t("instructor.studentRequests.status.REJECTED"), color: colors.error };
      case "CANCELLED":
        return { label: t("instructor.studentRequests.status.CANCELLED"), color: colors.warning };
      case "ESCALATED":
        return { label: t("instructor.studentRequests.status.ESCALATED"), color: colors.warning };
      default:
        return { label: t("instructor.studentRequests.status.PENDING"), color: colors.primary };
    }
  };

  const statusInfo = getStatusInfo();
  const isPending = request.status === "PENDING";

  return (
    <View style={styles.card}>
      {/* Header with type badge and status */}
      <View style={styles.header}>
        <View
          style={[
            styles.typeBadge,
            {
              backgroundColor: type === "incoming" ? `${colors.success}15` : `${colors.primary}15`,
            },
          ]}
        >
          {type === "incoming" ? (
            <UserPlus size={14} color={colors.success} />
          ) : (
            <UserMinus size={14} color={colors.primary} />
          )}
          <Text
            style={[
              styles.typeBadgeText,
              { color: type === "incoming" ? colors.success : colors.primary },
            ]}
          >
            {type === "incoming"
              ? t("instructor.studentRequests.incoming")
              : t("instructor.studentRequests.outgoing")}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${statusInfo.color}15` }]}>
          <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
        </View>
      </View>

      {/* Student info */}
      <View style={styles.studentInfo}>
        <Avatar name={studentName} source={request.student.image?.url} size="md" />
        <View style={styles.studentDetails}>
          <Text style={styles.studentName}>{studentName}</Text>
          {request.student.classes?.[0]?.name && (
            <Text style={styles.classText}>{request.student.classes[0].name}</Text>
          )}
        </View>
      </View>

      {/* Request details */}
      <View style={styles.detailsContainer}>
        {type === "incoming" ? (
          <Text style={styles.detailText}>
            {t("instructor.studentRequests.requestedBy")}: {requestedByName}
          </Text>
        ) : (
          <Text style={styles.detailText}>
            {t("instructor.studentRequests.currentInstructor")}: {currentInstructorName}
          </Text>
        )}
        {request.created_at && (
          <Text style={styles.dateText}>
            {t("instructor.studentRequests.requestedOn")}:{" "}
            {format(parseISO(request.created_at), "d. MMMM yyyy", { locale: de })}
          </Text>
        )}
      </View>

      {/* Reason if provided */}
      {request.reason && (
        <View style={styles.reasonContainer}>
          <Text style={styles.reasonText}>
            {t(`instructor.studentRequests.reasons.${request.reason}`)}
          </Text>
        </View>
      )}

      {/* Action buttons */}
      {isPending && (
        <View style={styles.buttonRow}>
          {type === "incoming" ? (
            <>
              <Pressable
                style={({ pressed }) => [styles.rejectButton, pressed && styles.buttonPressed]}
                onPress={onReject}
                disabled={isProcessing}
              >
                <XCircle size={16} color={colors.error} />
                <Text style={styles.rejectText}>{t("instructor.studentRequests.reject")}</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.approveButton, pressed && styles.buttonPressed]}
                onPress={onApprove}
                disabled={isProcessing}
              >
                <CheckCircle size={16} color="#FFFFFF" />
                <Text style={styles.approveText}>{t("instructor.studentRequests.approve")}</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
              onPress={onCancel}
              disabled={isProcessing}
            >
              <X size={16} color={colors.error} />
              <Text style={styles.cancelText}>{t("instructor.studentRequests.cancel")}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const useStudentRequestCardStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  studentInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  studentDetails: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  classText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  detailsContainer: {
    marginBottom: 12,
  },
  detailText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 12,
    color: colors.textTertiary,
  },
  reasonContainer: {
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  reasonText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: "italic",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  rejectButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: `${colors.error}10`,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  rejectText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.error,
  },
  approveButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: colors.success,
  },
  approveText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  cancelButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: `${colors.error}10`,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.error,
  },
  buttonPressed: {
    opacity: 0.7,
  },
}));

/**
 * Student request card skeleton
 */
function StudentRequestCardSkeleton() {
  const styles = useStudentRequestCardStyles();
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <SkeletonBox width={90} height={24} borderRadius={12} />
        <SkeletonBox width={70} height={24} borderRadius={12} />
      </View>
      <View style={styles.studentInfo}>
        <Skeleton circle height={48} />
        <View style={styles.studentDetails}>
          <SkeletonText width={120} height={16} />
          <SkeletonText width={80} height={12} style={{ marginTop: 4 }} />
        </View>
      </View>
      <View style={styles.detailsContainer}>
        <SkeletonText width="70%" height={13} />
        <SkeletonText width="50%" height={12} style={{ marginTop: 4 }} />
      </View>
    </View>
  );
}

/**
 * Incoming student transfer requests content (for incoming tab)
 */
interface IncomingStudentTransfersContentProps {
  requests: StudentInstructorRequest[];
  contentAnim: Animated.Value;
  onApprove: (requestId: string) => Promise<StudentInstructorRequest>;
  onReject: (requestId: string) => void;
  isProcessing: boolean;
}

function IncomingStudentTransfersContent({
  requests,
  contentAnim,
  onApprove,
  onReject,
  isProcessing,
}: IncomingStudentTransfersContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Return null when empty - parent handles consolidated empty state
  if (requests.length === 0) {
    return null;
  }

  return (
    <>
      <View style={[styles.sectionHeader, { marginTop: 16 }]}>
        <UserPlus size={16} color={colors.success} />
        <Text style={styles.sectionTitle}>{t("instructor.studentRequests.incomingRequests")}</Text>
        <View style={[styles.sectionBadge, { backgroundColor: `${colors.success}15` }]}>
          <Text style={[styles.sectionBadgeText, { color: colors.success }]}>
            {requests.length}
          </Text>
        </View>
      </View>
      {requests.map((request, index) => (
        <Animated.View
          key={request.id}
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
          <StudentRequestCard
            request={request}
            type="incoming"
            onApprove={() => onApprove(request.id)}
            onReject={() => onReject(request.id)}
            isProcessing={isProcessing}
          />
        </Animated.View>
      ))}
    </>
  );
}

/**
 * Outgoing student transfer requests content (for outgoing tab)
 */
interface OutgoingStudentTransfersContentProps {
  requests: StudentInstructorRequest[];
  contentAnim: Animated.Value;
  onCancel: (requestId: string) => Promise<StudentInstructorRequest>;
  isProcessing: boolean;
}

function OutgoingStudentTransfersContent({
  requests,
  contentAnim,
  onCancel,
  isProcessing,
}: OutgoingStudentTransfersContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Return null when empty - parent handles consolidated empty state
  if (requests.length === 0) {
    return null;
  }

  return (
    <>
      <View style={[styles.sectionHeader, { marginTop: 16 }]}>
        <UserMinus size={16} color={colors.primary} />
        <Text style={styles.sectionTitle}>{t("instructor.studentRequests.outgoingRequests")}</Text>
        <View style={[styles.sectionBadge, { backgroundColor: `${colors.primary}15` }]}>
          <Text style={[styles.sectionBadgeText, { color: colors.primary }]}>
            {requests.length}
          </Text>
        </View>
      </View>
      {requests.map((request, index) => (
        <Animated.View
          key={request.id}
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
          <StudentRequestCard
            request={request}
            type="outgoing"
            onCancel={() => onCancel(request.id)}
            isProcessing={isProcessing}
          />
        </Animated.View>
      ))}
    </>
  );
}

// ============================================================================
// Main Screen Component
// ============================================================================

export default function RequestsOffersScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Feedback hooks
  const { showSuccess, showError, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Mobile restrictions
  const { lessonManagementMode } = useMobileRestrictions();
  const isReadOnly = lessonManagementMode === "READ_ONLY";

  // Deep link params
  const params = useLocalSearchParams<{ tab?: string; status?: string }>();
  const getInitialTab = (): TopTabType => {
    if (params.tab === "outgoing") return "outgoing";
    // Handle "student-requests" deep link - defaults to incoming where pending requests appear
    if (params.tab === "student-requests") return "incoming";
    return "incoming";
  };
  const getInitialStatus = (): StatusTabType => {
    const validStatuses: StatusTabType[] = ["pending", "approved", "rejected", "expired"];
    if (params.status && validStatuses.includes(params.status as StatusTabType)) {
      return params.status as StatusTabType;
    }
    return "pending";
  };
  const initialTab = getInitialTab();

  // State
  const [activeTopTab, setActiveTopTab] = useState<TopTabType>(initialTab);
  const [activeStatusTab, setActiveStatusTab] = useState<StatusTabType>(getInitialStatus());
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<InstructorBookingRequest | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const dateScrollRef = useRef<ScrollView>(null);

  // Animation values
  const topTabIndicatorAnim = useRef(new Animated.Value(initialTab === "outgoing" ? 1 : 0)).current;
  const statusTabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;
  const topTabsAnim = useRef(new Animated.Value(0)).current;
  const statusTabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const clearButtonAnim = useRef(new Animated.Value(0)).current;

  // Data hooks
  const {
    pendingRequests: allPendingRequests,
    approvedRequests: allApprovedRequests,
    rejectedRequests: allRejectedRequests,
    expiredRequests: allExpiredRequests,
    isLoading: isLoadingRequests,
    refetch: refetchRequests,
    approve,
    reject,
    isApproving,
    isRejecting,
  } = useInstructorRequests();

  const {
    offers: allOffers,
    isLoading: isLoadingOffers,
    refetch: refetchOffers,
  } = useInstructorLessonOffers();

  const {
    requests: allRescheduleRequests,
    isLoading: isLoadingReschedules,
    refetch: refetchReschedules,
    withdraw: withdrawReschedule,
    isWithdrawing,
  } = useInstructorRescheduleRequests();

  const {
    requests: allAdminRequests,
    isLoading: isLoadingAdminRequests,
    refetch: refetchAdminRequests,
    approve: approveAdminRequest,
    reject: rejectAdminRequest,
    isApproving: isApprovingAdmin,
    isRejecting: isRejectingAdmin,
    processingRequestId: processingAdminRequestId,
  } = useInstructorAdminRequests();

  // Limit displayed data to the 14-day date window (matches date filter range)
  const dateWindowEnd = useMemo(() => addDays(startOfDay(new Date()), DATE_RANGE_DAYS), []);

  const pendingRequests = useMemo(
    () => allPendingRequests.filter((r) => parseISO(r.requested_start) < dateWindowEnd),
    [allPendingRequests, dateWindowEnd]
  );
  const approvedRequests = useMemo(
    () => allApprovedRequests.filter((r) => parseISO(r.requested_start) < dateWindowEnd),
    [allApprovedRequests, dateWindowEnd]
  );
  const rejectedRequests = useMemo(
    () => allRejectedRequests.filter((r) => parseISO(r.requested_start) < dateWindowEnd),
    [allRejectedRequests, dateWindowEnd]
  );
  const expiredRequests = useMemo(
    () => allExpiredRequests.filter((r) => parseISO(r.requested_start) < dateWindowEnd),
    [allExpiredRequests, dateWindowEnd]
  );
  const offers = useMemo(
    () =>
      allOffers.filter((o: InstructorLessonOffer) => parseISO(o.requested_start) < dateWindowEnd),
    [allOffers, dateWindowEnd]
  );
  const rescheduleRequests = useMemo(
    () =>
      allRescheduleRequests.filter(
        (r: RescheduleRequest) => parseISO(r.requested_start) < dateWindowEnd
      ),
    [allRescheduleRequests, dateWindowEnd]
  );
  const adminRequests = useMemo(
    () => allAdminRequests.filter((r: AdminRequest) => parseISO(r.requested_start) < dateWindowEnd),
    [allAdminRequests, dateWindowEnd]
  );

  // Student transfer requests (incoming - other instructors requesting your students)
  const {
    requests: incomingStudentRequests,
    isLoading: isLoadingIncomingStudentRequests,
    refetch: refetchIncomingStudentRequests,
  } = useIncomingStudentRequests();

  // Student transfer requests (outgoing - your requests for other instructors' students)
  const {
    requests: outgoingStudentRequests,
    isLoading: isLoadingOutgoingStudentRequests,
    refetch: refetchOutgoingStudentRequests,
  } = useOutgoingStudentRequests();

  // Student request counts for badges
  const { pendingIncoming: studentPendingIncoming, pendingOutgoing: studentPendingOutgoing } =
    useStudentRequestCounts();

  // Student request mutations
  const {
    approve: approveStudentRequest,
    isApproving: isApprovingStudent,
    reject: rejectStudentRequest,
    isRejecting: isRejectingStudent,
    cancel: cancelStudentRequest,
    isCancelling: isCancellingStudent,
  } = useStudentRequestMutations();

  const { profile: instructorProfile } = useInstructorProfile();

  const isLoading =
    isLoadingRequests ||
    isLoadingOffers ||
    isLoadingReschedules ||
    isLoadingAdminRequests ||
    isLoadingIncomingStudentRequests ||
    isLoadingOutgoingStudentRequests;

  // Calculate non-expired pending offer count for header badge
  const adjustedOfferPendingCount = useMemo(
    () =>
      offers.filter(
        (offer: InstructorLessonOffer) => offer.status === "PENDING" && !isOfferExpired(offer)
      ).length,
    [offers]
  );

  // Total pending count for header badge (windowed to 14-day range)
  const totalPendingCount = useMemo(() => {
    const pendingAdmin = adminRequests.filter(
      (r: AdminRequest) =>
        r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const pendingReschedule = rescheduleRequests.filter(
      (r: RescheduleRequest) =>
        r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    return (
      pendingRequests.length + // Student booking requests (already pending + windowed)
      pendingAdmin + // Admin/school created requests
      adjustedOfferPendingCount + // Lesson offers (non-expired pending, windowed via offers)
      pendingReschedule + // Reschedule changes
      studentPendingIncoming + // Incoming student transfers (no date to window)
      studentPendingOutgoing // Outgoing student transfers (no date to window)
    );
  }, [
    pendingRequests,
    adminRequests,
    adjustedOfferPendingCount,
    rescheduleRequests,
    studentPendingIncoming,
    studentPendingOutgoing,
  ]);

  // Generate date range for filter
  const dateRange = useMemo(() => generateDateRange(DATE_RANGE_DAYS), []);

  // Get pending requests count for a specific date
  const getRequestCountForDate = useCallback(
    (date: Date): number => {
      return pendingRequests.filter((request) => isSameDay(parseISO(request.requested_start), date))
        .length;
    },
    [pendingRequests]
  );

  // Get offers count for a specific date (all statuses)
  const getOfferCountForDate = useCallback(
    (date: Date): number => {
      return offers.filter((offer: InstructorLessonOffer) =>
        isSameDay(parseISO(offer.requested_start), date)
      ).length;
    },
    [offers]
  );

  // Get reschedule changes count for a specific date (new time)
  const getChangeCountForDate = useCallback(
    (date: Date): number => {
      return rescheduleRequests.filter((request: RescheduleRequest) =>
        isSameDay(parseISO(request.requested_start), date)
      ).length;
    },
    [rescheduleRequests]
  );

  // Get admin requests count for a specific date
  const getAdminCountForDate = useCallback(
    (date: Date): number => {
      return adminRequests.filter((request: AdminRequest) =>
        isSameDay(parseISO(request.requested_start), date)
      ).length;
    },
    [adminRequests]
  );

  // Unified count function based on active tab
  const getItemCountForDate = useCallback(
    (date: Date): number => {
      if (activeTopTab === "incoming") {
        // Incoming: booking requests + admin requests (student transfers don't have dates)
        return getRequestCountForDate(date) + getAdminCountForDate(date);
      }
      if (activeTopTab === "outgoing") {
        // Outgoing: offers + reschedule changes
        return getOfferCountForDate(date) + getChangeCountForDate(date);
      }
      return 0;
    },
    [
      activeTopTab,
      getRequestCountForDate,
      getOfferCountForDate,
      getChangeCountForDate,
      getAdminCountForDate,
    ]
  );

  // Filter requests by status and selected date
  const currentRequests = useMemo(() => {
    let baseRequests: typeof pendingRequests;
    switch (activeStatusTab) {
      case "pending":
        baseRequests = pendingRequests;
        break;
      case "approved":
        baseRequests = approvedRequests;
        break;
      case "rejected":
        baseRequests = rejectedRequests;
        break;
      case "expired":
        baseRequests = expiredRequests;
        break;
      default:
        baseRequests = [];
    }

    if (!selectedDate) return baseRequests;

    return baseRequests.filter((request) =>
      isSameDay(parseISO(request.requested_start), selectedDate)
    );
  }, [
    activeStatusTab,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    expiredRequests,
    selectedDate,
  ]);

  // Filter offers by status and selected date
  const currentOffers = useMemo(() => {
    return offers.filter((offer: InstructorLessonOffer) => {
      const isExpired = isOfferExpired(offer);

      // First check status match
      let statusMatch = false;
      switch (activeStatusTab) {
        case "pending":
          statusMatch = offer.status === "PENDING" && !isExpired;
          break;
        case "approved":
          statusMatch = offer.status === "APPROVED";
          break;
        case "rejected":
          statusMatch = offer.status === "REJECTED";
          break;
        case "expired":
          statusMatch = offer.status === "PENDING" && isExpired;
          break;
      }

      if (!statusMatch) return false;

      // Then apply date filter if selected
      if (selectedDate) {
        return isSameDay(parseISO(offer.requested_start), selectedDate);
      }

      return true;
    });
  }, [offers, activeStatusTab, selectedDate]);

  // Filter reschedule requests by status and selected date
  const currentReschedules = useMemo(() => {
    return rescheduleRequests.filter((request: RescheduleRequest) => {
      const isExpired = request.expires_at ? isPast(parseISO(request.expires_at)) : false;

      // First check status match
      let statusMatch = false;
      switch (activeStatusTab) {
        case "pending":
          statusMatch = request.status === "PENDING" && !isExpired;
          break;
        case "approved":
          statusMatch = request.status === "APPROVED";
          break;
        case "rejected":
          statusMatch = request.status === "REJECTED";
          break;
        case "expired":
          statusMatch = request.status === "PENDING" && isExpired;
          break;
      }

      if (!statusMatch) return false;

      // Then apply date filter if selected (filter by requested new time)
      if (selectedDate) {
        return isSameDay(parseISO(request.requested_start), selectedDate);
      }

      return true;
    });
  }, [rescheduleRequests, activeStatusTab, selectedDate]);

  // Calculate reschedule counts by status (date-filtered when a day is selected)
  const rescheduleCounts = useMemo(() => {
    const filtered = selectedDate
      ? rescheduleRequests.filter((r: RescheduleRequest) =>
          isSameDay(parseISO(r.requested_start), selectedDate)
        )
      : rescheduleRequests;
    const pending = filtered.filter(
      (r: RescheduleRequest) =>
        r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const approved = filtered.filter((r: RescheduleRequest) => r.status === "APPROVED").length;
    const rejected = filtered.filter((r: RescheduleRequest) => r.status === "REJECTED").length;
    const expired = filtered.filter(
      (r: RescheduleRequest) =>
        r.status === "PENDING" && r.expires_at && isPast(parseISO(r.expires_at))
    ).length;
    return { pending, approved, rejected, expired };
  }, [rescheduleRequests, selectedDate]);

  // Filter admin requests by status and selected date
  const currentAdminRequests = useMemo(() => {
    return adminRequests.filter((request: AdminRequest) => {
      const isExpired = request.expires_at ? isPast(parseISO(request.expires_at)) : false;

      // First check status match
      let statusMatch = false;
      switch (activeStatusTab) {
        case "pending":
          statusMatch = request.status === "PENDING" && !isExpired;
          break;
        case "approved":
          statusMatch = request.status === "APPROVED";
          break;
        case "rejected":
          statusMatch = request.status === "REJECTED";
          break;
        case "expired":
          statusMatch = request.status === "PENDING" && isExpired;
          break;
      }

      if (!statusMatch) return false;

      // Then apply date filter if selected
      if (selectedDate) {
        return isSameDay(parseISO(request.requested_start), selectedDate);
      }

      return true;
    });
  }, [adminRequests, activeStatusTab, selectedDate]);

  // Calculate admin request counts by status (date-filtered when a day is selected)
  const adminCounts = useMemo(() => {
    const filtered = selectedDate
      ? adminRequests.filter((r: AdminRequest) =>
          isSameDay(parseISO(r.requested_start), selectedDate)
        )
      : adminRequests;
    const pending = filtered.filter(
      (r: AdminRequest) =>
        r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const approved = filtered.filter((r: AdminRequest) => r.status === "APPROVED").length;
    const rejected = filtered.filter((r: AdminRequest) => r.status === "REJECTED").length;
    const expired = filtered.filter(
      (r: AdminRequest) => r.status === "PENDING" && r.expires_at && isPast(parseISO(r.expires_at))
    ).length;
    return { pending, approved, rejected, expired };
  }, [adminRequests, selectedDate]);

  // Filter incoming student requests by status
  const currentIncomingStudentRequests = useMemo(() => {
    return incomingStudentRequests.filter((request: StudentInstructorRequest) => {
      switch (activeStatusTab) {
        case "pending":
          return request.status === "PENDING";
        case "approved":
          return request.status === "APPROVED";
        case "rejected":
          return request.status === "REJECTED";
        case "expired":
          return request.status === "CANCELLED" || request.status === "ESCALATED";
        default:
          return false;
      }
    });
  }, [incomingStudentRequests, activeStatusTab]);

  // Filter outgoing student requests by status
  const currentOutgoingStudentRequests = useMemo(() => {
    return outgoingStudentRequests.filter((request: StudentInstructorRequest) => {
      switch (activeStatusTab) {
        case "pending":
          return request.status === "PENDING";
        case "approved":
          return request.status === "APPROVED";
        case "rejected":
          return request.status === "REJECTED";
        case "expired":
          return request.status === "CANCELLED" || request.status === "ESCALATED";
        default:
          return false;
      }
    });
  }, [outgoingStudentRequests, activeStatusTab]);

  // Calculate incoming counts (booking requests + admin requests + incoming student transfers)
  // Date-filtered when a day is selected (student transfers don't have dates, so unfiltered)
  const incomingCounts = useMemo(() => {
    const incomingStudentCounts = {
      pending: incomingStudentRequests.filter(
        (r: StudentInstructorRequest) => r.status === "PENDING"
      ).length,
      approved: incomingStudentRequests.filter(
        (r: StudentInstructorRequest) => r.status === "APPROVED"
      ).length,
      rejected: incomingStudentRequests.filter(
        (r: StudentInstructorRequest) => r.status === "REJECTED"
      ).length,
      expired: incomingStudentRequests.filter(
        (r: StudentInstructorRequest) => r.status === "CANCELLED" || r.status === "ESCALATED"
      ).length,
    };
    // Date-filter booking requests
    const filteredPending = selectedDate
      ? pendingRequests.filter((r) => isSameDay(parseISO(r.requested_start), selectedDate))
      : pendingRequests;
    const filteredApproved = selectedDate
      ? approvedRequests.filter((r) => isSameDay(parseISO(r.requested_start), selectedDate))
      : approvedRequests;
    const filteredRejected = selectedDate
      ? rejectedRequests.filter((r) => isSameDay(parseISO(r.requested_start), selectedDate))
      : rejectedRequests;
    const filteredExpired = selectedDate
      ? expiredRequests.filter((r) => isSameDay(parseISO(r.requested_start), selectedDate))
      : expiredRequests;
    return {
      pending: filteredPending.length + adminCounts.pending + incomingStudentCounts.pending,
      approved: filteredApproved.length + adminCounts.approved + incomingStudentCounts.approved,
      rejected: filteredRejected.length + adminCounts.rejected + incomingStudentCounts.rejected,
      expired: filteredExpired.length + adminCounts.expired + incomingStudentCounts.expired,
    };
  }, [
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    expiredRequests,
    adminCounts,
    incomingStudentRequests,
    selectedDate,
  ]);

  // Calculate outgoing counts (offers + reschedules + outgoing student transfers)
  // Date-filtered when a day is selected (student transfers don't have dates, so unfiltered)
  const outgoingCounts = useMemo(() => {
    const outgoingStudentCounts = {
      pending: outgoingStudentRequests.filter(
        (r: StudentInstructorRequest) => r.status === "PENDING"
      ).length,
      approved: outgoingStudentRequests.filter(
        (r: StudentInstructorRequest) => r.status === "APPROVED"
      ).length,
      rejected: outgoingStudentRequests.filter(
        (r: StudentInstructorRequest) => r.status === "REJECTED"
      ).length,
      expired: outgoingStudentRequests.filter(
        (r: StudentInstructorRequest) => r.status === "CANCELLED" || r.status === "ESCALATED"
      ).length,
    };
    // Date-filter offers
    const filteredOffers = selectedDate
      ? offers.filter((o: InstructorLessonOffer) =>
          isSameDay(parseISO(o.requested_start), selectedDate)
        )
      : offers;
    const filteredOfferPending = filteredOffers.filter(
      (o: InstructorLessonOffer) => o.status === "PENDING" && !isOfferExpired(o)
    ).length;
    const filteredOfferApproved = filteredOffers.filter(
      (o: InstructorLessonOffer) => o.status === "APPROVED"
    ).length;
    const filteredOfferRejected = filteredOffers.filter(
      (o: InstructorLessonOffer) => o.status === "REJECTED"
    ).length;
    const filteredOfferExpired = filteredOffers.filter(
      (o: InstructorLessonOffer) => o.status === "PENDING" && isOfferExpired(o)
    ).length;
    return {
      pending: filteredOfferPending + rescheduleCounts.pending + outgoingStudentCounts.pending,
      approved: filteredOfferApproved + rescheduleCounts.approved + outgoingStudentCounts.approved,
      rejected: filteredOfferRejected + rescheduleCounts.rejected + outgoingStudentCounts.rejected,
      expired: filteredOfferExpired + rescheduleCounts.expired + outgoingStudentCounts.expired,
    };
  }, [offers, rescheduleCounts, outgoingStudentRequests, selectedDate]);

  // Status tabs configuration
  const statusTabs = useMemo((): StatusTabConfig[] => {
    if (activeTopTab === "incoming") {
      return [
        { key: "pending", icon: Clock, count: incomingCounts.pending },
        { key: "approved", icon: CheckCircle, count: incomingCounts.approved },
        { key: "rejected", icon: XCircle, count: incomingCounts.rejected },
        { key: "expired", icon: Archive, count: incomingCounts.expired },
      ];
    }
    // Default: outgoing
    return [
      { key: "pending", icon: Clock, count: outgoingCounts.pending },
      { key: "approved", icon: CheckCircle, count: outgoingCounts.approved },
      { key: "rejected", icon: XCircle, count: outgoingCounts.rejected },
      { key: "expired", icon: Archive, count: outgoingCounts.expired },
    ];
  }, [activeTopTab, incomingCounts, outgoingCounts]);

  // Status tab width calculation
  const statusTabContainerWidth = SCREEN_WIDTH - 32;
  const statusTabWrapperPadding = 4;
  const statusTabWidth = (statusTabContainerWidth - statusTabWrapperPadding * 2) / STATUS_TAB_COUNT;

  const statusIndicatorTranslateX = useMemo(
    () =>
      statusTabIndicatorAnim.interpolate({
        inputRange: [0, 1, 2, 3],
        outputRange: [0, statusTabWidth, statusTabWidth * 2, statusTabWidth * 3],
      }),
    [statusTabIndicatorAnim, statusTabWidth]
  );

  // Memoized clear button animated styles
  const clearButtonAnimatedStyles = useMemo(
    () => ({
      opacity: clearButtonAnim,
      transform: [
        {
          scale: clearButtonAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.8, 1],
          }),
        },
        {
          translateX: clearButtonAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [20, 0],
          }),
        },
      ],
    }),
    [clearButtonAnim]
  );

  const selectedDateBannerStyles = useMemo(
    () => ({
      opacity: clearButtonAnim,
      transform: [
        {
          translateY: clearButtonAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [-10, 0],
          }),
        },
      ],
    }),
    [clearButtonAnim]
  );

  // Effects

  // Handle deep link tab/status parameter changes (when screen is already mounted)
  useEffect(() => {
    const newTab = getInitialTab();
    const newStatus = getInitialStatus();
    if (newTab !== activeTopTab) {
      LayoutAnimation.configureNext(TAB_SWITCH_ANIMATION);
      setActiveTopTab(newTab);
    }
    if (newStatus !== activeStatusTab) {
      setActiveStatusTab(newStatus);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.tab, params.status]);

  // Animate clear button in/out
  useEffect(() => {
    Animated.spring(clearButtonAnim, {
      toValue: selectedDate ? 1 : 0,
      tension: 300,
      friction: 20,
      useNativeDriver: true,
    }).start();
  }, [selectedDate, clearButtonAnim]);

  // Run entrance animations
  useEffect(() => {
    const animations = [headerAnim, topTabsAnim, statusTabsAnim, contentAnim];
    Animated.parallel(
      animations.map((anim, index) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          delay: index * 80,
          useNativeDriver: true,
        })
      )
    ).start();
  }, [headerAnim, topTabsAnim, statusTabsAnim, contentAnim]);

  // Animate top tab indicator
  useEffect(() => {
    const tabIndexMap: Record<TopTabType, number> = {
      incoming: 0,
      outgoing: 1,
    };
    const tabIndex = tabIndexMap[activeTopTab];
    Animated.spring(topTabIndicatorAnim, {
      toValue: tabIndex,
      tension: 300,
      friction: 30,
      useNativeDriver: true,
    }).start();
  }, [activeTopTab, topTabIndicatorAnim]);

  // Animate status tab indicator
  useEffect(() => {
    const tabIndex = ["pending", "approved", "rejected", "expired"].indexOf(activeStatusTab);
    Animated.spring(statusTabIndicatorAnim, {
      toValue: tabIndex,
      tension: 300,
      friction: 30,
      useNativeDriver: true,
    }).start();
  }, [activeStatusTab, statusTabIndicatorAnim]);

  // Handlers

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Promise.all([
        refetchRequests(),
        refetchOffers(),
        refetchReschedules(),
        refetchAdminRequests(),
        refetchIncomingStudentRequests(),
        refetchOutgoingStudentRequests(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [
    refetchRequests,
    refetchOffers,
    refetchReschedules,
    refetchAdminRequests,
    refetchIncomingStudentRequests,
    refetchOutgoingStudentRequests,
  ]);

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, []);

  const handleTopTabPress = useCallback(
    (tab: TopTabType) => {
      if (tab !== activeTopTab) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        LayoutAnimation.configureNext(TAB_SWITCH_ANIMATION);
        setActiveTopTab(tab);
        setActiveStatusTab("pending");
        setSelectedDate(null);
      }
    },
    [activeTopTab]
  );

  const handleStatusTabPress = useCallback((tab: StatusTabType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveStatusTab(tab);
  }, []);

  const handleRequestPress = useCallback(
    (request: InstructorBookingRequest) => {
      if (isReadOnly) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedRequest(request);
      setShowApprovalModal(true);
    },
    [isReadOnly]
  );

  const handleApprove = useCallback(
    async (data: ApproveBookingRequestInput) => {
      if (!selectedRequest) return;
      try {
        await approve({ requestId: selectedRequest.id, data });
        setShowApprovalModal(false);
        setSelectedRequest(null);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showSuccess({
          title: t("common.success"),
          message: t("instructor.requests.approveSuccessMessage"),
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : t("instructor.requests.approveError");
        showError({
          title: t("common.error"),
          message: errorMessage,
        });
      }
    },
    [selectedRequest, approve, t, showSuccess, showError]
  );

  const handleReject = useCallback(
    async (data: RejectBookingRequestInput) => {
      if (!selectedRequest) return;
      try {
        await reject({ requestId: selectedRequest.id, data });
        setShowApprovalModal(false);
        setSelectedRequest(null);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showSuccess({
          title: t("common.success"),
          message: t("instructor.requests.rejectSuccessMessage"),
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : t("instructor.requests.rejectError");
        showError({
          title: t("common.error"),
          message: errorMessage,
        });
      }
    },
    [selectedRequest, reject, t, showSuccess, showError]
  );

  const handleCreateOffer = useCallback(() => {
    if (isReadOnly) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(instructor)/lessons/new");
  }, [isReadOnly]);

  // Student transfer request handlers
  const handleApproveStudentRequest = useCallback(
    async (requestId: string) => {
      if (isReadOnly) return {} as StudentInstructorRequest;
      const confirmed = await confirm({
        type: "info",
        title: t("instructor.studentRequests.approveConfirmTitle"),
        message: t("instructor.studentRequests.approveConfirmMessage"),
        confirmText: t("common.confirm"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        try {
          await approveStudentRequest(requestId);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showSuccess({
            title: t("common.success"),
            message: t("instructor.studentRequests.approveSuccessMessage"),
          });
        } catch {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      }
      // Return a promise to satisfy the type
      return {} as StudentInstructorRequest;
    },
    [isReadOnly, approveStudentRequest, t, confirm, showSuccess]
  );

  const handleRejectStudentRequest = useCallback(
    async (requestId: string) => {
      if (isReadOnly) return;
      const confirmed = await confirm({
        type: "danger",
        title: t("instructor.studentRequests.rejectConfirmTitle"),
        message: t("instructor.studentRequests.rejectConfirmMessage"),
        confirmText: t("common.confirm"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        try {
          await rejectStudentRequest(requestId, { rejection_reason: "OTHER" });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showSuccess({
            title: t("common.success"),
            message: t("instructor.studentRequests.rejectSuccessMessage"),
          });
        } catch {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      }
    },
    [isReadOnly, rejectStudentRequest, t, confirm, showSuccess]
  );

  const handleCancelStudentRequest = useCallback(
    async (requestId: string) => {
      if (isReadOnly) return {} as StudentInstructorRequest;
      const confirmed = await confirm({
        type: "danger",
        title: t("instructor.studentRequests.cancelConfirmTitle"),
        message: t("instructor.studentRequests.cancelConfirmMessage"),
        confirmText: t("common.confirm"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        try {
          await cancelStudentRequest(requestId);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showSuccess({
            title: t("common.success"),
            message: t("instructor.studentRequests.cancelSuccessMessage"),
          });
        } catch {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      }
      // Return a promise to satisfy the type
      return {} as StudentInstructorRequest;
    },
    [isReadOnly, cancelStudentRequest, t, confirm, showSuccess]
  );

  const handleDateSelect = useCallback(
    (date: Date) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      LayoutAnimation.configureNext(TAB_SWITCH_ANIMATION);
      if (selectedDate && isSameDay(selectedDate, date)) {
        setSelectedDate(null);
      } else {
        setSelectedDate(date);
      }
    },
    [selectedDate]
  );

  const clearDateFilter = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(TAB_SWITCH_ANIMATION);
    setSelectedDate(null);
  }, []);

  const closeApprovalModal = useCallback(() => {
    setShowApprovalModal(false);
    setSelectedRequest(null);
  }, []);

  // Memoized top tab indicator translateX
  const topTabIndicatorTranslateX = useMemo(
    () =>
      topTabIndicatorAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, TOP_TAB_WIDTH],
      }),
    [topTabIndicatorAnim]
  );

  // Loading skeleton
  if (isLoading && !refreshing) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBack}>
            <ArrowLeft size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>{t("instructor.requestsOffers.title")}</Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.topTabsContainer}>
          <View style={styles.topTabsRow}>
            <View style={styles.topTabsBackground}>
              <SkeletonBox width={TOP_TAB_WIDTH} height={44} borderRadius={12} />
              <SkeletonBox width={TOP_TAB_WIDTH} height={44} borderRadius={12} />
            </View>
          </View>
        </View>
        <View style={styles.statusTabsContainer}>
          <View style={styles.statusTabsWrapper}>
            {Array.from({ length: STATUS_TAB_COUNT }).map((_, i) => (
              <View key={i} style={styles.statusTabSkeleton}>
                <Skeleton width={20} height={20} borderRadius={4} />
              </View>
            ))}
          </View>
        </View>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <RequestCardSkeleton />
          <RequestCardSkeleton />
          <RequestCardSkeleton />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerAnim }]}>
        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
          onPress={handleBack}
        >
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("instructor.requestsOffers.title")}</Text>
        <View style={styles.headerRight}>
          {totalPendingCount > 0 && (
            <View style={styles.totalBadge}>
              <Text style={styles.totalBadgeText}>
                {totalPendingCount > 99 ? "99+" : totalPendingCount}
              </Text>
            </View>
          )}
        </View>
      </Animated.View>

      {/* Top Tabs (Incoming | Outgoing) */}
      <Animated.View style={[styles.topTabsContainer, { opacity: topTabsAnim }]}>
        <View style={styles.topTabsRow}>
          <View style={styles.topTabsBackground}>
            <Animated.View
              style={[
                styles.topTabIndicator,
                {
                  width: TOP_TAB_WIDTH,
                  transform: [{ translateX: topTabIndicatorTranslateX }],
                },
              ]}
            />
            <TopTabButton
              tab="incoming"
              activeTab={activeTopTab}
              count={incomingCounts.pending}
              icon={Bell}
              label={t("instructor.requestsOffers.tabs.incoming")}
              onPress={() => handleTopTabPress("incoming")}
            />
            <TopTabButton
              tab="outgoing"
              activeTab={activeTopTab}
              count={outgoingCounts.pending}
              icon={Send}
              label={t("instructor.requestsOffers.tabs.outgoing")}
              onPress={() => handleTopTabPress("outgoing")}
            />
          </View>
        </View>
      </Animated.View>

      {/* Date Filter (for all tabs) */}
      <Animated.View style={[styles.dateFilterSection, { opacity: headerAnim }]}>
        <View style={styles.dateFilterHeader}>
          <View style={styles.dateFilterLabelRow}>
            <Calendar size={16} color={colors.textSecondary} />
            <Text style={styles.dateFilterLabel}>{t("instructor.requests.filterByDate")}</Text>
          </View>
          <Animated.View
            style={clearButtonAnimatedStyles}
            pointerEvents={selectedDate ? "auto" : "none"}
          >
            <Pressable style={styles.clearDateButton} onPress={clearDateFilter}>
              <X size={14} color={colors.textSecondary} />
              <Text style={styles.clearDateText}>{t("common.all")}</Text>
            </Pressable>
          </Animated.View>
        </View>
        <ScrollView
          ref={dateScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateSliderContent}
        >
          {dateRange.map((date, index) => {
            const isSelected = selectedDate ? isSameDay(selectedDate, date) : false;
            const isTodayDate = isToday(date);
            const itemCount = getItemCountForDate(date);
            const hasItems = itemCount > 0;

            return (
              <Pressable
                key={index}
                style={[
                  styles.dateItem,
                  isSelected && styles.dateItemSelected,
                  isTodayDate && !isSelected && styles.dateItemToday,
                ]}
                onPress={() => handleDateSelect(date)}
              >
                <Text
                  style={[
                    styles.dateDayName,
                    isSelected && styles.dateTextSelected,
                    isTodayDate && !isSelected && styles.dateTodayText,
                  ]}
                >
                  {isTodayDate ? t("common.today") : getDayShort(date)}
                </Text>
                <Text
                  style={[
                    styles.dateNumber,
                    isSelected && styles.dateTextSelected,
                    isTodayDate && !isSelected && styles.dateTodayText,
                  ]}
                >
                  {date.getDate()}
                </Text>
                {hasItems && (
                  <View
                    style={[styles.dateRequestDot, isSelected && styles.dateRequestDotSelected]}
                  />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
        <Animated.View
          style={[styles.selectedDateBanner, selectedDateBannerStyles]}
          pointerEvents={selectedDate ? "auto" : "none"}
        >
          {selectedDate && (
            <>
              <Text style={styles.selectedDateText}>
                {format(selectedDate, "EEEE, d. MMMM", { locale: de })}
              </Text>
              <Text style={styles.selectedDateCount}>
                {activeTopTab === "incoming" && (
                  <>
                    {currentRequests.length + currentAdminRequests.length}{" "}
                    {currentRequests.length + currentAdminRequests.length === 1
                      ? t("instructor.requests.request")
                      : t("instructor.requests.requestsPlural")}
                  </>
                )}
                {activeTopTab === "outgoing" && (
                  <>
                    {currentOffers.length + currentReschedules.length} {t("common.items")}
                  </>
                )}
              </Text>
            </>
          )}
        </Animated.View>
      </Animated.View>

      {/* Status Tabs (Pending | Approved | Rejected | Expired) */}
      <Animated.View style={[styles.statusTabsContainer, { opacity: statusTabsAnim }]}>
        <View style={styles.statusTabsWrapper}>
          <Animated.View
            style={[
              styles.statusTabIndicator,
              {
                width: statusTabWidth,
                transform: [{ translateX: statusIndicatorTranslateX }],
              },
            ]}
          />
          {statusTabs.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeStatusTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[styles.statusTab, { width: statusTabWidth }]}
                onPress={() => handleStatusTabPress(tab.key)}
              >
                <TabIcon size={20} color={isActive ? colors.primary : colors.textSecondary} />
                {tab.count > 0 && (
                  <View
                    style={[
                      styles.statusTabBadge,
                      { backgroundColor: isActive ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    <Text style={styles.statusTabBadgeText}>
                      {tab.count > 99 ? "99+" : tab.count}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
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
              colors={[colors.primary]}
            />
          }
        >
          {refreshing ? (
            activeTopTab === "incoming" ? (
              <>
                <RequestCardSkeleton />
                <AdminCardSkeleton />
                <StudentRequestCardSkeleton />
              </>
            ) : (
              <>
                <OfferCardSkeleton />
                <RescheduleCardSkeleton />
                <StudentRequestCardSkeleton />
              </>
            )
          ) : activeTopTab === "incoming" ? (
            <>
              {/* Incoming: Booking requests + Admin/school requests + Incoming student transfers */}
              <RequestsContent
                requests={currentRequests}
                contentAnim={contentAnim}
                onPress={handleRequestPress}
              />
              <AdminContent
                requests={currentAdminRequests}
                contentAnim={contentAnim}
                onApprove={approveAdminRequest}
                onReject={rejectAdminRequest}
                isProcessing={isApprovingAdmin || isRejectingAdmin}
                processingId={processingAdminRequestId}
                confirm={confirm}
                showSuccess={showSuccess}
              />
              <IncomingStudentTransfersContent
                requests={currentIncomingStudentRequests}
                contentAnim={contentAnim}
                onApprove={handleApproveStudentRequest}
                onReject={handleRejectStudentRequest}
                isProcessing={isApprovingStudent || isRejectingStudent}
              />
              {/* Consolidated empty state for incoming tab */}
              {currentRequests.length === 0 &&
                currentAdminRequests.length === 0 &&
                currentIncomingStudentRequests.length === 0 && (
                  <View style={styles.emptyContainer}>
                    <EmptyState
                      icon={<Bell size={48} color={colors.textSecondary} />}
                      title={t("instructor.requests.noRequests")}
                      description={t(`instructor.requests.emptyStates.${activeStatusTab}`)}
                      asCard={false}
                    />
                  </View>
                )}
            </>
          ) : (
            <>
              {/* Outgoing: Lesson offers + Reschedule requests + Outgoing student transfers */}
              <OffersContent offers={currentOffers} contentAnim={contentAnim} />
              <ChangesContent
                reschedules={currentReschedules}
                contentAnim={contentAnim}
                onWithdraw={withdrawReschedule}
                isWithdrawing={isWithdrawing}
                confirm={confirm}
                showSuccess={showSuccess}
              />
              <OutgoingStudentTransfersContent
                requests={currentOutgoingStudentRequests}
                contentAnim={contentAnim}
                onCancel={handleCancelStudentRequest}
                isProcessing={isCancellingStudent}
              />
              {/* Consolidated empty state for outgoing tab */}
              {currentOffers.length === 0 &&
                currentReschedules.length === 0 &&
                currentOutgoingStudentRequests.length === 0 && (
                  <View style={styles.emptyContainer}>
                    <EmptyState
                      icon={<Send size={48} color={colors.textSecondary} />}
                      title={t("instructor.offers.noOffers")}
                      description={t(`instructor.offers.emptyStates.${activeStatusTab}`)}
                      asCard={false}
                    />
                    {activeStatusTab === "pending" && !isReadOnly && (
                      <Pressable
                        style={({ pressed }) => [
                          styles.createButton,
                          pressed && styles.buttonPressed,
                        ]}
                        onPress={handleCreateOffer}
                      >
                        <Send size={18} color="#FFFFFF" />
                        <Text style={styles.createButtonText}>
                          {t("instructor.offers.createNewOffer")}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                )}
            </>
          )}
        </ScrollView>
      </Animated.View>

      {/* Approval Modal */}
      <ApprovalModal
        visible={showApprovalModal}
        request={selectedRequest}
        vehicles={instructorProfile?.vehicles || []}
        isLoading={isApproving || isRejecting}
        onClose={closeApprovalModal}
        onApprove={handleApprove}
        onReject={handleReject}
      />

      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </SafeAreaView>
  );
}

// ============================================================================
// Styles
// ============================================================================

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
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
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  headerRight: {
    width: 40,
    alignItems: "flex-end",
  },
  totalBadge: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 28,
    alignItems: "center",
  },
  totalBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },

  // Top Tabs (Incoming | Outgoing)
  topTabsContainer: {
    marginBottom: 12,
  },
  topTabsRow: {
    flexDirection: "row",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  topTabsScrollContent: {
    paddingHorizontal: 16,
  },
  topTabsBackground: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 4,
  },
  topTabIndicator: {
    position: "absolute",
    top: 4,
    left: 4,
    height: 44,
    backgroundColor: colors.primary,
    borderRadius: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  topTab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    zIndex: 1,
  },
  topTabText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  topTabTextActive: {
    color: "#FFFFFF",
  },
  topTabBadge: {
    backgroundColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: "center",
  },
  topTabBadgeActive: {
    backgroundColor: "rgba(255, 255, 255, 0.25)",
  },
  topTabBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  topTabBadgeTextActive: {
    color: "#FFFFFF",
  },

  // Date Filter
  dateFilterSection: {
    marginBottom: 12,
  },
  dateFilterHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  dateFilterLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateFilterLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  clearDateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  clearDateText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  dateSliderContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  dateItem: {
    width: 52,
    height: 72,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateItemSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dateItemToday: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  dateDayName: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
    textTransform: "uppercase",
  },
  dateNumber: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  dateTextSelected: {
    color: "#FFFFFF",
  },
  dateTodayText: {
    color: colors.primary,
  },
  dateRequestDot: {
    minWidth: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.warning,
    marginTop: 4,
  },
  dateRequestDotSelected: {
    backgroundColor: "rgba(255, 255, 255, 0.9)",
  },
  selectedDateBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.primary + "12",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary + "25",
  },
  selectedDateText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  selectedDateCount: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },

  // Status Tabs (Pending | Approved | Rejected | Expired)
  statusTabsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  statusTabsWrapper: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 4,
    position: "relative",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  statusTabIndicator: {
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
  statusTab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 4,
    zIndex: 1,
  },
  statusTabBadge: {
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  statusTabBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },

  // Content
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
    paddingTop: 60,
  },

  // Section headers (for student transfer requests)
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  sectionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    minWidth: 24,
    alignItems: "center",
  },
  sectionBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },

  createButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 24,
  },
  createButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },

  // Skeleton styles
  skeletonCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  skeletonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  skeletonRowWithAvatar: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  skeletonTextContainer: {
    marginLeft: 12,
  },
  skeletonCardShadow: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  skeletonLessonTypeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  skeletonDetailsSection: {
    gap: 8,
  },
  skeletonDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  skeletonOfferDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  statusTabSkeleton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },

  // Offer Card Styles
  offerCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  offerCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  offerStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  offerStatusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  offerPrice: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  offerStudentRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  offerStudentInfo: {
    flex: 1,
    marginLeft: 12,
  },
  offerStudentName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  offerClassName: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  offerDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  offerDetailText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  offerVehicleTag: {
    alignSelf: "flex-start",
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  offerVehicleText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
  },
}));
