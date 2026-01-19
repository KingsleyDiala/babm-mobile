/**
 * Schedule Screen
 * Calendar view with lessons, filter tabs, and FAB
 * Features: Smooth animations, haptic feedback, LayoutAnimation, modern month/year picker
 * Enhanced: Swipe gestures, multi-day selection, date range filtering
 */

import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
  Dimensions,
  Modal,
  PanResponder,
  GestureResponderEvent,
  PanResponderGestureState,
  RefreshControl,
} from "react-native";
import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { router } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  ChevronDown,
  X,
  Calendar,
} from "lucide-react-native";
import { parseISO, isSameDay, isWithinInterval, startOfDay, endOfDay } from "date-fns";

import { useTranslation } from "@/i18n";
import { isLessonOngoing } from "@/utils/date-helpers";
import { useInstructorProfile, useInstructorLessons } from "@/hooks";
import { Avatar } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import type { InstructorAppointment } from "@/api/instructor.api";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// Filter types
type LessonFilter = "all" | "ongoing" | "upcoming" | "completed" | "cancelled" | "unsigned";

// Selection mode for calendar
type SelectionMode = "single" | "range";

// Date selection state
interface DateSelection {
  mode: SelectionMode;
  dates: Date[]; // For single mode: [date], For range mode: [startDate, endDate?]
}

// German month names
const MONTH_NAMES = [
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

// German month names short
const MONTH_NAMES_SHORT = [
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

// German day names (short)
const DAY_NAMES = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

// Status colors (keys match API status values)
const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  CONFIRMED: { bg: "#16A08520", text: "#16A085" },
  PLANNED: { bg: "#16A08520", text: "#16A085" },
  PENDING: { bg: "#F39C1220", text: "#F39C12" },
  COMPLETED: { bg: "#2ECC7120", text: "#2ECC71" },
  CANCELLED: { bg: "#E74C3C20", text: "#E74C3C" },
  NO_SHOW: { bg: "#95A5A620", text: "#95A5A6" },
  ONGOING: { bg: "#3498DB20", text: "#3498DB" }, // Blue for ongoing
};

// Status labels in German
const STATUS_LABELS: Record<string, string> = {
  CONFIRMED: "Bestätigt",
  PLANNED: "Geplant",
  PENDING: "Ausstehend",
  COMPLETED: "Abgeschlossen",
  CANCELLED: "Storniert",
  NO_SHOW: "Nicht erschienen",
  ONGOING: "Läuft",
};

// Lesson type colors (keys match API type values)
const LESSON_TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  HIGHWAY: { bg: "#003D82", text: "#FFFFFF" },
  PARKING: { bg: "#003D82", text: "#FFFFFF" },
  FIRST: { bg: "#16A085", text: "#FFFFFF" },
  NORMAL: { bg: "#003D82", text: "#FFFFFF" },
  NIGHT: { bg: "#2C3E50", text: "#FFFFFF" },
  CITY: { bg: "#003D82", text: "#FFFFFF" },
  EXAM: { bg: "#C0392B", text: "#FFFFFF" },
  BASIC: { bg: "#8E44AD", text: "#FFFFFF" },
  OVERLAND: { bg: "#8E44AD", text: "#FFFFFF" },
  SPECIAL: { bg: "#E67E22", text: "#FFFFFF" },
};

// Lesson type labels in German
const LESSON_TYPE_LABELS: Record<string, string> = {
  NORMAL: "Normale Fahrstunde",
  HIGHWAY: "Autobahnfahrt",
  OVERLAND: "Überlandfahrt",
  NIGHT: "Nachtfahrt",
  SPECIAL: "Sonderfahrt",
  EXAM: "Prüfungsvorbereitung",
  FIRST: "Erste Fahrstunde",
  PARKING: "Einparken",
  CITY: "Stadtfahrt",
  BASIC: "Grundfahrübungen",
};

// Helper to map API status to display status
const mapApiStatus = (status: string): string => {
  return status.toUpperCase();
};

