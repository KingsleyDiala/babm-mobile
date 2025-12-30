/**
 * CancellationSheet Component
 * Bottom sheet for requesting lesson cancellation
 */

import { useState, useEffect } from "react";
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

import { BottomSheet } from "@/components/ui/BottomSheet";
import { SwipeToAction } from "@/components/ui/SwipeToAction";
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

const useCancellationSheetStyles = createThemedStyles((colors) => ({
  content: {
    gap: spacing[4],
  },
  lessonSummary: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    gap: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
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
    backgroundColor: "#FEF3C7", // Warm yellow background for better contrast
    borderWidth: 1,
    borderColor: "#F59E0B",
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
    color: "#92400E", // Dark amber for better contrast on yellow background
    fontWeight: "500",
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
    backgroundColor: colors.background,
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
  swipeContainer: {
    marginTop: spacing[2],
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
  const styles = useCancellationSheetStyles();
  const [reason, setReason] = useState("");

  // Reset reason when sheet closes
  useEffect(() => {
    if (!visible) {
      setReason("");
    }
  }, [visible]);

  const handleConfirm = () => {
    if (reason.trim()) {
      onConfirm(reason.trim());
    }
  };

  if (!lesson) return null;

  const LessonIcon = lessonTypeIcons[lesson.type] || Car;
  const isLateCancellation = !lesson.can_cancel_free;
  const swipeLabel = isLateCancellation ? "Zum Anfragen wischen" : "Zum Stornieren wischen";
  const disabledLabel = "Bitte Grund eingeben";

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Fahrstunde stornieren"
      showHandle
      showCloseButton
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
              autoCorrect={true}
              spellCheck={true}
              autoCapitalize="sentences"
              keyboardType="default"
            />
          </View>
        </View>

        {/* Swipe to Cancel */}
        <View style={styles.swipeContainer}>
          <SwipeToAction
            label={swipeLabel}
            successLabel="Storniert!"
            onComplete={handleConfirm}
            variant="danger"
            isLoading={isLoading}
            disabled={!reason.trim()}
            disabledLabel={disabledLabel}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

export default CancellationModal;
