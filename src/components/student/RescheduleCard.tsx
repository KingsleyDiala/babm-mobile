/**
 * RescheduleCard Component
 * Displays a reschedule request from an instructor with approve/reject actions
 * Shows the original time and the proposed new time
 */

import { useMemo, useCallback } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import { Clock, CheckCircle, XCircle, Calendar, ArrowRight, RefreshCw } from "lucide-react-native";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { Avatar } from "@/components/ui";
import { getLessonTypeLabel, type LessonType } from "@/types/booking";
import { formatTimeRemaining, isExpiringSoon } from "@/utils/date-helpers";
import { usePressAnimation, formatFullName } from "./shared";
import type { RescheduleRequest } from "@/api/booking.api";

// ============================================================================
// Types
// ============================================================================

interface RescheduleCardProps {
  /** The reschedule request data */
  request: RescheduleRequest;
  /** Callback when approve button is pressed */
  onApprove: () => void;
  /** Callback when reject button is pressed */
  onReject: () => void;
  /** Whether approve action is in progress */
  isApproving: boolean;
  /** Whether reject action is in progress */
  isRejecting: boolean;
}

// ============================================================================
// Component
// ============================================================================

/**
 * Card component for displaying a reschedule request
 * Features animated press feedback, original/new time comparison, and urgency indicators
 */
