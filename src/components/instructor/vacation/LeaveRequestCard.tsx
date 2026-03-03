/**
 * LeaveRequestCard Component
 * Displays a leave request with status, dates, and cancel action
 */

import { useRef } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import { Calendar, X, MessageSquare } from "lucide-react-native";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { StatusBadge } from "@/components/ui/Badge";
import { SkeletonBox, SkeletonText } from "@/components/ui/Skeleton";
import { useTranslation } from "@/i18n";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";
import type { LeaveRequest, BlockReason } from "@/types/leave-request";

// ============================================================================
// Types
// ============================================================================

interface LeaveRequestCardProps {
  /** The leave request data */
  request: LeaveRequest;
  /** Callback when cancel is pressed (only for PENDING requests) */
  onCancel?: () => void;
  /** Whether a cancel action is in progress */
  isCancelling?: boolean;
  /** Translation function for leave type labels */
  getLeaveTypeLabel: (type: BlockReason) => string;
}

// ============================================================================
// Status mapping
// ============================================================================

const STATUS_MAP: Record<string, "pending" | "approved" | "rejected" | "cancelled"> = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  CANCELLED: "cancelled",
};

// ============================================================================
// Component
// ============================================================================

export function LeaveRequestCard({
  request,
  onCancel,
  isCancelling = false,
  getLeaveTypeLabel,
}: LeaveRequestCardProps) {
  const styles = useCardStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const isPending = request.status === "PENDING";

  const startDate = format(parseISO(request.start_date), "d. MMM", { locale: de });
  const endDate = format(parseISO(request.end_date), "d. MMM yyyy", { locale: de });
  const dateRange = `${startDate} - ${endDate}`;
  const leaveLabel = getLeaveTypeLabel(request.leave_type);

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.pressed,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handleCancel = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onCancel?.();
  };

  return (
    <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable onPressIn={handlePressIn} onPressOut={handlePressOut}>
        {/* Header: leave type + status badge */}
        <View style={styles.header}>
          <View style={styles.typeContainer}>
            <View style={[styles.typeIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Calendar size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.typeLabel}>{leaveLabel}</Text>
              <Text style={styles.daysCount}>
                {t("instructor.vacation.card.days", { count: request.total_days })}
              </Text>
            </View>
          </View>
          <StatusBadge status={STATUS_MAP[request.status] || "pending"} size="sm" />
        </View>

        {/* Date range */}
        <View style={styles.dateContainer}>
          <Calendar size={14} color={colors.textSecondary} />
          <Text style={styles.dateText}>{dateRange}</Text>
        </View>

        {/* Notes */}
        {request.notes && (
          <View style={styles.notesContainer}>
            <MessageSquare size={12} color={colors.textSecondary} />
            <Text style={styles.notesText} numberOfLines={2}>
              {request.notes}
            </Text>
          </View>
        )}

        {/* Reviewer notes (for rejected requests) */}
        {request.reviewer_notes && request.status === "REJECTED" && (
          <View style={styles.reviewerNotesContainer}>
            <Text style={styles.reviewerNotesLabel}>
              {t("instructor.vacation.card.rejectionReason")}
            </Text>
            <Text style={styles.reviewerNotesText}>{request.reviewer_notes}</Text>
          </View>
        )}

        {/* Cancel button (only for pending) */}
        {isPending && onCancel && (
          <Pressable
            style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
            onPress={handleCancel}
            disabled={isCancelling}
          >
            <X size={16} color={colors.error} />
            <Text style={styles.cancelText}>{t("instructor.vacation.card.cancel")}</Text>
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

// ============================================================================
// Skeleton
// ============================================================================

export function LeaveRequestCardSkeleton() {
  const styles = useCardStyles();
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.typeContainer}>
          <SkeletonBox width={32} height={32} borderRadius={16} />
          <View>
            <SkeletonText width={100} height={14} />
            <SkeletonText width={60} height={12} style={{ marginTop: 4 }} />
          </View>
        </View>
        <SkeletonBox width={70} height={22} borderRadius={11} />
      </View>
      <View style={styles.dateContainer}>
        <SkeletonText width={14} height={14} />
        <SkeletonText width={160} height={13} />
      </View>
    </View>
  );
}

// ============================================================================
// Styles
// ============================================================================

const useCardStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  typeContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    flex: 1,
  },
  typeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  typeLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  daysCount: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[2],
  },
  dateText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: "500",
  },
  notesContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[2],
    paddingTop: spacing[2],
  },
  notesText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: "italic",
    flex: 1,
  },
  reviewerNotesContainer: {
    backgroundColor: `${colors.error}10`,
    borderRadius: borderRadius.md - 4,
    padding: spacing[3],
    marginTop: spacing[2],
  },
  reviewerNotesLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.error,
    textTransform: "uppercase",
    marginBottom: spacing[1],
  },
  reviewerNotesText: {
    fontSize: 13,
    color: colors.text,
  },
  cancelButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: `${colors.error}10`,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
    marginTop: spacing[3],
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
