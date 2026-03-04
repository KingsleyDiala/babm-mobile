/**
 * CreateLeaveRequestSheet Component
 * Bottom sheet form for creating a new leave request
 * Includes leave type selection, inline calendar date range picker, notes, and quota warning
 */

import { useState, useMemo, useCallback, useEffect } from "react";
import { View, Text, TextInput, Pressable, ScrollView } from "react-native";
import { Palmtree, Thermometer, User, GraduationCap, MoreHorizontal } from "lucide-react-native";
import { format, addDays, isWeekend, eachDayOfInterval } from "date-fns";
import * as Haptics from "expo-haptics";

import { BottomSheet, DateTimePickerField } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useTranslation } from "@/i18n";
import type {
  BlockReason,
  CreateLeaveRequestInput,
  LeaveBalance,
  LeaveRequest,
} from "@/types/leave-request";

// ============================================================================
// Types
// ============================================================================

interface CreateLeaveRequestSheetProps {
  /** Whether the sheet is visible */
  visible: boolean;
  /** Close callback */
  onClose: () => void;
  /** Called after the sheet Modal is fully dismissed (animation complete + unmounted) */
  onDismissed?: () => void;
  /** Submit callback */
  onSubmit: (data: CreateLeaveRequestInput) => void;
  /** Whether submission is in progress */
  isSubmitting: boolean;
  /** Current leave balance (for quota warnings) */
  balance: LeaveBalance | null;
  /** If provided, the sheet is in edit mode with pre-populated values */
  editingRequest?: LeaveRequest | null;
}

interface LeaveTypeConfig {
  value: BlockReason;
  labelKey: string;
  icon: typeof Palmtree;
  color: string;
}

// ============================================================================
// Constants
// ============================================================================

const LEAVE_TYPES: LeaveTypeConfig[] = [
  {
    value: "VACATION",
    labelKey: "instructor.vacation.types.vacation",
    icon: Palmtree,
    color: "#2ECC71",
  },
  {
    value: "SICK_LEAVE",
    labelKey: "instructor.vacation.types.sick_leave",
    icon: Thermometer,
    color: "#E74C3C",
  },
  {
    value: "PERSONAL_DAY",
    labelKey: "instructor.vacation.types.personal_day",
    icon: User,
    color: "#3498DB",
  },
  {
    value: "TRAINING",
    labelKey: "instructor.vacation.types.training",
    icon: GraduationCap,
    color: "#9B59B6",
  },
  {
    value: "OTHER",
    labelKey: "instructor.vacation.types.other",
    icon: MoreHorizontal,
    color: "#95A5A6",
  },
];

// ============================================================================
// Helpers
// ============================================================================

function calculateBusinessDays(start: Date, end: Date): number {
  if (start > end) return 0;
  const days = eachDayOfInterval({ start, end });
  return days.filter((d) => !isWeekend(d)).length;
}

// ============================================================================
// Component
// ============================================================================

