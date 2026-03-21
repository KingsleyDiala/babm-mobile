/**
 * CalendarStrip Component
 * Horizontal scrolling week calendar for date selection
 */

import { useRef, useEffect, useMemo, useCallback, memo } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  ViewStyle,
  Dimensions,
  StyleSheet,
} from "react-native";
import { format, addDays, isSameDay, isToday, isTomorrow, startOfDay } from "date-fns";
import { de } from "date-fns/locale";
import {
  Ban,
  Palmtree,
  Thermometer,
  User,
  GraduationCap,
  Calendar,
  HelpCircle,
  Car,
  BookOpen,
} from "lucide-react-native";

import { useStyles, spacing, borderRadius } from "@/styles";
import type { BlockReason, LessonTypeRestriction } from "@/types/booking";
import { Skeleton } from "@/components/ui";
import { ANIMATION_DURATION, SCALE, STAGGER_DELAY } from "@/utils/animations";
import { useTranslation } from "@/i18n";

// ============================================================================
// Constants
// ============================================================================

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DAY_ITEM_WIDTH = 64;
const DAY_ITEM_MARGIN = 8;
const SKELETON_DAY_COUNT = 7;
const SKELETON_DAY_HEIGHT = 90;
const ICON_SIZE = {
  small: 10,
  medium: 14,
};

// ============================================================================
// Types
// ============================================================================

interface CalendarStripProps {
  /** Currently selected date */
  selectedDate: Date | null;
  /** Date selection handler */
  onSelectDate: (date: Date) => void;
  /** Number of days to show (default: 14) */
  days?: number;
  /** Start date (default: today) */
  startDate?: Date;
  /** Function to get available slots count for a date */
  getAvailableCount?: (date: Date) => number;
  /** Function to check if date is blocked */
  isDateBlocked?: (date: Date) => boolean;
  /** Function to get block reason for a date */
  getBlockReason?: (date: Date) => BlockReasonInfo | null;
  /** Function to get lesson type restriction for a date */
  getLessonTypeRestriction?: (date: Date) => LessonTypeRestriction | null;
  /** Function to check if we have availability data for a date */
  hasDataForDate?: (date: Date) => boolean;
  /** Whether data is loading */
  isLoading?: boolean;
  /** Custom style */
  style?: ViewStyle;
  /** Test ID */
  testID?: string;
}

interface BlockReasonInfo {
  reason?: BlockReason;
  text?: string;
}

interface DayItemProps {
  date: Date;
  isSelected: boolean;
  availableCount: number;
  isBlocked: boolean;
  blockReason?: BlockReason;
  lessonTypeRestriction?: LessonTypeRestriction | null;
  hasData: boolean;
  onPress: () => void;
  index: number;
  todayLabel: string;
  tomorrowLabel: string;
}

