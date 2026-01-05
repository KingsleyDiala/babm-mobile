/**
 * Instructor Requests & Offers Screen
 * Combined screen with three top-level tabs:
 * - Requests: Incoming booking requests from students
 * - My Offers: Lesson offers sent by the instructor to students
 * - Changes: Reschedule requests sent to students
 *
 * Each tab has sub-tabs for status filtering: Pending | Approved | Rejected | Expired
 * Supports deep linking via ?tab=requests, ?tab=offers, or ?tab=changes query param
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
  Alert,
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
  RefreshCw,
  ShieldCheck,
} from "lucide-react-native";
import { format, parseISO, isSameDay, addDays, startOfDay, isPast } from "date-fns";
import { de } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { EmptyState, Skeleton, SkeletonText, SkeletonBox, Avatar } from "@/components/ui";
import { RequestCard, ApprovalModal } from "@/components/instructor";
import { useInstructorRequests } from "@/hooks/useInstructorRequests";
import { useInstructorLessonOffers } from "@/hooks/useInstructorLessonOffers";
import { useInstructorRescheduleRequests } from "@/hooks/useInstructorRescheduleRequests";
import { useInstructorAdminRequests } from "@/hooks/useInstructorAdminRequests";
import { useInstructorProfile } from "@/hooks/useInstructorProfile";
import type {
  InstructorBookingRequest,
  ApproveBookingRequestInput,
  RejectBookingRequestInput,
  InstructorLessonOffer,
} from "@/types/booking";
import type { RescheduleRequest, AdminRequest } from "@/api/booking.api";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ============================================================================
// Constants
// ============================================================================

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const TOP_TAB_COUNT = 3;
const TOP_TAB_WIDTH = (SCREEN_WIDTH - 48) / TOP_TAB_COUNT;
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

type TopTabType = "requests" | "offers" | "changes";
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
  activeStatusTab: StatusTabType;
  onPress: (request: InstructorBookingRequest) => void;
  /** If true, skip empty state (admin requests will be shown separately) */
  hasAdminRequests?: boolean;
}

interface OffersContentProps {
  offers: InstructorLessonOffer[];
  contentAnim: Animated.Value;
  activeStatusTab: StatusTabType;
  onCreateOffer: () => void;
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
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonRow}>
        <SkeletonBox width={60} height={24} borderRadius={12} />
        <SkeletonBox width={80} height={24} borderRadius={12} />
      </View>
      <View style={styles.skeletonRowWithAvatar}>
        <Skeleton circle height={48} />
        <View style={styles.skeletonTextContainer}>
          <SkeletonText width={120} height={16} style={{ marginBottom: 4 }} />
          <SkeletonText width={80} height={14} />
        </View>
      </View>
      <SkeletonText width="70%" height={14} style={{ marginBottom: 8 }} />
      <SkeletonText width="50%" height={14} style={{ marginBottom: 16 }} />
      <View style={styles.skeletonButtonRow}>
        <SkeletonBox width="48%" height={44} borderRadius={12} />
        <SkeletonBox width="48%" height={44} borderRadius={12} />
      </View>
    </View>
  );
}