export function RescheduleCard({
  request,
  onApprove,
  onReject,
  isApproving,
  isRejecting,
}: RescheduleCardProps) {
  const styles = useRescheduleCardStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Use shared press animation hook
  const { scaleAnim, handlePressIn, handlePressOut } = usePressAnimation();

  // Memoize computed values
  const originalDate = useMemo(() => parseISO(request.original_start), [request.original_start]);
  const originalEndDate = useMemo(() => parseISO(request.original_end), [request.original_end]);
  const newDate = useMemo(() => parseISO(request.requested_start), [request.requested_start]);
  const newEndDate = useMemo(() => parseISO(request.requested_end), [request.requested_end]);
  const expiringSoon = useMemo(() => isExpiringSoon(request.expires_at), [request.expires_at]);
  const isProcessing = isApproving || isRejecting;

  // Memoize formatted strings
  const originalFormattedDate = useMemo(
    () => format(originalDate, "EEE, d. MMM", { locale: de }),
    [originalDate]
  );

  const originalFormattedTime = useMemo(
    () => `${format(originalDate, "HH:mm")} - ${format(originalEndDate, "HH:mm")}`,
    [originalDate, originalEndDate]
  );

  const newFormattedDate = useMemo(() => format(newDate, "EEE, d. MMM", { locale: de }), [newDate]);

  const newFormattedTime = useMemo(
    () => `${format(newDate, "HH:mm")} - ${format(newEndDate, "HH:mm")}`,
    [newDate, newEndDate]
  );

  const instructorName = useMemo(
    () => formatFullName(request.instructor.first_name, request.instructor.last_name),
    [request.instructor.first_name, request.instructor.last_name]
  );

  const timeRemaining = useMemo(
    () => formatTimeRemaining(request.expires_at, t),
    [request.expires_at, t]
  );

  // Memoize callbacks
  const handleApprove = useCallback(() => {
    if (!isProcessing) onApprove();
  }, [isProcessing, onApprove]);

  const handleReject = useCallback(() => {
    if (!isProcessing) onReject();
  }, [isProcessing, onReject]);

  return (
    <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.rescheduleTypeBadge}>
          <RefreshCw size={12} color={colors.warning} />
          <Text style={styles.rescheduleTypeText}>{t("student.reschedule.requestTitle")}</Text>
        </View>
        <View style={[styles.expiryBadge, expiringSoon && styles.expiryBadgeUrgent]}>
          <Clock size={12} color={expiringSoon ? colors.error : colors.textSecondary} />
          <Text style={[styles.expiryText, expiringSoon && styles.expiryTextUrgent]}>
            {timeRemaining}
          </Text>
        </View>
      </View>

      {/* Instructor Info */}
      <View style={styles.instructorRow}>
        <Avatar source={request.instructor.image?.url} name={instructorName} size="md" />
        <View style={styles.instructorInfo}>
          <Text style={styles.instructorName}>{instructorName}</Text>
          <Text style={styles.lessonTypeLabel}>
            {getLessonTypeLabel(request.lesson_type as LessonType)}
          </Text>
        </View>
      </View>

      {/* Time Change Comparison */}
      <View style={styles.timeComparisonContainer}>
        {/* Original Time */}
        <View style={styles.timeBlock}>
          <Text style={styles.timeBlockLabel}>{t("student.reschedule.originalTime")}</Text>
          <View style={styles.timeDetails}>
            <Calendar size={14} color={colors.textSecondary} />
            <Text style={styles.timeBlockDate}>{originalFormattedDate}</Text>
          </View>
          <View style={styles.timeDetails}>
            <Clock size={14} color={colors.textSecondary} />
            <Text style={styles.timeBlockTime}>{originalFormattedTime}</Text>
          </View>
        </View>

        {/* Arrow */}
        <View style={styles.arrowContainer}>
          <ArrowRight size={20} color={colors.primary} />
        </View>

        {/* New Time */}
        <View style={[styles.timeBlock, styles.newTimeBlock]}>
          <Text style={[styles.timeBlockLabel, styles.newTimeLabel]}>
            {t("student.reschedule.proposedTime")}
          </Text>
          <View style={styles.timeDetails}>
            <Calendar size={14} color={colors.primary} />
            <Text style={[styles.timeBlockDate, styles.newTimeText]}>{newFormattedDate}</Text>
          </View>
          <View style={styles.timeDetails}>
            <Clock size={14} color={colors.primary} />
            <Text style={[styles.timeBlockTime, styles.newTimeText]}>{newFormattedTime}</Text>
          </View>
        </View>
      </View>

      {/* Notes */}
      {request.notes && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesLabel}>{t("student.reschedule.instructorNotes")}</Text>
          <Text style={styles.notesText}>{request.notes}</Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <Pressable
          style={[styles.rejectButton, isProcessing && styles.buttonDisabled]}
          onPress={handleReject}
          disabled={isProcessing}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
          <XCircle size={18} color={colors.error} />
          <Text style={styles.rejectButtonText}>
            {isRejecting ? t("common.loading") : t("student.reschedule.reject")}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.approveButton, isProcessing && styles.buttonDisabled]}
          onPress={handleApprove}
          disabled={isProcessing}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
          <CheckCircle size={18} color="#FFFFFF" />
          <Text style={styles.approveButtonText}>
            {isApproving ? t("common.loading") : t("student.reschedule.approve")}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const useRescheduleCardStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.warning + "40",
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  rescheduleTypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.warning + "15",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  rescheduleTypeText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.warning,
  },
  expiryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  expiryBadgeUrgent: {
    backgroundColor: colors.error + "15",
  },
  expiryText: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  expiryTextUrgent: {
    color: colors.error,
  },
  instructorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  instructorInfo: {
    flex: 1,
  },
  instructorName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  lessonTypeLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  timeComparisonContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 8,
  },
  timeBlock: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
  },
  newTimeBlock: {
    backgroundColor: colors.primary + "10",
    borderWidth: 1,
    borderColor: colors.primary + "30",
  },
  timeBlockLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  newTimeLabel: {
    color: colors.primary,
  },
  timeDetails: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  timeBlockDate: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  timeBlockTime: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  newTimeText: {
    color: colors.primary,
  },
  arrowContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  notesContainer: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  notesText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  rejectButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: colors.error + "12",
    borderWidth: 1,
    borderColor: colors.error + "30",
  },
  rejectButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.error,
  },
  approveButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: colors.success,
  },
  approveButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
}));

export default RescheduleCard;
