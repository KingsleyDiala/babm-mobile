/**
 * LeaveRequestDetailSheet Component
 * Full detail view for a leave request, opened when tapping a card
 */

import { useMemo } from "react";
import { View, Text } from "react-native";
import { Calendar, UserCheck, MessageSquare, Clock, Pencil, X, Trash2 } from "lucide-react-native";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/i18n";
import type { LeaveRequest, BlockReason } from "@/types/leave-request";
import { LEAVE_STATUS_MAP } from "@/types/leave-request";

// ============================================================================
// Types
// ============================================================================

interface LeaveRequestDetailSheetProps {
  visible: boolean;
  request: LeaveRequest | null;
  onClose: () => void;
  onDismissed?: () => void;
  /** Called when Edit is pressed (PENDING only) */
  onEdit?: (request: LeaveRequest) => void;
  /** Called when Cancel/Withdraw is pressed (PENDING only) */
  onCancel?: (requestId: string) => void;
  /** Called when Delete is pressed (CANCELLED only) */
  onDelete?: (requestId: string) => void;
  isCancelling?: boolean;
  isDeleting?: boolean;
  getLeaveTypeLabel: (type: BlockReason) => string;
}

// ============================================================================
// Component
// ============================================================================

export function LeaveRequestDetailSheet({
  visible,
  request,
  onClose,
  onDismissed,
  onEdit,
  onCancel,
  onDelete,
  isCancelling = false,
  isDeleting = false,
  getLeaveTypeLabel,
}: LeaveRequestDetailSheetProps) {
  const styles = useSheetStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const isPending = request?.status === "PENDING";
  const isCancelled = request?.status === "CANCELLED";
  const isApproved = request?.status === "APPROVED";
  const isRejected = request?.status === "REJECTED";

  // Format dates
  const formattedDates = useMemo(() => {
    if (!request) return null;
    return {
      startDate: format(parseISO(request.start_date), "d. MMMM yyyy", { locale: de }),
      endDate: format(parseISO(request.end_date), "d. MMMM yyyy", { locale: de }),
      respondedAt: request.responded_at
        ? format(parseISO(request.responded_at), "d. MMM yyyy", { locale: de })
        : null,
      createdAt: format(parseISO(request.created_at), "d. MMMM yyyy", { locale: de }),
    };
  }, [request]);

  // Footer buttons based on status
  const footer = useMemo(() => {
    if (!request) return null;

    if (isPending) {
      return (
        <View style={styles.footerRow}>
          {onEdit && (
            <Button
              title={t("instructor.vacation.card.edit")}
              variant="outline"
              color="primary"
              leftIcon={<Pencil size={16} color={colors.primary} />}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onEdit(request);
              }}
              style={styles.footerButton}
            />
          )}
          {onCancel && (
            <Button
              title={t("instructor.vacation.card.cancel")}
              variant="outline"
              color="danger"
              leftIcon={<X size={16} color={colors.error} />}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onCancel(request.id);
              }}
              loading={isCancelling}
              style={styles.footerButton}
            />
          )}
        </View>
      );
    }

    if (isCancelled && onDelete) {
      return (
        <Button
          title={t("instructor.vacation.card.delete")}
          variant="solid"
          color="danger"
          leftIcon={<Trash2 size={16} color="#FFFFFF" />}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            onDelete(request.id);
          }}
          loading={isDeleting}
          fullWidth
        />
      );
    }

    // APPROVED / REJECTED / CANCELLED without delete — close only
    return <Button title={t("common.close")} variant="solid" onPress={onClose} fullWidth />;
  }, [
    request,
    isPending,
    isCancelled,
    isCancelling,
    isDeleting,
    styles,
    colors,
    t,
    onEdit,
    onCancel,
    onDelete,
    onClose,
  ]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onDismissed={onDismissed}
      title={t("instructor.vacation.detail.title")}
      footer={footer}
    >
      {request && formattedDates ? (
        <>
          {/* Status hero */}
          <View style={styles.statusSection}>
            <StatusBadge status={LEAVE_STATUS_MAP[request.status] || "pending"} size="md" />
          </View>

          {/* Leave type + days */}
          <View style={styles.typeRow}>
            <View style={[styles.typeIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Calendar size={18} color={colors.primary} />
            </View>
            <View style={styles.typeInfo}>
              <Text style={styles.typeLabel}>{getLeaveTypeLabel(request.leave_type)}</Text>
              <Text style={styles.typeDays}>
                {t("instructor.vacation.card.days", { count: request.total_days })}
              </Text>
            </View>
          </View>

          {/* Date range */}
          <View style={styles.dateBlock}>
            <Calendar size={14} color={colors.textSecondary} />
            <Text style={styles.dateText}>
              {formattedDates.startDate} – {formattedDates.endDate}
            </Text>
          </View>

          {/* Instructor notes */}
          {request.notes && (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionLabel}>{t("instructor.vacation.detail.notes")}</Text>
              <View style={styles.notesCard}>
                <MessageSquare size={14} color={colors.primary} style={styles.notesIcon} />
                <Text style={styles.notesText}>{request.notes}</Text>
              </View>
            </>
          )}

          {/* Reviewer info + notes */}
          {!isPending && request.reviewer?.name && (
            <>
              <View style={styles.divider} />
              <View style={styles.reviewerRow}>
                <UserCheck size={14} color={colors.textSecondary} />
                <View>
                  <Text style={styles.reviewerName}>{request.reviewer.name}</Text>
                  {formattedDates.respondedAt && (
                    <Text style={styles.reviewerDate}>{formattedDates.respondedAt}</Text>
                  )}
                </View>
              </View>

              {request.reviewer_notes && (isRejected || isApproved) && (
                <>
                  <Text style={styles.sectionLabel}>
                    {isRejected
                      ? t("instructor.vacation.card.rejectionReason")
                      : t("instructor.vacation.card.reviewerNotes")}
                  </Text>
                  <View
                    style={[
                      styles.notesCard,
                      isRejected && styles.rejectedNotesCard,
                      isApproved && styles.approvedNotesCard,
                    ]}
                  >
                    <Text style={styles.notesText}>{request.reviewer_notes}</Text>
                  </View>
                </>
              )}
            </>
          )}

          {/* Created date */}
          <View style={styles.divider} />
          <View style={styles.metaRow}>
            <Clock size={14} color={colors.textSecondary} />
            <Text style={styles.metaText}>
              {t("instructor.vacation.detail.createdAt", { date: formattedDates.createdAt })}
            </Text>
          </View>
        </>
      ) : null}
    </BottomSheet>
  );
}

// ============================================================================
// Styles
// ============================================================================

const useSheetStyles = createThemedStyles((colors) => ({
  // Status hero
  statusSection: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing[4],
    marginBottom: spacing[4],
  },
  // Leave type row
  typeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  typeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  typeInfo: {
    flex: 1,
  },
  typeLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  typeDays: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Date range
  dateBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[2],
  },
  dateText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "500",
  },
  // Section labels
  sectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing[2],
  },
  // Notes cards
  notesCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    marginBottom: spacing[3],
  },
  rejectedNotesCard: {
    borderLeftColor: colors.error,
  },
  approvedNotesCard: {
    borderLeftColor: colors.success,
  },
  notesIcon: {
    marginTop: 2,
  },
  notesText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 21,
    flex: 1,
  },
  // Reviewer
  reviewerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  reviewerName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  reviewerDate: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  // Meta row
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingVertical: spacing[2],
  },
  metaText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  // Divider
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing[3],
  },
  // Footer
  footerRow: {
    flexDirection: "row",
    gap: spacing[2],
  },
  footerButton: {
    flex: 1,
  },
}));
