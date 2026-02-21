/**
 * useAvailabilityOverrides Hook
 * Manages availability override data with TanStack Query
 */

import { useMemo, useCallback, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useAtomValue } from "jotai";
import { format, addDays, parseISO, startOfDay } from "date-fns";

import { availabilityOverrideApi, getErrorMessage } from "@/api";
import { useAuth } from "./useAuth";
import { calendarSyncEnabledAtom } from "@/store/calendar-sync.atom";
import { calendarSyncService } from "@/services/calendar-sync";
import { logger } from "@/utils/logger";
import type {
  AvailabilityOverride,
  CreateOverrideInput,
  BulkCreateOverrideInput,
  UpdateOverrideInput,
  OverridesByDate,
  DateOverrideStatus,
  BulkCreateOverrideResponse,
} from "@/types/availability-override";

// Query keys for cache management
export const overrideQueryKeys = {
  all: ["availability-overrides"] as const,
  list: (instructorId: string, startDate: string, endDate: string) =>
    [...overrideQueryKeys.all, instructorId, startDate, endDate] as const,
  detail: (instructorId: string, overrideId: string) =>
    [...overrideQueryKeys.all, instructorId, overrideId] as const,
};

export interface UseAvailabilityOverridesOptions {
  /** Number of days to look ahead (default: 60) */
  daysAhead?: number;
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
}

export interface UseAvailabilityOverridesReturn {
  /** List of overrides */
  overrides: AvailabilityOverride[];
  /** Overrides grouped by date string (YYYY-MM-DD) */
  overridesByDate: OverridesByDate;
  /** Get status for a specific date */
  getDateStatus: (date: Date) => DateOverrideStatus;
  /** Check if a date is blocked */
  isDateBlocked: (date: Date) => boolean;
  /** Check if a date has additions */
  dateHasAdditions: (date: Date) => boolean;
  /** Get overrides for a specific date */
  getOverridesForDate: (date: Date) => AvailabilityOverride[];
  /** Count of blocked days (full day blocks) */
  blockedCount: number;
  /** Count of days with additions */
  additionsCount: number;
  /** Count of time slot blocks */
  timeSlotBlocksCount: number;
  /** Count of schedule adjustments */
  scheduleAdjustmentsCount: number;
  /** Count of lesson type restrictions */
  lessonRestrictionsCount: number;
  /** Loading state */
  isLoading: boolean;
  /** Refetching state */
  isRefetching: boolean;
  /** Error message */
  error: string | null;
  /** Refetch data */
  refetch: () => void;
  /** Create a new override */
  createOverride: (data: CreateOverrideInput) => Promise<AvailabilityOverride>;
  /** Bulk create overrides for multiple dates */
  createBulkOverrides: (
    data: BulkCreateOverrideInput
  ) => Promise<BulkCreateOverrideResponse["data"]>;
  /** Update an existing override */
  updateOverride: (overrideId: string, data: UpdateOverrideInput) => Promise<AvailabilityOverride>;
  /** Delete an override */
  deleteOverride: (overrideId: string) => Promise<void>;
  /** Creating state */
  isCreating: boolean;
  /** Bulk creating state */
  isBulkCreating: boolean;
  /** Updating state */
  isUpdating: boolean;
  /** Deleting state */
  isDeleting: boolean;
  /** Mutation error */
  mutationError: string | null;
}

/**
 * Hook for managing instructor availability overrides
 *
 * @example
 * ```tsx
 * function OverridesScreen() {
 *   const {
 *     overrides,
 *     isDateBlocked,
 *     dateHasAdditions,
 *     createOverride,
 *     isCreating,
 *   } = useAvailabilityOverrides();
 *
 *   const handleBlockDay = async (date: Date) => {
 *     await createOverride({
 *       date: format(date, "yyyy-MM-dd"),
 *       type: "BLOCK",
 *       reason: "Vacation",
 *     });
 *   };
 *
 *   return (
 *     <CalendarStrip
 *       isDateBlocked={isDateBlocked}
 *       // ...
 *     />
 *   );
 * }
 * ```
 */