// Month/Year Picker Modal with proper animations and drag to close
function MonthYearPicker({
  visible,
  onClose,
  currentDate,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  currentDate: Date;
  onSelect: (date: Date) => void;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [isVisible, setIsVisible] = useState(false);

  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const isClosing = useRef(false);

  // Pan responder for drag to close
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 10,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          slideAnim.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 100 || gestureState.vy > 0.5) {
          handleAnimatedClose();
        } else {
          Animated.spring(slideAnim, {
            toValue: 0,
            friction: 8,
            tension: 65,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  // Animate close
  const handleAnimatedClose = useCallback(() => {
    if (isClosing.current) return;
    isClosing.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isClosing.current = false;
      setIsVisible(false);
      onClose();
    });
  }, [slideAnim, backdropAnim, onClose]);

  useEffect(() => {
    if (visible) {
      setIsVisible(true);
      isClosing.current = false;
      setSelectedYear(currentDate.getFullYear());
      setSelectedMonth(currentDate.getMonth());
      slideAnim.setValue(SCREEN_HEIGHT);
      backdropAnim.setValue(0);

      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 12,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, currentDate, slideAnim, backdropAnim]);

  const handleConfirm = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSelect(new Date(selectedYear, selectedMonth, 1));
    handleAnimatedClose();
  };

  if (!isVisible && !visible) return null;

  return (
    <Modal visible={isVisible} transparent animationType="none" statusBarTranslucent>
      <View style={styles.pickerContainer}>
        <Animated.View
          style={[
            styles.pickerBackdrop,
            { opacity: backdropAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }) },
          ]}
        >
          <Pressable style={styles.pickerBackdropPressable} onPress={handleAnimatedClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.pickerSheet,
            { paddingBottom: insets.bottom + 16 },
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Handle for drag */}
          <View {...panResponder.panHandlers} style={styles.pickerHandleContainer}>
            <View style={styles.pickerHandle} />
          </View>

          {/* Title */}
          <Text style={styles.pickerTitle}>Monat auswählen</Text>

          {/* Year Selector */}
          <View style={styles.yearSelector}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedYear((y) => y - 1);
              }}
              style={styles.yearNavButton}
            >
              <ChevronLeft size={24} color={colors.text} />
            </Pressable>
            <Text style={styles.yearText}>{selectedYear}</Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedYear((y) => y + 1);
              }}
              style={styles.yearNavButton}
            >
              <ChevronRight size={24} color={colors.text} />
            </Pressable>
          </View>

          {/* Month Grid */}
          <View style={styles.monthGrid}>
            {MONTH_NAMES_SHORT.map((month, index) => {
              const isSelected = selectedMonth === index;
              const isCurrentMonth =
                index === new Date().getMonth() && selectedYear === new Date().getFullYear();

              return (
                <Pressable
                  key={month}
                  style={[
                    styles.monthItem,
                    isSelected && styles.monthItemSelected,
                    isCurrentMonth && !isSelected && styles.monthItemCurrent,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedMonth(index);
                  }}
                >
                  <Text style={[styles.monthItemText, isSelected && styles.monthItemTextSelected]}>
                    {month}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Confirm Button */}
          <Pressable style={styles.pickerConfirmButton} onPress={handleConfirm}>
            <Text style={styles.pickerConfirmText}>Bestätigen</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

// Calendar Component with smooth height transitions and swipe gestures
function CalendarView({
  currentDate,
  selection,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onOpenPicker,
  lessonsOnDates,
}: {
  currentDate: Date;
  selection: DateSelection;
  onSelectDate: (date: Date) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onOpenPicker: () => void;
  lessonsOnDates: Set<string>;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Swipe animation
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Swipe gesture handler for month navigation
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (
        _: GestureResponderEvent,
        gestureState: PanResponderGestureState
      ) => {
        // Only respond to horizontal swipes
        return (
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) && Math.abs(gestureState.dx) > 20
        );
      },
      onPanResponderMove: (_: GestureResponderEvent, gestureState: PanResponderGestureState) => {
        // Limit the slide distance
        const clampedDx = Math.max(-100, Math.min(100, gestureState.dx));
        slideAnim.setValue(clampedDx);
        fadeAnim.setValue(1 - Math.abs(clampedDx) / 200);
      },
      onPanResponderRelease: (_: GestureResponderEvent, gestureState: PanResponderGestureState) => {
        const threshold = 50;
        const velocity = gestureState.vx;

        if (gestureState.dx > threshold || velocity > 0.5) {
          // Swiped right - go to previous month
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          Animated.parallel([
            Animated.timing(slideAnim, {
              toValue: SCREEN_WIDTH,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 150,
              useNativeDriver: true,
            }),
          ]).start(() => {
            onPrevMonth();
            slideAnim.setValue(-SCREEN_WIDTH);
            Animated.parallel([
              Animated.spring(slideAnim, {
                toValue: 0,
                friction: 12,
                tension: 60,
                useNativeDriver: true,
              }),
              Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
              }),
            ]).start();
          });
        } else if (gestureState.dx < -threshold || velocity < -0.5) {
          // Swiped left - go to next month
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          Animated.parallel([
            Animated.timing(slideAnim, {
              toValue: -SCREEN_WIDTH,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 150,
              useNativeDriver: true,
            }),
          ]).start(() => {
            onNextMonth();
            slideAnim.setValue(SCREEN_WIDTH);
            Animated.parallel([
              Animated.spring(slideAnim, {
                toValue: 0,
                friction: 12,
                tension: 60,
                useNativeDriver: true,
              }),
              Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
              }),
            ]).start();
          });
        } else {
          // Snap back
          Animated.parallel([
            Animated.spring(slideAnim, {
              toValue: 0,
              friction: 10,
              tension: 80,
              useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 150,
              useNativeDriver: true,
            }),
          ]).start();
        }
      },
    })
  ).current;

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

  // Animate height changes
  useEffect(() => {
    LayoutAnimation.configureNext(
      LayoutAnimation.create(
        250,
        LayoutAnimation.Types.easeInEaseOut,
        LayoutAnimation.Properties.opacity
      )
    );
  }, [month, year]);

  const today = new Date();
  const isTodayDate = (day: number) => {
    return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
  };

  // Check if a day is selected (single or in range)
  const isSelected = (day: number) => {
    const date = new Date(year, month, day);

    if (selection.mode === "single") {
      const selectedDate = selection.dates[0];
      return selectedDate ? isSameDay(date, selectedDate) : false;
    } else {
      // Range mode
      const [startDate, endDate] = selection.dates;
      if (!startDate) return false;
      if (!endDate) return isSameDay(date, startDate);

      return (
        isSameDay(date, startDate) ||
        isSameDay(date, endDate) ||
        isWithinInterval(date, { start: startOfDay(startDate), end: endOfDay(endDate) })
      );
    }
  };

  // Check if day is start of range
  const isRangeStart = (day: number) => {
    if (selection.mode !== "range" || selection.dates.length < 1) return false;
    const date = new Date(year, month, day);
    return selection.dates[0] ? isSameDay(date, selection.dates[0]) : false;
  };

  // Check if day is end of range
  const isRangeEnd = (day: number) => {
    if (selection.mode !== "range" || selection.dates.length < 2) return false;
    const date = new Date(year, month, day);
    return selection.dates[1] ? isSameDay(date, selection.dates[1]) : false;
  };

  // Check if day is in the middle of range
  const isInRange = (day: number) => {
    if (selection.mode !== "range" || selection.dates.length < 2) return false;
    const [startDate, endDate] = selection.dates;
    if (!startDate || !endDate) return false;

    const date = new Date(year, month, day);
    return (
      isWithinInterval(date, { start: startOfDay(startDate), end: endOfDay(endDate) }) &&
      !isSameDay(date, startDate) &&
      !isSameDay(date, endDate)
    );
  };

  const hasLessons = (day: number) => {
    const dateKey = `${year}-${month}-${day}`;
    return lessonsOnDates.has(dateKey);
  };

  return (
    <View style={styles.calendarContainer} {...panResponder.panHandlers}>
      {/* Month Header */}
      <View style={styles.calendarHeader}>
        <Pressable
          style={styles.calendarNavButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            onPrevMonth();
          }}
        >
          <ChevronLeft size={20} color={colors.text} />
        </Pressable>

        <Pressable style={styles.monthYearButton} onPress={onOpenPicker}>
          <Text style={styles.calendarMonthTitle}>
            {MONTH_NAMES[month]} {year}
          </Text>
          <ChevronDown size={16} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          style={styles.calendarNavButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            onNextMonth();
          }}
        >
          <ChevronRight size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Day Names */}
      <View style={styles.calendarDayNames}>
        {DAY_NAMES.map((name) => (
          <View key={name} style={[styles.calendarDayNameCell, { width: dayCellSize }]}>
            <Text style={styles.calendarDayName}>{name}</Text>
          </View>
        ))}
      </View>

      {/* Calendar Grid with swipe animation */}
      <Animated.View
        style={[
          styles.calendarGrid,
          {
            transform: [{ translateX: slideAnim }],
            opacity: fadeAnim,
          },
        ]}
      >
        {calendarDays.map((day, index) => (
          <Pressable
            key={index}
            style={[styles.calendarDay, { width: dayCellSize, height: dayCellSize }]}
            onPress={() => {
              if (day) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onSelectDate(new Date(year, month, day));
              }
            }}
            disabled={!day}
          >
            {day && (
              <View
                style={[
                  styles.calendarDayInner,
                  {
                    width: dayCellSize - 8,
                    height: dayCellSize - 8,
                    borderRadius: isInRange(day) ? 4 : (dayCellSize - 8) / 2,
                  },
                  isSelected(day) && styles.calendarDaySelected,
                  isInRange(day) && styles.calendarDayInRange,
                  isRangeStart(day) && styles.calendarDayRangeStart,
                  isRangeEnd(day) && styles.calendarDayRangeEnd,
                  isTodayDate(day) && !isSelected(day) && styles.calendarDayToday,
                ]}
              >
                <Text
                  style={[
                    styles.calendarDayText,
                    (isSelected(day) || isInRange(day)) && styles.calendarDayTextSelected,
                  ]}
                >
                  {day}
                </Text>
                {hasLessons(day) && (
                  <View
                    style={[
                      styles.calendarDot,
                      (isSelected(day) || isInRange(day)) && styles.calendarDotSelected,
                    ]}
                  />
                )}
              </View>
            )}
          </Pressable>
        ))}
      </Animated.View>
    </View>
  );
}

