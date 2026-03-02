/**
 * BlockVehicleSheet
 * Bottom sheet form for blocking a vehicle for a date range
 */

import { useState, useCallback } from "react";
import { Text, TouchableOpacity, TextInput, Platform } from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Calendar } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { addDays } from "date-fns";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useTranslation } from "@/i18n";
import { sanitizeTextInput } from "@/utils/validation";
import { BottomSheet, Button } from "@/components/ui";
import { createVehicleAvailabilityException } from "@/api/vehicle.api";
import { useStyles } from "@/styles";
import { useSharedSheetStyles } from "./shared-sheet-styles";

interface BlockVehicleSheetProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  onError?: (message: string) => void;
  onDismissed?: () => void;
  vehicleId: string;
}

export function BlockVehicleSheet({
  visible,
  onClose,
  onSuccess,
  onError,
  onDismissed,
  vehicleId,
}: BlockVehicleSheetProps) {
  const styles = useSharedSheetStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [blockStartDate, setBlockStartDate] = useState(new Date());
  const [blockEndDate, setBlockEndDate] = useState(addDays(new Date(), 1));
  const [blockReason, setBlockReason] = useState("");
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const resetForm = useCallback(() => {
    setBlockStartDate(new Date());
    setBlockEndDate(addDays(new Date(), 1));
    setBlockReason("");
    setShowStartPicker(false);
    setShowEndPicker(false);
  }, []);

  const blockMutation = useMutation({
    mutationFn: (data: { start: string; end: string; reason: string }) =>
      createVehicleAvailabilityException(vehicleId, data),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-availability-exceptions", vehicleId] });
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
    if (!blockReason.trim() || blockEndDate <= blockStartDate) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    blockMutation.mutate({
      start: blockStartDate.toISOString(),
      end: blockEndDate.toISOString(),
      reason: blockReason.trim(),
    });
  }, [blockReason, blockEndDate, blockStartDate, blockMutation]);

  const isValid = blockReason.trim().length > 0 && blockEndDate > blockStartDate;

  const footer = (
    <Button
      title={t("instructor.vehicles.blockVehicle")}
      onPress={handleSubmit}
      loading={blockMutation.isPending}
      disabled={!isValid}
      color="danger"
      fullWidth
    />
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onDismissed={onDismissed}
      title={t("instructor.vehicles.blockVehicle")}
      footer={footer}
    >
      {/* Start Date */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.blockStartDate")}</Text>
      <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowStartPicker(true)}>
        <Calendar size={18} color={colors.primary} strokeWidth={2} />
        <Text style={styles.datePickerText}>
          {format(blockStartDate, "dd.MM.yyyy HH:mm", { locale: de })}
        </Text>
      </TouchableOpacity>
      {showStartPicker && (
        <DateTimePicker
          value={blockStartDate}
          mode="datetime"
          display={Platform.OS === "ios" ? "inline" : "default"}
          minimumDate={new Date()}
          locale="de"
          onChange={(_e: DateTimePickerEvent, date?: Date) => {
            if (Platform.OS === "android") {
              setShowStartPicker(false);
            }
            if (date) {
              setBlockStartDate(date);
              if (date >= blockEndDate) setBlockEndDate(addDays(date, 1));
            }
          }}
        />
      )}
      {showStartPicker && Platform.OS === "ios" && (
        <TouchableOpacity style={styles.pickerDoneButton} onPress={() => setShowStartPicker(false)}>
          <Text style={styles.pickerDoneText}>{t("common.done")}</Text>
        </TouchableOpacity>
      )}

      {/* End Date */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.blockEndDate")}</Text>
      <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowEndPicker(true)}>
        <Calendar size={18} color={colors.primary} strokeWidth={2} />
        <Text style={styles.datePickerText}>
          {format(blockEndDate, "dd.MM.yyyy HH:mm", { locale: de })}
        </Text>
      </TouchableOpacity>
      {showEndPicker && (
        <DateTimePicker
          value={blockEndDate}
          mode="datetime"
          display={Platform.OS === "ios" ? "inline" : "default"}
          minimumDate={blockStartDate}
          locale="de"
          onChange={(_e: DateTimePickerEvent, date?: Date) => {
            if (Platform.OS === "android") {
              setShowEndPicker(false);
            }
            if (date) setBlockEndDate(date);
          }}
        />
      )}
      {showEndPicker && Platform.OS === "ios" && (
        <TouchableOpacity style={styles.pickerDoneButton} onPress={() => setShowEndPicker(false)}>
          <Text style={styles.pickerDoneText}>{t("common.done")}</Text>
        </TouchableOpacity>
      )}

      {/* Reason */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.blockReason")}</Text>
      <TextInput
        style={styles.textArea}
        value={blockReason}
        onChangeText={(text) => setBlockReason(sanitizeTextInput(text))}
        placeholder={t("instructor.vehicles.blockReasonPlaceholder")}
        placeholderTextColor={colors.textSecondary}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />
    </BottomSheet>
  );
}
