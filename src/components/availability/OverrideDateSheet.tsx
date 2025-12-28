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
  Alert,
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
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { BottomSheet } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { getCurrentLocale, useTranslation } from "@/i18n";
import { checkConflicts } from "@/api/availability-override.api";
import type {
  AvailabilityOverride,
  CreateOverrideInput,
  BlockReason,
  BulkCreateOverrideInput,
  BulkCreateOverrideResponse,
} from "@/types/availability-override";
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

// Reason options with icons
const REASON_OPTIONS: { value: BlockReason; icon: typeof Palmtree }[] = [
  { value: "VACATION", icon: Palmtree },
  { value: "SICK_LEAVE", icon: Thermometer },
  { value: "PERSONAL_DAY", icon: User },
  { value: "TRAINING", icon: GraduationCap },
  { value: "PUBLIC_HOLIDAY", icon: Calendar },
  { value: "OTHER", icon: Edit3 },
];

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
}

type SheetMode = "select" | "block" | "addition" | "view";

/** Style keys used by extracted components */
interface SharedStyles {
  timeOption: StyleProp<ViewStyle>;
  timeOptionSelected: StyleProp<ViewStyle>;
  timeOptionText: StyleProp<TextStyle>;
  timeOptionTextSelected: StyleProp<TextStyle>;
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
  onSelect: () => void;
  styles: SharedStyles;
  primaryColor: string;
}

