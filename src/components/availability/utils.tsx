/**
 * Availability Components - Shared Utilities
 * Common patterns, types, and helper functions for availability-related components
 */

import { useMemo, useCallback, useRef } from "react";
import { Animated } from "react-native";
import { format, parseISO, isToday, isTomorrow } from "date-fns";
import { de, enUS, type Locale } from "date-fns/locale";
import {
  Ban,
  Clock,
  Palmtree,
  Thermometer,
  User,
  GraduationCap,
  Calendar,
  Edit3,
  Coffee,
  CalendarClock,
  Car,
  BookOpen,
  ClockArrowUp,
  ClockArrowDown,
} from "lucide-react-native";

import type { AvailabilityOverride, BlockReason } from "@/types/availability-override";
import {
  isTimeSlotBlockReason,
  isScheduleAdjustmentReason,
  isLessonTypeRestrictionReason,
} from "@/types/availability-override";
import { ANIMATION_DURATION, ANIMATION_EASING, createSpringAnimation } from "@/utils/animations";

// ============================================================================
// TYPES
// ============================================================================

/** Locale type for the app (German or English) */
export type AppLocale = "de" | "en";

/** Translation function type */
export type TranslationFn = (key: string, params?: Record<string, string | number>) => string;

/** Color palette from useStyles */
export interface ThemeColors {
  text: string;
  textSecondary: string;
  textTertiary: string;
  primary: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  background: string;
  surface: string;
  card: string;
  border: string;
}

/** Display info for override items */
export interface OverrideDisplayInfo {
  icon: React.ReactNode;
  iconBgColor: string;
  badgeColor: string;
  badgeTextColor: string;
  badgeText: string;
  detailText: string;
}

/** Display info for block type overrides */
export interface BlockDisplayInfo {
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}

/** Day working hours from weekly availability */
export interface DayWorkingHours {
  from_time: string;
  till_time: string;
  is_available: boolean;
}

/** Blocked time info for time pickers */
export interface BlockedTimeInfo {
  isBlocked: boolean;
  reason?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

/** Day names for calendar in German */
export const DAY_NAMES_DE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"] as const;

/** Day names for calendar in English */
export const DAY_NAMES_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** Full month names in German */
export const MONTH_NAMES_DE = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
] as const;

/** Full month names in English */
export const MONTH_NAMES_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** Short month names in German */
export const MONTH_NAMES_SHORT_DE = [
  "Jan",
  "Feb",
  "Mär",
  "Apr",
  "Mai",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Okt",
  "Nov",
  "Dez",
] as const;

/** Short month names in English */
export const MONTH_NAMES_SHORT_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** Standard time slots for selection (30-minute intervals) */
export const TIME_SLOTS = [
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
] as const;

/** Full day block reason options with icons */
export const FULL_DAY_REASON_OPTIONS: ReadonlyArray<{ value: BlockReason; icon: typeof Palmtree }> =
  [
    { value: "VACATION", icon: Palmtree },
    { value: "SICK_LEAVE", icon: Thermometer },
    { value: "PERSONAL_DAY", icon: User },
    { value: "TRAINING", icon: GraduationCap },
    { value: "PUBLIC_HOLIDAY", icon: Calendar },
    { value: "OTHER", icon: Edit3 },
  ];

/** Time slot block reason options */
export const TIME_SLOT_REASON_OPTIONS: ReadonlyArray<{ value: BlockReason; icon: typeof Coffee }> =
  [
    { value: "LUNCH_BREAK", icon: Coffee },
    { value: "APPOINTMENT", icon: CalendarClock },
    { value: "BREAK", icon: Coffee },
    { value: "OTHER", icon: Edit3 },
  ];

/** Schedule adjustment reason options */
export const SCHEDULE_ADJUSTMENT_OPTIONS: ReadonlyArray<{
  value: BlockReason;
  icon: typeof ClockArrowUp;
}> = [
  { value: "LATE_START", icon: ClockArrowUp },
  { value: "EARLY_FINISH", icon: ClockArrowDown },
];

/** Lesson type restriction reason options */
export const LESSON_TYPE_RESTRICTION_OPTIONS: ReadonlyArray<{
  value: BlockReason;
  icon: typeof Car;
}> = [
  { value: "VEHICLE_UNAVAILABLE", icon: Car },
  { value: "THEORY_ONLY", icon: BookOpen },
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Compare two dates ignoring time
 */
export function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear()
  );
}

/**
 * Get localized day names based on locale
 */
export function getDayNames(locale: AppLocale): readonly string[] {
  return locale === "de" ? DAY_NAMES_DE : DAY_NAMES_EN;
}

/**
 * Get localized month names based on locale
 */
export function getMonthNames(locale: AppLocale): readonly string[] {
  return locale === "de" ? MONTH_NAMES_DE : MONTH_NAMES_EN;
}

/**
 * Get localized short month names based on locale
 */
