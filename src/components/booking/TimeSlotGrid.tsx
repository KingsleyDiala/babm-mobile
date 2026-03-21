/**
 * TimeSlotGrid Component
 * Grid of selectable time slots for booking
 * Supports multi-slot selection for consecutive time slots
 */

import { useRef, useEffect, useMemo } from "react";
import { View, Text, Pressable, Animated, ViewStyle, StyleSheet, Dimensions } from "react-native";
import { Clock, Check } from "lucide-react-native";

import { useStyles, spacing, borderRadius } from "@/styles";
import { Skeleton } from "@/components/ui";
import { ANIMATION_DURATION, SCALE, STAGGER_DELAY } from "@/utils/animations";
import type { AvailableSlot } from "@/types/booking";
import { useTranslation } from "@/i18n";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const GRID_PADDING = spacing[4] * 2; // Horizontal padding
const SLOT_GAP = spacing[2];
const NUM_COLUMNS = 3;
const SLOT_WIDTH = (SCREEN_WIDTH - GRID_PADDING - SLOT_GAP * (NUM_COLUMNS - 1)) / NUM_COLUMNS;

interface TimeSlotGridProps {
  /** Available slots for the selected date */
  slots: AvailableSlot[];
  /** Currently selected times (array for multi-selection) */
  selectedTimes: string[];
  /** Time selection handler - toggles slot selection */
  onToggleTime: (time: string) => void;
  /** Slot duration in minutes (for display) */
  slotDurationMins?: number;
  /** Whether loading */
  isLoading?: boolean;
  /** Custom style */
  style?: ViewStyle;
  /** Test ID */
  testID?: string;
}

interface TimeSlotItemProps {
  slot: AvailableSlot;
  isSelected: boolean;
  isSelectable: boolean;
  onPress: () => void;
  index: number;
  slotDurationMins: number;
}

/**
 * Parse time string "HH:mm" to total minutes since midnight
 */
function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

/**
 * Format minutes since midnight to "HH:mm" string
 */
