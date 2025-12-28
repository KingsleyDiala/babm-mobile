/**
 * CancellationModal Component
 * Modal for requesting lesson cancellation
 */

import { useState } from "react";
import { View, Text, TextInput } from "react-native";
import {
  AlertTriangle,
  Calendar,
  Clock,
  User,
  Car,
  Route,
  Map,
  Moon,
  Sparkles,
  ClipboardCheck,
  BookOpen,
} from "lucide-react-native";

import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { formatDateShort, formatTimeRange } from "@/utils/date";
import { getLessonTypeLabel } from "@/types/booking";
import type { StudentLesson } from "@/types/booking";
import type { LessonType } from "@/types/common";

interface CancellationModalProps {
  visible: boolean;
  onClose: () => void;
  lesson: StudentLesson | null;
  onConfirm: (reason: string) => void;
  isLoading?: boolean;
}

// Map lesson types to icons
const lessonTypeIcons: Record<LessonType, typeof Car> = {
  NORMAL: Car,
  HIGHWAY: Route,
  OVERLAND: Map,
  NIGHT: Moon,
  SPECIAL: Sparkles,
  EXAM: ClipboardCheck,
  THEORY: BookOpen,
};

const useCancellationModalStyles = createThemedStyles((colors) => ({
  content: {
    gap: spacing[4],
  },
  lessonSummary: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    gap: spacing[3],
  },
  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  lessonTypeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingBottom: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${colors.primary}15`,
  },
  lessonTypeText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  lessonInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  lessonInfoText: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1,
  },
  warningBanner: {
    flexDirection: "row",
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: borderRadius.md,
    backgroundColor: `${colors.warning}15`,
  },
  warningIconContainer: {
    paddingTop: 2,
  },
  warningTextContainer: {
    flex: 1,
  },
  warningText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.warning,
  },
  reasonSection: {
    gap: spacing[2],
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  required: {
    color: colors.error,
  },
  textInputContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[3],
    minHeight: 100,
  },
  textInput: {
    fontSize: 14,
    color: colors.text,
    textAlignVertical: "top",
  },
  footer: {
    flexDirection: "row",
    gap: spacing[3],
    paddingTop: spacing[2],
  },
  button: {
    flex: 1,
  },
}));

export function CancellationModal({
  visible,
  onClose,
  lesson,
  onConfirm,
  isLoading = false,
}: CancellationModalProps) {
  const { colors, iconSizes } = useStyles();
  const styles = useCancellationModalStyles();
  const [reason, setReason] = useState("");

  const handleConfirm = () => {
    if (reason.trim()) {
      onConfirm(reason.trim());
    }
  };

  const handleClose = () => {
    setReason("");
    onClose();
  };

  if (!lesson) return null;

  const LessonIcon = lessonTypeIcons[lesson.type] || Car;
  const isLateCancellation = !lesson.can_cancel_free;
  const confirmButtonText = isLateCancellation ? "Stornierung anfragen" : "Stornieren";

  return (
    <Modal
      visible={visible}
      onClose={handleClose}
      title="Fahrstunde stornieren"
      size="md"
      closeOnBackdrop={!isLoading}
    >
      <View style={styles.content}>
        {/* Lesson Summary */}
        <View style={styles.lessonSummary}>
          {/* Lesson Type */}
          <View style={styles.lessonTypeRow}>
            <View style={styles.iconContainer}>
              <LessonIcon size={20} color={colors.primary} strokeWidth={2} />
            </View>
            <Text style={styles.lessonTypeText}>{getLessonTypeLabel(lesson.type)}</Text>
          </View>

          {/* Date and Time */}
          <View style={styles.lessonInfoRow}>
            <Calendar size={iconSizes.sm} color={colors.textSecondary} />
            <Text style={styles.lessonInfoText}>{formatDateShort(lesson.start)}</Text>
          </View>

          <View style={styles.lessonInfoRow}>
            <Clock size={iconSizes.sm} color={colors.textSecondary} />
            <Text style={styles.lessonInfoText}>{formatTimeRange(lesson.start, lesson.end)}</Text>
          </View>

          {/* Instructor */}
          {lesson.instructor && (
            <View style={styles.lessonInfoRow}>
              <User size={iconSizes.sm} color={colors.textSecondary} />
              <Text style={styles.lessonInfoText}>
                {lesson.instructor.first_name} {lesson.instructor.last_name}
              </Text>
            </View>
          )}
        </View>

        {/* Late Cancellation Warning */}
        {isLateCancellation && (
          <View style={styles.warningBanner}>
            <View style={styles.warningIconContainer}>
              <AlertTriangle size={20} color={colors.warning} strokeWidth={2} />
            </View>
            <View style={styles.warningTextContainer}>
              <Text style={styles.warningText}>
                Diese Stornierung erfolgt weniger als 24 Stunden vor dem Termin. Der Fahrlehrer muss
                die Stornierung genehmigen.
              </Text>
            </View>
          </View>
        )}

        {/* Reason Input */}
        <View style={styles.reasonSection}>
          <Text style={styles.label}>
            Stornierungsgrund<Text style={styles.required}> *</Text>
          </Text>
          <View style={styles.textInputContainer}>
            <TextInput
              style={styles.textInput}
              value={reason}
              onChangeText={setReason}
              placeholder="Bitte geben Sie einen Grund an..."
              placeholderTextColor={colors.placeholder}
              multiline
              numberOfLines={4}
              maxLength={500}
              editable={!isLoading}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Footer Buttons */}
        <View style={styles.footer}>
          <Button
            title="Abbrechen"
            variant="outline"
            color="primary"
            onPress={handleClose}
            disabled={isLoading}
            style={styles.button}
          />
          <Button
            title={confirmButtonText}
            variant="solid"
            color="danger"
            onPress={handleConfirm}
            disabled={!reason.trim() || isLoading}
            loading={isLoading}
            style={styles.button}
          />
        </View>
      </View>
    </Modal>
  );
}

export default CancellationModal;
