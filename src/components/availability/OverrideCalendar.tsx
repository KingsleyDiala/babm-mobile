/**
 * OverrideCalendar Component
 * Month grid calendar with override indicators, multi-select support, and smooth animations
 *
 * Features:
 * - Single and multi-date selection modes
 * - Swipe navigation between months
 * - Month/year picker modal
 * - Override indicators (blocked/additions)
 * - Smooth spring animations
 */

import { useState, useMemo, useCallback, useRef, memo } from "react";
import {
  View,
  Text,
  Pressable,
  Dimensions,
  LayoutAnimation,
  Platform,
  UIManager,
  Animated,
  Modal,
  ScrollView,
  PanResponder,
  StyleSheet,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from "react-native";
import { ChevronLeft, ChevronRight, ChevronDown, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { getCurrentLocale, useTranslation } from "@/i18n";
import {
  type AppLocale,
  isSameDay,
  getDayNames,
  getMonthNames,
  getShortMonthNames,
  generateCalendarDays,
  generateYearRange,
  useMonthChangeAnimation,
  useModalAnimation,
  isPastDate as checkIsPastDate,
} from "./utils";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Smooth spring animation config
const SPRING_CONFIG = {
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
} as const;

// ============================================================================
// TYPES
// ============================================================================

interface OverrideCalendarProps {
  /** Currently selected date (single select mode) */
  selectedDate: Date | null;
  /** Date selection handler (single select mode) */
  onSelectDate: (date: Date) => void;
  /** Number of days to show (not used in month view, kept for API compatibility) */
  days?: number;
  /** Start date (not used in month view, kept for API compatibility) */
  startDate?: Date;
  /** Function to check if date is blocked */
  isDateBlocked?: (date: Date) => boolean;
  /** Function to check if date has additions */
  dateHasAdditions?: (date: Date) => boolean;
  /** Enable multi-select mode */
  multiSelect?: boolean;
  /** Selected dates in multi-select mode */
  selectedDates?: Date[];
  /** Handler for multi-select mode */
  onSelectDates?: (dates: Date[]) => void;
}

interface DisplayedMonth {
  year: number;
  month: number;
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

interface DayNameCellProps {
  name: string;
  cellSize: number;
  style: object;
  textStyle: object;
}

/** Memoized day name cell to prevent unnecessary re-renders */
const DayNameCell = memo(function DayNameCell({
  name,
  cellSize,
  style,
  textStyle,
}: DayNameCellProps) {
  return (
    <View style={[style, { width: cellSize }]}>
      <Text style={textStyle}>{name}</Text>
    </View>
  );
});

interface DayCellProps {
  day: number | null;
  cellSize: number;
  isSelected: boolean;
  isToday: boolean;
  isPast: boolean;
  hasBlock: boolean;
  hasAdditions: boolean;
  onPress: (day: number) => void;
  styles: ReturnType<typeof useCalendarStyles>;
  colors: ReturnType<typeof useStyles>["colors"];
}

/** Memoized day cell for better performance in calendar grid */
const DayCell = memo(function DayCell({
  day,
  cellSize,
  isSelected,
  isToday,
  isPast,
  hasBlock,
  hasAdditions,
  onPress,
  styles,
  colors,
}: DayCellProps) {
  const isDisabled = !day || isPast;
  const innerSize = cellSize - 8;

  const handlePress = useCallback(() => {
    if (day && !isDisabled) {
      onPress(day);
    }
  }, [day, isDisabled, onPress]);

  return (
    <Pressable
      style={[styles.dayCell, { width: cellSize, height: cellSize }]}
      onPress={handlePress}
      disabled={isDisabled}
    >
      {day && (
        <View
          style={[
            styles.dayInner,
            {
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
            },
            isSelected && styles.daySelected,
            isToday && !isSelected && styles.dayToday,
            isPast && styles.dayPast,
          ]}
        >
          <Text
            style={[
              styles.dayText,
              isSelected && styles.dayTextSelected,
              isPast && styles.dayTextPast,
            ]}
          >
            {day}
          </Text>

          {/* Override indicators */}
          {(hasBlock || hasAdditions) && (
            <View style={styles.indicatorRow}>
              {hasBlock && (
                <View
                  style={[
                    styles.indicator,
                    { backgroundColor: isSelected ? "#FFFFFF" : colors.error },
                  ]}
                />
              )}
              {hasAdditions && (
                <View
                  style={[
                    styles.indicator,
                    { backgroundColor: isSelected ? "#FFFFFF" : colors.success },
                  ]}
                />
              )}
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
});

interface MonthPickerItemProps {
  monthName: string;
  monthIndex: number;
  year: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  onSelect: (year: number, month: number) => void;
  styles: ReturnType<typeof useCalendarStyles>;
}

/** Memoized month picker item */
const MonthPickerItem = memo(function MonthPickerItem({
  monthName,
  monthIndex,
  year,
  isCurrentMonth,
  isToday,
  onSelect,
  styles,
}: MonthPickerItemProps) {
  const handlePress = useCallback(() => {
    onSelect(year, monthIndex);
  }, [year, monthIndex, onSelect]);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.monthPickerItem,
        isCurrentMonth && styles.monthPickerItemSelected,
        isToday && !isCurrentMonth && styles.monthPickerItemToday,
        pressed && styles.monthPickerItemPressed,
      ]}
      onPress={handlePress}
    >
      <Text
        style={[styles.monthPickerItemText, isCurrentMonth && styles.monthPickerItemTextSelected]}
      >
        {monthName}
      </Text>
    </Pressable>
  );
});

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function OverrideCalendar({
  selectedDate,
  onSelectDate,
  isDateBlocked = () => false,
  dateHasAdditions = () => false,
  multiSelect = false,
  selectedDates = [],
  onSelectDates,
}: OverrideCalendarProps) {
  const styles = useCalendarStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale() as AppLocale;

  // Localized names
  const DAY_NAMES = useMemo(() => getDayNames(locale), [locale]);
  const MONTH_NAMES = useMemo(() => getMonthNames(locale), [locale]);
  const MONTH_NAMES_SHORT = useMemo(() => getShortMonthNames(locale), [locale]);

  // Animation hooks
  const monthAnimation = useMonthChangeAnimation();
  const modalAnimation = useModalAnimation();

  // Month picker scroll ref
  const monthPickerScrollRef = useRef<ScrollView>(null);

  // Manage displayed month internally (separate from selected date)
  const [displayedMonth, setDisplayedMonth] = useState<DisplayedMonth>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  const { year, month } = displayedMonth;

  // Calendar grid calculations
  const calendarWidth = SCREEN_WIDTH - 64;
  const dayCellSize = Math.floor(calendarWidth / 7);

  // Generate calendar days - memoized for performance
  const calendarDays = useMemo(() => generateCalendarDays(year, month), [year, month]);

  // Generate years for picker
  const currentYear = new Date().getFullYear();
  const years = useMemo(() => generateYearRange(currentYear), [currentYear]);

  // ============================================================================
  // DAY STATE CHECKERS - Memoized callbacks
  // ============================================================================

  const checkIsToday = useCallback(
    (day: number) => {
      const today = new Date();
      return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
    },
    [month, year]
  );

  const checkIsSelectedSingle = useCallback(
    (day: number) => {
      if (!selectedDate || multiSelect) return false;
      return (
        selectedDate.getDate() === day &&
        selectedDate.getMonth() === month &&
        selectedDate.getFullYear() === year
      );
    },
    [selectedDate, month, year, multiSelect]
  );

  const checkIsSelectedMulti = useCallback(
    (day: number) => {
      if (!multiSelect || selectedDates.length === 0) return false;
      const date = new Date(year, month, day);
      return selectedDates.some((d) => isSameDay(d, date));
    },
    [multiSelect, selectedDates, year, month]
  );

  const checkIsSelected = useCallback(
    (day: number) => {
      return multiSelect ? checkIsSelectedMulti(day) : checkIsSelectedSingle(day);
    },
    [multiSelect, checkIsSelectedMulti, checkIsSelectedSingle]
  );

  const checkHasBlock = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      return isDateBlocked(date);
    },
    [year, month, isDateBlocked]
  );

  const checkHasAdditions = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      return dateHasAdditions(date);
    },
    [year, month, dateHasAdditions]
  );

  const checkIsPast = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      return checkIsPastDate(date);
    },
    [year, month]
  );

  // ============================================================================
  // NAVIGATION HANDLERS
  // ============================================================================

  const handlePrevMonth = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    monthAnimation.animateMonthChange("left", () => {
      LayoutAnimation.configureNext(SPRING_CONFIG);
      setDisplayedMonth((prev) => {
        const newMonth = prev.month - 1;
        if (newMonth < 0) {
          return { year: prev.year - 1, month: 11 };
        }
        return { ...prev, month: newMonth };
      });
    });
  }, [monthAnimation]);

  const handleNextMonth = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    monthAnimation.animateMonthChange("right", () => {
      LayoutAnimation.configureNext(SPRING_CONFIG);
      setDisplayedMonth((prev) => {
        const newMonth = prev.month + 1;
        if (newMonth > 11) {
          return { year: prev.year + 1, month: 0 };
        }
        return { ...prev, month: newMonth };
      });
    });
  }, [monthAnimation]);

  // Swipe gesture handler for month navigation
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (
          _evt: GestureResponderEvent,
          gestureState: PanResponderGestureState
        ) => {
          const { dx, dy } = gestureState;
          return Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 20;
        },
        onPanResponderRelease: (
          _evt: GestureResponderEvent,
          gestureState: PanResponderGestureState
        ) => {
          const { dx, vx } = gestureState;
          const swipeThreshold = 50;
          const velocityThreshold = 0.3;

          if (dx < -swipeThreshold || vx < -velocityThreshold) {
            handleNextMonth();
          } else if (dx > swipeThreshold || vx > velocityThreshold) {
            handlePrevMonth();
          }
        },
      }),
    [handleNextMonth, handlePrevMonth]
  );

  // ============================================================================
  // MONTH PICKER HANDLERS
  // ============================================================================

  const handleOpenMonthPicker = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowMonthPicker(true);
    modalAnimation.open();

    // Scroll to the selected year after modal opens
    const yearIndex = years.indexOf(year);
    if (yearIndex > 0) {
      const scrollY = yearIndex * 130;
      setTimeout(() => {
        monthPickerScrollRef.current?.scrollTo({ y: scrollY, animated: false });
      }, 50);
    }
  }, [modalAnimation, years, year]);

  const handleCloseMonthPicker = useCallback(() => {
    modalAnimation.close(() => {
      setShowMonthPicker(false);
    });
  }, [modalAnimation]);

  const handleSelectMonth = useCallback(
    (selectedYear: number, selectedMonth: number) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      LayoutAnimation.configureNext(SPRING_CONFIG);
      setDisplayedMonth({ year: selectedYear, month: selectedMonth });
      handleCloseMonthPicker();
    },
    [handleCloseMonthPicker]
  );

  // ============================================================================
  // DAY SELECTION HANDLERS
  // ============================================================================

  const handleDayPress = useCallback(
    (day: number) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const date = new Date(year, month, day);

      if (multiSelect && onSelectDates) {
        LayoutAnimation.configureNext(SPRING_CONFIG);
        const exists = selectedDates.some((d) => isSameDay(d, date));
        if (exists) {
          onSelectDates(selectedDates.filter((d) => !isSameDay(d, date)));
        } else {
          onSelectDates([...selectedDates, date]);
        }
      } else {
        onSelectDate(date);
      }
    },
    [year, month, multiSelect, onSelectDate, onSelectDates, selectedDates]
  );

  const handleClearSelection = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    LayoutAnimation.configureNext(SPRING_CONFIG);
    onSelectDates?.([]);
  }, [onSelectDates]);

  // Month title
  const monthTitle = `${MONTH_NAMES[month]} ${year}`;

  return (
    <View style={styles.container}>
      {/* Month Header */}
      <View style={styles.header}>
        <Pressable
          style={({ pressed }) => [styles.navButton, pressed && styles.navButtonPressed]}
          onPress={handlePrevMonth}
        >
          <ChevronLeft size={20} color={colors.text} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.monthButton, pressed && styles.monthButtonPressed]}
          onPress={handleOpenMonthPicker}
        >
          <Text style={styles.monthTitle}>{monthTitle}</Text>
          <ChevronDown size={16} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.navButton, pressed && styles.navButtonPressed]}
          onPress={handleNextMonth}
        >
          <ChevronRight size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Multi-select indicator */}
      {multiSelect && selectedDates.length > 0 && (
        <Animated.View style={styles.multiSelectBar}>
          <Text style={styles.multiSelectText}>
            {t("instructor.availability.overrides.selectedDays", {
              count: selectedDates.length,
            })}
          </Text>
          <Pressable
            style={({ pressed }) => [styles.clearButton, pressed && styles.clearButtonPressed]}
            onPress={handleClearSelection}
          >
            <X size={14} color={colors.textSecondary} />
            <Text style={styles.clearButtonText}>
              {t("instructor.availability.overrides.clearSelection")}
            </Text>
          </Pressable>
        </Animated.View>
      )}

      {/* Multi-select hint */}
      {multiSelect && selectedDates.length === 0 && (
        <Animated.View>
          <Text style={styles.multiSelectHint}>
            {t("instructor.availability.overrides.multiSelectHint")}
          </Text>
        </Animated.View>
      )}

      {/* Swipeable calendar area */}
      <View {...panResponder.panHandlers}>
        {/* Day Names */}
        <View style={styles.dayNamesRow}>
          {DAY_NAMES.map((name) => (
            <DayNameCell
              key={name}
              name={name}
              cellSize={dayCellSize}
              style={styles.dayNameCell}
              textStyle={styles.dayName}
            />
          ))}
        </View>

        {/* Calendar Grid with animation */}
        <Animated.View style={[styles.grid, monthAnimation.animatedStyle]}>
          {calendarDays.map((day, index) => {
            const isPast = day ? checkIsPast(day) : false;

            return (
              <DayCell
                key={index}
                day={day}
                cellSize={dayCellSize}
                isSelected={day ? checkIsSelected(day) : false}
                isToday={day ? checkIsToday(day) : false}
                isPast={isPast}
                hasBlock={day ? checkHasBlock(day) : false}
                hasAdditions={day ? checkHasAdditions(day) : false}
                onPress={handleDayPress}
                styles={styles}
                colors={colors}
              />
            );
          })}
        </Animated.View>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.error }]} />
          <Text style={styles.legendText}>
            {t("instructor.availability.overrides.blockedIndicator")}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
          <Text style={styles.legendText}>
            {t("instructor.availability.overrides.additionIndicator")}
          </Text>
        </View>
      </View>

      {/* Month Picker Modal */}
      <Modal
        visible={showMonthPicker}
        transparent
        animationType="none"
        onRequestClose={handleCloseMonthPicker}
      >
        <Animated.View style={[styles.modalOverlay, modalAnimation.overlayStyle]}>
          <Pressable style={styles.modalBackdrop} onPress={handleCloseMonthPicker} />
          <Animated.View style={[styles.modalContent, modalAnimation.contentStyle]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {locale === "de" ? "Monat wählen" : "Select Month"}
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.modalCloseBtn,
                  pressed && styles.modalCloseBtnPressed,
                ]}
                onPress={handleCloseMonthPicker}
              >
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              ref={monthPickerScrollRef}
              style={styles.monthPickerScroll}
              contentContainerStyle={styles.monthPickerContent}
              showsVerticalScrollIndicator={false}
            >
              {years.map((y) => (
                <View key={y} style={styles.yearSection}>
                  <Text style={styles.yearLabel}>{y}</Text>
                  <View style={styles.monthsGrid}>
                    {MONTH_NAMES_SHORT.map((monthName, monthIndex) => {
                      const isCurrentMonth = y === year && monthIndex === month;
                      const isToday = y === currentYear && monthIndex === new Date().getMonth();
                      return (
                        <MonthPickerItem
                          key={monthIndex}
                          monthName={monthName}
                          monthIndex={monthIndex}
                          year={y}
                          isCurrentMonth={isCurrentMonth}
                          isToday={isToday}
                          onSelect={handleSelectMonth}
                          styles={styles}
                        />
                      );
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>
          </Animated.View>
        </Animated.View>
      </Modal>
    </View>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const useCalendarStyles = createThemedStyles((colors) => ({
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[4],
  },
  navButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  navButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  monthButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderRadius: 24,
    backgroundColor: colors.background,
  },
  monthButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  monthTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
  },
  multiSelectBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: `${colors.primary}15`,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.lg,
    marginBottom: spacing[4],
  },
  multiSelectText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.md,
  },
  clearButtonPressed: {
    backgroundColor: `${colors.primary}10`,
  },
  clearButtonText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  multiSelectHint: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing[3],
    lineHeight: 18,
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
    fontWeight: "700",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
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
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayToday: {
    backgroundColor: colors.primary + "25",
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
  dayPast: {
    opacity: 0.4,
  },
  dayTextPast: {
    color: colors.textSecondary,
  },
  indicatorRow: {
    position: "absolute",
    bottom: 3,
    flexDirection: "row",
    gap: 3,
  },
  indicator: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing[6],
    marginTop: spacing[4],
    paddingTop: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalBackdrop: {
    ...Platform.select({
      ios: { ...StyleSheet.absoluteFillObject },
      android: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
    }),
  },
  modalContent: {
    width: SCREEN_WIDTH - 48,
    maxHeight: "70%",
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCloseBtnPressed: {
    opacity: 0.7,
  },
  monthPickerScroll: {
    maxHeight: 400,
  },
  monthPickerContent: {
    padding: spacing[4],
  },
  yearSection: {
    marginBottom: spacing[5],
  },
  yearLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing[3],
    paddingLeft: spacing[1],
  },
  monthsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
  },
  monthPickerItem: {
    width: "23%",
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  monthPickerItemSelected: {
    backgroundColor: colors.primary,
  },
  monthPickerItemToday: {
    backgroundColor: `${colors.primary}20`,
  },
  monthPickerItemPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  monthPickerItemText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  monthPickerItemTextSelected: {
    color: "#FFFFFF",
  },
}));

export default OverrideCalendar;
