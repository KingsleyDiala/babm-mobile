/**
 * Schedule Screen
 * Calendar view with lessons, filter tabs, and FAB
 * Features: Smooth animations, haptic feedback, LayoutAnimation, modern month/year picker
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
} from "react-native";
import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { router } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { ChevronLeft, ChevronRight, Clock, MapPin, Plus, ChevronDown } from "lucide-react-native";

import { useTranslation } from "@/i18n";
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
type LessonFilter = "all" | "upcoming" | "completed" | "cancelled";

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
};

// Status labels in German
const STATUS_LABELS: Record<string, string> = {
  CONFIRMED: "Bestätigt",
  PLANNED: "Geplant",
  PENDING: "Ausstehend",
  COMPLETED: "Abgeschlossen",
  CANCELLED: "Storniert",
  NO_SHOW: "Nicht erschienen",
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

// Calendar Component with smooth height transitions
function CalendarView({
  currentDate,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onOpenPicker,
  lessonsOnDates,
}: {
  currentDate: Date;
  selectedDate: Date;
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
  const isToday = (day: number) => {
    return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
  };

  const isSelected = (day: number) => {
    return (
      selectedDate.getDate() === day &&
      selectedDate.getMonth() === month &&
      selectedDate.getFullYear() === year
    );
  };

  const hasLessons = (day: number) => {
    const dateKey = `${year}-${month}-${day}`;
    return lessonsOnDates.has(dateKey);
  };

  return (
    <View style={styles.calendarContainer}>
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

      {/* Calendar Grid */}
      <View style={styles.calendarGrid}>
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
                    borderRadius: (dayCellSize - 8) / 2,
                  },
                  isSelected(day) && styles.calendarDaySelected,
                  isToday(day) && !isSelected(day) && styles.calendarDayToday,
                ]}
              >
                <Text
                  style={[
                    styles.calendarDayText,
                    isSelected(day) && styles.calendarDayTextSelected,
                  ]}
                >
                  {day}
                </Text>
                {hasLessons(day) && (
                  <View
                    style={[styles.calendarDot, isSelected(day) && styles.calendarDotSelected]}
                  />
                )}
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// Lesson Card Component - Uses real API data
function LessonCard({ lesson, index }: { lesson: InstructorAppointment; index: number }) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(20)).current;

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

  // Get status and type
  const status = mapApiStatus(lesson.status);
  const type = lesson.type.toUpperCase();
  const statusColor = STATUS_COLORS[status] || { bg: "#95A5A620", text: "#95A5A6" };
  const typeColor = LESSON_TYPE_COLORS[type] || { bg: colors.primary, text: "#FFFFFF" };
  const typeLabel = LESSON_TYPE_LABELS[type] || lesson.type;

  // Location
  const location = lesson.pickup_location || "-";

  return (
    <Animated.View
      style={[
        styles.lessonCard,
        {
          opacity: fadeAnim,
          transform: [{ translateY: translateYAnim }],
        },
      ]}
    >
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
            <View style={[styles.lessonStatusBadge, { backgroundColor: statusColor.bg }]}>
              <Text style={[styles.lessonStatusText, { color: statusColor.text }]}>
                {STATUS_LABELS[status] || lesson.status}
              </Text>
            </View>
          </View>

          <View style={styles.lessonTimeRow}>
            <Clock size={14} color={colors.textSecondary} />
            <Text style={styles.lessonTimeText}>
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
  const { t } = useTranslation();
  const { profile, fullName } = useInstructorProfile();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activeFilter, setActiveFilter] = useState<LessonFilter>("all");
  const [showMonthPicker, setShowMonthPicker] = useState(false);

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
  const { lessons, lessonDates } = useInstructorLessons({
    start: startDate,
    end: endDate,
  });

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

  // Filter lessons based on status
  const filteredLessons = useMemo(() => {
    return lessons.filter((lesson) => {
      const status = lesson.status.toUpperCase();
      if (activeFilter === "all") return true;
      if (activeFilter === "upcoming")
        return status === "CONFIRMED" || status === "PENDING" || status === "PLANNED";
      if (activeFilter === "completed") return status === "COMPLETED";
      if (activeFilter === "cancelled") return status === "CANCELLED";
      return true;
    });
  }, [lessons, activeFilter]);

  // Group lessons by date
  const groupedLessons = useMemo(() => {
    const groups: Record<string, InstructorAppointment[]> = {};
    const today = new Date();

    filteredLessons.forEach((lesson) => {
      const lessonDate = new Date(lesson.start);
      const isToday =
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
      if (isToday) {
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

  const filters: { key: LessonFilter; label: string }[] = [
    { key: "all", label: t("instructor.schedule.all") },
    { key: "upcoming", label: t("instructor.schedule.upcoming") },
    { key: "completed", label: t("instructor.schedule.completed") },
    { key: "cancelled", label: t("instructor.schedule.cancelled") },
  ];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header with Avatar */}
        <Animated.View style={[styles.header, { opacity: headerAnim }]}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>{t("instructor.schedule.title")}</Text>
              <Text style={styles.headerSubtitle}>{t("instructor.schedule.manageSchedule")}</Text>
            </View>
            <Avatar source={profile?.image?.url} name={fullName} size="lg" />
          </View>
        </Animated.View>

        {/* Calendar */}
        <Animated.View style={{ opacity: calendarAnim }}>
          <CalendarView
            currentDate={currentDate}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            onOpenPicker={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowMonthPicker(true);
            }}
            lessonsOnDates={lessonDates}
          />
        </Animated.View>

        {/* Filter Tabs */}
        <Animated.View style={{ opacity: filterAnim }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContainer}
          >
            {filters.map((filter) => (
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
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

        {/* Lessons List */}
        {Object.entries(groupedLessons).map(([dateLabel, lessons]) => (
          <View key={dateLabel} style={styles.dateSection}>
            <Text style={styles.dateSectionTitle}>{dateLabel}</Text>
            {lessons.map((lesson, index) => (
              <LessonCard key={lesson.id} lesson={lesson} index={index} />
            ))}
          </View>
        ))}

        {Object.keys(groupedLessons).length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>{t("instructor.schedule.noLessons")}</Text>
          </View>
        )}
      </ScrollView>

      {/* FAB */}
      <Pressable
        style={styles.fab}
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

  // Calendar
  calendarContainer: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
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
    borderRadius: 12,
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
    paddingHorizontal: 20,
    paddingVertical: 12,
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
  lessonStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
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