export function CreateLeaveRequestSheet({
  visible,
  onClose,
  onDismissed,
  onSubmit,
  isSubmitting,
  balance,
  editingRequest,
}: CreateLeaveRequestSheetProps) {
  const styles = useSheetStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const isEditMode = !!editingRequest;

  // Form state
  const [leaveType, setLeaveType] = useState<BlockReason>("VACATION");
  const [startDate, setStartDate] = useState<Date>(addDays(new Date(), 1));
  const [endDate, setEndDate] = useState<Date>(addDays(new Date(), 1));
  const [notes, setNotes] = useState("");

  // Computed values
  const businessDays = useMemo(
    () => calculateBusinessDays(startDate, endDate),
    [startDate, endDate]
  );

  const isOverQuota = useMemo(() => {
    if (!balance || leaveType !== "VACATION") return false;
    return balance.used_days + balance.pending_days + businessDays > balance.annual_vacation_days;
  }, [balance, leaveType, businessDays]);

  const notesRequired = leaveType === "OTHER";
  const isValid = businessDays > 0 && !isSubmitting && (!notesRequired || notes.trim().length > 0);

  // Handlers
  const handleTypeSelect = useCallback((type: BlockReason) => {
    Haptics.selectionAsync();
    setLeaveType(type);
  }, []);

  const handleStartDateChange = useCallback(
    (date: Date) => {
      setStartDate(date);
      if (date > endDate) setEndDate(date);
    },
    [endDate]
  );

  const handleEndDateChange = useCallback((date: Date) => {
    setEndDate(date);
  }, []);

  // Reset or pre-populate form when sheet opens
  useEffect(() => {
    if (visible) {
      if (editingRequest) {
        // Edit mode: pre-populate with existing values
        setLeaveType(editingRequest.leave_type);
        setStartDate(new Date(editingRequest.start_date));
        setEndDate(new Date(editingRequest.end_date));
        setNotes(editingRequest.notes || "");
      } else {
        // Create mode: reset to defaults
        setLeaveType("VACATION");
        setStartDate(addDays(new Date(), 1));
        setEndDate(addDays(new Date(), 1));
        setNotes("");
      }
    }
  }, [visible, editingRequest]);

  const handleSubmit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSubmit({
      leave_type: leaveType,
      start_date: format(startDate, "yyyy-MM-dd"),
      end_date: format(endDate, "yyyy-MM-dd"),
      notes: notes.trim() || undefined,
    });
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={handleClose}
      onDismissed={onDismissed}
      title={
        isEditMode ? t("instructor.vacation.edit.title") : t("instructor.vacation.create.title")
      }
      subtitle={
        isEditMode
          ? t("instructor.vacation.edit.subtitle")
          : t("instructor.vacation.create.subtitle")
      }
      height={680}
      footer={
        <View style={styles.footer}>
          <Button
            title={
              isEditMode
                ? t("instructor.vacation.edit.submit")
                : t("instructor.vacation.create.submit")
            }
            onPress={handleSubmit}
            loading={isSubmitting}
            disabled={!isValid}
            fullWidth
          />
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        {/* Leave Type Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("instructor.vacation.create.leaveType")}</Text>
          <View style={styles.typeGrid}>
            {LEAVE_TYPES.map((type) => {
              const isSelected = leaveType === type.value;
              const Icon = type.icon;
              return (
                <Pressable
                  key={type.value}
                  style={[
                    styles.typeChip,
                    isSelected && { borderColor: type.color, backgroundColor: `${type.color}15` },
                  ]}
                  onPress={() => handleTypeSelect(type.value)}
                >
                  <Icon size={16} color={isSelected ? type.color : colors.textSecondary} />
                  <Text
                    style={[
                      styles.typeChipText,
                      isSelected && { color: type.color, fontWeight: "600" },
                    ]}
                  >
                    {t(type.labelKey)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Date Range Section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("instructor.vacation.create.dateRange")}</Text>

          {/* Start Date */}
          <DateTimePickerField
            value={startDate}
            onChange={handleStartDateChange}
            mode="date"
            label={t("instructor.vacation.create.startDate")}
            minimumDate={addDays(new Date(), 1)}
          />

          {/* End Date */}
          <DateTimePickerField
            value={endDate}
            onChange={handleEndDateChange}
            mode="date"
            label={t("instructor.vacation.create.endDate")}
            minimumDate={startDate}
            style={{ marginTop: spacing[3] }}
          />

          {/* Business days count */}
          <View style={styles.daysInfo}>
            <Text style={styles.daysInfoText}>
              {t("instructor.vacation.create.businessDays", { count: businessDays })}
            </Text>
          </View>
        </View>

        {/* Quota warning */}
        {isOverQuota && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              {t("instructor.vacation.create.quotaWarning", {
                remaining: balance?.remaining_days ?? 0,
              })}
            </Text>
          </View>
        )}

        {/* Notes */}
        <View style={styles.section}>
          <View style={styles.sectionLabelRow}>
            <Text style={[styles.sectionLabel, { marginBottom: 0 }]}>
              {t("instructor.vacation.create.notes")}
            </Text>
            {notesRequired && (
              <Text style={styles.requiredBadge}>{t("instructor.vacation.create.required")}</Text>
            )}
          </View>
          <TextInput
            style={[
              styles.notesInput,
              notesRequired && notes.trim().length === 0 && styles.notesInputRequired,
            ]}
            placeholder={
              notesRequired
                ? t("instructor.vacation.create.notesPlaceholderRequired")
                : t("instructor.vacation.create.notesPlaceholder")
            }
            placeholderTextColor={colors.textSecondary}
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={500}
            textAlignVertical="top"
          />
          <Text style={styles.charCount}>{notes.length}/500</Text>
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

// ============================================================================
// Styles
// ============================================================================

const useSheetStyles = createThemedStyles((colors) => ({
  section: {
    marginBottom: spacing[5],
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: spacing[3],
  },
  sectionLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing[3],
  },
  requiredBadge: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.error,
    textTransform: "uppercase",
  },
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
  },
  typeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2] + 2,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  typeChipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  daysInfo: {
    marginTop: spacing[1],
    alignItems: "center",
  },
  daysInfoText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: "600",
  },
  warningBox: {
    backgroundColor: `${colors.warning}15`,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: `${colors.warning}30`,
  },
  warningText: {
    fontSize: 13,
    color: colors.warning,
    fontWeight: "500",
  },
  notesInput: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    minHeight: 100,
    fontSize: 14,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  notesInputRequired: {
    borderColor: `${colors.error}60`,
  },
  charCount: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: "right",
    marginTop: spacing[1],
  },
  footer: {
    gap: spacing[3],
  },
}));