export function getShortMonthNames(locale: AppLocale): readonly string[] {
  return locale === "de" ? MONTH_NAMES_SHORT_DE : MONTH_NAMES_SHORT_EN;
}

/**
 * Get date-fns locale object
 */
export function getDateFnsLocale(locale: AppLocale): Locale {
  return locale === "de" ? de : enUS;
}

/**
 * Format date string for override list display
 */
export function formatOverrideDate(dateStr: string, locale: AppLocale): string {
  const date = parseISO(dateStr);
  const dateLocale = getDateFnsLocale(locale);

  if (isToday(date)) {
    return locale === "de" ? "Heute" : "Today";
  }
  if (isTomorrow(date)) {
    return locale === "de" ? "Morgen" : "Tomorrow";
  }
  return format(date, "EEE, d. MMM", { locale: dateLocale });
}

/**
 * Calculate duration between two time strings
 * Returns formatted string like "2h" or "1h 30m"
 */
export function calculateDuration(from: string, till: string): string {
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
}

/**
 * Check if a date is in the past (before today)
 */
export function isPastDate(date: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const checkDate = new Date(date);
  checkDate.setHours(0, 0, 0, 0);
  return checkDate < today;
}

/**
 * Generate calendar days array for a given month
 * Returns array with null for empty cells before first day
 */
export function generateCalendarDays(year: number, month: number): (number | null)[] {
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();
  const startingDay = firstDayOfMonth.getDay();

  const days: (number | null)[] = [];

  // Add empty cells for days before the first day of the month
  for (let i = 0; i < startingDay; i++) {
    days.push(null);
  }

  // Add days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(day);
  }

  return days;
}

/**
 * Generate year range for calendar picker
 */
export function generateYearRange(
  currentYear: number,
  yearsBack: number = 2,
  yearsForward: number = 3
): number[] {
  const years: number[] = [];
  for (let y = currentYear - yearsBack; y <= currentYear + yearsForward; y++) {
    years.push(y);
  }
  return years;
}

// ============================================================================
// DISPLAY INFO FUNCTIONS
// ============================================================================

/**
 * Get display info for an override based on its type and block reason
 * Used for rendering override items in lists
 */
export function getOverrideDisplayInfo(
  override: AvailabilityOverride,
  colors: ThemeColors,
  t: TranslationFn,
  locale: AppLocale
): OverrideDisplayInfo {
  // Addition type
  if (override.type === "ADDITION") {
    return {
      icon: <Clock size={20} color={colors.success} />,
      iconBgColor: `${colors.success}20`,
      badgeColor: `${colors.success}15`,
      badgeTextColor: colors.success,
      badgeText: t("instructor.availability.overrides.addition"),
      detailText: `${override.from_time} - ${override.till_time}`,
    };
  }

  const reason = override.block_reason;

  // Time slot blocks (partial day)
  if (isTimeSlotBlockReason(reason)) {
    const reasonLabel = reason
      ? t(`instructor.availability.overrides.reasons.${reason}`)
      : t("instructor.availability.overrides.blocked");
    return {
      icon: <Coffee size={20} color={colors.warning} />,
      iconBgColor: `${colors.warning}20`,
      badgeColor: `${colors.warning}15`,
      badgeTextColor: colors.warning,
      badgeText: reasonLabel,
      detailText:
        override.from_time && override.till_time
          ? `${override.from_time} - ${override.till_time}`
          : override.reason || reasonLabel,
    };
  }

  // Schedule adjustments (late start / early finish)
  if (isScheduleAdjustmentReason(reason)) {
    const isLateStart = reason === "LATE_START";
    const reasonLabel = t(`instructor.availability.overrides.reasons.${reason}`);
    return {
      icon: isLateStart ? (
        <ClockArrowUp size={20} color={colors.info} />
      ) : (
        <ClockArrowDown size={20} color={colors.info} />
      ),
      iconBgColor: `${colors.info}20`,
      badgeColor: `${colors.info}15`,
      badgeTextColor: colors.info,
      badgeText: reasonLabel,
      detailText:
        override.from_time && override.till_time
          ? `${locale === "de" ? "Blockiert" : "Blocked"}: ${override.from_time} - ${override.till_time}`
          : override.reason || reasonLabel,
    };
  }

  // Lesson type restrictions
  if (isLessonTypeRestrictionReason(reason)) {
    const isVehicleUnavailable = reason === "VEHICLE_UNAVAILABLE";
    const reasonLabel = t(`instructor.availability.overrides.reasons.${reason}`);
    return {
      icon: isVehicleUnavailable ? (
        <Car size={20} color={colors.primary} />
      ) : (
        <BookOpen size={20} color={colors.primary} />
      ),
      iconBgColor: `${colors.primary}20`,
      badgeColor: `${colors.primary}15`,
      badgeTextColor: colors.primary,
      badgeText: reasonLabel,
      detailText: isVehicleUnavailable
        ? locale === "de"
          ? "Nur Theorie & Simulator"
          : "Theory & Simulator only"
        : locale === "de"
          ? "Nur Theoriestunden"
          : "Theory lessons only",
    };
  }

  // Full day blocks (vacation, sick leave, etc.)
  const reasonLabel = reason
    ? t(`instructor.availability.overrides.reasons.${reason}`)
    : t("instructor.availability.overrides.blocked");
  return {
    icon:
      reason === "PUBLIC_HOLIDAY" ? (
        <Calendar size={20} color={colors.error} />
      ) : (
        <Ban size={20} color={colors.error} />
      ),
    iconBgColor: `${colors.error}20`,
    badgeColor: `${colors.error}15`,
    badgeTextColor: colors.error,
    badgeText: reasonLabel,
    detailText:
      override.reason || (locale === "de" ? "Ganzer Tag blockiert" : "Entire day blocked"),
  };
}

