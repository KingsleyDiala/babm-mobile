/**
 * BlockVehicleSheet
 * Bottom sheet form for blocking a vehicle for a date range
 */

import { useState, useCallback } from "react";
import { Text, TextInput } from "react-native";
import * as Haptics from "expo-haptics";
import { addDays } from "date-fns";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useTranslation } from "@/i18n";
import { sanitizeTextInput } from "@/utils/validation";
import { BottomSheet, Button, DateTimePickerField } from "@/components/ui";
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

  const resetForm = useCallback(() => {
    setBlockStartDate(new Date());
    setBlockEndDate(addDays(new Date(), 1));
    setBlockReason("");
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

  const handleStartDateChange = useCallback(
    (date: Date) => {
      setBlockStartDate(date);
      if (date >= blockEndDate) setBlockEndDate(addDays(date, 1));
    },
    [blockEndDate]
  );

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
      <DateTimePickerField
        value={blockStartDate}
        onChange={handleStartDateChange}
        mode="datetime"
        label={t("instructor.vehicles.blockStartDate")}
        minimumDate={new Date()}
        buttonStyle={styles.datePickerButton}
      />

      {/* End Date */}
      <DateTimePickerField
        value={blockEndDate}
        onChange={setBlockEndDate}
        mode="datetime"
        label={t("instructor.vehicles.blockEndDate")}
        minimumDate={blockStartDate}
        buttonStyle={styles.datePickerButton}
        style={{ marginTop: 12 }}
      />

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