interface DayLabels {
  dayName: string;
  dayNumber: string;
  monthName: string;
  badge: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get icon component for block reason
 */
function getBlockReasonIcon(
  reason: BlockReason | undefined,
  size: number,
  color: string
): React.ReactNode {
  const iconProps = { size, color, strokeWidth: 2 };

  switch (reason) {
    case "VACATION":
      return <Palmtree {...iconProps} />;
    case "SICK_LEAVE":
      return <Thermometer {...iconProps} />;
    case "PERSONAL_DAY":
      return <User {...iconProps} />;
    case "TRAINING":
      return <GraduationCap {...iconProps} />;
    case "PUBLIC_HOLIDAY":
      return <Calendar {...iconProps} />;
    case "OTHER":
      return <HelpCircle {...iconProps} />;
    default:
      return <Ban {...iconProps} />;
  }
}

/**
 * Get day labels for a given date (badge is resolved via translation keys by callers)
 */
function getDayLabels(date: Date, todayLabel: string, tomorrowLabel: string): DayLabels {
  const dayName = format(date, "EEE", { locale: de });
  const dayNumber = format(date, "d");
  const monthName = format(date, "MMM", { locale: de });

  let badge = "";
  if (isToday(date)) {
    badge = todayLabel;
  } else if (isTomorrow(date)) {
    badge = tomorrowLabel;
  }

  return { dayName, dayNumber, monthName, badge };
}

/**
 * Generate array of dates starting from a given date
 */
function generateDaysArray(startDate: Date, count: number): Date[] {
  return Array.from({ length: count }, (_, i) => addDays(startOfDay(startDate), i));
}

// ============================================================================
// Subcomponents
// ============================================================================

/**
 * Badge component for "Heute" / "Morgen" labels
 */
const DayBadge = memo(function DayBadge({
  text,
  isSelected,
}: {
  text: string;
  isSelected: boolean;
}) {
  const { colors, palette } = useStyles();

  const badgeStyle = useMemo(
    () => [styles.badge, { backgroundColor: isSelected ? palette.common.white : colors.primary }],
    [isSelected, palette.common.white, colors.primary]
  );

  const textStyle = useMemo(
    () => [styles.badgeText, { color: isSelected ? colors.primary : palette.common.white }],
    [isSelected, colors.primary, palette.common.white]
  );

  return (
    <View style={badgeStyle}>
      <Text style={textStyle}>{text}</Text>
    </View>
  );
});

/**
 * Available slots indicator badge
 */
const AvailableCountBadge = memo(function AvailableCountBadge({
  count,
  isSelected,
  hasRestriction,
}: {
  count: number;
  isSelected: boolean;
  hasRestriction: boolean;
}) {
  const { colors, palette } = useStyles();

  const backgroundColor = useMemo(() => {
    if (isSelected) return `${palette.common.white}30`;
    if (hasRestriction) return `${colors.warning}20`;
    return `${colors.success}20`;
  }, [isSelected, hasRestriction, palette.common.white, colors.warning, colors.success]);

  const textColor = useMemo(() => {
    if (isSelected) return palette.common.white;
    if (hasRestriction) return colors.warning;
    return colors.success;
  }, [isSelected, hasRestriction, palette.common.white, colors.warning, colors.success]);

  return (
    <View style={[styles.availableDot, { backgroundColor }]}>
      <Text style={[styles.availableCount, { color: textColor }]}>{count}</Text>
    </View>
  );
});

/**
 * Lesson type restriction indicator
 */
const RestrictionIndicator = memo(function RestrictionIndicator({
  restriction,
}: {
  restriction: LessonTypeRestriction;
}) {
  const { colors } = useStyles();

  const Icon = restriction.type === "VEHICLE_UNAVAILABLE" ? Car : BookOpen;

  return (
    <View style={[styles.restrictionIndicator, { backgroundColor: `${colors.warning}15` }]}>
      <Icon size={ICON_SIZE.small} color={colors.warning} strokeWidth={2} />
    </View>
  );
});

/**
 * Individual day item in the calendar strip
 */
const DayItem = memo(function DayItem({
  date,
  isSelected,
  availableCount,
  isBlocked,
  blockReason,
  lessonTypeRestriction,
  hasData,
  onPress,
  index,
  todayLabel,
  tomorrowLabel,
}: DayItemProps) {
  const { colors, palette } = useStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Memoized day labels
  const { dayName, dayNumber, monthName, badge } = useMemo(
    () => getDayLabels(date, todayLabel, tomorrowLabel),
    [date, todayLabel, tomorrowLabel]
  );

  // Memoized state calculations
  const isUnavailable = useMemo(
    () => hasData && !isBlocked && availableCount === 0,
    [hasData, isBlocked, availableCount]
  );

  const isDisabled = isBlocked;
  const showBadge = badge && !isBlocked && !isUnavailable;
  const showAvailableCount = !isBlocked && !isUnavailable && availableCount > 0;
  const hasRestriction = Boolean(lessonTypeRestriction);

  // Entrance animation
  useEffect(() => {
    const delay = index * (STAGGER_DELAY / 2);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.normal,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.normal,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, index]);

  // Press animation handlers
  const handlePressIn = useCallback(() => {
    if (!isDisabled) {
      Animated.timing(scaleAnim, {
        toValue: SCALE.pressed,
        duration: ANIMATION_DURATION.instant,
        useNativeDriver: true,
      }).start();
    }
  }, [isDisabled, scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  // Memoized container style
  const containerStyle = useMemo(() => {
    const baseStyle: ViewStyle[] = [
      styles.dayContainer,
      { backgroundColor: colors.card, borderColor: colors.border },
    ];

    if (isSelected) {
      baseStyle.push({ backgroundColor: colors.primary, borderColor: colors.primary });
    } else if (isBlocked) {
      baseStyle.push({
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderStyle: "dashed",
        opacity: 0.5,
      });
    } else if (isUnavailable) {
      baseStyle.push({
        backgroundColor: colors.surface,
        borderColor: colors.border,
        opacity: 0.6,
      });
    }

    return baseStyle;
  }, [isSelected, isBlocked, isUnavailable, colors]);

  // Memoized text colors
  const dayNameColor = useMemo(() => {
    if (isSelected) return palette.common.white;
    if (isBlocked || isUnavailable) return colors.textTertiary;
    return colors.textSecondary;
  }, [isSelected, isBlocked, isUnavailable, palette.common.white, colors]);

  const dayNumberColor = useMemo(() => {
    if (isSelected) return palette.common.white;
    if (isBlocked || isUnavailable) return colors.textTertiary;
    return colors.text;
  }, [isSelected, isBlocked, isUnavailable, palette.common.white, colors]);

  const monthAbbrColor = useMemo(() => {
    if (isSelected) return `${palette.common.white}CC`;
    if (isBlocked || isUnavailable) return colors.textTertiary;
    return colors.textSecondary;
  }, [isSelected, isBlocked, isUnavailable, palette.common.white, colors]);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
      >
        <Animated.View style={[containerStyle, { transform: [{ scale: scaleAnim }] }]}>
          {/* Badge (Heute/Morgen) */}
          {showBadge && <DayBadge text={badge} isSelected={isSelected} />}

          {/* Day name */}
          <Text style={[styles.dayName, { color: dayNameColor }]}>{dayName}</Text>

          {/* Day number */}
          <Text style={[styles.dayNumber, { color: dayNumberColor }]}>{dayNumber}</Text>

          {/* Available slots indicator */}
          {showAvailableCount && (
            <AvailableCountBadge
              count={availableCount}
              isSelected={isSelected}
              hasRestriction={hasRestriction}
            />
          )}

          {/* Lesson type restriction indicator */}
          {!isBlocked && lessonTypeRestriction && (
            <RestrictionIndicator restriction={lessonTypeRestriction} />
          )}

          {/* Blocked indicator */}
          {isBlocked && (
            <View style={styles.statusIndicator}>
              {getBlockReasonIcon(blockReason, ICON_SIZE.medium, colors.textTertiary)}
            </View>
          )}

          {/* Month abbreviation */}
          <Text style={[styles.monthAbbr, { color: monthAbbrColor }]}>{monthName}</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
});

/**
 * Skeleton loading state for CalendarStrip
 */
const CalendarStripSkeleton = memo(function CalendarStripSkeleton() {
  const skeletonDays = useMemo(() => Array.from({ length: SKELETON_DAY_COUNT }, (_, i) => i), []);

  return (
    <View style={styles.container}>
      <View style={styles.skeletonMonthContainer}>
        <Skeleton width={150} height={24} borderRadius={4} />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        scrollEnabled={false}
      >
        {skeletonDays.map((index) => (
          <View key={index} style={styles.skeletonDayContainer}>
            <Skeleton
              width={DAY_ITEM_WIDTH}
              height={SKELETON_DAY_HEIGHT}
              borderRadius={borderRadius.md}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
});

// ============================================================================
// Main Component
// ============================================================================

export function CalendarStrip({
  selectedDate,
  onSelectDate,
  days = 14,
  startDate = new Date(),
  getAvailableCount = () => 0,
  isDateBlocked = () => false,
  getBlockReason = () => null,
  getLessonTypeRestriction = () => null,
  hasDataForDate = () => false,
  isLoading = false,
  style,
  testID,
}: CalendarStripProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const scrollViewRef = useRef<ScrollView>(null);
  const todayLabel = t("common.today");
  const tomorrowLabel = t("common.tomorrow");

  // Memoized days array
  const daysArray = useMemo(() => generateDaysArray(startDate, days), [days, startDate]);

  // Memoized month label
  const monthLabel = useMemo(
    () => format(selectedDate || startDate, "MMMM yyyy", { locale: de }),
    [selectedDate, startDate]
  );

  // Auto-scroll to selected date
  useEffect(() => {
    if (selectedDate && scrollViewRef.current) {
      const selectedIndex = daysArray.findIndex((d) => isSameDay(d, selectedDate));
      if (selectedIndex >= 0) {
        const scrollX =
          selectedIndex * (DAY_ITEM_WIDTH + DAY_ITEM_MARGIN) -
          SCREEN_WIDTH / 2 +
          DAY_ITEM_WIDTH / 2;
        scrollViewRef.current.scrollTo({ x: Math.max(0, scrollX), animated: true });
      }
    }
  }, [selectedDate, daysArray]);

  // Memoized date selection handler factory
  const createDatePressHandler = useCallback(
    (date: Date) => () => {
      onSelectDate(date);
    },
    [onSelectDate]
  );

  // Show skeleton while loading
  if (isLoading) {
    return <CalendarStripSkeleton />;
  }

  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* Month label */}
      <Text style={[styles.monthLabel, { color: colors.text }]}>{monthLabel}</Text>

      {/* Days strip */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {daysArray.map((date, index) => {
          const blockInfo = getBlockReason(date);
          const restriction = getLessonTypeRestriction(date);
          return (
            <DayItem
              key={date.toISOString()}
              date={date}
              isSelected={selectedDate ? isSameDay(date, selectedDate) : false}
              availableCount={getAvailableCount(date)}
              isBlocked={isDateBlocked(date)}
              blockReason={blockInfo?.reason}
              lessonTypeRestriction={restriction}
              hasData={hasDataForDate(date)}
              onPress={createDatePressHandler(date)}
              index={index}
              todayLabel={todayLabel}
              tomorrowLabel={tomorrowLabel}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing[4],
  },
  monthLabel: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: spacing[3],
    paddingHorizontal: spacing[4],
    textTransform: "capitalize",
  },
  scrollContent: {
    paddingHorizontal: spacing[3],
    gap: DAY_ITEM_MARGIN,
  },
  dayContainer: {
    width: DAY_ITEM_WIDTH,
    paddingTop: spacing[4],
    paddingBottom: spacing[2],
    borderRadius: borderRadius.md,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing[2],
  },
  badge: {
    position: "absolute",
    top: -6,
    paddingHorizontal: spacing[1],
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 1,
  },
  badgeText: {
    fontSize: 8,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  dayName: {
    fontSize: 11,
    fontWeight: "500",
    marginBottom: 2,
    textTransform: "capitalize",
  },
  dayNumber: {
    fontSize: 20,
    fontWeight: "700",
  },
  monthAbbr: {
    fontSize: 10,
    fontWeight: "500",
    marginTop: 2,
    textTransform: "capitalize",
  },
  availableDot: {
    marginTop: spacing[1],
    minWidth: 20,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  availableCount: {
    fontSize: 10,
    fontWeight: "600",
  },
  statusIndicator: {
    marginTop: spacing[1],
    minHeight: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  restrictionIndicator: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  skeletonMonthContainer: {
    paddingHorizontal: spacing[4],
    marginBottom: spacing[3],
  },
  skeletonDayContainer: {
    marginTop: spacing[2],
  },
});

export default CalendarStrip;