function TimeOptionItem({ time, isSelected, onSelect, styles, primaryColor }: TimeOptionProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={[styles.timeOption, isSelected && styles.timeOptionSelected]}
        onPress={() => {
          Haptics.selectionAsync();
          onSelect();
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <Text style={[styles.timeOptionText, isSelected && styles.timeOptionTextSelected]}>
          {time}
        </Text>
        {isSelected && <Check size={16} color={primaryColor} />}
      </Pressable>
    </Animated.View>
  );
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
}

function TimePickerColumn({ label, value, onChange, icon, styles, primaryColor }: TimePickerProps) {
  const scrollRef = useRef<ScrollView>(null);
  const initialValueRef = useRef(value);

  // Scroll to selected value on mount only
  useEffect(() => {
    const selectedIndex = TIME_SLOTS.indexOf(initialValueRef.current);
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
        {TIME_SLOTS.map((time) => (
          <TimeOptionItem
            key={time}
            time={time}
            isSelected={time === value}
            onSelect={() => onChange(time)}
            styles={styles}
            primaryColor={primaryColor}
          />
        ))}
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
}: OverrideDateSheetProps) {
  const styles = useSheetStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale() as "de" | "en";
  const dateLocale = locale === "de" ? de : enUS;

  // Determine if in multi-date mode
  const isMultiDate = dates.length > 0;
  const activeDates = isMultiDate ? dates : date ? [date] : [];

  // State
  const [mode, setMode] = useState<SheetMode>("select");
  const [selectedReason, setSelectedReason] = useState<BlockReason | null>(null);
  const [customReason, setCustomReason] = useState("");
  const [fromTime, setFromTime] = useState("09:00");
  const [tillTime, setTillTime] = useState("17:00");
  const [timeError, setTimeError] = useState<string | null>(null);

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
  const blockOverride = !isMultiDate ? existingOverrides.find((o) => o.type === "BLOCK") : null;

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
          Alert.alert(
            result.failed_count === 0 ? t("common.success") : t("common.warning"),
            t("instructor.availability.overrides.bulkResultDetail", {
              created: result.created_count,
              failed: result.failed_count,
              rejectedRequests: result.rejected_requests_count || 0,
            })
          );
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
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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

        Alert.alert(
          t("instructor.availability.overrides.conflictTitle"),
          t("instructor.availability.overrides.conflictMessage", {
            appointmentCount: totalAppointments,
            requestCount: totalRequests,
          }),
          [
            { text: t("common.cancel"), style: "cancel" },
            {
              text: t("instructor.availability.overrides.blockAnyway"),
              style: "destructive",
              onPress: () => executeBlock(),
            },
          ]
        );
        return;
      }

      // No conflicts, proceed directly
      executeBlock();
    } catch {
      setIsCheckingConflicts(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  // Submit addition (single only)
  const handleAddition = async () => {
    if (!date || !validateTime()) return;
    try {
      await onCreate({
        date: format(date, "yyyy-MM-dd"),
        type: "ADDITION",
        from_time: fromTime,
        till_time: tillTime,
        reason: customReason.trim() || undefined,
      });
      // Save to recent selections
      await saveTimeRange(fromTime, tillTime);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  // Delete override
  const handleDelete = (override: AvailabilityOverride) => {
    Alert.alert(
      t("instructor.availability.overrides.deleteConfirmTitle"),
      t("instructor.availability.overrides.deleteConfirmMessage"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: async () => {
            try {
              await onDelete(override.id);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              if (existingOverrides.length <= 1) {
                handleModeChange("select");
              }
            } catch {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            }
          },
        },
      ]
    );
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
            {/* Existing overrides */}
            {blockOverride && (
              <Animated.View style={[styles.existingCard, { borderColor: `${colors.error}40` }]}>
                <View style={styles.existingCardHeader}>
                  <View style={[styles.existingCardIcon, { backgroundColor: `${colors.error}15` }]}>
                    <Ban size={18} color={colors.error} />
                  </View>
                  <View style={styles.existingCardContent}>
                    <Text style={styles.existingCardTitle}>
                      {blockOverride.block_reason
                        ? getReasonLabel(blockOverride.block_reason as BlockReason)
                        : t("instructor.availability.overrides.blocked")}
                    </Text>
                    {blockOverride.reason && (
                      <Text style={styles.existingCardReason}>{blockOverride.reason}</Text>
                    )}
                  </View>
                  <Pressable
                    style={({ pressed }) => [styles.deleteBtn, pressed && styles.deleteBtnPressed]}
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
            )}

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

            {/* Add more if no block */}
            {!hasBlock && (
              <View style={styles.addMoreRow}>
                <Pressable
                  style={({ pressed }) => [
                    styles.addMoreBtn,
                    { backgroundColor: `${colors.error}10` },
                    pressed && styles.addMoreBtnPressed,
                  ]}
                  onPress={() => handleModeChange("block")}
                >
                  <Ban size={16} color={colors.error} />
                  <Text style={[styles.addMoreBtnText, { color: colors.error }]}>
                    {t("instructor.availability.overrides.blockDay")}
                  </Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.addMoreBtn,
                    { backgroundColor: `${colors.success}10` },
                    pressed && styles.addMoreBtnPressed,
                  ]}
                  onPress={() => handleModeChange("addition")}
                >
                  <Clock size={16} color={colors.success} />
                  <Text style={[styles.addMoreBtnText, { color: colors.success }]}>
                    {t("instructor.availability.overrides.addHours")}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        );

      case "select":
        return (
          <View style={styles.content}>
            <Text style={styles.selectHint}>
              {isMultiDate
                ? t("instructor.availability.overrides.multiSelectHint")
                : t("instructor.availability.overrides.noOverridesDesc")}
            </Text>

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

            {/* Addition option only for single date */}
            {!isMultiDate && (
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
                    {t("instructor.availability.overrides.addHours")}
                  </Text>
                  <Text style={styles.optionDesc}>
                    {t("instructor.availability.overrides.addHoursDesc")}
                  </Text>
                </View>
              </Pressable>
            )}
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
                  {t("instructor.availability.overrides.addHours")}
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

            {/* Submit */}
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: colors.success },
                pressed && styles.submitBtnPressed,
              ]}
              onPress={handleAddition}
              disabled={isCreating}
            >
              {isCreating ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Check size={20} color="#FFF" />
                  <Text style={styles.submitBtnText}>
                    {t("instructor.availability.overrides.saveAddition")}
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
    <BottomSheet visible={visible} onClose={onClose} title={formattedHeader} showHandle>
      {renderContent()}
    </BottomSheet>
  );
}

const useSheetStyles = createThemedStyles((colors) => ({
  content: {
    gap: spacing[4],
    minHeight: 150,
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
  timeOptionText: {
    fontSize: 15,
    color: colors.text,
  },
  timeOptionTextSelected: {
    color: colors.primary,
    fontWeight: "600",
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
}));

export default OverrideDateSheet;
