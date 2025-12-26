/**
 * CalendarStrip Component
 * Horizontal scrolling week calendar for date selection
 */

import { useRef, useEffect } from "react";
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

import { useStyles, spacing, borderRadius } from "@/styles";
import { ANIMATION_DURATION, SCALE, STAGGER_DELAY } from "@/utils/animations";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DAY_ITEM_WIDTH = 60;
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
  onPress: () => void;
  index: number;
}

function DayItem({ date, isSelected, availableCount, isBlocked, onPress, index }: DayItemProps) {
  const { colors, palette } = useStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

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
    if (!isBlocked) {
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

  // Get day labels
  const dayName = format(date, "EEE", { locale: de });
  const dayNumber = format(date, "d");
  const isCurrentDay = isToday(date);
  const isTomorrowDay = isTomorrow(date);

  // Determine badge text
  let badge = "";
  if (isCurrentDay) badge = "Heute";
  else if (isTomorrowDay) badge = "Morgen";

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isBlocked}
    >
      <Animated.View
        style={[
          styles.dayContainer,
          { backgroundColor: colors.card, borderColor: colors.border },
          isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
          isBlocked && {
            backgroundColor: colors.disabled,
            borderColor: colors.disabled,
            opacity: 0.6,
          },
          {
            opacity: isBlocked ? 0.6 : fadeAnim,
            transform: [{ scale: scaleAnim }, { translateY: slideAnim }],
          },
        ]}
      >
        {/* Badge (Heute/Morgen) */}
        {badge && !isBlocked && (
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
            isBlocked && { color: colors.textTertiary },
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
            isBlocked && { color: colors.textTertiary },
          ]}
        >
          {dayNumber}
        </Text>

        {/* Available slots indicator */}
        {!isBlocked && availableCount > 0 && (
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

        {/* Blocked indicator */}
        {isBlocked && (
          <View style={styles.blockedIndicator}>
            <Text style={[styles.blockedText, { color: colors.textTertiary }]}>-</Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

export function CalendarStrip({
  selectedDate,
  onSelectDate,
  days = 14,
  startDate = new Date(),
  getAvailableCount = () => 0,
  isDateBlocked = () => false,
  style,
  testID,
}: CalendarStripProps) {
  const { colors } = useStyles();
  const scrollViewRef = useRef<ScrollView>(null);

  // Generate days array
  const daysArray = Array.from({ length: days }, (_, i) => addDays(startOfDay(startDate), i));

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
        {daysArray.map((date, index) => (
          <DayItem
            key={date.toISOString()}
            date={date}
            isSelected={selectedDate ? isSameDay(date, selectedDate) : false}
            availableCount={getAvailableCount(date)}
            isBlocked={isDateBlocked(date)}
            onPress={() => onSelectDate(date)}
            index={index}
          />
        ))}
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
    paddingBottom: spacing[3],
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
    fontSize: 12,
    fontWeight: "500",
    marginBottom: spacing[1],
    textTransform: "capitalize",
  },
  dayNumber: {
    fontSize: 18,
    fontWeight: "700",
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
  blockedIndicator: {
    marginTop: spacing[1],
  },
  blockedText: {
    fontSize: 14,
    fontWeight: "600",
  },
});

export default CalendarStrip;
