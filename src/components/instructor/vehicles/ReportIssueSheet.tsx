/**
 * ReportIssueSheet
 * Bottom sheet form for reporting a vehicle issue
 */

import { useState, useCallback } from "react";
import { Text, TouchableOpacity, TextInput, ScrollView } from "react-native";
import * as Haptics from "expo-haptics";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useTranslation } from "@/i18n";
import { sanitizeTextInput } from "@/utils/validation";
import { BottomSheet, Button } from "@/components/ui";
import { createVehicleIssueReport } from "@/api/vehicle.api";
import { useStyles } from "@/styles";
import { useSharedSheetStyles } from "./shared-sheet-styles";

const CATEGORIES = [
  "mechanical",
  "electrical",
  "body_damage",
  "interior",
  "safety",
  "cleanliness",
  "other",
];

const SEVERITIES = ["low", "medium", "high", "critical"];

interface ReportIssueSheetProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  onError?: (message: string) => void;
  onDismissed?: () => void;
  vehicleId: string;
}

export function ReportIssueSheet({
  visible,
  onClose,
  onSuccess,
  onError,
  onDismissed,
  vehicleId,
}: ReportIssueSheetProps) {
  const styles = useSharedSheetStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [description, setDescription] = useState("");

  const resetForm = useCallback(() => {
    setCategory("");
    setSeverity("medium");
    setDescription("");
  }, []);

  const createMutation = useMutation({
    mutationFn: (data: { category: string; severity: string; description: string }) =>
      createVehicleIssueReport(vehicleId, data),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-issue-reports", vehicleId] });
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
    if (!category || !description.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    createMutation.mutate({ category, severity, description: description.trim() });
  }, [category, severity, description, createMutation]);

  const isValid = category.length > 0 && description.trim().length > 0;

  const footer = (
    <Button
      title={t("instructor.vehicles.reportIssue")}
      onPress={handleSubmit}
      loading={createMutation.isPending}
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
      title={t("instructor.vehicles.reportIssue")}
      footer={footer}
    >
      {/* Category */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.issueCategory")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.chip, category === cat && styles.chipSelected]}
            onPress={() => {
              Haptics.selectionAsync();
              setCategory(cat);
            }}
          >
            <Text style={[styles.chipText, category === cat && styles.chipTextSelected]}>
              {t(`instructor.vehicles.categories.${cat}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Severity */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.issueSeverity")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        {SEVERITIES.map((sev) => (
          <TouchableOpacity
            key={sev}
            style={[styles.chip, severity === sev && styles.chipSelected]}
            onPress={() => {
              Haptics.selectionAsync();
              setSeverity(sev);
            }}
          >
            <Text style={[styles.chipText, severity === sev && styles.chipTextSelected]}>
              {t(`instructor.vehicles.severities.${sev}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Description */}
      <Text style={styles.fieldLabel}>{t("instructor.vehicles.issueDescription")}</Text>
      <TextInput
        style={styles.textArea}
        value={description}
        onChangeText={(text) => setDescription(sanitizeTextInput(text))}
        placeholder={t("instructor.vehicles.issueDescription")}
        placeholderTextColor={colors.textSecondary}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />
    </BottomSheet>
  );
}
