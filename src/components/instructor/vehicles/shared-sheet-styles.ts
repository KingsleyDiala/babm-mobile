/**
 * Shared styles for vehicle bottom sheet forms
 * Used by AddMaintenanceSheet, BlockVehicleSheet, ReportIssueSheet, etc.
 */

import { createThemedStyles, spacing, borderRadius } from "@/styles";

export const useSharedSheetStyles = createThemedStyles((colors) => ({
  fieldLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
    marginTop: spacing[3],
  },
  chipRow: {
    flexDirection: "row",
    marginBottom: spacing[1],
  },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    marginRight: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 36,
    justifyContent: "center",
  },
  chipSelected: {
    backgroundColor: colors.primary + "20",
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  datePickerText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "500",
  },
  textArea: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.text,
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.border,
  },
  textInput: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerDoneButton: {
    alignSelf: "flex-end",
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    marginTop: spacing[1],
  },
  pickerDoneText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.primary,
  },
}));
