/**
 * LessonDatePicker Component
 * Custom calendar picker for instructor lesson booking with availability indicators
 */

import { useState, useMemo, useCallback, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  Dimensions,
  LayoutAnimation,
  Platform,
  UIManager,
  Animated,
} from "react-native";
import {
  ChevronLeft,
  ChevronRight,
  Ban,
  Palmtree,
  Thermometer,
  User,
  GraduationCap,
  Calendar,
  HelpCircle,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing } from "@/styles";
import { getCurrentLocale, useTranslation } from "@/i18n";
import type { BlockReason } from "@/types/booking";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Smooth spring animation config
const springConfig = {
  duration: 300,
  create: {
    type: LayoutAnimation.Types.spring,
    property: LayoutAnimation.Properties.opacity,
    springDamping: 0.85,
  },
  update: {
    type: LayoutAnimation.Types.spring,
    springDamping: 0.85,
  },
  delete: {
    type: LayoutAnimation.Types.spring,
    property: LayoutAnimation.Properties.opacity,
    springDamping: 0.85,
  },
};

// Day names based on locale
const DAY_NAMES_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_NAMES_DE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

// Month names based on locale
const MONTH_NAMES_EN = [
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
];
const MONTH_NAMES_DE = [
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
];

// Get icon for block reason
const getBlockReasonIcon = (reason: BlockReason | undefined, size: number, color: string) => {
  switch (reason) {
    case "VACATION":
      return <Palmtree size={size} color={color} />;
    case "SICK_LEAVE":
      return <Thermometer size={size} color={color} />;
    case "PERSONAL_DAY":
      return <User size={size} color={color} />;
    case "TRAINING":
      return <GraduationCap size={size} color={color} />;
    case "PUBLIC_HOLIDAY":
      return <Calendar size={size} color={color} />;
    case "OTHER":
      return <HelpCircle size={size} color={color} />;
    default:
      return <Ban size={size} color={color} />;
  }
};

interface DayAvailabilityInfo {
  isBlocked: boolean;
  blockReason?: BlockReason;
  availableSlotCount: number;
  hasData: boolean;
}

interface LessonDatePickerProps {
  /** Currently selected date */
  selectedDate: Date;
  /** Date selection handler */
  onSelectDate: (date: Date) => void;
  /** Function to get availability info for a date */
  getAvailabilityInfo?: (date: Date) => DayAvailabilityInfo;
  /** Minimum selectable date (default: today) */
  minDate?: Date;
  /** Maximum days ahead to allow selection (default: 90) */
  maxDaysAhead?: number;
  /** Loading state */
  isLoading?: boolean;
  /** Callback when displayed month changes (for prefetching availability data) */
  onMonthChange?: (year: number, month: number) => void;
}