// Ongoing indicator colors
const ONGOING_INDICATOR_COLOR = "#3498DB"; // Blue color for ongoing

// Lesson Card Component - Uses real API data
function LessonCard({ lesson, index }: { lesson: InstructorAppointment; index: number }) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(20)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Check if lesson is currently ongoing
  const lessonIsOngoing = isLessonOngoing(lesson.start, lesson.end);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        delay: index * STAGGER_DELAY,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(translateYAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.entrance,
        delay: index * STAGGER_DELAY,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, translateYAnim, index]);

  // Pulse animation for ongoing lessons
  useEffect(() => {
    if (lessonIsOngoing) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.5,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
    return undefined;
  }, [lessonIsOngoing, pulseAnim]);

  // Get student name
  const studentName = lesson.student
    ? `${lesson.student.first_name} ${lesson.student.last_name}`
    : t("instructor.schedule.unknownStudent");

  // Get student image
  const studentImage = lesson.student?.image?.url || null;

  // Format times
  const startTime = new Date(lesson.start).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endTime = new Date(lesson.end).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // Calculate duration
  const durationMinutes = Math.round(
    (new Date(lesson.end).getTime() - new Date(lesson.start).getTime()) / (1000 * 60)
  );
  const duration = `${durationMinutes} min`;

  // Get status and type - override status display if ongoing
  const apiStatus = mapApiStatus(lesson.status);
  const displayStatus = lessonIsOngoing ? "ONGOING" : apiStatus;
  const type = lesson.type.toUpperCase();
  const statusColor = STATUS_COLORS[displayStatus] || { bg: "#95A5A620", text: "#95A5A6" };
  const typeColor = LESSON_TYPE_COLORS[type] || { bg: colors.primary, text: "#FFFFFF" };
  const typeLabel = LESSON_TYPE_LABELS[type] || lesson.type;

  // Location
  const location = lesson.pickup_location || "-";

  return (
    <Animated.View
      style={[
        styles.lessonCard,
        lessonIsOngoing && {
          borderWidth: 2,
          borderColor: ONGOING_INDICATOR_COLOR,
        },
        {
          opacity: fadeAnim,
          transform: [{ translateY: translateYAnim }],
        },
      ]}
    >
      {/* Ongoing indicator strip */}
      {lessonIsOngoing && (
        <Animated.View style={[styles.ongoingIndicator, { opacity: pulseAnim }]} />
      )}
      <Pressable
        style={styles.lessonCardContent}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push(`/(instructor)/lessons/${lesson.id}`);
        }}
      >
        <Avatar source={studentImage} name={studentName} size="lg" />

        <View style={styles.lessonInfo}>
          <View style={styles.lessonHeader}>
            <Text style={styles.lessonStudentName}>{studentName}</Text>
            <View style={styles.statusBadgesRow}>
              {lessonIsOngoing ? (
                <View style={[styles.ongoingBadge]}>
                  <Animated.View style={[styles.ongoingDot, { opacity: pulseAnim }]} />
                  <Text style={styles.ongoingBadgeText}>{STATUS_LABELS.ONGOING}</Text>
                </View>
              ) : (
                <View style={[styles.lessonStatusBadge, { backgroundColor: statusColor.bg }]}>
                  <Text style={[styles.lessonStatusText, { color: statusColor.text }]}>
                    {STATUS_LABELS[displayStatus] || lesson.status}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.lessonTimeRow}>
            <Clock
              size={14}
              color={lessonIsOngoing ? ONGOING_INDICATOR_COLOR : colors.textSecondary}
            />
            <Text
              style={[
                styles.lessonTimeText,
                lessonIsOngoing && { color: ONGOING_INDICATOR_COLOR, fontWeight: "600" },
              ]}
            >
              {startTime} - {endTime} • {duration}
            </Text>
          </View>

          <View style={styles.lessonLocationRow}>
            <MapPin size={14} color={colors.textSecondary} />
            <Text style={styles.lessonLocationText}>{location}</Text>
          </View>

          <View style={[styles.lessonTypeBadge, { backgroundColor: typeColor.bg }]}>
            <Text style={[styles.lessonTypeText, { color: typeColor.text }]}>{typeLabel}</Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function ScheduleScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { profile, fullName } = useInstructorProfile();
  const insets = useSafeAreaInsets();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selection, setSelection] = useState<DateSelection>({
    mode: "single",
    dates: [], // No date selected by default - shows all lessons
  });
  const [activeFilter, setActiveFilter] = useState<LessonFilter>("upcoming");
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(true);

  // Animation for calendar collapse/expand
  const calendarHeightAnim = useRef(new Animated.Value(1)).current;
  const chevronRotateAnim = useRef(new Animated.Value(0)).current;

  // Fetch lessons for a wide date range (3 months before and after current month)
  const startDate = useMemo(() => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    return date.toISOString();
  }, [currentDate]);

  const endDate = useMemo(() => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth() + 2, 0);
    return date.toISOString();
  }, [currentDate]);

  // Use real API data
  const { lessons, lessonDates, refetch, isFetching } = useInstructorLessons({
    start: startDate,
    end: endDate,
  });

  // Pull-to-refresh state
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refetch();
    // Allow the refresh indicator to show for at least a brief moment
    setTimeout(() => setRefreshing(false), 1000);
  }, [refetch]);

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const calendarAnim = useRef(new Animated.Value(0)).current;
  const filterAnim = useRef(new Animated.Value(0)).current;

  // Entry animations
  useEffect(() => {
    Animated.stagger(STAGGER_DELAY, [
      Animated.timing(headerAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(calendarAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(filterAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [headerAnim, calendarAnim, filterAnim]);

  // Check if a lesson falls within selected date(s)
  const isLessonInSelectedDates = useCallback(
    (lesson: InstructorAppointment) => {
      if (selection.dates.length === 0) return true; // No filter - show all

      const lessonDate = parseISO(lesson.start);

      if (selection.mode === "single") {
        const selectedDate = selection.dates[0];
        return selectedDate ? isSameDay(lessonDate, selectedDate) : true;
      } else {
        // Range mode
        const [rangeStart, rangeEnd] = selection.dates;
        if (!rangeStart) return true;
        if (!rangeEnd) return isSameDay(lessonDate, rangeStart);

        return isWithinInterval(lessonDate, {
          start: startOfDay(rangeStart),
          end: endOfDay(rangeEnd),
        });
      }
    },
    [selection]
  );

  // Filter lessons based on selected date(s) AND status
  const filteredLessons = useMemo(() => {
    const now = new Date();

    return lessons.filter((lesson) => {
      // First filter by selected date(s)
      if (!isLessonInSelectedDates(lesson)) return false;

      // Check if lesson is ongoing
      const lessonIsOngoing = isLessonOngoing(lesson.start, lesson.end);

      // Check if lesson is in the future (start time >= now)
      const lessonStart = parseISO(lesson.start);
      const isInFuture = lessonStart >= now;

      // Check if lesson is in the past (end time < now)
      const lessonEnd = parseISO(lesson.end);
      const isInPast = lessonEnd < now;

      // Then filter by status
      const status = lesson.status.toUpperCase();
      if (activeFilter === "all") return true;
      if (activeFilter === "ongoing") return lessonIsOngoing;
      if (activeFilter === "upcoming") {
        // Must be ongoing OR in the future, AND have appropriate status
        const hasUpcomingStatus =
          status === "CONFIRMED" || status === "PENDING" || status === "PLANNED";
        return (lessonIsOngoing || isInFuture) && hasUpcomingStatus;
      }
      if (activeFilter === "completed") return status === "COMPLETED";
      if (activeFilter === "cancelled") return status === "CANCELLED";
      if (activeFilter === "unsigned") {
        // Unsigned: lesson is in the past, not cancelled, and not signed
        const isNotCancelled = status !== "CANCELLED";
        const isNotSigned = !lesson.signed_at;
        return isInPast && isNotCancelled && isNotSigned && !lessonIsOngoing;
      }
      return true;
    });
  }, [lessons, activeFilter, isLessonInSelectedDates]);

  // Count lessons per filter for badges (based on selected date range)
  const filterCounts = useMemo(() => {
    const now = new Date();
    const lessonsInDateRange = lessons.filter(isLessonInSelectedDates);
    const ongoingCount = lessonsInDateRange.filter((l) => isLessonOngoing(l.start, l.end)).length;
    return {
      all: lessonsInDateRange.length,
      ongoing: ongoingCount,
      upcoming: lessonsInDateRange.filter((l) => {
        const status = l.status.toUpperCase();
        const lessonIsOngoing = isLessonOngoing(l.start, l.end);
        const lessonStart = parseISO(l.start);
        const isInFuture = lessonStart >= now;
        const hasUpcomingStatus =
          status === "CONFIRMED" || status === "PENDING" || status === "PLANNED";
        return (lessonIsOngoing || isInFuture) && hasUpcomingStatus;
      }).length,
      completed: lessonsInDateRange.filter((l) => l.status.toUpperCase() === "COMPLETED").length,
      cancelled: lessonsInDateRange.filter((l) => l.status.toUpperCase() === "CANCELLED").length,
      unsigned: lessonsInDateRange.filter((l) => {
        const status = l.status.toUpperCase();
        const lessonEnd = parseISO(l.end);
        const isInPast = lessonEnd < now;
        const lessonIsOngoing = isLessonOngoing(l.start, l.end);
        const isNotCancelled = status !== "CANCELLED";
        const isNotSigned = !l.signed_at;
        return isInPast && isNotCancelled && isNotSigned && !lessonIsOngoing;
      }).length,
    };
  }, [lessons, isLessonInSelectedDates]);

  // Group lessons by date
  const groupedLessons = useMemo(() => {
    const groups: Record<string, InstructorAppointment[]> = {};
    const today = new Date();

    filteredLessons.forEach((lesson) => {
      const lessonDate = new Date(lesson.start);
      const isTodayLesson =
        lessonDate.getDate() === today.getDate() &&
        lessonDate.getMonth() === today.getMonth() &&
        lessonDate.getFullYear() === today.getFullYear();

      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const isTomorrow =
        lessonDate.getDate() === tomorrow.getDate() &&
        lessonDate.getMonth() === tomorrow.getMonth() &&
        lessonDate.getFullYear() === tomorrow.getFullYear();

      const monthShort = (MONTH_NAMES[lessonDate.getMonth()] ?? "").substring(0, 3);
      let dateLabel: string;
      if (isTodayLesson) {
        dateLabel = `Heute, ${lessonDate.getDate()}. ${monthShort}`;
      } else if (isTomorrow) {
        dateLabel = `Morgen, ${lessonDate.getDate()}. ${monthShort}`;
      } else {
        const dayNames = [
          "Sonntag",
          "Montag",
          "Dienstag",
          "Mittwoch",
          "Donnerstag",
          "Freitag",
          "Samstag",
        ];
        const dayName = dayNames[lessonDate.getDay()] ?? "";
        dateLabel = `${dayName}, ${lessonDate.getDate()}. ${monthShort}`;
      }

      const groupLessons = groups[dateLabel] ?? [];
      groupLessons.push(lesson);
      groups[dateLabel] = groupLessons;
    });

    // Sort lessons within each group by time
    Object.keys(groups).forEach((key) => {
      const group = groups[key];
      if (group) {
        group.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
      }
    });

    return groups;
  }, [filteredLessons]);

  // Handle date selection with toggle behavior
  const handleDateSelect = useCallback(
    (date: Date) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      if (selection.mode === "single") {
        // In single mode: toggle the date (select/deselect)
        const currentSelected = selection.dates[0];
        if (currentSelected && isSameDay(date, currentSelected)) {
          // Deselect - clear selection to show all lessons
          setSelection({ mode: "single", dates: [] });
        } else {
          setSelection({ mode: "single", dates: [date] });
        }
      } else {
        // In range mode
        if (selection.dates.length === 0) {
          // No selection - start new range
          setSelection({ mode: "range", dates: [date] });
        } else if (selection.dates.length === 1) {
          // Have start date - set end date
          const rangeStart = selection.dates[0];
          if (!rangeStart) {
            setSelection({ mode: "range", dates: [date] });
          } else if (date < rangeStart) {
            // If selected date is before start, make it the new start
            setSelection({ mode: "range", dates: [date, rangeStart] });
          } else if (isSameDay(date, rangeStart)) {
            // Tapping same date clears the range
            setSelection({ mode: "range", dates: [] });
          } else {
            setSelection({ mode: "range", dates: [rangeStart, date] });
          }
        } else {
          // Have complete range - start new range
          setSelection({ mode: "range", dates: [date] });
        }
      }
    },
    [selection]
  );

  // Toggle selection mode
  const toggleSelectionMode = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelection((prev) => ({
      mode: prev.mode === "single" ? "range" : "single",
      dates: [], // Clear dates when switching modes
    }));
  }, []);

  // Clear date selection
  const clearSelection = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelection((prev) => ({ ...prev, dates: [] }));
  }, []);

  // Handle month navigation
  const handlePrevMonth = useCallback(() => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  }, []);

  const handleNextMonth = useCallback(() => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  }, []);

  // Handle month/year selection
  const handleMonthYearSelect = useCallback((date: Date) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCurrentDate(date);
  }, []);

  // Handle filter change
  const handleFilterChange = useCallback((filter: LessonFilter) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveFilter(filter);
  }, []);

  // Toggle calendar expanded/collapsed
  const toggleCalendar = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const toValue = isCalendarExpanded ? 0 : 1;

    // Animate height and chevron rotation together
    Animated.parallel([
      Animated.spring(calendarHeightAnim, {
        toValue,
        friction: 12,
        tension: 60,
        useNativeDriver: false, // Can't use native driver for height
      }),
      Animated.spring(chevronRotateAnim, {
        toValue: isCalendarExpanded ? 1 : 0,
        friction: 10,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();

    setIsCalendarExpanded(!isCalendarExpanded);
  }, [isCalendarExpanded, calendarHeightAnim, chevronRotateAnim]);

  const filters: { key: LessonFilter; label: string }[] = [
    { key: "all", label: t("instructor.schedule.all") },
    { key: "ongoing", label: t("instructor.schedule.ongoing") },
    { key: "upcoming", label: t("instructor.schedule.upcoming") },
    { key: "unsigned", label: t("instructor.schedule.unsigned") },
    { key: "completed", label: t("instructor.schedule.completed") },
    { key: "cancelled", label: t("instructor.schedule.cancelled") },
  ];

  // Format selection label for display
  const selectionLabel = useMemo(() => {
    if (selection.dates.length === 0) return null;

    if (selection.mode === "single") {
      const date = selection.dates[0];
      if (!date) return null;
      const monthShort = (MONTH_NAMES[date.getMonth()] ?? "").substring(0, 3);
      return `${date.getDate()}. ${monthShort} ${date.getFullYear()}`;
    } else {
      const [rangeStart, rangeEnd] = selection.dates;
      if (!rangeStart) return null;

      const startMonthShort = (MONTH_NAMES[rangeStart.getMonth()] ?? "").substring(0, 3);
      const startLabel = `${rangeStart.getDate()}. ${startMonthShort}`;

      if (!rangeEnd) return `${startLabel} - ...`;

      const endMonthShort = (MONTH_NAMES[rangeEnd.getMonth()] ?? "").substring(0, 3);
      const endLabel = `${rangeEnd.getDate()}. ${endMonthShort}`;

      return `${startLabel} - ${endLabel}`;
    }
  }, [selection]);

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 8 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || isFetching}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Header with Avatar */}
        <Animated.View style={[styles.header, { opacity: headerAnim }]}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>{t("instructor.schedule.title")}</Text>
              <Text style={styles.headerSubtitle}>{t("instructor.schedule.manageSchedule")}</Text>
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/(instructor)/profile");
              }}
            >
              <Avatar source={profile?.image?.url} name={fullName} size="lg" />
            </Pressable>
          </View>
        </Animated.View>

        {/* Calendar Toggle Button */}
        <Animated.View style={[styles.calendarToggleContainer, { opacity: calendarAnim }]}>
          <Pressable style={styles.calendarToggleButton} onPress={toggleCalendar}>
            <View style={styles.calendarToggleLeft}>
              <Calendar size={18} color={colors.primary} />
              <Text style={styles.calendarToggleText}>
                {MONTH_NAMES[currentDate.getMonth()]} {currentDate.getFullYear()}
              </Text>
            </View>
            <Animated.View
              style={{
                transform: [
                  {
                    rotate: chevronRotateAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0deg", "180deg"],
                    }),
                  },
                ],
              }}
            >
              <ChevronDown size={20} color={colors.textSecondary} />
            </Animated.View>
          </Pressable>
        </Animated.View>

        {/* Calendar - Collapsible */}
        {/* Outer view for maxHeight animation (non-native driver) */}
        <Animated.View
          style={{
            maxHeight: calendarHeightAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 500], // Max height when expanded
            }),
            overflow: "hidden",
          }}
        >
          {/* Inner view for opacity animation (native driver) */}
          <Animated.View
            style={[
              styles.calendarWrapper,
              {
                opacity: calendarAnim,
              },
            ]}
          >
            <CalendarView
              currentDate={currentDate}
              selection={selection}
              onSelectDate={handleDateSelect}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onOpenPicker={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowMonthPicker(true);
              }}
              lessonsOnDates={lessonDates}
            />
          </Animated.View>
        </Animated.View>

        {/* Selection Controls - Only show when calendar is expanded */}
        {isCalendarExpanded && (
          <Animated.View style={[styles.selectionControls, { opacity: calendarAnim }]}>
            {/* Mode Toggle */}
            <Pressable style={styles.modeToggle} onPress={toggleSelectionMode}>
              <Calendar
                size={16}
                color={selection.mode === "range" ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[
                  styles.modeToggleText,
                  selection.mode === "range" && styles.modeToggleTextActive,
                ]}
              >
                {selection.mode === "single"
                  ? t("instructor.schedule.singleDay")
                  : t("instructor.schedule.dateRange")}
              </Text>
            </Pressable>

            {/* Selection Label and Clear */}
            {selectionLabel && (
              <View style={styles.selectionLabelContainer}>
                <Text style={styles.selectionLabelText}>{selectionLabel}</Text>
                <Pressable style={styles.clearButton} onPress={clearSelection}>
                  <X size={14} color={colors.textSecondary} />
                </Pressable>
              </View>
            )}
          </Animated.View>
        )}

        {/* Filter Tabs with counts */}
        <Animated.View style={{ opacity: filterAnim }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContainer}
          >
            {filters.map((filter) => {
              const count = filterCounts[filter.key];
              return (
                <Pressable
                  key={filter.key}
                  style={[styles.filterTab, activeFilter === filter.key && styles.filterTabActive]}
                  onPress={() => handleFilterChange(filter.key)}
                >
                  <Text
                    style={[
                      styles.filterTabText,
                      activeFilter === filter.key && styles.filterTabTextActive,
                    ]}
                  >
                    {filter.label}
                  </Text>
                  {count > 0 && (
                    <View
                      style={[
                        styles.filterBadge,
                        activeFilter === filter.key && styles.filterBadgeActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterBadgeText,
                          activeFilter === filter.key && styles.filterBadgeTextActive,
                        ]}
                      >
                        {count}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>

        {/* Lessons List */}
        {Object.entries(groupedLessons).map(([dateLabel, dateLessons]) => (
          <View key={dateLabel} style={styles.dateSection}>
            <Text style={styles.dateSectionTitle}>{dateLabel}</Text>
            {dateLessons.map((lesson, index) => (
              <LessonCard key={lesson.id} lesson={lesson} index={index} />
            ))}
          </View>
        ))}

        {Object.keys(groupedLessons).length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              {selection.dates.length > 0
                ? t("instructor.schedule.noLessonsForDate")
                : t("instructor.schedule.noLessons")}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* FAB */}
      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 80 }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push("/(instructor)/lessons/new");
        }}
      >
        <Plus size={24} color="#FFFFFF" />
      </Pressable>

      {/* Month/Year Picker */}
      <MonthYearPicker
        visible={showMonthPicker}
        onClose={() => setShowMonthPicker(false)}
        currentDate={currentDate}
        onSelect={handleMonthYearSelect}
      />
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 100,
  },

  // Header
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },

  // Calendar Toggle
  calendarToggleContainer: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  calendarToggleButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  calendarToggleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  calendarToggleText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  calendarWrapper: {
    // Animated wrapper for collapse
  },

  // Calendar
  calendarContainer: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    marginBottom: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  calendarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  calendarNavButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  monthYearButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.background,
  },
  calendarMonthTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  calendarDayNames: {
    flexDirection: "row",
    marginBottom: 8,
  },
  calendarDayNameCell: {
    alignItems: "center",
    justifyContent: "center",
  },
  calendarDayName: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarDay: {
    alignItems: "center",
    justifyContent: "center",
  },
  calendarDayInner: {
    alignItems: "center",
    justifyContent: "center",
  },
  calendarDaySelected: {
    backgroundColor: colors.primary,
  },
  calendarDayToday: {
    backgroundColor: colors.primary + "20",
  },
  calendarDayText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  calendarDayTextSelected: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  calendarDot: {
    position: "absolute",
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  calendarDotSelected: {
    backgroundColor: "#FFFFFF",
  },
  calendarDayInRange: {
    backgroundColor: colors.primary + "40",
  },
  calendarDayRangeStart: {
    backgroundColor: colors.primary,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
  },
  calendarDayRangeEnd: {
    backgroundColor: colors.primary,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
  },

  // Selection Controls
  selectionControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  modeToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  modeToggleText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  modeToggleTextActive: {
    color: colors.primary,
    fontWeight: "600",
  },
  selectionLabelContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.primary + "15",
  },
  selectionLabelText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },
  clearButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary + "20",
    alignItems: "center",
    justifyContent: "center",
  },

  // Month/Year Picker
  pickerContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  pickerBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#000",
  },
  pickerBackdropPressable: {
    flex: 1,
  },
  pickerSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  pickerHandleContainer: {
    alignItems: "center",
    paddingVertical: 12,
  },
  pickerHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    textAlign: "center",
    marginBottom: 24,
  },
  yearSelector: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
    marginBottom: 24,
  },
  yearNavButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  yearText: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    minWidth: 80,
    textAlign: "center",
  },
  monthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
    marginBottom: 24,
  },
  monthItem: {
    width: (SCREEN_WIDTH - 80) / 4,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  monthItemSelected: {
    backgroundColor: colors.primary,
  },
  monthItemCurrent: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  monthItemText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  monthItemTextSelected: {
    color: "#FFFFFF",
  },
  pickerConfirmButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: "center",
  },
  pickerConfirmText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  // Filters
  filterContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },
  filterTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: colors.surface,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  filterTabActive: {
    backgroundColor: colors.primaryNavy,
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  filterTabTextActive: {
    color: "#FFFFFF",
  },
  filterBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary + "20",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  filterBadgeActive: {
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  filterBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
  filterBadgeTextActive: {
    color: "#FFFFFF",
  },

  // Date Section
  dateSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  dateSectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 12,
  },

  // Lesson Card
  lessonCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    overflow: "hidden",
  },
  ongoingIndicator: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: "#3498DB",
  },
  lessonCardContent: {
    flexDirection: "row",
    padding: 16,
    alignItems: "flex-start",
  },
  lessonInfo: {
    flex: 1,
    marginLeft: 12,
  },
  lessonHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  lessonStudentName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  statusBadgesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ongoingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: "#3498DB20",
  },
  ongoingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#3498DB",
  },
  ongoingBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#3498DB",
  },
  lessonStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 0,
  },
  lessonStatusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  lessonTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  lessonTimeText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  lessonLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  lessonLocationText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  lessonTypeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  lessonTypeText: {
    fontSize: 12,
    fontWeight: "500",
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
    paddingHorizontal: 16,
  },
  emptyStateText: {
    fontSize: 15,
    color: colors.textSecondary,
  },

  // FAB
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
}));
