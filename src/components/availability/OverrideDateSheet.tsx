/**
 * OverrideDateSheet Component
 * Enhanced bottom sheet for managing overrides with reason chips and multi-date support
 * Smooth animations and polished UI/UX
 */

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Animated,
  StyleProp,
  ViewStyle,
  TextStyle,
} from "react-native";
import { format } from "date-fns";
import { de, enUS } from "date-fns/locale";
import {
  Ban,
  Clock,
  Trash2,
  Check,
  Palmtree,
  Thermometer,
  User,
  GraduationCap,
  Calendar,
  Edit3,
  CalendarRange,
  Minus,
  Plus,
  Sun,
  Moon,
  AlertCircle,
  Coffee,
  CalendarClock,
  Car,
  BookOpen,
  ClockArrowUp,
  ClockArrowDown,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { BottomSheet } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { getCurrentLocale, useTranslation } from "@/i18n";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { checkConflicts, checkTimeSlotConflicts } from "@/api/availability-override.api";
import type {
  AvailabilityOverride,
  CreateOverrideInput,
  BlockReason,
  BulkCreateOverrideInput,
  BulkCreateOverrideResponse,
} from "@/types/availability-override";
import {
  isTimeSlotBlockReason,
  isScheduleAdjustmentReason,
  isLessonTypeRestrictionReason,
} from "@/types/availability-override";
import { getErrorMessage } from "@/api";
import {
  getRecentTimes,
  saveTimeRange,
  type RecentTimeRange,
} from "@/services/availability-preferences";

// Time slots for selection
const TIME_SLOTS = [
  "06:00",
  "06:30",
  "07:00",
  "07:30",
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
  "22:00",
];

// Quick time presets for common time ranges
const TIME_PRESETS = [
  { key: "morning", from: "08:00", till: "12:00", icon: Sun },
  { key: "afternoon", from: "13:00", till: "17:00", icon: Sun },
  { key: "fullDay", from: "08:00", till: "18:00", icon: Calendar },
  { key: "evening", from: "17:00", till: "21:00", icon: Moon },
] as const;

/**
 * Calculate duration between two time strings
 */
const calculateDuration = (from: string, till: string): string => {
  const fromParts = from.split(":").map(Number);
  const tillParts = till.split(":").map(Number);
  const fromH = fromParts[0] ?? 0;
  const fromM = fromParts[1] ?? 0;
  const tillH = tillParts[0] ?? 0;
  const tillM = tillParts[1] ?? 0;
  const totalMinutes = tillH * 60 + tillM - (fromH * 60 + fromM);

  if (totalMinutes <= 0) return "";

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
};

// Reason options with icons (full day blocks)
const REASON_OPTIONS: { value: BlockReason; icon: typeof Palmtree }[] = [
  { value: "VACATION", icon: Palmtree },
  { value: "SICK_LEAVE", icon: Thermometer },
  { value: "PERSONAL_DAY", icon: User },
  { value: "TRAINING", icon: GraduationCap },
  { value: "PUBLIC_HOLIDAY", icon: Calendar },
  { value: "OTHER", icon: Edit3 },
];

// Time slot block reason options (partial day blocks)
const TIME_SLOT_REASON_OPTIONS: { value: BlockReason; icon: typeof Coffee }[] = [
  { value: "LUNCH_BREAK", icon: Coffee },
  { value: "APPOINTMENT", icon: CalendarClock },
  { value: "BREAK", icon: Coffee },
  { value: "OTHER", icon: Edit3 },
];

// Schedule adjustment reason options (late start / early finish)
const SCHEDULE_ADJUSTMENT_OPTIONS: { value: BlockReason; icon: typeof ClockArrowUp }[] = [
  { value: "LATE_START", icon: ClockArrowUp },
  { value: "EARLY_FINISH", icon: ClockArrowDown },
];

// Lesson type restriction reason options
const LESSON_TYPE_RESTRICTION_OPTIONS: { value: BlockReason; icon: typeof Car }[] = [
  { value: "VEHICLE_UNAVAILABLE", icon: Car },
  { value: "THEORY_ONLY", icon: BookOpen },
];

/** Day working hours info from weekly availability */
interface DayWorkingHours {
  from_time: string; // e.g., "08:00"
  till_time: string; // e.g., "18:00"
  is_available: boolean;
}

interface OverrideDateSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Single date (for single-select mode) */
  date: Date | null;
  /** Multiple dates (for multi-select mode) */
  dates?: Date[];
  existingOverrides: AvailabilityOverride[];
  onCreate: (data: CreateOverrideInput) => Promise<AvailabilityOverride>;
  /** Bulk create handler for multi-date mode */
  onBulkCreate?: (data: BulkCreateOverrideInput) => Promise<BulkCreateOverrideResponse["data"]>;
  onDelete: (overrideId: string) => Promise<void>;
  isCreating: boolean;
  /** Bulk creating state */
  isBulkCreating?: boolean;
  isDeleting: boolean;
  /** Instructor ID for conflict check */
  instructorId?: string;
  /** Get working hours for a specific date (for schedule adjustments) */
  getDayWorkingHours?: (date: Date) => DayWorkingHours | null;
}

type SheetMode =
  | "select"
  | "block"
  | "addition"
  | "timeSlot"
  | "scheduleAdjustment"
  | "lessonRestriction"
  | "view";

/**
 * Get display info for a block override based on its block_reason
 */
interface BlockDisplayInfo {
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}

function getBlockDisplayInfo(
  override: AvailabilityOverride,
  colors: { error: string; warning: string; info: string; primary: string; success: string }
): BlockDisplayInfo {
  const reason = override.block_reason;

  // Time slot blocks (partial day)
  if (isTimeSlotBlockReason(reason)) {
    return {
      icon: <Coffee size={18} color={colors.warning} />,
      color: colors.warning,
      subtitle:
        override.from_time && override.till_time
          ? `${override.from_time} - ${override.till_time}`
          : undefined,
    };
  }

  // Schedule adjustments (late start / early finish)
  if (isScheduleAdjustmentReason(reason)) {
    const isLateStart = reason === "LATE_START";
    return {
      icon: isLateStart ? (
        <ClockArrowUp size={18} color={colors.info} />
      ) : (
        <ClockArrowDown size={18} color={colors.info} />
      ),
      color: colors.info,
      subtitle:
        override.from_time && override.till_time
          ? `${override.from_time} - ${override.till_time}`
          : undefined,
    };
  }

  // Lesson type restrictions
  if (isLessonTypeRestrictionReason(reason)) {
    const isVehicleUnavailable = reason === "VEHICLE_UNAVAILABLE";
    return {
      icon: isVehicleUnavailable ? (
        <Car size={18} color={colors.primary} />
      ) : (
        <BookOpen size={18} color={colors.primary} />
      ),
      color: colors.primary,
      subtitle: undefined,
    };
  }

  // Full day blocks (vacation, sick leave, etc.)
  const iconMap: Record<string, React.ReactNode> = {
    VACATION: <Palmtree size={18} color={colors.error} />,
    SICK_LEAVE: <Thermometer size={18} color={colors.error} />,
    PERSONAL_DAY: <User size={18} color={colors.error} />,
    TRAINING: <GraduationCap size={18} color={colors.error} />,
    PUBLIC_HOLIDAY: <Calendar size={18} color={colors.error} />,
  };

  return {
    icon: iconMap[reason as string] || <Ban size={18} color={colors.error} />,
    color: colors.error,
    subtitle: undefined,
  };
}

/** Style keys used by extracted components */
interface SharedStyles {
  timeOption: StyleProp<ViewStyle>;
  timeOptionSelected: StyleProp<ViewStyle>;
  timeOptionDisabled: StyleProp<ViewStyle>;
  timeOptionText: StyleProp<TextStyle>;
  timeOptionTextSelected: StyleProp<TextStyle>;
  timeOptionTextDisabled: StyleProp<TextStyle>;
  timePickerContainer: StyleProp<ViewStyle>;
  timePickerHeader: StyleProp<ViewStyle>;
  timePickerLabel: StyleProp<TextStyle>;
  timePickerScroll: StyleProp<ViewStyle>;
  timePickerContent: StyleProp<ViewStyle>;
  reasonChip: StyleProp<ViewStyle>;
  reasonChipSelected: StyleProp<ViewStyle>;
  reasonChipText: StyleProp<TextStyle>;
  reasonChipTextSelected: StyleProp<TextStyle>;
  reasonChipIconWrap: StyleProp<ViewStyle>;
  reasonChipIconWrapSelected: StyleProp<ViewStyle>;
}

/**
 * Time Option Component (extracted to prevent re-creation on parent re-render)
 */
interface TimeOptionProps {
  time: string;
  isSelected: boolean;
  isDisabled?: boolean;
  disabledReason?: string;
  onSelect: () => void;
  styles: SharedStyles;
  primaryColor: string;
  disabledColor?: string;
}

