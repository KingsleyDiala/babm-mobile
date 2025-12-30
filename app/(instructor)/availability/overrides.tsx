/**
 * Instructor Daily Overrides Screen
 * Manage daily availability exceptions (blocks and additions)
 * Supports multi-day selection for bulk blocking
 */

import { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Pressable,
  Switch,
} from "react-native";
import type { LucideIcon } from "lucide-react-native";
import {
  Ban,
  Clock,
  CalendarOff,
  Plus,
  CalendarRange,
  Edit3,
  Coffee,
  ClockArrowUp,
  Car,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { useAvailabilityOverrides, useAuth, useAvailability } from "@/hooks";
import { ScreenHeader } from "@/components/ui";
import { Day } from "@/types/instructor";
import { OverrideCalendar, OverrideDateSheet, OverridesList } from "@/components/availability";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";

// Types for Summary Card
interface SummaryCategory {
  count: number;
  label: string;
  icon: LucideIcon;
  color: string;
}

interface SummaryCardProps {
  blockedCount: number;
  additionsCount: number;
  timeSlotBlocksCount: number;
  scheduleAdjustmentsCount: number;
  lessonRestrictionsCount: number;
}

/**
 * Summary Card Component
 * Displays counts for different override categories in a horizontal scroll
 */
function SummaryCard({
  blockedCount,
  additionsCount,
  timeSlotBlocksCount,
  scheduleAdjustmentsCount,
  lessonRestrictionsCount,
}: SummaryCardProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Memoize categories to prevent recalculation on every render
  const displayCategories = useMemo((): SummaryCategory[] => {
    const allCategories: SummaryCategory[] = [
      {
        count: blockedCount,
        label: t("instructor.availability.overrides.blockedDays"),
        icon: Ban,
        color: colors.error,
      },
      {
        count: additionsCount,
        label: t("instructor.availability.overrides.additionDays"),
        icon: Clock,
        color: colors.success,
      },
      {
        count: timeSlotBlocksCount,
        label: t("instructor.availability.overrides.timeSlotBlocks"),
        icon: Coffee,
        color: colors.warning,
      },
      {
        count: scheduleAdjustmentsCount,
        label: t("instructor.availability.overrides.scheduleAdjustments"),
        icon: ClockArrowUp,
        color: colors.info,
      },
      {
        count: lessonRestrictionsCount,
        label: t("instructor.availability.overrides.lessonRestrictions"),
        icon: Car,
        color: colors.primary,
      },
    ];

    // Filter to only show categories with count > 0
    const activeCategories = allCategories.filter((cat) => cat.count > 0);

    // If no overrides, show empty state with 2 default categories
    if (activeCategories.length === 0) {
      return [
        {
          count: 0,
          label: t("instructor.availability.overrides.blockedDays"),
          icon: Ban,
          color: colors.error,
        },
        {
          count: 0,
          label: t("instructor.availability.overrides.additionDays"),
          icon: Clock,
          color: colors.success,
        },
      ];
    }

    return activeCategories;
  }, [
    blockedCount,
    additionsCount,
    timeSlotBlocksCount,
    scheduleAdjustmentsCount,
    lessonRestrictionsCount,
    colors,
    t,
  ]);

  return (
    <View style={styles.summaryCard}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.summaryScrollContent}
      >
        {displayCategories.map((cat, index) => {
          const IconComponent = cat.icon;
          return (
            <View key={cat.label} style={styles.summaryItemWrapper}>
              {index > 0 && <View style={styles.summaryDivider} />}
              <View style={styles.summaryItem}>
                <View style={[styles.summaryIconBg, { backgroundColor: `${cat.color}15` }]}>
                  <IconComponent size={18} color={cat.color} />
                </View>
                <View>
                  <Text style={styles.summaryValue}>{cat.count}</Text>
                  <Text style={styles.summaryLabel} numberOfLines={1}>
                    {cat.label}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

interface EmptyStateProps {
  onAddPress: () => void;
}

/**
 * Empty State Component
 * Shown when there are no overrides configured
 */
function EmptyState({ onAddPress }: EmptyStateProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const handleAddPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onAddPress();
  }, [onAddPress]);

  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <CalendarOff size={40} color={colors.textTertiary} />
      </View>
      <Text style={styles.emptyTitle}>{t("instructor.availability.overrides.noOverrides")}</Text>
      <Text style={styles.emptyDescription}>
        {t("instructor.availability.overrides.noOverridesDesc")}
      </Text>
      <Pressable
        style={({ pressed }) => [styles.emptyButton, pressed && styles.emptyButtonPressed]}
        onPress={handleAddPress}
      >
        <Plus size={18} color="#FFF" />
        <Text style={styles.emptyButtonText}>
          {t("instructor.availability.overrides.blockDay")}
        </Text>
      </Pressable>
    </View>
  );
}

// Map JavaScript day (0=Sunday, 1=Monday, ...) to Day enum
// Defined outside component to prevent recreation on every render
const JS_DAY_TO_DAY_ENUM: Readonly<Record<number, Day>> = {
  0: Day.SUNDAY,
  1: Day.MONDAY,
  2: Day.TUESDAY,
  3: Day.WEDNESDAY,
  4: Day.THURSDAY,
  5: Day.FRIDAY,
  6: Day.SATURDAY,
} as const;

/**
 * Main Overrides Screen
 * Manages availability exceptions (blocks and additions)
 */

export default function OverridesScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();

  // Get instructor ID from auth context
  const instructorId = user?.entityId || "";

  // Get weekly availability for working hours lookup
  const { availabilityByDay } = useAvailability();

  // State
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);

  // Get working hours for a specific date based on day of week
  const getDayWorkingHours = useCallback(
    (date: Date) => {
      const jsDay = date.getDay();
      const dayEnum = JS_DAY_TO_DAY_ENUM[jsDay];
      const dayAvailability = availabilityByDay.find((d) => d.day === dayEnum);

      if (!dayAvailability?.availability) {
        return null;
      }

      return {
        from_time: dayAvailability.availability.from_time,
        till_time: dayAvailability.availability.till_time,
        is_available: dayAvailability.availability.is_available,
      };
    },
    [availabilityByDay]
  );

  // Data from hook
  const {
    overrides,
    blockedCount,
    additionsCount,
    timeSlotBlocksCount,
    scheduleAdjustmentsCount,
    lessonRestrictionsCount,
    isDateBlocked,
    dateHasAdditions,
    getOverridesForDate,
    isLoading,
    isRefetching,
    error,
    refetch,
    createOverride,
    createBulkOverrides,
    deleteOverride,
    isCreating,
    isBulkCreating,
    isDeleting,
  } = useAvailabilityOverrides({ daysAhead: 60 });

  // Handle date selection (single mode)
  const handleSelectDate = useCallback((date: Date) => {
    Haptics.selectionAsync();
    setSelectedDate(date);
    setSelectedDates([]);
    setSheetVisible(true);
  }, []);

  // Handle multi-select dates change
  const handleSelectDates = useCallback((dates: Date[]) => {
    setSelectedDates(dates);
  }, []);

  // Handle sheet close
  const handleCloseSheet = useCallback(() => {
    setSheetVisible(false);
    // Clear multi-select when closing
    if (multiSelectMode) {
      setSelectedDates([]);
    }
  }, [multiSelectMode]);

  // Handle pull-to-refresh
  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Handle add new (opens sheet with today)
  const handleAddNew = useCallback(() => {
    if (multiSelectMode && selectedDates.length === 0) {
      // In multi-select mode with no selection, prompt to select dates
      return;
    }
    if (multiSelectMode && selectedDates.length > 0) {
      setSheetVisible(true);
    } else {
      setSelectedDate(new Date());
      setSelectedDates([]);
      setSheetVisible(true);
    }
  }, [multiSelectMode, selectedDates.length]);

  // Toggle multi-select mode
  const handleToggleMultiSelect = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newMode = !multiSelectMode;
    setMultiSelectMode(newMode);
    if (!newMode) {
      setSelectedDates([]);
    }
  }, [multiSelectMode]);

  // Open sheet for bulk blocking
  const handleBulkBlock = useCallback(() => {
    if (selectedDates.length > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setSheetVisible(true);
    }
  }, [selectedDates.length]);

  // Get overrides for selected date (single mode only) - memoized for performance
  const selectedDateOverrides = useMemo(() => {
    if (!selectedDate || multiSelectMode) return [];
    return getOverridesForDate(selectedDate);
  }, [selectedDate, multiSelectMode, getOverridesForDate]);

  // Memoize the hasOverrides check
  const hasOverrides = useMemo(() => overrides.length > 0, [overrides.length]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t("instructor.availability.overrides.title")} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t("instructor.availability.overrides.title")} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title={t("instructor.availability.overrides.title")} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Summary Card */}
        <SummaryCard
          blockedCount={blockedCount}
          additionsCount={additionsCount}
          timeSlotBlocksCount={timeSlotBlocksCount}
          scheduleAdjustmentsCount={scheduleAdjustmentsCount}
          lessonRestrictionsCount={lessonRestrictionsCount}
        />

        {/* Multi-select toggle */}
        <View style={styles.multiSelectToggle}>
          <View style={styles.multiSelectToggleLeft}>
            <CalendarRange size={18} color={colors.textSecondary} />
            <Text style={styles.multiSelectToggleText}>
              {t("instructor.availability.overrides.multiSelectMode")}
            </Text>
          </View>
          <Switch
            value={multiSelectMode}
            onValueChange={handleToggleMultiSelect}
            trackColor={{ false: colors.border, true: `${colors.primary}60` }}
            thumbColor={multiSelectMode ? colors.primary : colors.textTertiary}
          />
        </View>

        {/* Calendar Section */}
        <View style={styles.section}>
          <OverrideCalendar
            selectedDate={multiSelectMode ? null : selectedDate}
            onSelectDate={handleSelectDate}
            isDateBlocked={isDateBlocked}
            dateHasAdditions={dateHasAdditions}
            multiSelect={multiSelectMode}
            selectedDates={selectedDates}
            onSelectDates={handleSelectDates}
          />
        </View>

        {/* Manage selected days button (only in multi-select mode with selections) */}
        {multiSelectMode && selectedDates.length > 0 && (
          <Pressable
            style={({ pressed }) => [
              styles.bulkBlockButton,
              pressed && styles.bulkBlockButtonPressed,
            ]}
            onPress={handleBulkBlock}
          >
            <Edit3 size={18} color="#FFF" />
            <Text style={styles.bulkBlockButtonText}>
              {t("instructor.availability.overrides.manageSelectedDays")} ({selectedDates.length})
            </Text>
          </Pressable>
        )}

        {/* Overrides List or Empty State */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {t("instructor.availability.overrides.upcomingOverrides")}
          </Text>
          {hasOverrides ? (
            <OverridesList overrides={overrides} onPressDate={handleSelectDate} maxItems={10} />
          ) : (
            <EmptyState onAddPress={handleAddNew} />
          )}
        </View>
      </ScrollView>

      {/* Date Detail Sheet */}
      <OverrideDateSheet
        visible={sheetVisible}
        onClose={handleCloseSheet}
        date={multiSelectMode ? null : selectedDate}
        dates={multiSelectMode ? selectedDates : []}
        existingOverrides={selectedDateOverrides}
        onCreate={createOverride}
        onBulkCreate={createBulkOverrides}
        onDelete={deleteOverride}
        isCreating={isCreating}
        isBulkCreating={isBulkCreating}
        isDeleting={isDeleting}
        instructorId={instructorId}
        getDayWorkingHours={getDayWorkingHours}
      />
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[8],
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[4],
  },
  errorText: {
    fontSize: 15,
    color: colors.error,
    textAlign: "center",
  },

  // Summary Card
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing[4],
    marginTop: spacing[4],
  },
  summaryScrollContent: {
    paddingHorizontal: spacing[4],
    flexDirection: "row",
    alignItems: "center",
  },
  summaryItemWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    minWidth: 100,
  },
  summaryIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  summaryLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
    maxWidth: 70,
  },
  summaryDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
    marginHorizontal: spacing[3],
  },

  // Multi-select toggle
  multiSelectToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    marginTop: spacing[4],
  },
  multiSelectToggleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  multiSelectToggleText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },

  // Manage selected days button
  bulkBlockButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderRadius: borderRadius.md,
    marginTop: spacing[4],
  },
  bulkBlockButtonPressed: {
    opacity: 0.85,
  },
  bulkBlockButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFF",
  },

  // Sections
  section: {
    marginTop: spacing[6],
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[3],
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    paddingVertical: spacing[8],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
  },
  emptyIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[4],
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
  },
  emptyDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing[4],
    maxWidth: 260,
  },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
  },
  emptyButtonPressed: {
    opacity: 0.85,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFF",
  },
}));