export function useAvailabilityOverrides(
  options: UseAvailabilityOverridesOptions = {}
): UseAvailabilityOverridesReturn {
  const { daysAhead = 60, enabled = true } = options;
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const instructorId = user?.entityId || "";
  const isCalendarSyncEnabled = useAtomValue(calendarSyncEnabledAtom);

  // Calculate date range
  const startDate = format(startOfDay(new Date()), "yyyy-MM-dd");
  const endDate = format(addDays(new Date(), daysAhead), "yyyy-MM-dd");

  // Fetch overrides
  const {
    data,
    isLoading,
    isRefetching,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: overrideQueryKeys.list(instructorId, startDate, endDate),
    queryFn: async () => {
      const response = await availabilityOverrideApi.getOverrides(instructorId, {
        start_date: startDate,
        end_date: endDate,
      });
      return response.data;
    },
    enabled: enabled && !!instructorId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const overrides = useMemo(() => data || [], [data]);

  // Group overrides by date
  const overridesByDate = useMemo((): OverridesByDate => {
    const grouped: OverridesByDate = {};
    overrides.forEach((override) => {
      const dateKey = format(parseISO(override.date), "yyyy-MM-dd");
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(override);
    });
    return grouped;
  }, [overrides]);

  // Count blocked days and days with additions by category
  const {
    blockedCount,
    additionsCount,
    timeSlotBlocksCount,
    scheduleAdjustmentsCount,
    lessonRestrictionsCount,
  } = useMemo(() => {
    // Reason categories for counting (defined inside useMemo to avoid dependency issues)
    const TIME_SLOT_REASONS: readonly string[] = ["LUNCH_BREAK", "APPOINTMENT", "BREAK"];
    const SCHEDULE_ADJUSTMENT_REASONS: readonly string[] = ["LATE_START", "EARLY_FINISH"];
    const LESSON_RESTRICTION_REASONS: readonly string[] = ["VEHICLE_UNAVAILABLE", "THEORY_ONLY"];

    const blockedDates = new Set<string>();
    const additionDates = new Set<string>();
    const timeSlotDates = new Set<string>();
    const scheduleAdjustmentDates = new Set<string>();
    const lessonRestrictionDates = new Set<string>();

    overrides.forEach((override) => {
      const dateKey = format(parseISO(override.date), "yyyy-MM-dd");

      if (override.type === "ADDITION") {
        additionDates.add(dateKey);
      } else if (override.type === "BLOCK") {
        const reason = override.block_reason;

        if (reason && TIME_SLOT_REASONS.includes(reason)) {
          timeSlotDates.add(dateKey);
        } else if (reason && SCHEDULE_ADJUSTMENT_REASONS.includes(reason)) {
          scheduleAdjustmentDates.add(dateKey);
        } else if (reason && LESSON_RESTRICTION_REASONS.includes(reason)) {
          lessonRestrictionDates.add(dateKey);
        } else {
          // Full day blocks (VACATION, SICK_LEAVE, etc.)
          blockedDates.add(dateKey);
        }
      }
    });

    return {
      blockedCount: blockedDates.size,
      additionsCount: additionDates.size,
      timeSlotBlocksCount: timeSlotDates.size,
      scheduleAdjustmentsCount: scheduleAdjustmentDates.size,
      lessonRestrictionsCount: lessonRestrictionDates.size,
    };
  }, [overrides]);

  // Helper functions
  const getDateKey = useCallback((date: Date): string => {
    return format(startOfDay(date), "yyyy-MM-dd");
  }, []);

  const getOverridesForDate = useCallback(
    (date: Date): AvailabilityOverride[] => {
      const dateKey = getDateKey(date);
      return overridesByDate[dateKey] || [];
    },
    [overridesByDate, getDateKey]
  );

  const getDateStatus = useCallback(
    (date: Date): DateOverrideStatus => {
      const dateOverrides = getOverridesForDate(date);
      return {
        date,
        isBlocked: dateOverrides.some((o) => o.type === "BLOCK"),
        hasAdditions: dateOverrides.some((o) => o.type === "ADDITION"),
        overrides: dateOverrides,
      };
    },
    [getOverridesForDate]
  );

  const isDateBlocked = useCallback(
    (date: Date): boolean => getDateStatus(date).isBlocked,
    [getDateStatus]
  );

  const dateHasAdditions = useCallback(
    (date: Date): boolean => getDateStatus(date).hasAdditions,
    [getDateStatus]
  );

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (input: CreateOverrideInput) => {
      const response = await availabilityOverrideApi.createOverride(instructorId, input);
      return response.data;
    },
    onSuccess: async (createdOverride) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: overrideQueryKeys.all });

      // Sync to calendar if enabled
      if (isCalendarSyncEnabled && createdOverride) {
        try {
          await calendarSyncService.syncAvailabilityOverride(createdOverride);
          logger.info("Synced new override to calendar", {
            context: { overrideId: createdOverride.id },
          });
        } catch (error) {
          logger.error("Failed to sync override to calendar", error);
        }
      }
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  // Bulk create mutation
  const bulkCreateMutation = useMutation({
    mutationFn: async (input: BulkCreateOverrideInput) => {
      const response = await availabilityOverrideApi.createBulkOverrides(instructorId, input);
      return response.data;
    },
    onSuccess: async (data) => {
      if (data.failed_count === 0) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (data.created_count > 0) {
        // Partial success
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      queryClient.invalidateQueries({ queryKey: overrideQueryKeys.all });

      // Sync created overrides to calendar if enabled
      if (isCalendarSyncEnabled && data.created && data.created.length > 0) {
        try {
          await calendarSyncService.syncAvailabilityOverrides(data.created);
          logger.info("Synced bulk overrides to calendar", {
            context: { count: data.created.length },
          });
        } catch (error) {
          logger.error("Failed to sync bulk overrides to calendar", error);
        }
      }
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ overrideId, data }: { overrideId: string; data: UpdateOverrideInput }) => {
      const response = await availabilityOverrideApi.updateOverride(instructorId, overrideId, data);
      return response.data;
    },
    onSuccess: async (updatedOverride) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: overrideQueryKeys.all });

      // Sync updated override to calendar if enabled
      if (isCalendarSyncEnabled && updatedOverride) {
        try {
          await calendarSyncService.syncAvailabilityOverride(updatedOverride);
          logger.info("Synced updated override to calendar", {
            context: { overrideId: updatedOverride.id },
          });
        } catch (error) {
          logger.error("Failed to sync updated override to calendar", error);
        }
      }
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (overrideId: string) => {
      await availabilityOverrideApi.deleteOverride(instructorId, overrideId);
      return overrideId;
    },
    onSuccess: async (deletedOverrideId) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: overrideQueryKeys.all });

      // Remove from calendar if sync is enabled
      if (isCalendarSyncEnabled && deletedOverrideId) {
        try {
          await calendarSyncService.removeAvailabilityOverride(deletedOverrideId);
          logger.info("Removed override from calendar", {
            context: { overrideId: deletedOverrideId },
          });
        } catch (error) {
          logger.error("Failed to remove override from calendar", error);
        }
      }
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  // Get mutation error
  const mutationError =
    createMutation.error || bulkCreateMutation.error || updateMutation.error || deleteMutation.error
      ? getErrorMessage(
          createMutation.error ||
            bulkCreateMutation.error ||
            updateMutation.error ||
            deleteMutation.error
        )
      : null;

  // Auto-sync overrides to calendar when calendar sync is enabled and overrides change
  useEffect(() => {
    if (!isCalendarSyncEnabled || !overrides.length) return;

    // Debounce the sync to avoid too many operations
    const timer = setTimeout(async () => {
      try {
        await calendarSyncService.syncAvailabilityOverrides(overrides);
        logger.info("Auto-synced availability overrides to calendar", {
          context: { count: overrides.length },
        });
      } catch (error) {
        logger.error("Failed to auto-sync overrides to calendar", error);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [isCalendarSyncEnabled, overrides]);

  // Stable mutation wrappers with useCallback
  const createOverride = useCallback(
    async (data: CreateOverrideInput): Promise<AvailabilityOverride> => {
      return createMutation.mutateAsync(data);
    },
    [createMutation]
  );

  const createBulkOverrides = useCallback(
    async (data: BulkCreateOverrideInput): Promise<BulkCreateOverrideResponse["data"]> => {
      return bulkCreateMutation.mutateAsync(data);
    },
    [bulkCreateMutation]
  );

  const updateOverride = useCallback(
    async (overrideId: string, data: UpdateOverrideInput): Promise<AvailabilityOverride> => {
      return updateMutation.mutateAsync({ overrideId, data });
    },
    [updateMutation]
  );

  const deleteOverride = useCallback(
    async (overrideId: string): Promise<void> => {
      await deleteMutation.mutateAsync(overrideId);
    },
    [deleteMutation]
  );

  // Stable refetch wrapper
  const refetchOverrides = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    overrides,
    overridesByDate,
    getDateStatus,
    isDateBlocked,
    dateHasAdditions,
    getOverridesForDate,
    blockedCount,
    additionsCount,
    timeSlotBlocksCount,
    scheduleAdjustmentsCount,
    lessonRestrictionsCount,
    isLoading,
    isRefetching,
    error: queryError ? getErrorMessage(queryError) : null,
    refetch: refetchOverrides,
    createOverride,
    createBulkOverrides,
    updateOverride,
    deleteOverride,
    isCreating: createMutation.isPending,
    isBulkCreating: bulkCreateMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    mutationError,
  };
}

export default useAvailabilityOverrides;