function TimeOptionItem({
  time,
  isSelected,
  isDisabled,
  disabledReason,
  onSelect,
  styles,
  primaryColor,
  disabledColor,
}: TimeOptionProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (isDisabled) return;
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (isDisabled) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={[
          styles.timeOption,
          isSelected && styles.timeOptionSelected,
          isDisabled && styles.timeOptionDisabled,
        ]}
        onPress={() => {
          if (isDisabled) return;
          Haptics.selectionAsync();
          onSelect();
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text
            style={[
              styles.timeOptionText,
              isSelected && styles.timeOptionTextSelected,
              isDisabled && styles.timeOptionTextDisabled,
            ]}
          >
            {time}
          </Text>
          {isDisabled && disabledReason && (
            <Text style={[styles.timeOptionText, styles.timeOptionTextDisabled, { fontSize: 11 }]}>
              ({disabledReason})
            </Text>
          )}
        </View>
        {isSelected && <Check size={16} color={primaryColor} />}
        {isDisabled && <Ban size={14} color={disabledColor || "#999"} />}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Blocked time slot info
 */
interface BlockedTimeInfo {
  isBlocked: boolean;
  reason?: string;
}

/**
 * Time Picker Component (extracted to prevent re-creation on parent re-render)
 */
interface TimePickerProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  icon: React.ReactNode;
  styles: SharedStyles;
  primaryColor: string;
  /** Optional filtered time slots (defaults to TIME_SLOTS) */
  timeSlots?: string[];
  /** Function to check if a time slot is blocked by existing overrides */
  isTimeBlocked?: (time: string) => BlockedTimeInfo;
  /** Color for disabled items */
  disabledColor?: string;
}

function TimePickerColumn({
  label,
  value,
  onChange,
  icon,
  styles,
  primaryColor,
  timeSlots = TIME_SLOTS,
  isTimeBlocked,
  disabledColor,
}: TimePickerProps) {
  const scrollRef = useRef<ScrollView>(null);
  const initialValueRef = useRef(value);
  const timeSlotsRef = useRef(timeSlots);

  // Scroll to selected value on mount only
  useEffect(() => {
    const selectedIndex = timeSlotsRef.current.indexOf(initialValueRef.current);
    if (selectedIndex < 0) return;

    const timer = setTimeout(() => {
      const scrollPosition = Math.max(0, selectedIndex * 44 - 100);
      scrollRef.current?.scrollTo({ y: scrollPosition, animated: false });
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.timePickerContainer}>
      <View style={styles.timePickerHeader}>
        {icon}
        <Text style={styles.timePickerLabel}>{label}</Text>
      </View>
      <ScrollView
        ref={scrollRef}
        style={styles.timePickerScroll}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        contentContainerStyle={styles.timePickerContent}
      >
        {timeSlots.map((time) => {
          const blockedInfo = isTimeBlocked?.(time) ?? { isBlocked: false };
          return (
            <TimeOptionItem
              key={time}
              time={time}
              isSelected={time === value}
              isDisabled={blockedInfo.isBlocked}
              disabledReason={blockedInfo.reason}
              onSelect={() => onChange(time)}
              styles={styles}
              primaryColor={primaryColor}
              disabledColor={disabledColor}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

/**
 * Reason Chip Component (extracted to prevent re-creation on parent re-render)
 * Uses Animated API only - no LayoutAnimation to avoid conflicts with BottomSheet
 */
interface ReasonChipProps {
  reason: BlockReason;
  icon: typeof Palmtree;
  isSelected: boolean;
  onSelect: (reason: BlockReason) => void;
  label: string;
  styles: SharedStyles;
  textSecondaryColor: string;
}

function ReasonChip({
  reason,
  icon: Icon,
  isSelected,
  onSelect,
  label,
  styles,
  textSecondaryColor,
}: ReasonChipProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Scale animation only - no LayoutAnimation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    onSelect(reason);
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={[styles.reasonChip, isSelected && styles.reasonChipSelected]}
        onPress={handlePress}
      >
        <View style={[styles.reasonChipIconWrap, isSelected && styles.reasonChipIconWrapSelected]}>
          <Icon size={22} color={isSelected ? "#FFFFFF" : textSecondaryColor} />
        </View>
        <Text style={[styles.reasonChipText, isSelected && styles.reasonChipTextSelected]}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function OverrideDateSheet({
  visible,
  onClose,
  date,
  dates = [],
  existingOverrides,
  onCreate,
  onBulkCreate,
  onDelete,
  isCreating,
  isBulkCreating = false,
  isDeleting,
  instructorId,
  getDayWorkingHours,
}: OverrideDateSheetProps) {
  const styles = useSheetStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale() as "de" | "en";
  const { showError, showWarning, showSuccess, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();
  const dateLocale = locale === "de" ? de : enUS;

  // Determine if in multi-date mode
  const isMultiDate = dates.length > 0;
  const activeDates = isMultiDate ? dates : date ? [date] : [];

  // Get working hours for the selected date (for schedule adjustments)
  const dayWorkingHours = useMemo(() => {
    if (!date || !getDayWorkingHours) return null;
    return getDayWorkingHours(date);
  }, [date, getDayWorkingHours]);

  // Filter time slots for LATE_START (only show times AFTER normal start time)
  const lateStartTimeSlots = useMemo(() => {
    if (!dayWorkingHours) return TIME_SLOTS;
    const startTime = dayWorkingHours.from_time;
    return TIME_SLOTS.filter((time) => time > startTime);
  }, [dayWorkingHours]);

  // Filter time slots for EARLY_FINISH (only show times BEFORE normal end time)
  const earlyFinishTimeSlots = useMemo(() => {
    if (!dayWorkingHours) return TIME_SLOTS;
    const endTime = dayWorkingHours.till_time;
    return TIME_SLOTS.filter((time) => time < endTime);
  }, [dayWorkingHours]);

  // Get blocked time ranges from existing overrides (for graying out time slots)
  const blockedTimeRanges = useMemo(() => {
    const ranges: { from: string; till: string; reason: string }[] = [];

    for (const override of existingOverrides) {
      if (override.type === "BLOCK" && override.from_time && override.till_time) {
        ranges.push({
          from: override.from_time,
          till: override.till_time,
          reason: override.block_reason
            ? t(`instructor.availability.overrides.reasons.${override.block_reason}`)
            : t("instructor.availability.overrides.blocked"),
        });
      }
    }

    return ranges;
  }, [existingOverrides, t]);

  // Check if a time slot falls within any blocked range
  const isTimeSlotBlocked = useCallback(
    (time: string): BlockedTimeInfo => {
      for (const range of blockedTimeRanges) {
        // A time slot is blocked if it falls within the blocked range
        if (time >= range.from && time < range.till) {
          return { isBlocked: true, reason: range.reason };
        }
      }
      return { isBlocked: false };
    },
    [blockedTimeRanges]
  );

  // State
  const [mode, setMode] = useState<SheetMode>("select");
  const [selectedReason, setSelectedReason] = useState<BlockReason | null>(null);
  const [customReason, setCustomReason] = useState("");
  const [fromTime, setFromTime] = useState("09:00");
  const [tillTime, setTillTime] = useState("17:00");
  const [timeError, setTimeError] = useState<string | null>(null);
  // Schedule adjustment: single time selection (start time for LATE_START, end time for EARLY_FINISH)
  const [scheduleAdjustmentTime, setScheduleAdjustmentTime] = useState<string | null>(null);

  // Recurrence state (only for multi-date mode)
  const [repeatWeekly, setRepeatWeekly] = useState(false);
  const [repeatWeeks, setRepeatWeeks] = useState(4);

  // Conflict check state
  const [isCheckingConflicts, setIsCheckingConflicts] = useState(false);

  // Recent time selections
  const [recentTimes, setRecentTimes] = useState<RecentTimeRange[]>([]);

  // Load recent times when sheet opens
  useEffect(() => {
    if (visible) {
      getRecentTimes().then(setRecentTimes);
    }
  }, [visible]);

  // Real-time time validation
  const timeValidation = useMemo(() => {
    if (fromTime >= tillTime) {
      return {
        isValid: false,
        message: t("instructor.availability.overrides.errorTimeRange"),
      };
    }
    return { isValid: true, message: null };
  }, [fromTime, tillTime, t]);

  // Existing overrides (only for single date mode)
  const hasBlock = !isMultiDate && existingOverrides.some((o) => o.type === "BLOCK");
  const additions = !isMultiDate ? existingOverrides.filter((o) => o.type === "ADDITION") : [];
  const blockOverrides = !isMultiDate ? existingOverrides.filter((o) => o.type === "BLOCK") : [];

  // Simple mode change - removed LayoutAnimation to prevent conflicts with BottomSheet's Animated API
  const handleModeChange = useCallback((newMode: SheetMode) => {
    setMode(newMode);
  }, []);

  // Reset on open/date change
  useEffect(() => {
    if (visible) {
      if (!isMultiDate && existingOverrides.length > 0) {
        setMode("view");
      } else {
        setMode("select");
      }
      setSelectedReason(null);
      setCustomReason("");
      setFromTime("09:00");
      setTillTime("17:00");
      setTimeError(null);
      setRepeatWeekly(false);
      setRepeatWeeks(4);
      setIsCheckingConflicts(false);
      setScheduleAdjustmentTime(null);
    }
  }, [visible, isMultiDate, existingOverrides.length]);

  // Formatted date(s) for header
  const formattedHeader = useMemo(() => {
    if (isMultiDate && dates.length > 0) {
      return t("instructor.availability.overrides.selectedDays", { count: dates.length });
    }
    if (date) {
      return format(date, "EEEE, d. MMMM yyyy", { locale: dateLocale });
    }
    return "";
  }, [date, dates, isMultiDate, dateLocale, t]);

  // Validate time
  const validateTime = (): boolean => {
    if (fromTime >= tillTime) {
      setTimeError(t("instructor.availability.overrides.errorTimeRange"));
      return false;
    }
    setTimeError(null);
    return true;
  };

  // Check if block form is valid
  const isBlockFormValid =
    selectedReason !== null && (selectedReason !== "OTHER" || customReason.trim().length > 0);

  // Execute the actual block creation
  const executeBlock = async () => {
    if (activeDates.length === 0 || !isBlockFormValid) return;

    const reasonText = selectedReason === "OTHER" ? customReason.trim() : undefined;

    try {
      if (isMultiDate && onBulkCreate) {
        // Bulk create for multiple dates with optional recurrence
        // selectedReason is guaranteed to be set when isBlockFormValid is true
        const result = await onBulkCreate({
          dates: activeDates.map((d) => format(d, "yyyy-MM-dd")),
          type: "BLOCK",
          block_reason: selectedReason ?? "OTHER",
          reason: reasonText,
          recurrence: repeatWeekly ? { repeatWeekly: repeatWeeks } : undefined,
        });

        Haptics.notificationAsync(
          result.failed_count === 0
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning
        );

        // Show detailed result message
        if (result.failed_count > 0 || result.rejected_requests_count > 0) {
          const feedbackFn = result.failed_count === 0 ? showSuccess : showWarning;
          feedbackFn({
            title: result.failed_count === 0 ? t("common.success") : t("common.warning"),
            message: t("instructor.availability.overrides.bulkResultDetail", {
              created: result.created_count,
              failed: result.failed_count,
              rejectedRequests: result.rejected_requests_count || 0,
            }),
          });
        }
      } else if (date) {
        // Single create - selectedReason guaranteed when isBlockFormValid is true
        await onCreate({
          date: format(date, "yyyy-MM-dd"),
          type: "BLOCK",
          block_reason: selectedReason ?? "OTHER",
          reason: reasonText,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({ title: t("common.error"), message: getErrorMessage(error) });
    }
  };

  // Submit block with conflict check
  const handleBlock = async () => {
    if (activeDates.length === 0 || !isBlockFormValid || !instructorId) {
      // If no instructor ID, just execute without conflict check
      if (!instructorId) {
        executeBlock();
      }
      return;
    }

    try {
      setIsCheckingConflicts(true);

      // Check for conflicts first
      const conflictResult = await checkConflicts(
        instructorId,
        activeDates.map((d) => format(d, "yyyy-MM-dd"))
      );

      setIsCheckingConflicts(false);

      if (conflictResult.data.hasConflicts) {
        // Show confirmation dialog
        const totalAppointments = conflictResult.data.totalAppointments;
        const totalRequests = conflictResult.data.totalPendingRequests;

        const confirmed = await confirm({
          type: "danger",
          title: t("instructor.availability.overrides.conflictTitle"),
          message: t("instructor.availability.overrides.conflictMessage", {
            appointmentCount: totalAppointments,
            requestCount: totalRequests,
          }),
          confirmText: t("instructor.availability.overrides.blockAnyway"),
          cancelText: t("common.cancel"),
        });

        if (confirmed) {
          executeBlock();
        }
        return;
      }

      // No conflicts, proceed directly
      executeBlock();
    } catch {
      setIsCheckingConflicts(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  // Submit addition (single or multi-date)
  const handleAddition = async () => {
    if (activeDates.length === 0 || !validateTime()) return;

    try {
      if (isMultiDate && onBulkCreate) {
        // Bulk create for multiple dates with optional recurrence
        const result = await onBulkCreate({
          dates: activeDates.map((d) => format(d, "yyyy-MM-dd")),
          type: "ADDITION",
          from_time: fromTime,
          till_time: tillTime,
          reason: customReason.trim() || undefined,
          recurrence: repeatWeekly ? { repeatWeekly: repeatWeeks } : undefined,
        });

        Haptics.notificationAsync(
          result.failed_count === 0
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning
        );

        // Show detailed result message if there were failures
        if (result.failed_count > 0) {
          showWarning({
            title: t("common.warning"),
            message: t("instructor.availability.overrides.bulkAdditionResult", {
              created: result.created_count,
              failed: result.failed_count,
            }),
          });
        }
      } else if (date) {
        // Single date create
        await onCreate({
          date: format(date, "yyyy-MM-dd"),
          type: "ADDITION",
          from_time: fromTime,
          till_time: tillTime,
          reason: customReason.trim() || undefined,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      // Save to recent selections
      await saveTimeRange(fromTime, tillTime);
      onClose();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({ title: t("common.error"), message: getErrorMessage(error) });
    }
  };

  // Check if time slot block form is valid
  const isTimeSlotFormValid =
    selectedReason !== null &&
    (selectedReason !== "OTHER" || customReason.trim().length > 0) &&
    timeValidation.isValid;

  // Execute the actual time slot block creation
  const executeTimeSlotBlock = async () => {
    if (activeDates.length === 0 || !selectedReason) return;

    const reasonText = selectedReason === "OTHER" ? customReason.trim() : undefined;

    try {
      if (isMultiDate && onBulkCreate) {
        // Bulk create for multiple dates
        const result = await onBulkCreate({
          dates: activeDates.map((d) => format(d, "yyyy-MM-dd")),
          type: "BLOCK",
          block_reason: selectedReason,
          from_time: fromTime,
          till_time: tillTime,
          reason: reasonText,
          recurrence: repeatWeekly ? { repeatWeekly: repeatWeeks } : undefined,
        });

        Haptics.notificationAsync(
          result.failed_count === 0
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning
        );

        // Show detailed result message if there were failures
        if (result.failed_count > 0 || result.rejected_requests_count > 0) {
          const feedbackFn = result.failed_count === 0 ? showSuccess : showWarning;
          feedbackFn({
            title: result.failed_count === 0 ? t("common.success") : t("common.warning"),
            message: t("instructor.availability.overrides.bulkResultDetail", {
              created: result.created_count,
              failed: result.failed_count,
              rejectedRequests: result.rejected_requests_count || 0,
            }),
          });
        }
      } else if (date) {
        // Single create
        await onCreate({
          date: format(date, "yyyy-MM-dd"),
          type: "BLOCK",
          block_reason: selectedReason,
          from_time: fromTime,
          till_time: tillTime,
          reason: reasonText,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      // Save to recent time selections
      await saveTimeRange(fromTime, tillTime);
      onClose();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({ title: t("common.error"), message: getErrorMessage(error) });
    }
  };

  // Submit time slot block with conflict check
  const handleTimeSlotBlock = async () => {
    if (activeDates.length === 0 || !selectedReason || !validateTime()) {
      return;
    }

    // For multi-date mode or no instructor ID, skip conflict check and execute directly
    if (isMultiDate || !instructorId) {
      executeTimeSlotBlock();
      return;
    }

    // Single date with instructor ID - check for conflicts
    if (!date) return;

    try {
      setIsCheckingConflicts(true);

      // Check for conflicts in the specific time slot
      const conflictResult = await checkTimeSlotConflicts(
        instructorId,
        format(date, "yyyy-MM-dd"),
        fromTime,
        tillTime
      );

      setIsCheckingConflicts(false);

      if (conflictResult.data.hasConflicts) {
        // Show confirmation dialog with conflict details
        const totalAppointments = conflictResult.data.totalAppointments;
        const totalRequests = conflictResult.data.totalPendingRequests;

        const confirmed = await confirm({
          type: "danger",
          title: t("instructor.availability.overrides.timeSlotConflictTitle"),
          message: t("instructor.availability.overrides.timeSlotConflictMessage", {
            appointmentCount: totalAppointments,
            requestCount: totalRequests,
            fromTime,
            tillTime,
          }),
          confirmText: t("instructor.availability.overrides.blockAnyway"),
          cancelText: t("common.cancel"),
        });

        if (confirmed) {
          executeTimeSlotBlock();
        }
        return;
      }

      // No conflicts, proceed directly
      executeTimeSlotBlock();
    } catch {
      setIsCheckingConflicts(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  // Check if schedule adjustment form is valid
  const isScheduleAdjustmentFormValid = useMemo(() => {
    if (!selectedReason || !scheduleAdjustmentTime || !dayWorkingHours) return false;

    if (selectedReason === "LATE_START") {
      // Selected time must be after the day's start time
      return scheduleAdjustmentTime > dayWorkingHours.from_time;
    } else if (selectedReason === "EARLY_FINISH") {
      // Selected time must be before the day's end time
      return scheduleAdjustmentTime < dayWorkingHours.till_time;
    }
    return false;
  }, [selectedReason, scheduleAdjustmentTime, dayWorkingHours]);

  // Calculate blocked time range for schedule adjustment
  const getScheduleAdjustmentBlockedRange = useCallback(() => {
    if (!scheduleAdjustmentTime || !dayWorkingHours) return null;

    if (selectedReason === "LATE_START") {
      // Block from day's start until selected time
      return {
        from_time: dayWorkingHours.from_time,
        till_time: scheduleAdjustmentTime,
      };
    } else if (selectedReason === "EARLY_FINISH") {
      // Block from selected time until day's end
      return {
        from_time: scheduleAdjustmentTime,
        till_time: dayWorkingHours.till_time,
      };
    }
    return null;
  }, [selectedReason, scheduleAdjustmentTime, dayWorkingHours]);

  // Execute the actual schedule adjustment creation
  const executeScheduleAdjustment = async () => {
    if (activeDates.length === 0 || !selectedReason || !scheduleAdjustmentTime) return;

    const blockedRange = getScheduleAdjustmentBlockedRange();
    if (!blockedRange) return;

    try {
      if (isMultiDate && onBulkCreate) {
        // Bulk create for multiple dates
        const result = await onBulkCreate({
          dates: activeDates.map((d) => format(d, "yyyy-MM-dd")),
          type: "BLOCK",
          block_reason: selectedReason,
          from_time: blockedRange.from_time,
          till_time: blockedRange.till_time,
          recurrence: repeatWeekly ? { repeatWeekly: repeatWeeks } : undefined,
        });

        Haptics.notificationAsync(
          result.failed_count === 0
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning
        );

        // Show detailed result message if there were failures
        if (result.failed_count > 0 || result.rejected_requests_count > 0) {
          const feedbackFn = result.failed_count === 0 ? showSuccess : showWarning;
          feedbackFn({
            title: result.failed_count === 0 ? t("common.success") : t("common.warning"),
            message: t("instructor.availability.overrides.bulkResultDetail", {
              created: result.created_count,
              failed: result.failed_count,
              rejectedRequests: result.rejected_requests_count || 0,
            }),
          });
        }
      } else if (date) {
        // Single create
        await onCreate({
          date: format(date, "yyyy-MM-dd"),
          type: "BLOCK",
          block_reason: selectedReason,
          from_time: blockedRange.from_time,
          till_time: blockedRange.till_time,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({ title: t("common.error"), message: getErrorMessage(error) });
    }
  };

  // Submit schedule adjustment with conflict check
  const handleScheduleAdjustment = async () => {
    if (activeDates.length === 0 || !selectedReason || !scheduleAdjustmentTime) return;

    const blockedRange = getScheduleAdjustmentBlockedRange();
    if (!blockedRange) return;

    // For multi-date mode or no instructor ID, skip conflict check and execute directly
    if (isMultiDate || !instructorId) {
      executeScheduleAdjustment();
      return;
    }

    // Single date with instructor ID - check for conflicts
    if (!date) return;

    try {
      setIsCheckingConflicts(true);

      // Check for conflicts in the blocked time range
      const conflictResult = await checkTimeSlotConflicts(
        instructorId,
        format(date, "yyyy-MM-dd"),
        blockedRange.from_time,
        blockedRange.till_time
      );

      setIsCheckingConflicts(false);

      if (conflictResult.data.hasConflicts) {
        // Show confirmation dialog with conflict details
        const totalAppointments = conflictResult.data.totalAppointments;
        const totalRequests = conflictResult.data.totalPendingRequests;

        const confirmed = await confirm({
          type: "danger",
          title: t("instructor.availability.overrides.timeSlotConflictTitle"),
          message: t("instructor.availability.overrides.timeSlotConflictMessage", {
            appointmentCount: totalAppointments,
            requestCount: totalRequests,
            fromTime: blockedRange.from_time,
            tillTime: blockedRange.till_time,
          }),
          confirmText: t("instructor.availability.overrides.blockAnyway"),
          cancelText: t("common.cancel"),
        });

        if (confirmed) {
          executeScheduleAdjustment();
        }
        return;
      }

      // No conflicts, proceed directly
      executeScheduleAdjustment();
    } catch {
      setIsCheckingConflicts(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  // Handle lesson restriction (single or multi-date)
  const handleLessonRestriction = async () => {
    if (activeDates.length === 0 || !selectedReason) return;

    try {
      if (isMultiDate && onBulkCreate) {
        // Bulk create for multiple dates
        const result = await onBulkCreate({
          dates: activeDates.map((d) => format(d, "yyyy-MM-dd")),
          type: "BLOCK",
          block_reason: selectedReason,
          recurrence: repeatWeekly ? { repeatWeekly: repeatWeeks } : undefined,
        });

        Haptics.notificationAsync(
          result.failed_count === 0
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning
        );

        // Show detailed result message if there were failures
        if (result.failed_count > 0 || result.rejected_requests_count > 0) {
          const feedbackFn = result.failed_count === 0 ? showSuccess : showWarning;
          feedbackFn({
            title: result.failed_count === 0 ? t("common.success") : t("common.warning"),
            message: t("instructor.availability.overrides.bulkResultDetail", {
              created: result.created_count,
              failed: result.failed_count,
              rejectedRequests: result.rejected_requests_count || 0,
            }),
          });
        }
      } else if (date) {
        // Single create
        await onCreate({
          date: format(date, "yyyy-MM-dd"),
          type: "BLOCK",
          block_reason: selectedReason,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({ title: t("common.error"), message: getErrorMessage(error) });
    }
  };

  // Delete override
  const handleDelete = async (override: AvailabilityOverride) => {
    const confirmed = await confirm({
      type: "danger",
      title: t("instructor.availability.overrides.deleteConfirmTitle"),
      message: t("instructor.availability.overrides.deleteConfirmMessage"),
      confirmText: t("common.delete"),
      cancelText: t("common.cancel"),
    });

    if (confirmed) {
      try {
        await onDelete(override.id);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        if (existingOverrides.length <= 1) {
          handleModeChange("select");
        }
      } catch (error) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showError({ title: t("common.error"), message: getErrorMessage(error) });
      }
    }
  };

  // Get reason label
  const getReasonLabel = useCallback(
    (reason: BlockReason): string => {
      return t(`instructor.availability.overrides.reasons.${reason}`);
    },
    [t]
  );

  // Handle reason selection - simple state update without LayoutAnimation
  const handleReasonSelect = useCallback((reason: BlockReason) => {
    setSelectedReason(reason);
    if (reason !== "OTHER") {
      setCustomReason("");
    }
  }, []);

  // Render content based on mode
  const renderContent = () => {
    switch (mode) {
      case "view":
        return (
          <View style={styles.content}>
            {/* Existing block overrides - styled by reason type */}
            {blockOverrides.map((blockOverride) => {
              const displayInfo = getBlockDisplayInfo(blockOverride, colors);
              return (
                <Animated.View
                  key={blockOverride.id}
                  style={[styles.existingCard, { borderColor: `${displayInfo.color}40` }]}
                >
                  <View style={styles.existingCardHeader}>
                    <View
                      style={[
                        styles.existingCardIcon,
                        { backgroundColor: `${displayInfo.color}15` },
                      ]}
                    >
                      {displayInfo.icon}
                    </View>
                    <View style={styles.existingCardContent}>
                      <Text style={styles.existingCardTitle}>
                        {blockOverride.block_reason
                          ? getReasonLabel(blockOverride.block_reason as BlockReason)
                          : t("instructor.availability.overrides.blocked")}
                      </Text>
                      {/* Show time range for partial day blocks */}
                      {displayInfo.subtitle && (
                        <Text style={[styles.existingCardReason, { color: displayInfo.color }]}>
                          {displayInfo.subtitle}
                        </Text>
                      )}
                      {/* Show custom reason if provided */}
                      {blockOverride.reason && (
                        <Text style={styles.existingCardReason}>{blockOverride.reason}</Text>
                      )}
                    </View>
                    <Pressable
                      style={({ pressed }) => [
                        styles.deleteBtn,
                        pressed && styles.deleteBtnPressed,
                      ]}
                      onPress={() => handleDelete(blockOverride)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? (
                        <ActivityIndicator size="small" color={colors.error} />
                      ) : (
                        <Trash2 size={18} color={colors.error} />
                      )}
                    </Pressable>
                  </View>
                </Animated.View>
              );
            })}

            {/* Existing additions */}
            {additions.map((addition) => (
              <Animated.View
                key={addition.id}
                style={[styles.existingCard, { borderColor: `${colors.success}40` }]}
              >
                <View style={styles.existingCardHeader}>
                  <View
                    style={[styles.existingCardIcon, { backgroundColor: `${colors.success}15` }]}
                  >
                    <Clock size={18} color={colors.success} />
                  </View>
                  <View style={styles.existingCardContent}>
                    <Text style={styles.existingCardTitle}>
                      {addition.from_time} - {addition.till_time}
                    </Text>
                    {addition.reason && (
                      <Text style={styles.existingCardReason}>{addition.reason}</Text>
                    )}
                  </View>
                  <Pressable
                    style={({ pressed }) => [styles.deleteBtn, pressed && styles.deleteBtnPressed]}
                    onPress={() => handleDelete(addition)}
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <ActivityIndicator size="small" color={colors.error} />
                    ) : (
                      <Trash2 size={18} color={colors.error} />
                    )}
                  </Pressable>
                </View>
              </Animated.View>
            ))}

            {/* Add more override button - navigates to selection mode */}
            {!hasBlock && (
              <Pressable
                style={({ pressed }) => [
                  styles.addOverrideBtn,
                  pressed && styles.addOverrideBtnPressed,
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  handleModeChange("select");
                }}
              >
                <Plus size={18} color={colors.primary} />
                <Text style={styles.addOverrideBtnText}>
                  {t("instructor.availability.overrides.addOverride")}
                </Text>
              </Pressable>
            )}
          </View>
        );

      case "select":
        return (
          <View style={styles.content}>
            {/* Only show hint text for single date mode */}
            {!isMultiDate && (
              <Text style={styles.selectHint}>
                {t("instructor.availability.overrides.noOverridesDesc")}
              </Text>
            )}

            <Pressable
              style={({ pressed }) => [styles.optionCard, pressed && styles.optionCardPressed]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handleModeChange("block");
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: `${colors.error}15` }]}>
                <Ban size={24} color={colors.error} />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={styles.optionTitle}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.blockDays")
                    : t("instructor.availability.overrides.blockDay")}
                </Text>
                <Text style={styles.optionDesc}>
                  {t("instructor.availability.overrides.blockDayDesc")}
                </Text>
              </View>
            </Pressable>

            {/* Addition option - available for both single and multi-date */}
            <Pressable
              style={({ pressed }) => [styles.optionCard, pressed && styles.optionCardPressed]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handleModeChange("addition");
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: `${colors.success}15` }]}>
                <Clock size={24} color={colors.success} />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={styles.optionTitle}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.addHoursMulti")
                    : t("instructor.availability.overrides.addHours")}
                </Text>
                <Text style={styles.optionDesc}>
                  {t("instructor.availability.overrides.addHoursDesc")}
                </Text>
              </View>
            </Pressable>

            {/* Time slot block option */}
            <Pressable
              style={({ pressed }) => [styles.optionCard, pressed && styles.optionCardPressed]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handleModeChange("timeSlot");
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: `${colors.warning}15` }]}>
                <Coffee size={24} color={colors.warning} />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={styles.optionTitle}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.blockTimeSlotMulti")
                    : t("instructor.availability.overrides.blockTimeSlot")}
                </Text>
                <Text style={styles.optionDesc}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.blockTimeSlotMultiDesc")
                    : t("instructor.availability.overrides.blockTimeSlotDesc")}
                </Text>
              </View>
            </Pressable>

            {/* Schedule adjustment option */}
            <Pressable
              style={({ pressed }) => [styles.optionCard, pressed && styles.optionCardPressed]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handleModeChange("scheduleAdjustment");
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: `${colors.info}15` }]}>
                <ClockArrowUp size={24} color={colors.info} />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={styles.optionTitle}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.scheduleAdjustmentMulti")
                    : t("instructor.availability.overrides.scheduleAdjustment")}
                </Text>
                <Text style={styles.optionDesc}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.scheduleAdjustmentMultiDesc")
                    : t("instructor.availability.overrides.scheduleAdjustmentDesc")}
                </Text>
              </View>
            </Pressable>

            {/* Lesson type restriction option */}
            <Pressable
              style={({ pressed }) => [styles.optionCard, pressed && styles.optionCardPressed]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handleModeChange("lessonRestriction");
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: `${colors.primary}15` }]}>
                <Car size={24} color={colors.primary} />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={styles.optionTitle}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.lessonTypeRestrictionMulti")
                    : t("instructor.availability.overrides.lessonTypeRestriction")}
                </Text>
                <Text style={styles.optionDesc}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.lessonTypeRestrictionMultiDesc")
                    : t("instructor.availability.overrides.lessonTypeRestrictionDesc")}
                </Text>
              </View>
            </Pressable>
          </View>
        );

      case "block":
        return (
          <View style={styles.content}>
            {/* Header */}
            <View style={[styles.formHeader, { backgroundColor: `${colors.error}10` }]}>
              <Ban size={22} color={colors.error} />
              <Text style={[styles.formTitle, { color: colors.error }]}>
                {isMultiDate
                  ? t("instructor.availability.overrides.blockDays")
                  : t("instructor.availability.overrides.blockDay")}
              </Text>
            </View>

            {/* Reason selection label */}
            <Text style={styles.sectionLabel}>
              {t("instructor.availability.overrides.selectReason")} *
            </Text>

            {/* Reason chips - 2 column grid */}
            <View style={styles.reasonChipsContainer}>
              {REASON_OPTIONS.map((option) => (
                <ReasonChip
                  key={option.value}
                  reason={option.value}
                  icon={option.icon}
                  isSelected={selectedReason === option.value}
                  onSelect={handleReasonSelect}
                  label={getReasonLabel(option.value)}
                  styles={styles}
                  textSecondaryColor={colors.textSecondary}
                />
              ))}
            </View>

            {/* Custom reason input (only when OTHER is selected) */}
            {selectedReason === "OTHER" && (
              <Animated.View style={styles.inputGroup}>
                <TextInput
                  style={styles.textInput}
                  value={customReason}
                  onChangeText={setCustomReason}
                  placeholder={t("instructor.availability.overrides.customReasonPlaceholder")}
                  placeholderTextColor={colors.textTertiary}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </Animated.View>
            )}

            {/* Hint message */}
            {selectedReason === null && (
              <Text style={styles.hintText}>
                {t("instructor.availability.overrides.reasonRequired")}
              </Text>
            )}

            {/* Recurrence toggle (only in multi-date mode) */}
            {isMultiDate && (
              <View style={styles.recurrenceContainer}>
                <Pressable
                  style={styles.recurrenceToggle}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRepeatWeekly(!repeatWeekly);
                  }}
                >
                  <CalendarRange size={18} color={colors.textSecondary} />
                  <Text style={styles.recurrenceLabel}>
                    {t("instructor.availability.overrides.repeatWeekly")}
                  </Text>
                  <View
                    style={[styles.recurrenceSwitch, repeatWeekly && styles.recurrenceSwitchActive]}
                  >
                    <View
                      style={[
                        styles.recurrenceSwitchThumb,
                        repeatWeekly && styles.recurrenceSwitchThumbActive,
                      ]}
                    />
                  </View>
                </Pressable>

                {repeatWeekly && (
                  <Animated.View style={styles.weeksStepper}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks <= 1 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.max(1, repeatWeeks - 1));
                      }}
                      disabled={repeatWeeks <= 1}
                    >
                      <Minus size={18} color={repeatWeeks <= 1 ? colors.border : colors.text} />
                    </Pressable>
                    <Text style={styles.weeksText}>
                      {repeatWeeks} {t("instructor.availability.overrides.weeks")}
                    </Text>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks >= 12 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.min(12, repeatWeeks + 1));
                      }}
                      disabled={repeatWeeks >= 12}
                    >
                      <Plus size={18} color={repeatWeeks >= 12 ? colors.border : colors.text} />
                    </Pressable>
                  </Animated.View>
                )}
              </View>
            )}

            {/* Submit */}
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: isBlockFormValid ? colors.error : colors.border },
                pressed && isBlockFormValid && styles.submitBtnPressed,
              ]}
              onPress={handleBlock}
              disabled={!isBlockFormValid || isCreating || isBulkCreating || isCheckingConflicts}
            >
              {isCreating || isBulkCreating || isCheckingConflicts ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Check size={20} color="#FFF" />
                  <Text style={styles.submitBtnText}>
                    {isMultiDate
                      ? t("instructor.availability.overrides.blockDays")
                      : t("instructor.availability.overrides.saveBlock")}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        );

      case "addition":
        return (
          <View style={styles.content}>
            {/* Header with time range summary */}
            <View style={[styles.formHeader, { backgroundColor: `${colors.success}10` }]}>
              <Clock size={22} color={colors.success} />
              <View style={styles.formHeaderContent}>
                <Text style={[styles.formTitle, { color: colors.success }]}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.addHoursMulti")
                    : t("instructor.availability.overrides.addHours")}
                </Text>
                <View style={styles.timeRangeSummary}>
                  <Text style={styles.timeRangeSummaryText}>
                    {fromTime} → {tillTime}
                    {calculateDuration(fromTime, tillTime) && (
                      <Text style={styles.durationText}>
                        {" "}
                        ({calculateDuration(fromTime, tillTime)})
                      </Text>
                    )}
                  </Text>
                </View>
              </View>
            </View>

            {timeError && <Text style={styles.errorText}>{timeError}</Text>}

            {/* Quick time presets */}
            <View style={styles.presetsContainer}>
              <Text style={styles.presetsLabel}>
                {t("instructor.availability.overrides.quickPresets")}
              </Text>
              <View style={styles.presetsRow}>
                {TIME_PRESETS.map((preset) => {
                  const PresetIcon = preset.icon;
                  const isActive = fromTime === preset.from && tillTime === preset.till;
                  return (
                    <Pressable
                      key={preset.key}
                      style={({ pressed }) => [
                        styles.presetChip,
                        isActive && styles.presetChipSelected,
                        pressed && styles.presetChipPressed,
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setFromTime(preset.from);
                        setTillTime(preset.till);
                      }}
                    >
                      <PresetIcon
                        size={14}
                        color={isActive ? colors.success : colors.textSecondary}
                      />
                      <Text
                        style={[styles.presetChipText, isActive && styles.presetChipTextSelected]}
                      >
                        {t(`instructor.availability.presets.${preset.key}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Recent time selections */}
            {recentTimes.length > 0 && (
              <View style={styles.recentContainer}>
                <Text style={styles.recentLabel}>
                  {t("instructor.availability.overrides.recentTimes")}
                </Text>
                <View style={styles.recentRow}>
                  {recentTimes.map((range, idx) => {
                    const isActive = fromTime === range.from && tillTime === range.till;
                    return (
                      <Pressable
                        key={idx}
                        style={({ pressed }) => [
                          styles.recentChip,
                          isActive && styles.recentChipSelected,
                          pressed && styles.recentChipPressed,
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setFromTime(range.from);
                          setTillTime(range.till);
                        }}
                      >
                        <Clock size={12} color={isActive ? colors.primary : colors.textTertiary} />
                        <Text
                          style={[styles.recentChipText, isActive && styles.recentChipTextSelected]}
                        >
                          {range.from} - {range.till}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Real-time validation error */}
            {!timeValidation.isValid && (
              <View style={styles.inlineError}>
                <AlertCircle size={14} color={colors.error} />
                <Text style={styles.inlineErrorText}>{timeValidation.message}</Text>
              </View>
            )}

            {/* Side-by-side time pickers (matching weekly availability UI) */}
            <View style={styles.timePickersRow}>
              <TimePickerColumn
                label={t("instructor.availability.overrides.fromTime")}
                value={fromTime}
                onChange={setFromTime}
                icon={<Sun size={14} color={colors.success} />}
                styles={styles}
                primaryColor={colors.primary}
                isTimeBlocked={isTimeSlotBlocked}
                disabledColor={colors.textTertiary}
              />
              <View style={styles.timePickerDivider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>{t("instructor.availability.timeTo")}</Text>
                <View style={styles.dividerLine} />
              </View>
              <TimePickerColumn
                label={t("instructor.availability.overrides.tillTime")}
                value={tillTime}
                onChange={setTillTime}
                icon={<Moon size={14} color={colors.warning} />}
                styles={styles}
                primaryColor={colors.primary}
                isTimeBlocked={isTimeSlotBlocked}
                disabledColor={colors.textTertiary}
              />
            </View>

            {/* Reason input (optional for additions) */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("instructor.availability.overrides.reason")}</Text>
              <TextInput
                style={styles.textInputCompact}
                value={customReason}
                onChangeText={setCustomReason}
                placeholder={t("instructor.availability.overrides.reasonPlaceholder")}
                placeholderTextColor={colors.textTertiary}
                multiline
                numberOfLines={2}
                textAlignVertical="top"
              />
            </View>

            {/* Recurrence toggle (only in multi-date mode) */}
            {isMultiDate && (
              <View style={styles.recurrenceContainer}>
                <Pressable
                  style={styles.recurrenceToggle}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRepeatWeekly(!repeatWeekly);
                  }}
                >
                  <CalendarRange size={18} color={colors.textSecondary} />
                  <Text style={styles.recurrenceLabel}>
                    {t("instructor.availability.overrides.repeatWeekly")}
                  </Text>
                  <View
                    style={[styles.recurrenceSwitch, repeatWeekly && styles.recurrenceSwitchActive]}
                  >
                    <View
                      style={[
                        styles.recurrenceSwitchThumb,
                        repeatWeekly && styles.recurrenceSwitchThumbActive,
                      ]}
                    />
                  </View>
                </Pressable>

                {repeatWeekly && (
                  <Animated.View style={styles.weeksStepper}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks <= 1 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.max(1, repeatWeeks - 1));
                      }}
                      disabled={repeatWeeks <= 1}
                    >
                      <Minus size={18} color={repeatWeeks <= 1 ? colors.border : colors.text} />
                    </Pressable>
                    <Text style={styles.weeksText}>
                      {repeatWeeks} {t("instructor.availability.overrides.weeks")}
                    </Text>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks >= 12 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.min(12, repeatWeeks + 1));
                      }}
                      disabled={repeatWeeks >= 12}
                    >
                      <Plus size={18} color={repeatWeeks >= 12 ? colors.border : colors.text} />
                    </Pressable>
                  </Animated.View>
                )}
              </View>
            )}

            {/* Submit */}
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: timeValidation.isValid ? colors.success : colors.border },
                pressed && timeValidation.isValid && styles.submitBtnPressed,
              ]}
              onPress={handleAddition}
              disabled={isCreating || isBulkCreating || !timeValidation.isValid}
            >
              {isCreating || isBulkCreating ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Check size={20} color="#FFF" />
                  <Text style={styles.submitBtnText}>
                    {isMultiDate
                      ? t("instructor.availability.overrides.saveAdditionMulti")
                      : t("instructor.availability.overrides.saveAddition")}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        );

      case "timeSlot":
        return (
          <View style={styles.content}>
            {/* Header with time range summary */}
            <View style={[styles.formHeader, { backgroundColor: `${colors.warning}10` }]}>
              <Coffee size={22} color={colors.warning} />
              <View style={styles.formHeaderContent}>
                <Text style={[styles.formTitle, { color: colors.warning }]}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.blockTimeSlotMulti")
                    : t("instructor.availability.overrides.blockTimeSlot")}
                </Text>
                <View
                  style={[
                    styles.timeRangeSummary,
                    { backgroundColor: `${colors.warning}20`, borderColor: `${colors.warning}40` },
                  ]}
                >
                  <Text style={styles.timeRangeSummaryText}>
                    {fromTime} → {tillTime}
                    {calculateDuration(fromTime, tillTime) && (
                      <Text style={[styles.durationText, { color: colors.warning }]}>
                        {" "}
                        ({calculateDuration(fromTime, tillTime)})
                      </Text>
                    )}
                  </Text>
                </View>
              </View>
            </View>

            {/* Reason selection label */}
            <Text style={styles.sectionLabel}>
              {t("instructor.availability.overrides.selectReason")} *
            </Text>

            {/* Reason chips - time slot specific reasons */}
            <View style={styles.reasonChipsContainer}>
              {TIME_SLOT_REASON_OPTIONS.map((option) => (
                <ReasonChip
                  key={option.value}
                  reason={option.value}
                  icon={option.icon}
                  isSelected={selectedReason === option.value}
                  onSelect={handleReasonSelect}
                  label={getReasonLabel(option.value)}
                  styles={styles}
                  textSecondaryColor={colors.textSecondary}
                />
              ))}
            </View>

            {/* Custom reason input (only when OTHER is selected) */}
            {selectedReason === "OTHER" && (
              <Animated.View style={styles.inputGroup}>
                <TextInput
                  style={styles.textInput}
                  value={customReason}
                  onChangeText={setCustomReason}
                  placeholder={t("instructor.availability.overrides.customReasonPlaceholder")}
                  placeholderTextColor={colors.textTertiary}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                />
              </Animated.View>
            )}

            {/* Real-time validation error */}
            {!timeValidation.isValid && (
              <View style={styles.inlineError}>
                <AlertCircle size={14} color={colors.error} />
                <Text style={styles.inlineErrorText}>{timeValidation.message}</Text>
              </View>
            )}

            {/* Side-by-side time pickers */}
            <View style={styles.timePickersRow}>
              <TimePickerColumn
                label={t("instructor.availability.overrides.fromTime")}
                value={fromTime}
                onChange={setFromTime}
                icon={<Sun size={14} color={colors.warning} />}
                styles={styles}
                primaryColor={colors.primary}
                isTimeBlocked={isTimeSlotBlocked}
                disabledColor={colors.textTertiary}
              />
              <View style={styles.timePickerDivider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>{t("instructor.availability.timeTo")}</Text>
                <View style={styles.dividerLine} />
              </View>
              <TimePickerColumn
                label={t("instructor.availability.overrides.tillTime")}
                value={tillTime}
                onChange={setTillTime}
                icon={<Moon size={14} color={colors.warning} />}
                styles={styles}
                primaryColor={colors.primary}
                isTimeBlocked={isTimeSlotBlocked}
                disabledColor={colors.textTertiary}
              />
            </View>

            {/* Recurrence toggle (only in multi-date mode) */}
            {isMultiDate && (
              <View style={styles.recurrenceContainer}>
                <Pressable
                  style={styles.recurrenceToggle}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRepeatWeekly(!repeatWeekly);
                  }}
                >
                  <CalendarRange size={18} color={colors.textSecondary} />
                  <Text style={styles.recurrenceLabel}>
                    {t("instructor.availability.overrides.repeatWeekly")}
                  </Text>
                  <View
                    style={[styles.recurrenceSwitch, repeatWeekly && styles.recurrenceSwitchActive]}
                  >
                    <View
                      style={[
                        styles.recurrenceSwitchThumb,
                        repeatWeekly && styles.recurrenceSwitchThumbActive,
                      ]}
                    />
                  </View>
                </Pressable>

                {repeatWeekly && (
                  <Animated.View style={styles.weeksStepper}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks <= 1 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.max(1, repeatWeeks - 1));
                      }}
                      disabled={repeatWeeks <= 1}
                    >
                      <Minus size={18} color={repeatWeeks <= 1 ? colors.border : colors.text} />
                    </Pressable>
                    <Text style={styles.weeksText}>
                      {repeatWeeks} {t("instructor.availability.overrides.weeks")}
                    </Text>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks >= 12 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.min(12, repeatWeeks + 1));
                      }}
                      disabled={repeatWeeks >= 12}
                    >
                      <Plus size={18} color={repeatWeeks >= 12 ? colors.border : colors.text} />
                    </Pressable>
                  </Animated.View>
                )}
              </View>
            )}

            {/* Submit */}
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: isTimeSlotFormValid ? colors.warning : colors.border },
                pressed && isTimeSlotFormValid && styles.submitBtnPressed,
              ]}
              onPress={handleTimeSlotBlock}
              disabled={isCreating || isBulkCreating || isCheckingConflicts || !isTimeSlotFormValid}
            >
              {isCreating || isBulkCreating || isCheckingConflicts ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Check size={20} color="#FFF" />
                  <Text style={styles.submitBtnText}>
                    {isMultiDate
                      ? t("instructor.availability.overrides.saveTimeSlotBlockMulti")
                      : t("instructor.availability.overrides.saveTimeSlotBlock")}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        );

      case "scheduleAdjustment": {
        // Get the blocked time range for display in header
        const blockedRange = getScheduleAdjustmentBlockedRange();
        const hasWorkingHours = dayWorkingHours && dayWorkingHours.is_available;

        return (
          <View style={styles.content}>
            {/* Header with time range summary */}
            <View style={[styles.formHeader, { backgroundColor: `${colors.info}10` }]}>
              <ClockArrowUp size={22} color={colors.info} />
              <View style={styles.formHeaderContent}>
                <Text style={[styles.formTitle, { color: colors.info }]}>
                  {isMultiDate
                    ? t("instructor.availability.overrides.scheduleAdjustmentMulti")
                    : t("instructor.availability.overrides.scheduleAdjustment")}
                </Text>
                {blockedRange && (
                  <View
                    style={[
                      styles.timeRangeSummary,
                      { backgroundColor: `${colors.info}20`, borderColor: `${colors.info}40` },
                    ]}
                  >
                    <Text style={styles.timeRangeSummaryText}>
                      {selectedReason === "LATE_START"
                        ? `${t("instructor.availability.overrides.startAt")} ${scheduleAdjustmentTime}`
                        : `${t("instructor.availability.overrides.finishAt")} ${scheduleAdjustmentTime}`}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Warning if no working hours configured for this day */}
            {!hasWorkingHours && (
              <View style={[styles.inlineError, { backgroundColor: `${colors.warning}10` }]}>
                <AlertCircle size={14} color={colors.warning} />
                <Text style={[styles.inlineErrorText, { color: colors.warning }]}>
                  {t("instructor.availability.overrides.noWorkingHoursConfigured")}
                </Text>
              </View>
            )}

            {/* Show normal working hours info */}
            {hasWorkingHours && (
              <View
                style={[
                  styles.infoBox,
                  { backgroundColor: `${colors.info}10`, borderColor: `${colors.info}30` },
                ]}
              >
                <Clock size={16} color={colors.info} />
                <Text style={[styles.infoBoxText, { color: colors.info }]}>
                  {t("instructor.availability.overrides.normalHours")}: {dayWorkingHours.from_time}{" "}
                  - {dayWorkingHours.till_time}
                </Text>
              </View>
            )}

            {/* Reason selection label */}
            <Text style={styles.sectionLabel}>
              {t("instructor.availability.overrides.selectReason")} *
            </Text>

            {/* Reason chips - schedule adjustment specific reasons */}
            <View style={styles.reasonChipsContainer}>
              {SCHEDULE_ADJUSTMENT_OPTIONS.map((option) => (
                <ReasonChip
                  key={option.value}
                  reason={option.value}
                  icon={option.icon}
                  isSelected={selectedReason === option.value}
                  onSelect={(reason) => {
                    handleReasonSelect(reason);
                    // Reset selected time when switching reason
                    setScheduleAdjustmentTime(null);
                  }}
                  label={getReasonLabel(option.value)}
                  styles={styles}
                  textSecondaryColor={colors.textSecondary}
                />
              ))}
            </View>

            {/* Time selection hint based on reason */}
            {selectedReason === "LATE_START" && hasWorkingHours && (
              <Text style={styles.hintText}>
                {t("instructor.availability.overrides.lateStartHint", {
                  normalStart: dayWorkingHours.from_time,
                })}
              </Text>
            )}
            {selectedReason === "EARLY_FINISH" && hasWorkingHours && (
              <Text style={styles.hintText}>
                {t("instructor.availability.overrides.earlyFinishHint", {
                  normalEnd: dayWorkingHours.till_time,
                })}
              </Text>
            )}

            {/* Single time picker - only show when reason is selected and working hours exist */}
            {selectedReason && hasWorkingHours && (
              <View style={styles.singleTimePickerContainer}>
                <TimePickerColumn
                  label={
                    selectedReason === "LATE_START"
                      ? t("instructor.availability.overrides.startWorkingAt")
                      : t("instructor.availability.overrides.finishWorkingAt")
                  }
                  value={scheduleAdjustmentTime || ""}
                  onChange={setScheduleAdjustmentTime}
                  icon={
                    selectedReason === "LATE_START" ? (
                      <ClockArrowUp size={14} color={colors.info} />
                    ) : (
                      <ClockArrowDown size={14} color={colors.info} />
                    )
                  }
                  styles={styles}
                  primaryColor={colors.info}
                  timeSlots={
                    selectedReason === "LATE_START" ? lateStartTimeSlots : earlyFinishTimeSlots
                  }
                  isTimeBlocked={isTimeSlotBlocked}
                  disabledColor={colors.textTertiary}
                />
              </View>
            )}

            {/* Show what will be blocked */}
            {blockedRange && (
              <View
                style={[
                  styles.infoBox,
                  { backgroundColor: `${colors.error}10`, borderColor: `${colors.error}30` },
                ]}
              >
                <Ban size={16} color={colors.error} />
                <Text style={[styles.infoBoxText, { color: colors.error }]}>
                  {t("instructor.availability.overrides.willBlock")}: {blockedRange.from_time} -{" "}
                  {blockedRange.till_time}
                </Text>
              </View>
            )}

            {/* Recurrence toggle (only in multi-date mode) */}
            {isMultiDate && (
              <View style={styles.recurrenceContainer}>
                <Pressable
                  style={styles.recurrenceToggle}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRepeatWeekly(!repeatWeekly);
                  }}
                >
                  <CalendarRange size={18} color={colors.textSecondary} />
                  <Text style={styles.recurrenceLabel}>
                    {t("instructor.availability.overrides.repeatWeekly")}
                  </Text>
                  <View
                    style={[styles.recurrenceSwitch, repeatWeekly && styles.recurrenceSwitchActive]}
                  >
                    <View
                      style={[
                        styles.recurrenceSwitchThumb,
                        repeatWeekly && styles.recurrenceSwitchThumbActive,
                      ]}
                    />
                  </View>
                </Pressable>

                {repeatWeekly && (
                  <Animated.View style={styles.weeksStepper}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks <= 1 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.max(1, repeatWeeks - 1));
                      }}
                      disabled={repeatWeeks <= 1}
                    >
                      <Minus size={18} color={repeatWeeks <= 1 ? colors.border : colors.text} />
                    </Pressable>
                    <Text style={styles.weeksText}>
                      {repeatWeeks} {t("instructor.availability.overrides.weeks")}
                    </Text>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks >= 12 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.min(12, repeatWeeks + 1));
                      }}
                      disabled={repeatWeeks >= 12}
                    >
                      <Plus size={18} color={repeatWeeks >= 12 ? colors.border : colors.text} />
                    </Pressable>
                  </Animated.View>
                )}
              </View>
            )}

            {/* Submit */}
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: isScheduleAdjustmentFormValid ? colors.info : colors.border },
                pressed && isScheduleAdjustmentFormValid && styles.submitBtnPressed,
              ]}
              onPress={handleScheduleAdjustment}
              disabled={
                isCreating ||
                isBulkCreating ||
                isCheckingConflicts ||
                !isScheduleAdjustmentFormValid
              }
            >
              {isCreating || isBulkCreating || isCheckingConflicts ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Check size={20} color="#FFF" />
                  <Text style={styles.submitBtnText}>
                    {isMultiDate
                      ? t("instructor.availability.overrides.saveScheduleAdjustmentMulti")
                      : t("instructor.availability.overrides.saveScheduleAdjustment")}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        );
      }

      case "lessonRestriction":
        return (
          <View style={styles.content}>
            {/* Header */}
            <View style={[styles.formHeader, { backgroundColor: `${colors.primary}10` }]}>
              <Car size={22} color={colors.primary} />
              <Text style={[styles.formTitle, { color: colors.primary }]}>
                {isMultiDate
                  ? t("instructor.availability.overrides.lessonTypeRestrictionMulti")
                  : t("instructor.availability.overrides.lessonTypeRestriction")}
              </Text>
            </View>

            {/* Reason selection label */}
            <Text style={styles.sectionLabel}>
              {t("instructor.availability.overrides.selectReason")} *
            </Text>

            {/* Reason chips - lesson type restriction specific */}
            <View style={styles.reasonChipsContainer}>
              {LESSON_TYPE_RESTRICTION_OPTIONS.map((option) => (
                <ReasonChip
                  key={option.value}
                  reason={option.value}
                  icon={option.icon}
                  isSelected={selectedReason === option.value}
                  onSelect={handleReasonSelect}
                  label={getReasonLabel(option.value)}
                  styles={styles}
                  textSecondaryColor={colors.textSecondary}
                />
              ))}
            </View>

            {/* Info about what lesson types are allowed */}
            {selectedReason === "VEHICLE_UNAVAILABLE" && (
              <View
                style={[
                  styles.infoBox,
                  { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` },
                ]}
              >
                <BookOpen size={16} color={colors.primary} />
                <Text style={[styles.infoBoxText, { color: colors.primary }]}>
                  {t("instructor.availability.overrides.vehicleUnavailableDesc")}
                </Text>
              </View>
            )}
            {selectedReason === "THEORY_ONLY" && (
              <View
                style={[
                  styles.infoBox,
                  { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30` },
                ]}
              >
                <BookOpen size={16} color={colors.primary} />
                <Text style={[styles.infoBoxText, { color: colors.primary }]}>
                  {t("instructor.availability.overrides.theoryOnlyDesc")}
                </Text>
              </View>
            )}

            {/* Hint message */}
            {selectedReason === null && (
              <Text style={styles.hintText}>
                {t("instructor.availability.overrides.reasonRequired")}
              </Text>
            )}

            {/* Recurrence toggle (only in multi-date mode) */}
            {isMultiDate && (
              <View style={styles.recurrenceContainer}>
                <Pressable
                  style={styles.recurrenceToggle}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRepeatWeekly(!repeatWeekly);
                  }}
                >
                  <CalendarRange size={18} color={colors.textSecondary} />
                  <Text style={styles.recurrenceLabel}>
                    {t("instructor.availability.overrides.repeatWeekly")}
                  </Text>
                  <View
                    style={[styles.recurrenceSwitch, repeatWeekly && styles.recurrenceSwitchActive]}
                  >
                    <View
                      style={[
                        styles.recurrenceSwitchThumb,
                        repeatWeekly && styles.recurrenceSwitchThumbActive,
                      ]}
                    />
                  </View>
                </Pressable>

                {repeatWeekly && (
                  <Animated.View style={styles.weeksStepper}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks <= 1 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.max(1, repeatWeeks - 1));
                      }}
                      disabled={repeatWeeks <= 1}
                    >
                      <Minus size={18} color={repeatWeeks <= 1 ? colors.border : colors.text} />
                    </Pressable>
                    <Text style={styles.weeksText}>
                      {repeatWeeks} {t("instructor.availability.overrides.weeks")}
                    </Text>
                    <Pressable
                      style={({ pressed }) => [
                        styles.stepperButton,
                        repeatWeeks >= 12 && styles.stepperButtonDisabled,
                        pressed && styles.stepperButtonPressed,
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setRepeatWeeks(Math.min(12, repeatWeeks + 1));
                      }}
                      disabled={repeatWeeks >= 12}
                    >
                      <Plus size={18} color={repeatWeeks >= 12 ? colors.border : colors.text} />
                    </Pressable>
                  </Animated.View>
                )}
              </View>
            )}

            {/* Submit */}
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: selectedReason ? colors.primary : colors.border },
                pressed && selectedReason && styles.submitBtnPressed,
              ]}
              onPress={handleLessonRestriction}
              disabled={isCreating || isBulkCreating || !selectedReason}
            >
              {isCreating || isBulkCreating ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Check size={20} color="#FFF" />
                  <Text style={styles.submitBtnText}>
                    {isMultiDate
                      ? t("instructor.availability.overrides.saveLessonRestrictionMulti")
                      : t("instructor.availability.overrides.saveLessonRestriction")}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        );

      default:
        // Fallback to select mode content
        return (
          <View style={styles.content}>
            <Text style={styles.selectHint}>
              {t("instructor.availability.overrides.noOverridesDesc")}
            </Text>
          </View>
        );
    }
  };

  return (
    <>
      <BottomSheet visible={visible} onClose={onClose} title={formattedHeader} showHandle>
        {renderContent()}
      </BottomSheet>
      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </>
  );
}

const useSheetStyles = createThemedStyles((colors) => ({
  content: {
    gap: spacing[3],
  },

  // Select mode
  selectHint: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing[2],
    lineHeight: 20,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[4],
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    gap: spacing[4],
  },
  optionCardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  optionIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  optionTextWrap: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  optionDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  // View mode
  existingCard: {
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background,
    borderWidth: 1.5,
  },
  existingCardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  existingCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  existingCardContent: {
    flex: 1,
  },
  existingCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  existingCardReason: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  deleteBtn: {
    padding: spacing[3],
    borderRadius: borderRadius.md,
  },
  deleteBtnPressed: {
    backgroundColor: `${colors.error}10`,
  },
  addMoreRow: {
    flexDirection: "row",
    gap: spacing[3],
    marginTop: spacing[2],
  },
  addMoreBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    padding: spacing[4],
    borderRadius: borderRadius.lg,
  },
  addMoreBtnPressed: {
    opacity: 0.7,
  },
  addMoreBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  // Single "Add Override" button (replaces 2-button row)
  addOverrideBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    backgroundColor: `${colors.primary}10`,
    borderWidth: 1.5,
    borderColor: `${colors.primary}30`,
    borderStyle: "dashed",
    marginTop: spacing[2],
  },
  addOverrideBtnPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  addOverrideBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.primary,
  },

  // Form mode
  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: borderRadius.lg,
  },
  formTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  formHeaderContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timeRangeSummary: {
    backgroundColor: `${colors.success}20`,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: `${colors.success}40`,
  },
  timeRangeSummaryText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  durationText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.success,
    opacity: 0.8,
  },
  // Quick time presets
  presetsContainer: {
    marginTop: spacing[3],
  },
  presetsLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: spacing[2],
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  presetsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  presetChipSelected: {
    backgroundColor: `${colors.success}15`,
    borderColor: colors.success,
  },
  presetChipPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.97 }],
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  presetChipTextSelected: {
    color: colors.success,
    fontWeight: "600",
  },
  // Recent time selections
  recentContainer: {
    marginTop: spacing[2],
  },
  recentLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textTertiary,
    marginBottom: spacing[2],
  },
  recentRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
  },
  recentChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  recentChipSelected: {
    backgroundColor: `${colors.primary}10`,
    borderColor: colors.primary,
  },
  recentChipPressed: {
    opacity: 0.7,
  },
  recentChipText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  recentChipTextSelected: {
    color: colors.primary,
    fontWeight: "500",
  },
  // Inline validation error
  inlineError: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    backgroundColor: `${colors.error}10`,
    borderRadius: borderRadius.md,
    marginTop: spacing[2],
  },
  inlineErrorText: {
    fontSize: 13,
    color: colors.error,
    fontWeight: "500",
    flex: 1,
  },
  // Time pickers row (matching weekly availability UI)
  timePickersRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: spacing[3],
  },
  // Single time picker container (for schedule adjustments)
  singleTimePickerContainer: {
    marginTop: spacing[3],
  },
  timePickerContainer: {
    flex: 1,
  },
  timePickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  timePickerLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  timePickerScroll: {
    maxHeight: 280,
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
  },
  timePickerContent: {
    padding: spacing[1],
  },
  timePickerDivider: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing[2],
    paddingTop: spacing[8],
  },
  dividerLine: {
    width: 1,
    height: 20,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginVertical: spacing[1],
  },
  timeOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.md,
    marginBottom: spacing[1],
  },
  timeOptionSelected: {
    backgroundColor: `${colors.primary}15`,
  },
  timeOptionDisabled: {
    backgroundColor: `${colors.border}30`,
    opacity: 0.6,
  },
  timeOptionText: {
    fontSize: 15,
    color: colors.text,
  },
  timeOptionTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  timeOptionTextDisabled: {
    color: colors.textTertiary,
    textDecorationLine: "line-through",
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginTop: spacing[2],
  },
  inputGroup: {
    marginTop: spacing[2],
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: spacing[2],
  },
  textInput: {
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    fontSize: 16,
    color: colors.text,
    minHeight: 120,
    textAlignVertical: "top",
    lineHeight: 22,
  },
  textInputCompact: {
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing[3],
    fontSize: 15,
    color: colors.text,
    minHeight: 60,
    textAlignVertical: "top",
    lineHeight: 20,
  },
  hintText: {
    fontSize: 13,
    color: colors.textTertiary,
    fontStyle: "italic",
  },

  // Reason chips - larger and more prominent
  reasonChipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[3],
    marginTop: spacing[3],
  },
  reasonChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    minWidth: "47%",
  },
  reasonChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  reasonChipIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.primary}10`,
    alignItems: "center",
    justifyContent: "center",
  },
  reasonChipIconWrapSelected: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  reasonChipText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  reasonChipTextSelected: {
    color: "#FFFFFF",
  },

  // Recurrence toggle
  recurrenceContainer: {
    marginTop: spacing[4],
    padding: spacing[4],
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
  },
  recurrenceToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
  },
  recurrenceLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: colors.text,
  },
  recurrenceSwitch: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.border,
    padding: 2,
    justifyContent: "center",
  },
  recurrenceSwitchActive: {
    backgroundColor: colors.primary,
  },
  recurrenceSwitchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  recurrenceSwitchThumbActive: {
    alignSelf: "flex-end",
  },
  weeksStepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[4],
    marginTop: spacing[4],
    paddingTop: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stepperButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  stepperButtonDisabled: {
    opacity: 0.5,
  },
  stepperButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  weeksText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    minWidth: 80,
    textAlign: "center",
  },

  errorText: {
    fontSize: 14,
    color: colors.error,
    marginTop: spacing[1],
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    marginTop: spacing[4],
  },
  submitBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFF",
  },

  // Info box for lesson type restrictions
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    marginTop: spacing[2],
  },
  infoBoxText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
}));

export default OverrideDateSheet;
