/**
 * Vacation Requests Screen
 * Shows leave balance, list of requests with status filter, and create action
 */

import { useState, useCallback, useMemo, useRef } from "react";
import { View, Text, FlatList, Pressable, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing } from "@/styles";
import { BlurredHeaderScreen, ConfirmationModal } from "@/components/ui";
import {
  LeaveBalanceCard,
  LeaveRequestCard,
  LeaveRequestCardSkeleton,
  CreateLeaveRequestSheet,
} from "@/components/instructor/vacation";
import { useLeaveRequests } from "@/hooks/useLeaveRequests";
import { useFeedback } from "@/hooks/useFeedback";
import { useTranslation } from "@/i18n";
import { getErrorMessage } from "@/api/client";
import type {
  LeaveRequestStatus,
  BlockReason,
  CreateLeaveRequestInput,
} from "@/types/leave-request";

// ============================================================================
// Constants
// ============================================================================

const STATUS_FILTERS: Array<{ key: LeaveRequestStatus | "ALL"; labelKey: string }> = [
  { key: "ALL", labelKey: "instructor.vacation.filterAll" },
  { key: "PENDING", labelKey: "status.pending" },
  { key: "APPROVED", labelKey: "status.approved" },
  { key: "REJECTED", labelKey: "status.rejected" },
];

// ============================================================================
// Component
// ============================================================================

