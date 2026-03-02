/**
 * Vehicle Action Sheets
 * Bottom sheet for vehicle actions: Block, Maintenance, Report Issue
 */

import { useMemo } from "react";
import { Lock, Wrench, ShieldAlert } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { OptionsSheet, type OptionsSheetOption } from "@/components/ui";
import { useStyles } from "@/styles";

// ─── Vehicle More Options Sheet ─────────────────────────────────────────────

interface VehicleMoreOptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  onBlockVehicle: () => void;
  onAddMaintenance: () => void;
  onReportIssue: () => void;
}

export function VehicleMoreOptionsSheet({
  visible,
  onClose,
  onBlockVehicle,
  onAddMaintenance,
  onReportIssue,
}: VehicleMoreOptionsSheetProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();

  const options = useMemo<OptionsSheetOption[]>(
    () => [
      {
        icon: Lock,
        label: t("instructor.vehicles.blockVehicle"),
        description: t("instructor.vehicles.blockVehicleDesc"),
        onPress: () => {
          onClose();
          setTimeout(onBlockVehicle, 300);
        },
        color: colors.error,
        danger: true,
      },
      {
        icon: Wrench,
        label: t("instructor.vehicles.addMaintenance"),
        description: t("instructor.vehicles.addMaintenanceDesc"),
        onPress: () => {
          onClose();
          setTimeout(onAddMaintenance, 300);
        },
        color: colors.primary,
      },
      {
        icon: ShieldAlert,
        label: t("instructor.vehicles.reportIssue"),
        description: t("instructor.vehicles.reportIssueDesc"),
        onPress: () => {
          onClose();
          setTimeout(onReportIssue, 300);
        },
        color: colors.error,
        danger: true,
      },
    ],
    [colors, t, onClose, onBlockVehicle, onAddMaintenance, onReportIssue]
  );

  return (
    <OptionsSheet
      visible={visible}
      onClose={onClose}
      title={t("instructor.vehicles.actions")}
      options={options}
    />
  );
}