export function LessonDatePicker({
  selectedDate,
  onSelectDate,
  getAvailabilityInfo,
  minDate,
  maxDaysAhead = 90,
  onMonthChange,
}: LessonDatePickerProps) {
  const styles = useCalendarStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale() as "de" | "en";

  const DAY_NAMES = locale === "de" ? DAY_NAMES_DE : DAY_NAMES_EN;
  const MONTH_NAMES = locale === "de" ? MONTH_NAMES_DE : MONTH_NAMES_EN;

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Calculate min date (default today)
  const effectiveMinDate = useMemo(() => {
    const min = minDate || new Date();
    min.setHours(0, 0, 0, 0);
    return min;
  }, [minDate]);

  // Calculate max date
  const maxDate = useMemo(() => {
    const max = new Date();
    max.setDate(max.getDate() + maxDaysAhead);
    max.setHours(23, 59, 59, 999);
    return max;
  }, [maxDaysAhead]);

  // Manage displayed month internally
  const [displayedMonth, setDisplayedMonth] = useState(() => {
    return { year: selectedDate.getFullYear(), month: selectedDate.getMonth() };
  });

  const year = displayedMonth.year;
  const month = displayedMonth.month;

  // Get first day of month and total days
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();
  const startingDay = firstDayOfMonth.getDay();

  // Calculate day cell size for perfect circles
  const calendarWidth = SCREEN_WIDTH - 64;
  const dayCellSize = Math.floor(calendarWidth / 7);

  // Generate calendar days
  const calendarDays = useMemo(() => {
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
  }, [startingDay, daysInMonth]);

  // Check if a day is today
  const isTodayDay = useCallback(
    (day: number) => {
      const today = new Date();
      return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
    },
    [month, year]
  );

  // Check if a day is selected
  const isSelectedDay = useCallback(
    (day: number) => {
      return (
        selectedDate.getDate() === day &&
        selectedDate.getMonth() === month &&
        selectedDate.getFullYear() === year
      );
    },
    [selectedDate, month, year]
  );

  // Check if date is before min date
  const isBeforeMinDate = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      date.setHours(0, 0, 0, 0);
      return date < effectiveMinDate;
    },
    [year, month, effectiveMinDate]
  );

  // Check if date is after max date
  const isAfterMaxDate = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      date.setHours(0, 0, 0, 0);
      return date > maxDate;
    },
    [year, month, maxDate]
  );

  // Get availability info for a day
  const getDayAvailability = useCallback(
    (day: number): DayAvailabilityInfo => {
      if (!getAvailabilityInfo) {
        return { isBlocked: false, availableSlotCount: 0, hasData: false };
      }
      const date = new Date(year, month, day);
      return getAvailabilityInfo(date);
    },
    [year, month, getAvailabilityInfo]
  );

  // Check if a day is disabled (past, future, or blocked)
  const isDayDisabled = useCallback(
    (day: number) => {
      if (isBeforeMinDate(day) || isAfterMaxDate(day)) return true;
      const availability = getDayAvailability(day);
      return availability.isBlocked;
    },
    [isBeforeMinDate, isAfterMaxDate, getDayAvailability]
  );

  // Animate month change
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

  // Check if can navigate to previous month
  const canGoPrev = useMemo(() => {
    const lastDayPrevMonth = new Date(year, month, 0);
    return lastDayPrevMonth >= effectiveMinDate;
  }, [year, month, effectiveMinDate]);

  // Check if can navigate to next month
  const canGoNext = useMemo(() => {
    const firstDayNextMonth = new Date(year, month + 1, 1);
    return firstDayNextMonth <= maxDate;
  }, [year, month, maxDate]);

  // Navigate to previous month
  const handlePrevMonth = useCallback(() => {
    if (!canGoPrev) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateMonthChange("left", () => {
      LayoutAnimation.configureNext(springConfig);
      setDisplayedMonth((prev) => {
        const newMonth = prev.month - 1;
        if (newMonth < 0) {
          const newState = { year: prev.year - 1, month: 11 };
          onMonthChange?.(newState.year, newState.month);
          return newState;
        }
        const newState = { ...prev, month: newMonth };
        onMonthChange?.(newState.year, newState.month);
        return newState;
      });
    });
  }, [canGoPrev, animateMonthChange, onMonthChange]);

  // Navigate to next month
  const handleNextMonth = useCallback(() => {
    if (!canGoNext) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateMonthChange("right", () => {
      LayoutAnimation.configureNext(springConfig);
      setDisplayedMonth((prev) => {
        const newMonth = prev.month + 1;
        if (newMonth > 11) {
          const newState = { year: prev.year + 1, month: 0 };
          onMonthChange?.(newState.year, newState.month);
          return newState;
        }
        const newState = { ...prev, month: newMonth };
        onMonthChange?.(newState.year, newState.month);
        return newState;
      });
    });
  }, [canGoNext, animateMonthChange, onMonthChange]);

  // Handle day press
  const handleDayPress = useCallback(
    (day: number) => {
      if (isDayDisabled(day)) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const date = new Date(year, month, day);
      onSelectDate(date);
    },
    [year, month, isDayDisabled, onSelectDate]
  );

  // Month title
  const monthTitle = `${MONTH_NAMES[month]} ${year}`;

  return (
    <View style={styles.container}>
      {/* Month Header */}
      <View style={styles.header}>
        <Pressable
          style={({ pressed }) => [
            styles.navButton,
            !canGoPrev && styles.navButtonDisabled,
            pressed && canGoPrev && styles.navButtonPressed,
          ]}
          onPress={handlePrevMonth}
          disabled={!canGoPrev}
        >
          <ChevronLeft size={20} color={canGoPrev ? colors.text : colors.disabled} />
        </Pressable>

        <Text style={styles.monthTitle}>{monthTitle}</Text>

        <Pressable
          style={({ pressed }) => [
            styles.navButton,
            !canGoNext && styles.navButtonDisabled,
            pressed && canGoNext && styles.navButtonPressed,
          ]}
          onPress={handleNextMonth}
          disabled={!canGoNext}
        >
          <ChevronRight size={20} color={canGoNext ? colors.text : colors.disabled} />
        </Pressable>
      </View>

      {/* Day Names */}
      <View style={styles.dayNamesRow}>
        {DAY_NAMES.map((name, index) => {
          // Highlight weekend days (Sun=0, Sat=6)
          const isWeekend = index === 0 || index === 6;
          return (
            <View key={name} style={[styles.dayNameCell, { width: dayCellSize }]}>
              <Text style={[styles.dayName, isWeekend && styles.dayNameWeekend]}>{name}</Text>
            </View>
          );
        })}
      </View>

      {/* Calendar Grid with animation */}
      <Animated.View
        style={[
          styles.grid,
          {
            opacity: fadeAnim,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        {calendarDays.map((day, index) => {
          if (!day) {
            return (
              <View
                key={`empty-${index}`}
                style={[styles.dayCell, { width: dayCellSize, height: dayCellSize }]}
              />
            );
          }

          const isSelected = isSelectedDay(day);
          const isToday = isTodayDay(day);
          const isPast = isBeforeMinDate(day);
          const isFuture = isAfterMaxDate(day);
          const availability = getDayAvailability(day);
          const isBlocked = availability.isBlocked;
          const isDisabled = isPast || isFuture || isBlocked;

          // Determine weekend (index in week row)
          const dayOfWeek = (startingDay + day - 1) % 7;
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

          return (
            <Pressable
              key={day}
              style={[styles.dayCell, { width: dayCellSize, height: dayCellSize }]}
              onPress={() => handleDayPress(day)}
              disabled={isDisabled}
            >
              <View
                style={[
                  styles.dayInner,
                  {
                    width: dayCellSize - 8,
                    height: dayCellSize - 8,
                    borderRadius: (dayCellSize - 8) / 2,
                  },
                  isSelected && styles.daySelected,
                  isToday && !isSelected && styles.dayToday,
                  isBlocked && !isSelected && styles.dayBlocked,
                  (isPast || isFuture) && styles.dayDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    isSelected && styles.dayTextSelected,
                    isBlocked && !isSelected && styles.dayTextBlocked,
                    (isPast || isFuture) && styles.dayTextDisabled,
                    isWeekend && !isSelected && !isDisabled && styles.dayTextWeekend,
                  ]}
                >
                  {day}
                </Text>

                {/* Block reason icon */}
                {isBlocked && !isSelected && (
                  <View style={styles.blockIconContainer}>
                    {getBlockReasonIcon(availability.blockReason, 10, colors.error)}
                  </View>
                )}

                {/* Available slots count */}
                {!isBlocked &&
                  !isPast &&
                  !isFuture &&
                  availability.hasData &&
                  availability.availableSlotCount > 0 && (
                    <View
                      style={[styles.slotCountBadge, isSelected && styles.slotCountBadgeSelected]}
                    >
                      <Text
                        style={[styles.slotCountText, isSelected && styles.slotCountTextSelected]}
                      >
                        {availability.availableSlotCount}
                      </Text>
                    </View>
                  )}
              </View>
            </Pressable>
          );
        })}
      </Animated.View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.error }]} />
          <Text style={styles.legendText}>{t("student.booking.calendar.blocked")}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDotWithNumber, { backgroundColor: colors.success }]}>
            <Text style={styles.legendDotNumber}>3</Text>
          </View>
          <Text style={styles.legendText}>{t("student.booking.calendar.available")}</Text>
        </View>
      </View>
    </View>
  );
}