export default function VacationRequestsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { showSuccess, showError, FeedbackModalComponent } = useFeedback();
  const insets = useSafeAreaInsets();

  // Header height: safe area top + 44pt header + 30pt fade gradient
  const headerContentPadding = insets.top + 44 + 30;

  // State
  const [activeFilter, setActiveFilter] = useState<LeaveRequestStatus | "ALL">("ALL");
  const [showCreateSheet, setShowCreateSheet] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  // Pending feedback to show after sheet is fully dismissed (avoids RN Modal stacking issues)
  const pendingFeedbackRef = useRef<{ type: "success" | "error"; title: string } | null>(null);

  // Query hook
  const status = activeFilter === "ALL" ? undefined : activeFilter;
  const {
    requests,
    balance,
    isLoading,
    isLoadingBalance,
    isFetching,
    refetch,
    create,
    cancel,
    isCreating,
    isCancelling,
  } = useLeaveRequests({ status });

  // Leave type labels
  const getLeaveTypeLabel = useCallback(
    (type: BlockReason): string => {
      const key = `instructor.vacation.types.${type.toLowerCase()}`;
      return t(key);
    },
    [t]
  );

  // Handlers
  const handleFilterChange = useCallback((filter: LeaveRequestStatus | "ALL") => {
    Haptics.selectionAsync();
    setActiveFilter(filter);
  }, []);

  const handleCreateSubmit = useCallback(
    async (data: CreateLeaveRequestInput) => {
      try {
        const message = await create(data);
        pendingFeedbackRef.current = {
          type: "success",
          title: message || t("instructor.vacation.toast.created"),
        };
      } catch (error) {
        pendingFeedbackRef.current = {
          type: "error",
          title: getErrorMessage(error) || t("instructor.vacation.toast.error"),
        };
      }
      setShowCreateSheet(false);
    },
    [create, t]
  );

  // Show feedback after the sheet's Modal is fully unmounted (avoids RN Modal stacking)
  const handleCreateSheetDismissed = useCallback(() => {
    const feedback = pendingFeedbackRef.current;
    if (!feedback) return;
    pendingFeedbackRef.current = null;
    if (feedback.type === "success") {
      showSuccess({ title: feedback.title });
    } else {
      showError({ title: feedback.title });
    }
  }, [showSuccess, showError]);

  const handleCancelPress = useCallback((requestId: string) => {
    setCancellingId(requestId);
    setShowCancelConfirm(true);
  }, []);

  const handleCancelConfirm = useCallback(async () => {
    if (!cancellingId) return;
    setShowCancelConfirm(false);
    try {
      const message = await cancel(cancellingId);
      showSuccess({
        title: message || t("instructor.vacation.toast.cancelled"),
      });
    } catch (error) {
      showError({
        title: getErrorMessage(error) || t("instructor.vacation.toast.error"),
      });
    } finally {
      setCancellingId(null);
    }
  }, [cancellingId, cancel, t, showSuccess, showError]);

  // Memoized header
  const ListHeader = useMemo(
    () => (
      <View style={styles.listHeader}>
        {/* Balance Card */}
        {balance && !isLoadingBalance && (
          <View style={styles.balanceContainer}>
            <LeaveBalanceCard balance={balance} />
          </View>
        )}

        {/* Filter tabs */}
        <View style={styles.filterRow}>
          {STATUS_FILTERS.map((filter) => {
            const isActive = activeFilter === filter.key;
            return (
              <Pressable
                key={filter.key}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => handleFilterChange(filter.key)}
              >
                <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                  {t(filter.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    ),
    [balance, isLoadingBalance, activeFilter, handleFilterChange, styles, t]
  );

  // Empty state
  const EmptyState = useMemo(
    () => (
      <View style={styles.emptyState}>
        <Text style={styles.emptyTitle}>{t("instructor.vacation.noRequests")}</Text>
        <Text style={styles.emptyDescription}>{t("instructor.vacation.noRequestsDesc")}</Text>
      </View>
    ),
    [styles, t]
  );

  return (
    <BlurredHeaderScreen
      title={t("instructor.vacation.title")}
      onBack={() => router.back()}
      scrollable={false}
      contentPadding={0}
      contentStyle={{ paddingTop: 0 }}
    >
      {/* List */}
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.listContent}>
              {[1, 2, 3].map((i) => (
                <LeaveRequestCardSkeleton key={i} />
              ))}
            </View>
          ) : (
            EmptyState
          )
        }
        renderItem={({ item }) => (
          <View style={styles.listContent}>
            <LeaveRequestCard
              request={item}
              onCancel={item.status === "PENDING" ? () => handleCancelPress(item.id) : undefined}
              isCancelling={isCancelling && cancellingId === item.id}
              getLeaveTypeLabel={getLeaveTypeLabel}
            />
          </View>
        )}
        contentContainerStyle={[styles.flatListContent, { paddingTop: headerContentPadding }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={refetch}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressViewOffset={headerContentPadding}
          />
        }
      />

      {/* FAB: New Request */}
      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setShowCreateSheet(true);
        }}
      >
        <Plus size={24} color="#FFFFFF" />
      </Pressable>

      {/* Create Sheet */}
      <CreateLeaveRequestSheet
        visible={showCreateSheet}
        onClose={() => setShowCreateSheet(false)}
        onDismissed={handleCreateSheetDismissed}
        onSubmit={handleCreateSubmit}
        isSubmitting={isCreating}
        balance={balance}
      />

      {/* Cancel Confirmation */}
      <ConfirmationModal
        visible={showCancelConfirm}
        type="warning"
        title={t("instructor.vacation.card.cancel")}
        message={t("instructor.vacation.card.cancel")}
        confirmText={t("instructor.vacation.card.cancel")}
        cancelText={t("common.cancel")}
        onConfirm={handleCancelConfirm}
        onCancel={() => setShowCancelConfirm(false)}
      />

      <FeedbackModalComponent />
    </BlurredHeaderScreen>
  );
}

// ============================================================================
// Styles
// ============================================================================

const useScreenStyles = createThemedStyles((colors) => ({
  flatListContent: {
    paddingBottom: 100,
  },
  listHeader: {
    paddingBottom: spacing[3],
  },
  balanceContainer: {
    paddingHorizontal: spacing[4],
    marginBottom: spacing[4],
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: spacing[4],
    gap: spacing[2],
  },
  filterChip: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: 9999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  listContent: {
    paddingHorizontal: spacing[4],
  },
  emptyState: {
    alignItems: "center",
    paddingHorizontal: spacing[8],
    paddingTop: spacing[16],
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  fab: {
    position: "absolute",
    bottom: spacing[8],
    right: spacing[5],
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  fabPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
}));
