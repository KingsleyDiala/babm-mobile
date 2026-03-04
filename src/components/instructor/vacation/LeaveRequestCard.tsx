/**
 * LeaveRequestCard Component
 * Displays a leave request with status, dates, and cancel action
 * CANCELLED requests support swipe-to-delete with confirmation
 */

import { useRef, useCallback } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { Calendar, X, MessageSquare, Pencil, UserCheck, Trash2 } from "lucide-react-native";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { StatusBadge } from "@/components/ui/Badge";
import { SkeletonBox, SkeletonText } from "@/components/ui/Skeleton";
import { useTranslation } from "@/i18n";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";
import type { LeaveRequest, BlockReason } from "@/types/leave-request";
import { LEAVE_STATUS_MAP } from "@/types/leave-request";

// ============================================================================
// Types
// ============================================================================

interface LeaveRequestCardProps {
  /** The leave request data */
  request: LeaveRequest;
  /** Callback when the card is tapped (opens detail sheet) */
  onPress?: () => void;
  /** Callback when cancel is pressed (only for PENDING requests) */
  onCancel?: () => void;
  /** Callback when edit is pressed (only for PENDING requests) */
  onEdit?: () => void;
  /** Callback when delete is pressed (only for CANCELLED requests) */
  onDelete?: () => void;
  /** Whether a cancel action is in progress */
  isCancelling?: boolean;
  /** Whether a delete action is in progress */
  isDeleting?: boolean;
  /** Translation function for leave type labels */
  getLeaveTypeLabel: (type: BlockReason) => string;
}

// ============================================================================
// Component
// ============================================================================

export function LeaveRequestCard({
  request,
  onPress,
  onCancel,
  onEdit,
  onDelete,
  isCancelling = false,
  isDeleting = false,
  getLeaveTypeLabel,
}: LeaveRequestCardProps) {
  const styles = useCardStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const swipeableRef = useRef<Swipeable>(null);

  const isPending = request.status === "PENDING";
  const isCancelled = request.status === "CANCELLED";
  const isSwipeable = isCancelled && !!onDelete;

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

  const handlePress = () => {
    if (onPress) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress();
    }
  };

  const handleCancel = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onCancel?.();
  };

  const handleEdit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onEdit?.();
  };

  const handleDeletePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    swipeableRef.current?.close();
    onDelete?.();
  }, [onDelete]);

  // Swipe right actions (delete button revealed on swipe left)
  const renderRightActions = useCallback(
    (
      progress: Animated.AnimatedInterpolation<number>,
      dragX: Animated.AnimatedInterpolation<number>
    ) => {
      const translateX = dragX.interpolate({
        inputRange: [-100, 0],
        outputRange: [0, 100],
        extrapolate: "clamp",
      });

      const opacity = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
      });

      const scale = progress.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0.5, 0.8, 1],
        extrapolate: "clamp",
      });

      return (
        <Animated.View
          style={[
            styles.swipeActionsContainer,
            { opacity, transform: [{ translateX }, { scale }] },
          ]}
        >
          <Pressable
            style={({ pressed }) => [styles.deleteAction, pressed && { opacity: 0.8 }]}
            onPress={handleDeletePress}
            disabled={isDeleting}
          >
            <Trash2 size={22} color="#FFFFFF" />
            <Text style={styles.deleteActionText}>{t("instructor.vacation.card.delete")}</Text>
          </Pressable>
        </Animated.View>
      );
    },
    [handleDeletePress, isDeleting, styles, t]
  );

  const cardContent = (
    <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable onPressIn={handlePressIn} onPressOut={handlePressOut} onPress={handlePress}>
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
          <StatusBadge status={LEAVE_STATUS_MAP[request.status] || "pending"} size="sm" />
        </View>

        {/* Date range */}
        <View style={styles.dateContainer}>
          <Calendar size={14} color={colors.textSecondary} />
          <Text style={styles.dateText}>{dateRange}</Text>
        </View>

        {/* Resolved by */}
        {!isPending && request.reviewer?.name && (
          <View style={styles.resolvedByContainer}>
            <UserCheck size={13} color={colors.textSecondary} />
            <Text style={styles.resolvedByText}>
              {t("instructor.vacation.card.resolvedBy", { name: request.reviewer.name })}
            </Text>
          </View>
        )}

        {/* Notes */}
        {request.notes && (
          <View style={styles.notesContainer}>
            <MessageSquare size={12} color={colors.textSecondary} />
            <Text style={styles.notesText} numberOfLines={2}>
              {request.notes}
            </Text>
          </View>
        )}

        {/* Reviewer notes (for rejected and approved requests) */}
        {request.reviewer_notes &&
          (request.status === "REJECTED" || request.status === "APPROVED") && (
            <View
              style={[
                styles.reviewerNotesContainer,
                request.status === "APPROVED" && styles.approvedNotesContainer,
              ]}
            >
              <Text
                style={[
                  styles.reviewerNotesLabel,
                  request.status === "APPROVED" && styles.approvedNotesLabel,
                ]}
              >
                {request.status === "REJECTED"
                  ? t("instructor.vacation.card.rejectionReason")
                  : t("instructor.vacation.card.reviewerNotes")}
              </Text>
              <Text style={styles.reviewerNotesText} numberOfLines={2}>
                {request.reviewer_notes}
              </Text>
            </View>
          )}

        {/* Action buttons (only for pending) — wrapped in Pressable to prevent
            taps from bubbling up to the card's onPress (which opens detail sheet) */}
        {isPending && (onEdit || onCancel) && (
          <Pressable onPress={() => {}}>
            <View style={styles.actionRow}>
              {onEdit && (
                <Pressable
                  style={({ pressed }) => [styles.editButton, pressed && styles.buttonPressed]}
                  onPress={handleEdit}
                >
                  <Pencil size={16} color={colors.primary} />
                  <Text style={styles.editText}>{t("instructor.vacation.card.edit")}</Text>
                </Pressable>
              )}
              {onCancel && (
                <Pressable
                  style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
                  onPress={handleCancel}
                  disabled={isCancelling}
                >
                  <X size={16} color={colors.error} />
                  <Text style={styles.cancelText}>{t("instructor.vacation.card.cancel")}</Text>
                </Pressable>
              )}
            </View>
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );

  // Only wrap in Swipeable for CANCELLED requests with onDelete
  if (isSwipeable) {
    return (
      <Swipeable
        ref={swipeableRef}
        renderRightActions={renderRightActions}
        rightThreshold={80}
        overshootRight={false}
        friction={2}
      >
        {cardContent}
      </Swipeable>
    );
  }

  return cardContent;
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
  resolvedByContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingTop: spacing[1],
    marginBottom: spacing[1],
  },
  resolvedByText: {
    fontSize: 12,
    color: colors.textSecondary,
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
  approvedNotesContainer: {
    backgroundColor: `${colors.success}10`,
  },
  approvedNotesLabel: {
    color: colors.success,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing[2],
    marginTop: spacing[3],
  },
  editButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: `${colors.primary}10`,
    borderWidth: 1,
    borderColor: `${colors.primary}30`,
  },
  editText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  cancelButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingVertical: 10,
    borderRadius: 10,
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
  // Swipe delete action styles
  swipeActionsContainer: {
    justifyContent: "center",
    alignItems: "center",
    width: 90,
    marginBottom: spacing[3],
  },
  deleteAction: {
    flex: 1,
    width: 80,
    backgroundColor: colors.error,
    borderRadius: borderRadius.lg,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing[1],
  },
  deleteActionText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
}));
