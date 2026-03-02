/**
 * BlockedDatesList
 * Display-only list of blocked vehicle date ranges with delete capability
 */

import { View, Text, TouchableOpacity } from "react-native";
import { Calendar, Trash2, Ban } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/ui";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useFeedback } from "@/hooks/useFeedback";
import {
  getVehicleAvailabilityExceptions,
  deleteVehicleAvailabilityException,
} from "@/api/vehicle.api";
import type { VehicleAvailabilityException } from "@/api/vehicle.api";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";

interface BlockedDatesListProps {
  vehicleId: string;
}

export function BlockedDatesList({ vehicleId }: BlockedDatesListProps) {
  const styles = useListStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { confirm, ConfirmationModalComponent } = useConfirmation();
  const { showError, FeedbackModalComponent } = useFeedback();

  const { data: exceptions, isLoading } = useQuery({
    queryKey: ["vehicle-availability-exceptions", vehicleId],
    queryFn: () => getVehicleAvailabilityExceptions(vehicleId),
    enabled: !!vehicleId,
  });

  const unblockMutation = useMutation({
    mutationFn: (exceptionId: string) => deleteVehicleAvailabilityException(vehicleId, exceptionId),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-availability-exceptions", vehicleId] });
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      const message = error?.response?.data?.message || error?.message || t("common.error");
      showError({ title: t("common.error"), message });
    },
  });

  const handleUnblock = async (exceptionId: string) => {
    const confirmed = await confirm({
      type: "danger",
      title: t("instructor.vehicles.unblockConfirmTitle"),
      message: t("instructor.vehicles.unblockConfirmMessage"),
      confirmText: t("instructor.vehicles.unblockVehicle"),
      cancelText: t("common.cancel"),
    });

    if (confirmed) {
      unblockMutation.mutate(exceptionId);
    }
  };

  return (
    <View>
      <Text style={styles.sectionTitle}>{t("instructor.vehicles.blockedDates")}</Text>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.emptyText}>...</Text>
        </View>
      ) : !exceptions?.length ? (
        <EmptyState
          icon={<Ban size={32} color={colors.textSecondary} strokeWidth={1.5} />}
          title={t("instructor.vehicles.noBlockedDates")}
          asCard
        />
      ) : (
        exceptions.map((exc: VehicleAvailabilityException) => {
          const startDate = format(parseISO(exc.start), "dd.MM.yyyy HH:mm", { locale: de });
          const endDate = format(parseISO(exc.end), "dd.MM.yyyy HH:mm", { locale: de });
          const isDeleting = unblockMutation.isPending && unblockMutation.variables === exc.id;

          return (
            <View key={exc.id} style={[styles.card, isDeleting && { opacity: 0.5 }]}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <View style={styles.dateRow}>
                    <Calendar size={16} color={colors.error} strokeWidth={2} />
                    <Text style={styles.dateText}>
                      {startDate} — {endDate}
                    </Text>
                  </View>
                  <Text style={styles.reasonText}>{exc.reason}</Text>
                </View>
                <TouchableOpacity
                  style={styles.unblockButton}
                  onPress={() => handleUnblock(exc.id)}
                  disabled={isDeleting}
                  activeOpacity={0.7}
                >
                  <Trash2 size={16} color={colors.error} strokeWidth={2} />
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}

      <ConfirmationModalComponent />
      <FeedbackModalComponent />
    </View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const useListStyles = createThemedStyles((colors) => ({
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[3],
  },
  loadingContainer: {
    padding: spacing[4],
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[2],
    borderWidth: 1,
    borderColor: colors.error + "30",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[2],
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[1],
  },
  dateText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  reasonText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginLeft: spacing[2] + 16,
  },
  unblockButton: {
    padding: spacing[2],
    borderRadius: borderRadius.md,
    backgroundColor: colors.error + "15",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 40,
    minHeight: 40,
  },
}));
