/**
 * OverrideCalendar Component
 * Month grid calendar with override indicators, multi-select support, and smooth animations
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
  Modal,
  ScrollView,
} from "react-native";
import { ChevronLeft, ChevronRight, ChevronDown, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { getCurrentLocale, useTranslation } from "@/i18n";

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

// Short month names
const MONTH_NAMES_SHORT_EN = [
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
];
const MONTH_NAMES_SHORT_DE = [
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
];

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

// Helper to compare dates (ignoring time)
const isSameDay = (d1: Date, d2: Date): boolean => {
  return (
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear()
  );
};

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
  const locale = getCurrentLocale() as "de" | "en";

  const DAY_NAMES = locale === "de" ? DAY_NAMES_DE : DAY_NAMES_EN;
  const MONTH_NAMES = locale === "de" ? MONTH_NAMES_DE : MONTH_NAMES_EN;
  const MONTH_NAMES_SHORT = locale === "de" ? MONTH_NAMES_SHORT_DE : MONTH_NAMES_SHORT_EN;

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const modalFadeAnim = useRef(new Animated.Value(0)).current;

  // Manage displayed month internally (separate from selected date)
  const [displayedMonth, setDisplayedMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [showMonthPicker, setShowMonthPicker] = useState(false);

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

  // Generate years for picker (5 years back, 2 years forward)
  const currentYear = new Date().getFullYear();
  const years = useMemo(() => {
    const result = [];
    for (let y = currentYear - 2; y <= currentYear + 3; y++) {
      result.push(y);
    }
    return result;
  }, [currentYear]);

  // Check if a day is today
  const isTodayDay = useCallback(
    (day: number) => {
      const today = new Date();
      return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
    },
    [month, year]
  );

  // Check if a day is selected (single mode)
  const isSelectedSingle = useCallback(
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

  // Check if a day is selected (multi mode)
  const isSelectedMulti = useCallback(
    (day: number) => {
      if (!multiSelect || selectedDates.length === 0) return false;
      const date = new Date(year, month, day);
      return selectedDates.some((d) => isSameDay(d, date));
    },
    [multiSelect, selectedDates, year, month]
  );

  // Combined selection check
  const isSelected = useCallback(
    (day: number) => {
      return multiSelect ? isSelectedMulti(day) : isSelectedSingle(day);
    },
    [multiSelect, isSelectedMulti, isSelectedSingle]
  );

  // Check if date has block
  const hasBlock = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      return isDateBlocked(date);
    },
    [year, month, isDateBlocked]
  );

  // Check if date has additions
  const hasAdditions = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      return dateHasAdditions(date);
    },
    [year, month, dateHasAdditions]
  );

  // Check if date is in the past (cannot be selected)
  const isPastDate = useCallback(
    (day: number) => {
      const date = new Date(year, month, day);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      date.setHours(0, 0, 0, 0);
      return date < today;
    },
    [year, month]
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

  // Navigate to previous month (does NOT select a date)
  const handlePrevMonth = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateMonthChange("left", () => {
      LayoutAnimation.configureNext(springConfig);
      setDisplayedMonth((prev) => {
        const newMonth = prev.month - 1;
        if (newMonth < 0) {
          return { year: prev.year - 1, month: 11 };
        }
        return { ...prev, month: newMonth };
      });
    });
  }, [animateMonthChange]);

  // Navigate to next month (does NOT select a date)
  const handleNextMonth = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateMonthChange("right", () => {
      LayoutAnimation.configureNext(springConfig);
      setDisplayedMonth((prev) => {
        const newMonth = prev.month + 1;
        if (newMonth > 11) {
          return { year: prev.year + 1, month: 0 };
        }
        return { ...prev, month: newMonth };
      });
    });
  }, [animateMonthChange]);

  // Open month picker modal
  const handleOpenMonthPicker = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowMonthPicker(true);
    Animated.timing(modalFadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [modalFadeAnim]);

  // Close month picker modal
  const handleCloseMonthPicker = useCallback(() => {
    Animated.timing(modalFadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setShowMonthPicker(false);
    });
  }, [modalFadeAnim]);

  // Select month from picker
  const handleSelectMonth = useCallback(
    (selectedYear: number, selectedMonth: number) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      LayoutAnimation.configureNext(springConfig);
      setDisplayedMonth({ year: selectedYear, month: selectedMonth });
      handleCloseMonthPicker();
    },
    [handleCloseMonthPicker]
  );

  // Handle day press
  const handleDayPress = useCallback(
    (day: number) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const date = new Date(year, month, day);

      if (multiSelect && onSelectDates) {
        // Multi-select mode: toggle date in array
        LayoutAnimation.configureNext(springConfig);
        const exists = selectedDates.some((d) => isSameDay(d, date));
        if (exists) {
          onSelectDates(selectedDates.filter((d) => !isSameDay(d, date)));
        } else {
          onSelectDates([...selectedDates, date]);
        }
      } else {
        // Single select mode
        onSelectDate(date);
      }
    },
    [year, month, multiSelect, onSelectDate, onSelectDates, selectedDates]
  );

  // Clear all selected dates
  const handleClearSelection = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    LayoutAnimation.configureNext(springConfig);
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
            {t("instructor.availability.overrides.selectedDays", { count: selectedDates.length })}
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

      {/* Day Names */}
      <View style={styles.dayNamesRow}>
        {DAY_NAMES.map((name) => (
          <View key={name} style={[styles.dayNameCell, { width: dayCellSize }]}>
            <Text style={styles.dayName}>{name}</Text>
          </View>
        ))}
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
          const isPast = day ? isPastDate(day) : false;
          // Disable past dates in both single and multi-select modes (cannot block past dates)
          const isDisabled = !day || isPast;

          return (
            <Pressable
              key={index}
              style={[styles.dayCell, { width: dayCellSize, height: dayCellSize }]}
              onPress={() => day && !isDisabled && handleDayPress(day)}
              disabled={isDisabled}
            >
              {day && (
                <View
                  style={[
                    styles.dayInner,
                    {
                      width: dayCellSize - 8,
                      height: dayCellSize - 8,
                      borderRadius: (dayCellSize - 8) / 2,
                    },
                    isSelected(day) && styles.daySelected,
                    isTodayDay(day) && !isSelected(day) && styles.dayToday,
                    isPast && styles.dayPast,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isSelected(day) && styles.dayTextSelected,
                      isPast && styles.dayTextPast,
                    ]}
                  >
                    {day}
                  </Text>

                  {/* Override indicators */}
                  {(hasBlock(day) || hasAdditions(day)) && (
                    <View style={styles.indicatorRow}>
                      {hasBlock(day) && (
                        <View
                          style={[
                            styles.indicator,
                            { backgroundColor: isSelected(day) ? "#FFFFFF" : colors.error },
                          ]}
                        />
                      )}
                      {hasAdditions(day) && (
                        <View
                          style={[
                            styles.indicator,
                            { backgroundColor: isSelected(day) ? "#FFFFFF" : colors.success },
                          ]}
                        />
                      )}
                    </View>
                  )}
                </View>
              )}
            </Pressable>
          );
        })}
      </Animated.View>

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
        <Animated.View style={[styles.modalOverlay, { opacity: modalFadeAnim }]}>
          <Pressable style={styles.modalBackdrop} onPress={handleCloseMonthPicker} />
          <Animated.View
            style={[
              styles.modalContent,
              {
                transform: [
                  {
                    scale: modalFadeAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.9, 1],
                    }),
                  },
                ],
              },
            ]}
          >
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
                        <Pressable
                          key={monthIndex}
                          style={({ pressed }) => [
                            styles.monthPickerItem,
                            isCurrentMonth && styles.monthPickerItemSelected,
                            isToday && !isCurrentMonth && styles.monthPickerItemToday,
                            pressed && styles.monthPickerItemPressed,
                          ]}
                          onPress={() => handleSelectMonth(y, monthIndex)}
                        >
                          <Text
                            style={[
                              styles.monthPickerItemText,
                              isCurrentMonth && styles.monthPickerItemTextSelected,
                            ]}
                          >
                            {monthName}
                          </Text>
                        </Pressable>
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

// Need to import StyleSheet for absoluteFillObject
import { StyleSheet } from "react-native";

export default OverrideCalendar;
