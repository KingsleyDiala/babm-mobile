/**
 * DateRangeCalendar Component
 * Inline calendar for selecting a date range (start date + end date)
 * Visual style matches the existing LessonDatePicker component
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
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing } from "@/styles";
import { getCurrentLocale } from "@/i18n";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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

const DAY_NAMES_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_NAMES_DE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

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

// ============================================================================
// Types
// ============================================================================

type SelectionMode = "start" | "end";

interface DateRangeCalendarProps {
  /** Currently selected start date */
  startDate: Date;
  /** Currently selected end date */
  endDate: Date;
  /** Called when start date changes */
  onStartDateChange: (date: Date) => void;
  /** Called when end date changes */
  onEndDateChange: (date: Date) => void;
  /** Which date is being selected ("start" or "end") */
  activeSelection: SelectionMode;
  /** Called when user switches between start/end selection */
  onSelectionModeChange: (mode: SelectionMode) => void;
  /** Minimum selectable date (default: today) */
  minDate?: Date;
  /** Maximum days ahead (default: 365) */
  maxDaysAhead?: number;
}

// ============================================================================
// Component
// ============================================================================

export function DateRangeCalendar({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  activeSelection,
  onSelectionModeChange,
  minDate,
  maxDaysAhead = 365,
}: DateRangeCalendarProps) {
  const styles = useCalendarStyles();
  const { colors } = useStyles();
  const locale = getCurrentLocale() as "de" | "en";

  const DAY_NAMES = locale === "de" ? DAY_NAMES_DE : DAY_NAMES_EN;
  const MONTH_NAMES = locale === "de" ? MONTH_NAMES_DE : MONTH_NAMES_EN;

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Min/max date bounds
  const effectiveMinDate = useMemo(() => {
    const min = minDate || new Date();
    min.setHours(0, 0, 0, 0);
    return min;
  }, [minDate]);

  const maxDate = useMemo(() => {
    const max = new Date();
    max.setDate(max.getDate() + maxDaysAhead);
    max.setHours(23, 59, 59, 999);
    return max;
  }, [maxDaysAhead]);

  // Displayed month
  const [displayedMonth, setDisplayedMonth] = useState(() => {
    const ref = activeSelection === "start" ? startDate : endDate;
    return { year: ref.getFullYear(), month: ref.getMonth() };
  });

  const { year, month } = displayedMonth;

  // Calendar grid
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();
  const startingDay = firstDayOfMonth.getDay();

  const calendarWidth = SCREEN_WIDTH - 64;
  const dayCellSize = Math.floor(calendarWidth / 7);

  const calendarDays = useMemo(() => {
    const days: (number | null)[] = [];
    for (let i = 0; i < startingDay; i++) days.push(null);
    for (let day = 1; day <= daysInMonth; day++) days.push(day);
    return days;
  }, [startingDay, daysInMonth]);

  // Date helpers
  const isSameDay = (a: Date, b: Date) =>
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear();

  const isTodayDay = useCallback(
    (day: number) => {
      const today = new Date();
      return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
    },
    [month, year]
  );

  const isStartDay = useCallback(
    (day: number) =>
      startDate.getDate() === day &&
      startDate.getMonth() === month &&
      startDate.getFullYear() === year,
    [startDate, month, year]
  );

  const isEndDay = useCallback(
    (day: number) =>
      endDate.getDate() === day && endDate.getMonth() === month && endDate.getFullYear() === year,
    [endDate, month, year]
  );

  const isInRange = useCallback(
    (day: number) => {
      if (isSameDay(startDate, endDate)) return false;
      const date = new Date(year, month, day);
      date.setHours(0, 0, 0, 0);
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      const e = new Date(endDate);
      e.setHours(0, 0, 0, 0);
      return date > s && date < e;
    },
    [startDate, endDate, year, month]
  );

  const isBeforeMinDate = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      date.setHours(0, 0, 0, 0);
      return date < effectiveMinDate;
    },
    [year, month, effectiveMinDate]
  );

  const isAfterMaxDate = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      date.setHours(0, 0, 0, 0);
      return date > maxDate;
    },
    [year, month, maxDate]
  );

  // Navigation
  const canGoPrev = useMemo(() => {
    const lastDayPrevMonth = new Date(year, month, 0);
    return lastDayPrevMonth >= effectiveMinDate;
  }, [year, month, effectiveMinDate]);

  const canGoNext = useMemo(() => {
    const firstDayNextMonth = new Date(year, month + 1, 1);
    return firstDayNextMonth <= maxDate;
  }, [year, month, maxDate]);

  const animateMonthChange = useCallback(
    (direction: "left" | "right", callback: () => void) => {
      const toValue = direction === "left" ? 50 : -50;
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue, duration: 120, useNativeDriver: true }),
      ]).start(() => {
        callback();
        slideAnim.setValue(-toValue);
        Animated.parallel([
          Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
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

  const handlePrevMonth = useCallback(() => {
    if (!canGoPrev) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateMonthChange("left", () => {
      LayoutAnimation.configureNext(springConfig);
      setDisplayedMonth((prev) => {
        if (prev.month === 0) return { year: prev.year - 1, month: 11 };
        return { ...prev, month: prev.month - 1 };
      });
    });
  }, [canGoPrev, animateMonthChange]);

  const handleNextMonth = useCallback(() => {
    if (!canGoNext) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateMonthChange("right", () => {
      LayoutAnimation.configureNext(springConfig);
      setDisplayedMonth((prev) => {
        if (prev.month === 11) return { year: prev.year + 1, month: 0 };
        return { ...prev, month: prev.month + 1 };
      });
    });
  }, [canGoNext, animateMonthChange]);

  // Day press handler
  const handleDayPress = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      date.setHours(12, 0, 0, 0); // Noon to avoid timezone issues
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (activeSelection === "start") {
        onStartDateChange(date);
        // If new start is after current end, move end too
        if (date > endDate) {
          onEndDateChange(date);
        }
        // Auto-switch to end date selection
        onSelectionModeChange("end");
      } else {
        // End date must be >= start date
        if (date < startDate) {
          // If user picks earlier date, treat it as new start
          onStartDateChange(date);
          onSelectionModeChange("end");
        } else {
          onEndDateChange(date);
          onSelectionModeChange("start");
        }
      }
    },
    [
      year,
      month,
      activeSelection,
      startDate,
      endDate,
      onStartDateChange,
      onEndDateChange,
      onSelectionModeChange,
    ]
  );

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
          const isWeekend = index === 0 || index === 6;
          return (
            <View key={name} style={[styles.dayNameCell, { width: dayCellSize }]}>
              <Text style={[styles.dayName, isWeekend && styles.dayNameWeekend]}>{name}</Text>
            </View>
          );
        })}
      </View>

      {/* Calendar Grid */}
      <Animated.View
        style={[styles.grid, { opacity: fadeAnim, transform: [{ translateX: slideAnim }] }]}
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

          const isPast = isBeforeMinDate(day);
          const isFuture = isAfterMaxDate(day);
          const isDisabled = isPast || isFuture;
          const isStart = isStartDay(day);
          const isEnd = isEndDay(day);
          const inRange = isInRange(day);
          const isToday = isTodayDay(day);
          const isSelected = isStart || isEnd;

          // Weekend styling
          const dayOfWeek = (startingDay + day - 1) % 7;
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

          return (
            <Pressable
              key={day}
              style={[styles.dayCell, { width: dayCellSize, height: dayCellSize }]}
              onPress={() => handleDayPress(day)}
              disabled={isDisabled}
            >
              {/* Range background band */}
              {(inRange ||
                (isStart && !isSameDay(startDate, endDate)) ||
                (isEnd && !isSameDay(startDate, endDate))) && (
                <View
                  style={[
                    styles.rangeBand,
                    { height: dayCellSize - 8 },
                    isStart && styles.rangeBandStart,
                    isEnd && styles.rangeBandEnd,
                  ]}
                />
              )}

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
                  isDisabled && styles.dayDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    isSelected && styles.dayTextSelected,
                    isDisabled && styles.dayTextDisabled,
                    isWeekend && !isSelected && !isDisabled && styles.dayTextWeekend,
                    inRange && styles.dayTextInRange,
                  ]}
                >
                  {day}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}

// ============================================================================
// Styles
// ============================================================================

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
    position: "relative",
  },
  dayInner: {
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayToday: {
    backgroundColor: colors.primary + "20",
    borderWidth: 1,
    borderColor: colors.primary,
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
  dayTextDisabled: {
    color: colors.textTertiary,
  },
  dayTextWeekend: {
    color: colors.textSecondary,
  },
  dayTextInRange: {
    color: colors.primary,
    fontWeight: "700",
  },
  // Range band — horizontal strip connecting start and end
  rangeBand: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: colors.primary + "15",
  },
  rangeBandStart: {
    left: "50%",
    right: 0,
  },
  rangeBandEnd: {
    left: 0,
    right: "50%",
  },
}));
