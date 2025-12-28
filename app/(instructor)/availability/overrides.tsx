/**
 * Instructor Daily Overrides Screen
 * Manage daily availability exceptions (blocks and additions)
 * Supports multi-day selection for bulk blocking
 */

import { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Pressable,
  Switch,
} from "react-native";
import { Ban, Clock, CalendarOff, Plus, CalendarRange } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { useAvailabilityOverrides, useAuth } from "@/hooks";
import { ScreenHeader } from "@/components/ui";
import { OverrideCalendar, OverrideDateSheet, OverridesList } from "@/components/availability";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";

/**
 * Summary Card Component
 */
function SummaryCard({
  blockedCount,
  additionsCount,
}: {
  blockedCount: number;
  additionsCount: number;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryItem}>
        <View style={[styles.summaryIconBg, { backgroundColor: `${colors.error}15` }]}>
          <Ban size={18} color={colors.error} />
        </View>
        <View>
          <Text style={styles.summaryValue}>{blockedCount}</Text>
          <Text style={styles.summaryLabel}>
            {t("instructor.availability.overrides.blockedDays")}
          </Text>
        </View>
      </View>

      <View style={styles.summaryDivider} />

      <View style={styles.summaryItem}>
        <View style={[styles.summaryIconBg, { backgroundColor: `${colors.success}15` }]}>
          <Clock size={18} color={colors.success} />
        </View>
        <View>
          <Text style={styles.summaryValue}>{additionsCount}</Text>
          <Text style={styles.summaryLabel}>
            {t("instructor.availability.overrides.additionDays")}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * Empty State Component
 */
function EmptyState({ onAddPress }: { onAddPress: () => void }) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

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
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onAddPress();
        }}
      >
        <Plus size={18} color="#FFF" />
        <Text style={styles.emptyButtonText}>
          {t("instructor.availability.overrides.blockDay")}
        </Text>
      </Pressable>
    </View>
  );
}

/**
 * Main Overrides Screen
 */
export default function OverridesScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();

  // Get instructor ID from auth context
  const instructorId = user?.entityId || "";

  // State
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);

  // Data from hook
  const {
    overrides,
    blockedCount,
    additionsCount,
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

  // Get overrides for selected date (single mode only)
  const selectedDateOverrides =
    selectedDate && !multiSelectMode ? getOverridesForDate(selectedDate) : [];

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

  const hasOverrides = overrides.length > 0;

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
          />
        }
      >
        {/* Summary Card */}
        <SummaryCard blockedCount={blockedCount} additionsCount={additionsCount} />

        {/* Multi-select toggle */}
        <View style={styles.multiSelectToggle}>
          <View style={styles.multiSelectToggleLeft}>
            <CalendarRange size={18} color={colors.textSecondary} />
            <Text style={styles.multiSelectToggleText}>
              {t("instructor.availability.overrides.blockDays")}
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

        {/* Bulk block button (only in multi-select mode with selections) */}
        {multiSelectMode && selectedDates.length > 0 && (
          <Pressable
            style={({ pressed }) => [
              styles.bulkBlockButton,
              pressed && styles.bulkBlockButtonPressed,
            ]}
            onPress={handleBulkBlock}
          >
            <Ban size={18} color="#FFF" />
            <Text style={styles.bulkBlockButtonText}>
              {t("instructor.availability.overrides.blockDays")} ({selectedDates.length})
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
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginTop: spacing[4],
  },
  summaryItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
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
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  summaryDivider: {
    width: 1,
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

  // Bulk block button
  bulkBlockButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    backgroundColor: colors.error,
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
