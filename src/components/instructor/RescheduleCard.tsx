/**
 * RescheduleCard Component
 * Displays a reschedule request card for instructors
 * Shows original vs new time, student info, and action buttons
 */

import { View, Text, Pressable } from "react-native";
import { RefreshCw, X } from "lucide-react-native";
import { format, parseISO, isPast } from "date-fns";
import { de } from "date-fns/locale";

import { createThemedStyles, useStyles } from "@/styles";
import { Avatar } from "@/components/ui";
import { SkeletonBox, SkeletonText } from "@/components/ui/Skeleton";
import { useTranslation } from "@/i18n";
import type { RescheduleRequest } from "@/api/booking.api";

// ============================================================================
// Types
// ============================================================================

interface RescheduleCardProps {
  /** The reschedule request data */
  reschedule: RescheduleRequest;
  /** Callback when withdraw button is pressed */
  onWithdraw: () => void;
  /** Whether a withdraw action is in progress */
  isWithdrawing: boolean;
}

// ============================================================================
// Component
// ============================================================================

export function RescheduleCard({ reschedule, onWithdraw, isWithdrawing }: RescheduleCardProps) {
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

// ============================================================================
// Skeleton
// ============================================================================

export function RescheduleCardSkeleton() {
  const styles = useRescheduleCardStyles();
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.studentInfo}>
          <SkeletonBox width={48} height={48} borderRadius={24} />
          <View style={styles.studentDetails}>
            <SkeletonText width={120} height={16} />
            <SkeletonText width={80} height={12} style={{ marginTop: 4 }} />
          </View>
        </View>
        <SkeletonBox width={70} height={24} borderRadius={12} />
      </View>
      {/* Time change comparison */}
      <View style={styles.timeChangeContainer}>
        <View style={styles.timeBlock}>
          <SkeletonText width={60} height={11} style={{ marginBottom: 4 }} />
          <SkeletonText width={80} height={13} style={{ marginBottom: 2 }} />
          <SkeletonText width={70} height={12} />
        </View>
        <SkeletonBox width={32} height={32} borderRadius={16} />
        <View style={styles.timeBlock}>
          <SkeletonText width={60} height={11} style={{ marginBottom: 4 }} />
          <SkeletonText width={80} height={13} style={{ marginBottom: 2 }} />
          <SkeletonText width={70} height={12} />
        </View>
      </View>
    </View>
  );
}

// ============================================================================
// Styles
// ============================================================================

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

export default RescheduleCard;