function OfferCardSkeleton() {
  const styles = useScreenStyles();

  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonRow}>
        <SkeletonBox width={80} height={24} borderRadius={12} />
        <SkeletonBox width={60} height={24} borderRadius={12} />
      </View>
      <View style={styles.skeletonRowWithAvatar}>
        <Skeleton circle height={44} />
        <View style={styles.skeletonTextContainer}>
          <SkeletonText width={120} height={16} style={{ marginBottom: 4 }} />
          <SkeletonText width={80} height={14} />
        </View>
      </View>
      <SkeletonText width="70%" height={14} style={{ marginBottom: 8 }} />
      <SkeletonText width="50%" height={14} />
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
function RequestsContent({
  requests,
  contentAnim,
  activeStatusTab,
  onPress,
  hasAdminRequests = false,
}: RequestsContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Show empty state only if no student requests AND no admin requests
  if (requests.length === 0 && !hasAdminRequests) {
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon={<Bell size={48} color={colors.textSecondary} />}
          title={t("instructor.requests.noRequests")}
          description={t(`instructor.requests.emptyStates.${activeStatusTab}`)}
          asCard={false}
        />
      </View>
    );
  }

  // If no student requests but has admin requests, just return null (admin content will show)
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
function OffersContent({
  offers,
  contentAnim,
  activeStatusTab,
  onCreateOffer,
}: OffersContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  if (offers.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon={<Send size={48} color={colors.textSecondary} />}
          title={t("instructor.offers.noOffers")}
          description={t(`instructor.offers.emptyStates.${activeStatusTab}`)}
          asCard={false}
        />
        {activeStatusTab === "pending" && (
          <Pressable
            style={({ pressed }) => [styles.createButton, pressed && styles.buttonPressed]}
            onPress={onCreateOffer}
          >
            <Send size={18} color="#FFFFFF" />
            <Text style={styles.createButtonText}>{t("instructor.offers.createNewOffer")}</Text>
          </Pressable>
        )}
      </View>
    );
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
  activeStatusTab: StatusTabType;
  onWithdraw: (id: string) => Promise<void>;
  isWithdrawing: boolean;
}

