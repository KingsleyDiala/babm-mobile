/**
 * MaintenanceLogsList
 * Display-only list of vehicle maintenance log cards
 */

import { View, Text } from "react-native";
import { Wrench } from "lucide-react-native";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import { useQuery } from "@tanstack/react-query";

import { useTranslation } from "@/i18n";
import { EmptyState } from "@/components/ui";
import { getVehicleMaintenanceLogs } from "@/api/vehicle.api";
import type { VehicleMaintenanceLog } from "@/api/vehicle.api";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";

interface MaintenanceLogsListProps {
  vehicleId: string;
}

export function MaintenanceLogsList({ vehicleId }: MaintenanceLogsListProps) {
  const styles = useListStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const { data: logs, isLoading } = useQuery({
    queryKey: ["vehicle-maintenance-logs", vehicleId],
    queryFn: () => getVehicleMaintenanceLogs(vehicleId),
    enabled: !!vehicleId,
  });

  return (
    <View>
      <Text style={styles.sectionTitle}>{t("instructor.vehicles.maintenanceHistory")}</Text>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.emptyText}>...</Text>
        </View>
      ) : !logs?.length ? (
        <EmptyState
          icon={<Wrench size={32} color={colors.textSecondary} strokeWidth={1.5} />}
          title={t("instructor.vehicles.noMaintenance")}
          asCard
        />
      ) : (
        logs.map((log: VehicleMaintenanceLog) => {
          const dateStr = format(parseISO(log.date), "dd.MM.yyyy", { locale: de });
          const typeLabel = t(`instructor.vehicles.maintenanceTypes.${log.type}`) || log.type;

          return (
            <View key={log.id} style={styles.card}>
              <View style={styles.headerRow}>
                <View style={styles.typeBadge}>
                  <Text style={styles.typeBadgeText}>{typeLabel}</Text>
                </View>
                <Text style={styles.dateText}>{dateStr}</Text>
              </View>
              <Text style={styles.description}>{log.description}</Text>
              <View style={styles.detailsRow}>
                {log.cost && (
                  <Text style={styles.detailText}>
                    {t("instructor.vehicles.maintenanceCost")}: €
                    {parseFloat(log.cost).toLocaleString("de-DE", { minimumFractionDigits: 2 })}
                  </Text>
                )}
                {log.mileage_at_service && (
                  <Text style={styles.detailText}>
                    {t("instructor.vehicles.maintenanceMileage")}:{" "}
                    {Number(log.mileage_at_service).toLocaleString("de-DE")} km
                  </Text>
                )}
              </View>
              {log.performed_by && (
                <Text style={styles.performedBy}>
                  {t("instructor.vehicles.maintenancePerformedBy")}: {log.performed_by}
                </Text>
              )}
              {log.next_due_date && (
                <Text style={styles.nextDue}>
                  {t("instructor.vehicles.maintenanceNextDue")}:{" "}
                  {format(parseISO(log.next_due_date), "dd.MM.yyyy", { locale: de })}
                </Text>
              )}
            </View>
          );
        })
      )}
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
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[2],
  },
  typeBadge: {
    backgroundColor: colors.primary + "20",
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary,
  },
  dateText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  description: {
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing[2],
  },
  detailsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[3],
    marginBottom: spacing[1],
  },
  detailText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  performedBy: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing[1],
  },
  nextDue: {
    fontSize: 13,
    color: colors.warning,
    marginTop: spacing[1],
    fontWeight: "500",
  },
}));
