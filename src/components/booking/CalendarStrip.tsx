/**
 * CalendarStrip Component
 * Horizontal scrolling week calendar for date selection
 */

import { useRef, useEffect, useMemo } from "react";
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
} from "lucide-react-native";

import { useStyles, spacing, borderRadius } from "@/styles";
import type { BlockReason } from "@/types/booking";
import { Skeleton } from "@/components/ui";
import { ANIMATION_DURATION, SCALE, STAGGER_DELAY } from "@/utils/animations";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DAY_ITEM_WIDTH = 64;
const DAY_ITEM_MARGIN = 8;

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
  getBlockReason?: (date: Date) => { reason?: BlockReason; text?: string } | null;
  /** Function to check if we have availability data for a date */
  hasDataForDate?: (date: Date) => boolean;
  /** Whether data is loading */
  isLoading?: boolean;
  /** Custom style */
  style?: ViewStyle;
  /** Test ID */
  testID?: string;
}

interface DayItemProps {
  date: Date;
  isSelected: boolean;
  availableCount: number;
  isBlocked: boolean;
  blockReason?: BlockReason; // Reason for block (VACATION, SICK_LEAVE, etc.)
  hasData: boolean; // Whether we have availability data for this date
  onPress: () => void;
  index: number;
}

/**
 * Get icon for block reason
 */
function getBlockReasonIcon(reason: BlockReason | undefined, size: number, color: string) {
  switch (reason) {
    case "VACATION":
      return <Palmtree size={size} color={color} strokeWidth={2} />;
    case "SICK_LEAVE":
      return <Thermometer size={size} color={color} strokeWidth={2} />;
    case "PERSONAL_DAY":
      return <User size={size} color={color} strokeWidth={2} />;
    case "TRAINING":
      return <GraduationCap size={size} color={color} strokeWidth={2} />;
    case "PUBLIC_HOLIDAY":
      return <Calendar size={size} color={color} strokeWidth={2} />;
    case "OTHER":
      return <HelpCircle size={size} color={color} strokeWidth={2} />;
    default:
      return <Ban size={size} color={color} strokeWidth={2} />;
  }
}

function DayItem({
  date,
  isSelected,
  availableCount,
  isBlocked,
  blockReason,
  hasData,
  onPress,
  index,
}: DayItemProps) {
  const { colors, palette } = useStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Get day labels
  const dayName = format(date, "EEE", { locale: de });
  const dayNumber = format(date, "d");
  const monthName = format(date, "MMM", { locale: de });
  const isCurrentDay = isToday(date);
  const isTomorrowDay = isTomorrow(date);

  // Determine badge text
  let badge = "";
  if (isCurrentDay) badge = "Heute";
  else if (isTomorrowDay) badge = "Morgen";

  // No available slots means unavailable (but not blocked)
  // Only mark as unavailable if we have data - otherwise the data hasn't loaded yet
  const isUnavailable = hasData && !isBlocked && availableCount === 0;

  // Only disable if explicitly blocked - unavailable dates can still be tapped to show "no slots" message
  const isDisabled = isBlocked;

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

  const handlePressIn = () => {
    if (!isDisabled) {
      Animated.timing(scaleAnim, {
        toValue: SCALE.pressed,
        duration: ANIMATION_DURATION.instant,
        useNativeDriver: true,
      }).start();
    }
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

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
        <Animated.View
          style={[
            styles.dayContainer,
            { backgroundColor: colors.card, borderColor: colors.border },
            // Selected state
            isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
            // Blocked state - use dashed border and reduced opacity
            isBlocked && {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderStyle: "dashed",
              opacity: 0.5,
            },
            // Unavailable (no slots) - same background but with opacity
            isUnavailable && {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: 0.6,
            },
            {
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Badge (Heute/Morgen) */}
          {badge && !isBlocked && !isUnavailable && (
            <View
              style={[
                styles.badge,
                { backgroundColor: colors.primary },
                isSelected && { backgroundColor: palette.common.white },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: palette.common.white },
                  isSelected && { color: colors.primary },
                ]}
              >
                {badge}
              </Text>
            </View>
          )}

          {/* Day name */}
          <Text
            style={[
              styles.dayName,
              { color: colors.textSecondary },
              isSelected && { color: palette.common.white },
              (isBlocked || isUnavailable) && { color: colors.textTertiary },
            ]}
          >
            {dayName}
          </Text>

          {/* Day number */}
          <Text
            style={[
              styles.dayNumber,
              { color: colors.text },
              isSelected && { color: palette.common.white },
              (isBlocked || isUnavailable) && { color: colors.textTertiary },
            ]}
          >
            {dayNumber}
          </Text>

          {/* Available slots indicator - show green badge with count */}
          {!isBlocked && !isUnavailable && availableCount > 0 && (
            <View
              style={[
                styles.availableDot,
                { backgroundColor: `${colors.success}20` },
                isSelected && { backgroundColor: `${palette.common.white}30` },
              ]}
            >
              <Text
                style={[
                  styles.availableCount,
                  { color: colors.success },
                  isSelected && { color: palette.common.white },
                ]}
              >
                {availableCount}
              </Text>
            </View>
          )}

          {/* Blocked indicator - just show icon, no text */}
          {isBlocked && (
            <View style={styles.statusIndicator}>
              {getBlockReasonIcon(blockReason, 14, colors.textTertiary)}
            </View>
          )}

          {/* Month abbreviation - show on ALL dates */}
          <Text
            style={[
              styles.monthAbbr,
              { color: colors.textSecondary },
              isSelected && { color: `${palette.common.white}CC` },
              (isBlocked || isUnavailable) && { color: colors.textTertiary },
            ]}
          >
            {monthName}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Skeleton loading state for CalendarStrip
 */
function CalendarStripSkeleton() {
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
        {Array.from({ length: 7 }).map((_, index) => (
          <View key={index} style={styles.skeletonDayContainer}>
            <Skeleton width={DAY_ITEM_WIDTH} height={90} borderRadius={borderRadius.md} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function CalendarStrip({
  selectedDate,
  onSelectDate,
  days = 14,
  startDate = new Date(),
  getAvailableCount = () => 0,
  isDateBlocked = () => false,
  getBlockReason = () => null,
  hasDataForDate = () => false,
  isLoading = false,
  style,
  testID,
}: CalendarStripProps) {
  const { colors } = useStyles();
  const scrollViewRef = useRef<ScrollView>(null);

  // Generate days array
  const daysArray = useMemo(
    () => Array.from({ length: days }, (_, i) => addDays(startOfDay(startDate), i)),
    [days, startDate]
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

  // Show skeleton while loading
  if (isLoading) {
    return <CalendarStripSkeleton />;
  }

  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* Month label */}
      <Text style={[styles.monthLabel, { color: colors.text }]}>
        {format(selectedDate || startDate, "MMMM yyyy", { locale: de })}
      </Text>

      {/* Days strip */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {daysArray.map((date, index) => {
          const blockInfo = getBlockReason(date);
          return (
            <DayItem
              key={date.toISOString()}
              date={date}
              isSelected={selectedDate ? isSameDay(date, selectedDate) : false}
              availableCount={getAvailableCount(date)}
              isBlocked={isDateBlocked(date)}
              blockReason={blockInfo?.reason}
              hasData={hasDataForDate(date)}
              onPress={() => onSelectDate(date)}
              index={index}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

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
  skeletonMonthContainer: {
    paddingHorizontal: spacing[4],
    marginBottom: spacing[3],
  },
  skeletonDayContainer: {
    marginTop: spacing[2],
  },
});

export default CalendarStrip;