function formatMinutesToTime(totalMins: number): string {
  const hours = Math.floor(totalMins / 60) % 24;
  const minutes = totalMins % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Check if a time slot is adjacent to any selected slots
 * Adjacent means either immediately before or after in time
 */
function isAdjacentToSelected(
  slotTime: string,
  selectedTimes: string[],
  slotDurationMins: number
): boolean {
  if (selectedTimes.length === 0) return true; // All slots are selectable when none selected

  const slotStartMins = parseTimeToMinutes(slotTime);
  const slotEndMins = slotStartMins + slotDurationMins;

  for (const selectedTime of selectedTimes) {
    const selectedStartMins = parseTimeToMinutes(selectedTime);
    const selectedEndMins = selectedStartMins + slotDurationMins;

    // Check if this slot ends when selected starts (slot is before selected)
    if (slotEndMins === selectedStartMins) return true;

    // Check if this slot starts when selected ends (slot is after selected)
    if (slotStartMins === selectedEndMins) return true;
  }

  return false;
}

/**
 * Calculate end time from start time and duration
 */
function calculateEndTime(startTime: string, durationMins: number): string {
  const startMins = parseTimeToMinutes(startTime);
  return formatMinutesToTime(startMins + durationMins);
}

function TimeSlotItem({
  slot,
  isSelected,
  isSelectable,
  onPress,
  index,
  slotDurationMins,
}: TimeSlotItemProps) {
  const { colors, palette } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const isAvailable = slot.available;
  const isPending = slot.reason === "pending_request";
  const isBooked = slot.reason === "booked";
  const canSelect = isAvailable && isSelectable;

  // Entrance animation
  useEffect(() => {
    const delay = (index % 12) * (STAGGER_DELAY / 3);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.normal,
      delay,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim, index]);

  const handlePressIn = () => {
    if (canSelect) {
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

  const endTime = calculateEndTime(slot.time, slotDurationMins);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!canSelect}
    >
      <Animated.View
        style={[
          styles.slotContainer,
          { backgroundColor: colors.card, borderColor: colors.border },
          isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
          !isAvailable && {
            backgroundColor: colors.disabled,
            borderColor: colors.disabled,
            opacity: 0.5,
          },
          isAvailable &&
            !isSelectable && {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: 0.4,
            },
          isPending && { backgroundColor: `${colors.warning}15`, borderColor: colors.warning },
          {
            opacity: !isAvailable ? 0.5 : isAvailable && !isSelectable ? 0.4 : fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Selection indicator */}
        {isSelected && (
          <View style={[styles.checkIcon, { backgroundColor: palette.common.white }]}>
            <Check size={10} color={colors.primary} strokeWidth={3} />
          </View>
        )}

        <Text
          style={[
            styles.time,
            { color: colors.text },
            isSelected && { color: palette.common.white },
            !canSelect && { color: colors.textTertiary },
          ]}
        >
          {slot.time}
        </Text>
        <Text
          style={[
            styles.endTime,
            { color: colors.textSecondary },
            isSelected && { color: `${palette.common.white}CC` },
            !canSelect && { color: colors.textTertiary },
          ]}
        >
          - {endTime}
        </Text>

        {/* Status indicator */}
        {isPending && (
          <View style={[styles.statusBadge, { backgroundColor: `${colors.warning}30` }]}>
            <Text style={[styles.statusText, { color: colors.text }]}>
              {t("student.booking.slotStatus.pending")}
            </Text>
          </View>
        )}
        {isBooked && (
          <View style={[styles.statusBadge, { backgroundColor: `${colors.error}30` }]}>
            <Text style={[styles.statusText, { color: colors.text }]}>
              {t("student.booking.slotStatus.booked")}
            </Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

export function TimeSlotGrid({
  slots,
  selectedTimes,
  onToggleTime,
  slotDurationMins = 45,
  isLoading = false,
  style,
  testID,
}: TimeSlotGridProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Determine which slots are selectable (adjacent to current selection)
  const selectableSlots = useMemo(() => {
    const selectable = new Set<string>();

    slots.forEach((slot) => {
      if (!slot.available) return;

      // If already selected, it's always "selectable" (for deselection)
      if (selectedTimes.includes(slot.time)) {
        selectable.add(slot.time);
        return;
      }

      // Check if adjacent to any selected slot
      if (isAdjacentToSelected(slot.time, selectedTimes, slotDurationMins)) {
        selectable.add(slot.time);
      }
    });

    return selectable;
  }, [slots, selectedTimes, slotDurationMins]);

  // Memoize available slots count for empty state check
  const availableSlotsCount = useMemo(() => slots.filter((s) => s.available).length, [slots]);

  if (isLoading) {
    return (
      <View style={[styles.container, style]} testID={testID}>
        <Skeleton width={140} height={20} borderRadius={4} style={styles.skeletonHeader} />
        <Skeleton width={220} height={14} borderRadius={4} style={styles.skeletonSubheader} />
        <View style={styles.grid}>
          {Array.from({ length: 9 }).map((_, index) => (
            <Skeleton key={index} width={SLOT_WIDTH} height={68} borderRadius={borderRadius.base} />
          ))}
        </View>
      </View>
    );
  }

  if (slots.length === 0) {
    return (
      <View style={[styles.container, style]} testID={testID}>
        <View style={styles.emptyContainer}>
          <Clock size={32} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.text }]}>
            {t("student.booking.timeSlots.noSlots")}
          </Text>
          <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
            {t("student.booking.timeSlots.chooseDifferentDate")}
          </Text>
        </View>
      </View>
    );
  }

  if (availableSlotsCount === 0) {
    return (
      <View style={[styles.container, style]} testID={testID}>
        <View style={styles.emptyContainer}>
          <Clock size={32} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.text }]}>
            {t("student.booking.timeSlots.allBooked")}
          </Text>
          <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
            {t("student.booking.timeSlots.chooseDifferentDate")}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]} testID={testID}>
      <Text style={[styles.header, { color: colors.text }]}>
        {t("student.booking.timeSlots.availableTimes")}
      </Text>
      <Text style={[styles.subheader, { color: colors.textSecondary }]}>
        {t("student.booking.timeSlots.selectConsecutive")}
      </Text>
      <View style={styles.grid}>
        {slots.map((slot, index) => (
          <TimeSlotItem
            key={slot.time}
            slot={slot}
            isSelected={selectedTimes.includes(slot.time)}
            isSelectable={selectableSlots.has(slot.time)}
            onPress={() => selectableSlots.has(slot.time) && onToggleTime(slot.time)}
            index={index}
            slotDurationMins={slotDurationMins}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing[1],
  },
  subheader: {
    fontSize: 12,
    marginBottom: spacing[3],
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SLOT_GAP,
  },
  skeletonHeader: {
    marginBottom: spacing[1],
  },
  skeletonSubheader: {
    marginBottom: spacing[3],
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[8],
  },
  emptyText: {
    marginTop: spacing[3],
    fontSize: 16,
    fontWeight: "600",
  },
  emptySubtext: {
    marginTop: spacing[1],
    fontSize: 14,
  },
  slotContainer: {
    width: SLOT_WIDTH,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    borderRadius: borderRadius.base,
    borderWidth: 2,
    alignItems: "center",
    position: "relative",
  },
  checkIcon: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  time: {
    fontSize: 16,
    fontWeight: "700",
  },
  endTime: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    marginTop: spacing[1],
    paddingHorizontal: spacing[1],
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 8,
    fontWeight: "600",
    textTransform: "uppercase",
  },
});

export default TimeSlotGrid;