/**
 * Get display info for a block override (used in OverrideDateSheet)
 * Simpler version focused on icon and color
 */
export function getBlockDisplayInfo(
  override: AvailabilityOverride,
  colors: Pick<ThemeColors, "error" | "warning" | "info" | "primary" | "success">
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

// ============================================================================
// ANIMATION HOOKS
// ============================================================================

/**
 * Hook for press animation feedback
 * Returns scale animated value and press handlers
 */
export function usePressAnimation(enabled: boolean = true) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    if (!enabled) return;
    createSpringAnimation(scaleAnim, 0.95, { friction: 8 }).start();
  }, [enabled, scaleAnim]);

  const handlePressOut = useCallback(() => {
    if (!enabled) return;
    createSpringAnimation(scaleAnim, 1, { friction: 6 }).start();
  }, [enabled, scaleAnim]);

  return {
    scaleAnim,
    handlePressIn,
    handlePressOut,
    animatedStyle: { transform: [{ scale: scaleAnim }] },
  };
}

/**
 * Hook for entrance animation (fade in + slide up)
 * Commonly used in list items
 */
export function useEntranceAnimation(delay: number = 0) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const startAnimation = useCallback(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.normal,
        delay,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.normal,
        delay,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, delay]);

  return {
    fadeAnim,
    slideAnim,
    startAnimation,
    animatedStyle: {
      opacity: fadeAnim,
      transform: [{ translateY: slideAnim }],
    },
  };
}

/**
 * Hook for month change animation (slide left/right)
 */
export function useMonthChangeAnimation() {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  const animateMonthChange = useCallback(
    (direction: "left" | "right", callback: () => void) => {
      const toValue = direction === "left" ? 50 : -50;

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue,
          duration: 120,
          useNativeDriver: true,
        }),
      ]).start(() => {
        callback();
        slideAnim.setValue(-toValue);
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.spring(slideAnim, {
            toValue: 0,
            friction: 8,
            tension: 60,
            useNativeDriver: true,
          }),
        ]).start();
      });
    },
    [fadeAnim, slideAnim]
  );

  return {
    fadeAnim,
    slideAnim,
    animateMonthChange,
    animatedStyle: {
      opacity: fadeAnim,
      transform: [{ translateX: slideAnim }],
    },
  };
}

/**
 * Hook for modal animation (fade + scale)
 */
export function useModalAnimation() {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const open = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const close = useCallback(
    (onComplete?: () => void) => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(onComplete);
    },
    [fadeAnim]
  );

  const scaleInterpolation = useMemo(
    () =>
      fadeAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.9, 1],
      }),
    [fadeAnim]
  );

  return {
    fadeAnim,
    scaleInterpolation,
    open,
    close,
    overlayStyle: { opacity: fadeAnim },
    contentStyle: { transform: [{ scale: scaleInterpolation }] },
  };
}

// ============================================================================
// TIME PICKER UTILITIES
// ============================================================================

/**
 * Filter time slots for late start (after normal start time)
 */
export function getLateStartTimeSlots(
  normalStartTime: string,
  slots: readonly string[] = TIME_SLOTS
): string[] {
  return slots.filter((time) => time > normalStartTime);
}

/**
 * Filter time slots for early finish (before normal end time)
 */
export function getEarlyFinishTimeSlots(
  normalEndTime: string,
  slots: readonly string[] = TIME_SLOTS
): string[] {
  return slots.filter((time) => time < normalEndTime);
}

/**
 * Hook for managing blocked time ranges from existing overrides
 */
export function useBlockedTimeRanges(existingOverrides: AvailabilityOverride[], t: TranslationFn) {
  const blockedRanges = useMemo(() => {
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

  const isTimeSlotBlocked = useCallback(
    (time: string): BlockedTimeInfo => {
      for (const range of blockedRanges) {
        if (time >= range.from && time < range.till) {
          return { isBlocked: true, reason: range.reason };
        }
      }
      return { isBlocked: false };
    },
    [blockedRanges]
  );

  return { blockedRanges, isTimeSlotBlocked };
}