function ChangesContent({
  reschedules,
  contentAnim,
  activeStatusTab,
  onWithdraw,
  isWithdrawing,
}: ChangesContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const handleWithdraw = useCallback(
    (reschedule: RescheduleRequest) => {
      Alert.alert(
        t("instructor.reschedules.withdrawTitle"),
        t("instructor.reschedules.withdrawConfirm"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("common.confirm"),
            style: "destructive",
            onPress: async () => {
              try {
                await onWithdraw(reschedule.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              }
            },
          },
        ]
      );
    },
    [onWithdraw, t]
  );

  if (reschedules.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon={<RefreshCw size={48} color={colors.textSecondary} />}
          title={t("instructor.reschedules.noReschedules")}
          description={t(`instructor.reschedules.emptyStates.${activeStatusTab}`)}
          asCard={false}
        />
      </View>
    );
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

/**
 * Reschedule card component for instructor view
 */
interface RescheduleCardProps {
  reschedule: RescheduleRequest;
  onWithdraw: () => void;
  isWithdrawing: boolean;
}

function RescheduleCard({ reschedule, onWithdraw, isWithdrawing }: RescheduleCardProps) {
  const styles = useRescheduleCardStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();

  const isExpired = reschedule.expires_at && isPast(parseISO(reschedule.expires_at));
  const studentName = reschedule.student
    ? `${reschedule.student.first_name} ${reschedule.student.last_name}`
    : t("common.unknownStudent");

  const originalDate = format(parseISO(reschedule.original_start), "EEEE, d. MMMM", { locale: de });
  const originalTime = `${format(parseISO(reschedule.original_start), "HH:mm")} - ${format(parseISO(reschedule.original_end), "HH:mm")}`;
  const newDate = format(parseISO(reschedule.requested_start), "EEEE, d. MMMM", { locale: de });
  const newTime = `${format(parseISO(reschedule.requested_start), "HH:mm")} - ${format(parseISO(reschedule.requested_end), "HH:mm")}`;

  const getStatusInfo = () => {
    if (isExpired) {
      return { label: t("common.expired"), color: colors.warning };
    }
    switch (reschedule.status) {
      case "APPROVED":
        return { label: t("common.approved"), color: colors.success };
      case "REJECTED":
        return { label: t("common.rejected"), color: colors.error };
      default:
        return { label: t("common.pending"), color: colors.primary };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.studentInfo}>
          <Avatar name={studentName} source={reschedule.student?.image?.url} size="md" />
          <View style={styles.studentDetails}>
            <Text style={styles.studentName}>{studentName}</Text>
            {reschedule.class && <Text style={styles.classText}>{reschedule.class.name}</Text>}
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${statusInfo.color}15` }]}>
          <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
        </View>
      </View>

      {/* Time Change */}
      <View style={styles.timeChangeContainer}>
        <View style={styles.timeBlock}>
          <Text style={styles.timeLabel}>{t("instructor.reschedules.originalTime")}</Text>
          <Text style={styles.dateText}>{originalDate}</Text>
          <Text style={styles.timeText}>{originalTime}</Text>
        </View>
        <View style={styles.arrowContainer}>
          <RefreshCw size={iconSizes.sm} color={colors.primary} />
        </View>
        <View style={styles.timeBlock}>
          <Text style={styles.timeLabel}>{t("instructor.reschedules.newTime")}</Text>
          <Text style={[styles.dateText, { color: colors.primary }]}>{newDate}</Text>
          <Text style={[styles.timeText, { color: colors.primary }]}>{newTime}</Text>
        </View>
      </View>

      {/* Notes */}
      {reschedule.notes && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesText}>{reschedule.notes}</Text>
        </View>
      )}

      {/* Withdraw Button (only for pending) */}
      {reschedule.status === "PENDING" && !isExpired && (
        <Pressable
          style={({ pressed }) => [styles.withdrawButton, pressed && styles.buttonPressed]}
          onPress={onWithdraw}
          disabled={isWithdrawing}
        >
          <X size={16} color={colors.error} />
          <Text style={styles.withdrawText}>{t("instructor.reschedules.withdraw")}</Text>
        </Pressable>
      )}
    </View>
  );
}

const useRescheduleCardStyles = createThemedStyles((colors) => ({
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
  studentInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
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
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  timeChangeContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  timeBlock: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  dateText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  timeText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  arrowContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 8,
  },
  notesContainer: {
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  notesText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: "italic",
  },
  withdrawButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: `${colors.error}10`,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  withdrawText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.error,
  },
  buttonPressed: {
    opacity: 0.7,
  },
}));

/**
 * Reschedule card skeleton
 */
function RescheduleCardSkeleton() {
  const styles = useRescheduleCardStyles();
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.studentInfo}>
          <SkeletonBox width={40} height={40} borderRadius={20} />
          <View style={styles.studentDetails}>
            <SkeletonText width={120} height={16} />
            <SkeletonText width={80} height={12} style={{ marginTop: 4 }} />
          </View>
        </View>
        <SkeletonBox width={70} height={24} borderRadius={12} />
      </View>
      <SkeletonBox width="100%" height={80} borderRadius={12} />
    </View>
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
    borderRadius: 12,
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
    borderRadius: 12,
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
        <SkeletonBox width={40} height={40} borderRadius={20} />
        <View style={styles.studentDetails}>
          <SkeletonText width={120} height={16} />
          <SkeletonText width={80} height={12} style={{ marginTop: 4 }} />
        </View>
      </View>
      <SkeletonText width="70%" height={14} />
      <SkeletonText width="50%" height={14} style={{ marginTop: 8 }} />
    </View>
  );
}

/**
 * Admin content component
 */
interface AdminContentProps {
  requests: AdminRequest[];
  contentAnim: Animated.Value;
  activeStatusTab: StatusTabType;
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string, reason?: string) => Promise<void>;
  isProcessing: boolean;
  processingId: string | null;
  /** If true, skip empty state (student requests will be shown separately) */
  hasStudentRequests?: boolean;
}

function AdminContent({
  requests,
  contentAnim,
  activeStatusTab: _activeStatusTab,
  onApprove,
  onReject,
  isProcessing,
  processingId,
  hasStudentRequests: _hasStudentRequests = false,
}: AdminContentProps) {
  // Note: styles and colors are available via useScreenStyles/useStyles if needed
  // activeStatusTab and hasStudentRequests are passed for API consistency but not used
  // since this component returns null when empty (parent handles empty states)
  const { t } = useTranslation();

  const handleApprove = useCallback(
    (request: AdminRequest) => {
      Alert.alert(
        t("instructor.adminRequests.approveTitle"),
        t("instructor.adminRequests.approveConfirm"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("common.approve"),
            onPress: async () => {
              try {
                await onApprove(request.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              }
            },
          },
        ]
      );
    },
    [onApprove, t]
  );

  const handleReject = useCallback(
    (request: AdminRequest) => {
      Alert.alert(
        t("instructor.adminRequests.rejectTitle"),
        t("instructor.adminRequests.rejectConfirm"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("common.reject"),
            style: "destructive",
            onPress: async () => {
              try {
                await onReject(request.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              }
            },
          },
        ]
      );
    },
    [onReject, t]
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
// Main Screen Component
// ============================================================================

export default function RequestsOffersScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Deep link params
  const params = useLocalSearchParams<{ tab?: string }>();
  const getInitialTab = (): TopTabType => {
    if (params.tab === "offers") return "offers";
    if (params.tab === "changes") return "changes";
    return "requests";
  };
  const initialTab = getInitialTab();

  // State
  const [activeTopTab, setActiveTopTab] = useState<TopTabType>(initialTab);
  const [activeStatusTab, setActiveStatusTab] = useState<StatusTabType>("pending");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<InstructorBookingRequest | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const dateScrollRef = useRef<ScrollView>(null);

  // Animation values
  const topTabIndicatorAnim = useRef(new Animated.Value(initialTab === "offers" ? 1 : 0)).current;
  const statusTabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;
  const topTabsAnim = useRef(new Animated.Value(0)).current;
  const statusTabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const clearButtonAnim = useRef(new Animated.Value(0)).current;

  // Data hooks
  const {
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    expiredRequests,
    pendingCount: requestPendingCount,
    isLoading: isLoadingRequests,
    refetch: refetchRequests,
    approve,
    reject,
    isApproving,
    isRejecting,
  } = useInstructorRequests();

  const {
    offers,
    counts: offerCounts,
    isLoading: isLoadingOffers,
    refetch: refetchOffers,
  } = useInstructorLessonOffers();

  const {
    requests: rescheduleRequests,
    pendingCount: reschedulePendingCount,
    isLoading: isLoadingReschedules,
    refetch: refetchReschedules,
    withdraw: withdrawReschedule,
    isWithdrawing,
  } = useInstructorRescheduleRequests();

  const {
    requests: adminRequests,
    count: adminRequestsCount,
    isLoading: isLoadingAdminRequests,
    refetch: refetchAdminRequests,
    approve: approveAdminRequest,
    reject: rejectAdminRequest,
    isApproving: isApprovingAdmin,
    isRejecting: isRejectingAdmin,
    processingRequestId: processingAdminRequestId,
  } = useInstructorAdminRequests();

  const { profile: instructorProfile } = useInstructorProfile();

  const isLoading =
    isLoadingRequests || isLoadingOffers || isLoadingReschedules || isLoadingAdminRequests;

  // Calculate offer counts with expiration handling
  const expiredOfferCount = useMemo(
    () =>
      offers.filter(
        (offer: InstructorLessonOffer) => offer.status === "PENDING" && isOfferExpired(offer)
      ).length,
    [offers]
  );

  const adjustedOfferPendingCount = useMemo(
    () =>
      offers.filter(
        (offer: InstructorLessonOffer) => offer.status === "PENDING" && !isOfferExpired(offer)
      ).length,
    [offers]
  );

  // Total counts for badges on top tabs
  const totalRequestsCount = useMemo(
    () =>
      pendingRequests.length +
      approvedRequests.length +
      rejectedRequests.length +
      expiredRequests.length,
    [
      pendingRequests.length,
      approvedRequests.length,
      rejectedRequests.length,
      expiredRequests.length,
    ]
  );

  const totalOffersCount = offers.length;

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
      if (activeTopTab === "requests") {
        // Include both student requests and admin/school requests
        return getRequestCountForDate(date) + getAdminCountForDate(date);
      }
      if (activeTopTab === "offers") return getOfferCountForDate(date);
      if (activeTopTab === "changes") return getChangeCountForDate(date);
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

  // Calculate reschedule counts by status
  const rescheduleCounts = useMemo(() => {
    const pending = rescheduleRequests.filter(
      (r: RescheduleRequest) =>
        r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const approved = rescheduleRequests.filter(
      (r: RescheduleRequest) => r.status === "APPROVED"
    ).length;
    const rejected = rescheduleRequests.filter(
      (r: RescheduleRequest) => r.status === "REJECTED"
    ).length;
    const expired = rescheduleRequests.filter(
      (r: RescheduleRequest) =>
        r.status === "PENDING" && r.expires_at && isPast(parseISO(r.expires_at))
    ).length;
    return { pending, approved, rejected, expired };
  }, [rescheduleRequests]);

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

  // Calculate admin request counts by status
  const adminCounts = useMemo(() => {
    const pending = adminRequests.filter(
      (r: AdminRequest) =>
        r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const approved = adminRequests.filter((r: AdminRequest) => r.status === "APPROVED").length;
    const rejected = adminRequests.filter((r: AdminRequest) => r.status === "REJECTED").length;
    const expired = adminRequests.filter(
      (r: AdminRequest) => r.status === "PENDING" && r.expires_at && isPast(parseISO(r.expires_at))
    ).length;
    return { pending, approved, rejected, expired };
  }, [adminRequests]);

  // Status tabs configuration
  const statusTabs = useMemo((): StatusTabConfig[] => {
    if (activeTopTab === "requests") {
      // Include both student requests and admin/school requests counts
      return [
        { key: "pending", icon: Clock, count: pendingRequests.length + adminCounts.pending },
        {
          key: "approved",
          icon: CheckCircle,
          count: approvedRequests.length + adminCounts.approved,
        },
        { key: "rejected", icon: XCircle, count: rejectedRequests.length + adminCounts.rejected },
        { key: "expired", icon: Archive, count: expiredRequests.length + adminCounts.expired },
      ];
    }
    if (activeTopTab === "changes") {
      return [
        { key: "pending", icon: Clock, count: rescheduleCounts.pending },
        { key: "approved", icon: CheckCircle, count: rescheduleCounts.approved },
        { key: "rejected", icon: XCircle, count: rescheduleCounts.rejected },
        { key: "expired", icon: Archive, count: rescheduleCounts.expired },
      ];
    }
    return [
      { key: "pending", icon: Clock, count: adjustedOfferPendingCount },
      { key: "approved", icon: CheckCircle, count: offerCounts.approved },
      { key: "rejected", icon: XCircle, count: offerCounts.rejected },
      { key: "expired", icon: Archive, count: expiredOfferCount },
    ];
  }, [
    activeTopTab,
    pendingRequests.length,
    approvedRequests.length,
    rejectedRequests.length,
    expiredRequests.length,
    adjustedOfferPendingCount,
    offerCounts.approved,
    offerCounts.rejected,
    expiredOfferCount,
    rescheduleCounts,
    adminCounts,
  ]);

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
    const tabIndex = activeTopTab === "requests" ? 0 : activeTopTab === "offers" ? 1 : 2;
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
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchRequests, refetchOffers, refetchReschedules, refetchAdminRequests]);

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

  const handleRequestPress = useCallback((request: InstructorBookingRequest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedRequest(request);
    setShowApprovalModal(true);
  }, []);

  const handleApprove = useCallback(
    async (data: ApproveBookingRequestInput) => {
      if (!selectedRequest) return;
      try {
        await approve({ requestId: selectedRequest.id, data });
        setShowApprovalModal(false);
        setSelectedRequest(null);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : t("instructor.requests.approveError");
        Alert.alert(t("common.error"), errorMessage);
      }
    },
    [selectedRequest, approve, t]
  );

  const handleReject = useCallback(
    async (data: RejectBookingRequestInput) => {
      if (!selectedRequest) return;
      try {
        await reject({ requestId: selectedRequest.id, data });
        setShowApprovalModal(false);
        setSelectedRequest(null);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : t("instructor.requests.rejectError");
        Alert.alert(t("common.error"), errorMessage);
      }
    },
    [selectedRequest, reject, t]
  );

  const handleCreateOffer = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(instructor)/lessons/new");
  }, []);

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
        inputRange: [0, 1, 2, 3],
        outputRange: [0, TOP_TAB_WIDTH, TOP_TAB_WIDTH * 2, TOP_TAB_WIDTH * 3],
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
        <View style={styles.topTabsContainerSkeleton}>
          <SkeletonBox width={TOP_TAB_WIDTH} height={44} borderRadius={12} />
          <SkeletonBox width={TOP_TAB_WIDTH} height={44} borderRadius={12} />
        </View>
        <View style={styles.statusTabsContainer}>
          <SkeletonBox width="100%" height={44} borderRadius={12} />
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
          {totalRequestsCount + totalOffersCount > 0 && (
            <View style={styles.totalBadge}>
              <Text style={styles.totalBadgeText}>{totalRequestsCount + totalOffersCount}</Text>
            </View>
          )}
        </View>
      </Animated.View>

      {/* Top Tabs (Requests | Offers) */}
      <Animated.View style={[styles.topTabsContainer, { opacity: topTabsAnim }]}>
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
            tab="requests"
            activeTab={activeTopTab}
            count={requestPendingCount + adminRequestsCount}
            icon={Bell}
            label={t("instructor.requestsOffers.tabs.requests")}
            onPress={() => handleTopTabPress("requests")}
          />
          <TopTabButton
            tab="offers"
            activeTab={activeTopTab}
            count={adjustedOfferPendingCount}
            icon={Send}
            label={t("instructor.requestsOffers.tabs.offers")}
            onPress={() => handleTopTabPress("offers")}
          />
          <TopTabButton
            tab="changes"
            activeTab={activeTopTab}
            count={reschedulePendingCount}
            icon={RefreshCw}
            label={t("instructor.requestsOffers.tabs.changes")}
            onPress={() => handleTopTabPress("changes")}
          />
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
                {activeTopTab === "requests" && (
                  <>
                    {currentRequests.length + currentAdminRequests.length}{" "}
                    {currentRequests.length + currentAdminRequests.length === 1
                      ? t("instructor.requests.request")
                      : t("instructor.requests.requestsPlural")}
                  </>
                )}
                {activeTopTab === "offers" && (
                  <>
                    {currentOffers.length}{" "}
                    {currentOffers.length === 1
                      ? t("instructor.offers.offer")
                      : t("instructor.offers.offersPlural")}
                  </>
                )}
                {activeTopTab === "changes" && (
                  <>
                    {currentReschedules.length}{" "}
                    {currentReschedules.length === 1
                      ? t("instructor.reschedules.change")
                      : t("instructor.reschedules.changesPlural")}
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
            activeTopTab === "requests" ? (
              <>
                <RequestCardSkeleton />
                <AdminCardSkeleton />
                <RequestCardSkeleton />
              </>
            ) : activeTopTab === "offers" ? (
              <>
                <OfferCardSkeleton />
                <OfferCardSkeleton />
              </>
            ) : (
              <>
                <RescheduleCardSkeleton />
                <RescheduleCardSkeleton />
              </>
            )
          ) : activeTopTab === "requests" ? (
            <>
              {/* Show both student requests and admin/school requests */}
              <RequestsContent
                requests={currentRequests}
                contentAnim={contentAnim}
                activeStatusTab={activeStatusTab}
                onPress={handleRequestPress}
                hasAdminRequests={currentAdminRequests.length > 0}
              />
              <AdminContent
                requests={currentAdminRequests}
                contentAnim={contentAnim}
                activeStatusTab={activeStatusTab}
                onApprove={approveAdminRequest}
                onReject={rejectAdminRequest}
                isProcessing={isApprovingAdmin || isRejectingAdmin}
                processingId={processingAdminRequestId}
                hasStudentRequests={currentRequests.length > 0}
              />
            </>
          ) : activeTopTab === "offers" ? (
            <OffersContent
              offers={currentOffers}
              contentAnim={contentAnim}
              activeStatusTab={activeStatusTab}
              onCreateOffer={handleCreateOffer}
            />
          ) : (
            <ChangesContent
              reschedules={currentReschedules}
              contentAnim={contentAnim}
              activeStatusTab={activeStatusTab}
              onWithdraw={withdrawReschedule}
              isWithdrawing={isWithdrawing}
            />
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

  // Top Tabs (Requests | Offers)
  topTabsContainer: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  topTabsContainerSkeleton: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 8,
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
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    zIndex: 1,
  },
  topTabText: {
    fontSize: 14,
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
  skeletonButtonRow: {
    flexDirection: "row",
    gap: 12,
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
