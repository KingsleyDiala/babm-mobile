/**
 * AddMaintenanceSheet
 * Bottom sheet form for adding a maintenance log entry
 */

import { useState, useCallback } from "react";
import { Text, TouchableOpacity, TextInput, ScrollView, Platform } from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Calendar } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useTranslation } from "@/i18n";
import { sanitizeTextInput } from "@/utils/validation";
import { BottomSheet, Button } from "@/components/ui";
import { createVehicleMaintenanceLog } from "@/api/vehicle.api";
import { useStyles } from "@/styles";
import { useSharedSheetStyles } from "./shared-sheet-styles";

const MAINTENANCE_TYPES = [
  "oil_change",
  "tire_change",
  "brake_service",
  "inspection",
  "tuv",
  "insurance_renewal",
  "repair",
  "other",
];

interface AddMaintenanceSheetProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  onError?: (message: string) => void;
  onDismissed?: () => void;
  vehicleId: string;
}

export function AddMaintenanceSheet({
  visible,
  onClose,
  onSuccess,
  onError,
  onDismissed,
  vehicleId,
}: AddMaintenanceSheetProps) {
  const styles = useSharedSheetStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [maintType, setMaintType] = useState("");
  const [maintDescription, setMaintDescription] = useState("");
  const [maintDate, setMaintDate] = useState(new Date());
  const [maintCost, setMaintCost] = useState("");
  const [maintMileage, setMaintMileage] = useState("");
  const [maintPerformedBy, setMaintPerformedBy] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);

  const resetForm = useCallback(() => {
    setMaintType("");
    setMaintDescription("");
    setMaintDate(new Date());
    setMaintCost("");
    setMaintMileage("");
    setMaintPerformedBy("");
    setShowDatePicker(false);
  }, []);

  const addMutation = useMutation({
    mutationFn: (data: Parameters<typeof createVehicleMaintenanceLog>[1]) =>
      createVehicleMaintenanceLog(vehicleId, data),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-maintenance-logs", vehicleId] });
      resetForm();
      if (onSuccess) {
        onSuccess();
      } else {
        onClose();
      }
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = error?.response?.data?.message || error?.message || t("common.error");
      onError?.(message);
    },
  });

  const handleSubmit = useCallback(() => {
    if (!maintType || !maintDescription.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addMutation.mutate({
      type: maintType,
      description: maintDescription.trim(),
      date: maintDate.toISOString(),
      ...(maintCost ? { cost: parseFloat(maintCost.replace(/\./g, "").replace(",", ".")) } : {}),
      ...(maintMileage ? { mileage_at_service: maintMileage } : {}),
      ...(maintPerformedBy ? { performed_by: maintPerformedBy } : {}),
    });
  }, [
    maintType,
    maintDescription,
    maintDate,
    maintCost,
    maintMileage,
    maintPerformedBy,
    addMutation,
  ]);

  const isValid = maintType.length > 0 && maintDescription.trim().length > 0;

  const footer = (
    <Button
      title={t("instructor.vehicles.addMaintenance")}
      onPress={handleSubmit}
      loading={addMutation.isPending}
      disabled={!isValid}
      fullWidth
    />
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onDismissed={onDismissed}
      title={t("instructor.vehicles.addMaintenance")}
      footer={footer}
    >
      {/* Maintenance Type */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.maintenanceType")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        {MAINTENANCE_TYPES.map((type) => (
          <TouchableOpacity
            key={type}
            style={[styles.chip, maintType === type && styles.chipSelected]}
            onPress={() => {
              Haptics.selectionAsync();
              setMaintType(type);
            }}
          >
            <Text style={[styles.chipText, maintType === type && styles.chipTextSelected]}>
              {t(`instructor.vehicles.maintenanceTypes.${type}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Date */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.maintenanceDate")}</Text>
      <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowDatePicker(true)}>
        <Calendar size={18} color={colors.primary} strokeWidth={2} />
        <Text style={styles.datePickerText}>{format(maintDate, "dd.MM.yyyy", { locale: de })}</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <DateTimePicker
          value={maintDate}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          maximumDate={new Date()}
          locale="de"
          onChange={(_e: DateTimePickerEvent, date?: Date) => {
            if (Platform.OS === "android") {
              setShowDatePicker(false);
            }
            if (date) setMaintDate(date);
          }}
        />
      )}
      {showDatePicker && Platform.OS === "ios" && (
        <TouchableOpacity style={styles.pickerDoneButton} onPress={() => setShowDatePicker(false)}>
          <Text style={styles.pickerDoneText}>{t("common.done")}</Text>
        </TouchableOpacity>
      )}

      {/* Description */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.maintenanceDescription")}</Text>
      <TextInput
        style={styles.textArea}
        value={maintDescription}
        onChangeText={(text) => setMaintDescription(sanitizeTextInput(text))}
        placeholder={t("instructor.vehicles.maintenanceDescPlaceholder")}
        placeholderTextColor={colors.textSecondary}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />

      {/* Cost */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.maintenanceCostInput")}</Text>
      <TextInput
        style={styles.textInput}
        value={maintCost}
        onChangeText={setMaintCost}
        onBlur={() => {
          const raw = maintCost.replace(/\./g, "").replace(",", ".");
          const num = parseFloat(raw);
          if (!isNaN(num)) {
            setMaintCost(
              num.toLocaleString("de-DE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            );
          }
        }}
        onFocus={() => {
          const raw = maintCost.replace(/\./g, "").replace(",", ".");
          const num = parseFloat(raw);
          if (!isNaN(num)) {
            setMaintCost(num.toString());
          }
        }}
        placeholder="0,00"
        placeholderTextColor={colors.textSecondary}
        keyboardType="decimal-pad"
      />

      {/* Mileage */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.maintenanceMileageInput")}</Text>
      <TextInput
        style={styles.textInput}
        value={maintMileage}
        onChangeText={setMaintMileage}
        placeholder="0"
        placeholderTextColor={colors.textSecondary}
        keyboardType="number-pad"
      />

      {/* Performed By */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.maintenancePerformedByInput")}</Text>
      <TextInput
        style={styles.textInput}
        value={maintPerformedBy}
        onChangeText={(text) => setMaintPerformedBy(sanitizeTextInput(text))}
        placeholder=""
        placeholderTextColor={colors.textSecondary}
      />
    </BottomSheet>
  );
}