const useCalendarStyles = createThemedStyles((colors) => ({
  container: {
    paddingVertical: spacing[2],
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[4],
    paddingHorizontal: spacing[2],
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  navButtonDisabled: {
    opacity: 0.4,
  },
  navButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  monthTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
  },
  dayNamesRow: {
    flexDirection: "row",
    marginBottom: spacing[2],
  },
  dayNameCell: {
    alignItems: "center",
    justifyContent: "center",
  },
  dayName: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
  },
  dayNameWeekend: {
    color: colors.textTertiary,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    alignItems: "center",
    justifyContent: "center",
  },
  dayInner: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayToday: {
    backgroundColor: colors.primary + "20",
    borderWidth: 1,
    borderColor: colors.primary,
  },
  dayBlocked: {
    backgroundColor: colors.error + "15",
  },
  dayDisabled: {
    opacity: 0.3,
  },
  dayText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  dayTextSelected: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  dayTextBlocked: {
    color: colors.error,
  },
  dayTextDisabled: {
    color: colors.textTertiary,
  },
  dayTextWeekend: {
    color: colors.textSecondary,
  },
  blockIconContainer: {
    position: "absolute",
    bottom: 2,
  },
  slotCountBadge: {
    position: "absolute",
    bottom: 1,
    backgroundColor: colors.success,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    minWidth: 14,
    alignItems: "center",
  },
  slotCountBadgeSelected: {
    backgroundColor: "rgba(255, 255, 255, 0.9)",
  },
  slotCountText: {
    fontSize: 8,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  slotCountTextSelected: {
    color: colors.primary,
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing[6],
    marginTop: spacing[4],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendDotWithNumber: {
    width: 16,
    height: 12,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  legendDotNumber: {
    fontSize: 8,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  legendText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
  },
}));

export default LessonDatePicker;
