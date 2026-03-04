/**
 * DateTimePickerField Component
 * Reusable date/time picker that handles platform differences:
 * - Android: Native dialog (auto-dismiss on selection)
 * - iOS modal mode (default): Modal with spinner + Done button
 * - iOS inline mode: Renders picker inline with Done button (use inside BottomSheets to avoid modal stacking)
 */

import { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  Platform,
  Animated,
  Dimensions,
  StyleProp,
  ViewStyle,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Calendar, Clock } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { useTranslation, getCurrentLocale } from "@/i18n";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";

// ============================================================================
// Types
// ============================================================================

type PickerMode = "date" | "time" | "datetime";

interface DateTimePickerFieldProps {
  /** Current value */
  value: Date;
  /** Called when a new date/time is selected */
  onChange: (date: Date) => void;
  /** Picker mode */
  mode?: PickerMode;
  /** Label displayed above the field */
  label?: string;
  /** Custom format string (date-fns). Defaults based on mode. */
  formatString?: string;
  /** Minimum selectable date */
  minimumDate?: Date;
  /** Maximum selectable date */
  maximumDate?: Date;
  /** Custom icon component (defaults to Calendar for date, Clock for time) */
  icon?: React.ComponentType<{ size: number; color: string; strokeWidth?: number }>;
  /** Container style override */
  style?: StyleProp<ViewStyle>;
  /** Button style override */
  buttonStyle?: StyleProp<ViewStyle>;
  /** Title shown in the iOS modal header */
  modalTitle?: string;
  /** Whether the field is disabled */
  disabled?: boolean;
  /**
   * When true, renders the iOS picker inline (below the button) instead of in a Modal.
   * Use this when the picker is inside a BottomSheet to avoid modal stacking issues.
   */
  inline?: boolean;
}

// ============================================================================
// Default formats per mode
// ============================================================================

const DEFAULT_FORMATS: Record<PickerMode, string> = {
  date: "EEE, d. MMM yyyy",
  time: "HH:mm",
  datetime: "dd.MM.yyyy HH:mm",
};

const DEFAULT_ICONS: Record<PickerMode, typeof Calendar> = {
  date: Calendar,
  time: Clock,
  datetime: Calendar,
};

// ============================================================================
// Component
// ============================================================================

export function DateTimePickerField({
  value,
  onChange,
  mode = "date",
  label,
  formatString,
  minimumDate,
  maximumDate,
  icon,
  style,
  buttonStyle,
  modalTitle,
  disabled = false,
  inline = false,
}: DateTimePickerFieldProps) {
  const styles = useFieldStyles();
  const { colors, isDark } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale();
  const dateFnsLocale = locale === "de" ? de : enUS;

  const [showPicker, setShowPicker] = useState(false);
  const [tempValue, setTempValue] = useState<Date>(value);

  const Icon = icon || DEFAULT_ICONS[mode];
  const displayFormat = formatString || DEFAULT_FORMATS[mode];
  const displayText = format(value, displayFormat, { locale: dateFnsLocale });

  const handleOpen = useCallback(() => {
    if (disabled) return;
    Haptics.selectionAsync();
    setTempValue(value);
    setShowPicker(true);
  }, [value, disabled]);

  const handleChange = useCallback(
    (_event: unknown, date?: Date) => {
      if (Platform.OS === "android") {
        setShowPicker(false);
        if (date) {
          onChange(date);
        }
      } else if (date) {
        // iOS: update temp value, applied on Done
        setTempValue(date);
      }
    },
    [onChange]
  );

  const handleIOSDone = useCallback(() => {
    onChange(tempValue);
    setShowPicker(false);
  }, [tempValue, onChange]);

  const useInline = inline && Platform.OS === "ios";
  const useModal = !inline && Platform.OS === "ios";

  // Separate animations for overlay (fade) and content (slide) so overlay doesn't slide with content
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(Dimensions.get("window").height)).current;

  useEffect(() => {
    if (showPicker && useModal) {
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(contentTranslateY, {
          toValue: 0,
          friction: 9,
          tension: 65,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (!showPicker && useModal) {
      overlayOpacity.setValue(0);
      contentTranslateY.setValue(Dimensions.get("window").height);
    }
  }, [showPicker, useModal, overlayOpacity, contentTranslateY]);

  const handleModalDismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(contentTranslateY, {
        toValue: Dimensions.get("window").height,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      handleIOSDone();
    });
  }, [overlayOpacity, contentTranslateY, handleIOSDone]);

  const handleModalDone = useCallback(() => {
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(contentTranslateY, {
        toValue: Dimensions.get("window").height,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      handleIOSDone();
    });
  }, [overlayOpacity, contentTranslateY, handleIOSDone]);

  return (
    <View style={style}>
      {label && <Text style={styles.label}>{label}</Text>}

      <TouchableOpacity
        style={[styles.button, disabled && styles.buttonDisabled, buttonStyle]}
        onPress={handleOpen}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <Icon size={20} color={disabled ? colors.textSecondary : colors.primary} strokeWidth={2} />
        <Text style={[styles.buttonText, disabled && styles.buttonTextDisabled]}>
          {displayText}
        </Text>
      </TouchableOpacity>

      {/* Android: native dialog */}
      {showPicker && Platform.OS === "android" && (
        <DateTimePicker
          value={value}
          mode={mode}
          display="default"
          onChange={handleChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          is24Hour
          locale="de"
          themeVariant={isDark ? "dark" : "light"}
        />
      )}

      {/* iOS inline mode: render picker below button (safe inside BottomSheets) */}
      {showPicker && useInline && (
        <View style={styles.inlineContainer}>
          <DateTimePicker
            value={tempValue}
            mode={mode}
            display="inline"
            onChange={handleChange}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            locale="de"
            themeVariant={isDark ? "dark" : "light"}
          />
          <TouchableOpacity
            style={styles.inlineDoneButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleIOSDone();
            }}
          >
            <Text style={[styles.inlineDoneText, { color: colors.primary }]}>
              {t("common.done")}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* iOS modal mode: overlay fades in, content slides up independently */}
      {useModal && (
        <Modal visible={showPicker} transparent animationType="none">
          <View style={styles.overlay}>
            <Animated.View style={[styles.overlayBackground, { opacity: overlayOpacity }]} />
            <Pressable style={styles.overlayTouchable} onPress={handleModalDismiss} />
            <Animated.View
              style={[styles.modalContent, { transform: [{ translateY: contentTranslateY }] }]}
            >
              <Pressable onPress={(e) => e.stopPropagation()}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{modalTitle || label || t("common.select")}</Text>
                  <TouchableOpacity style={styles.doneButton} onPress={handleModalDone}>
                    <Text style={[styles.doneButtonText, { color: colors.primary }]}>
                      {t("common.done")}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.pickerContainer}>
                  <DateTimePicker
                    value={tempValue}
                    mode={mode}
                    display="spinner"
                    onChange={handleChange}
                    minimumDate={minimumDate}
                    maximumDate={maximumDate}
                    is24Hour
                    locale="de"
                    themeVariant={isDark ? "dark" : "light"}
                  />
                </View>
              </Pressable>
            </Animated.View>
          </View>
        </Modal>
      )}
    </View>
  );
}

// ============================================================================
// Styles
// ============================================================================

const useFieldStyles = createThemedStyles((colors) => ({
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: spacing[2],
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 15,
    color: colors.text,
    fontWeight: "500",
  },
  buttonTextDisabled: {
    color: colors.textSecondary,
  },
  // Inline mode (iOS inside BottomSheets)
  inlineContainer: {
    marginTop: spacing[2],
  },
  inlineDoneButton: {
    alignSelf: "flex-end",
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    marginTop: spacing[1],
  },
  inlineDoneText: {
    fontSize: 16,
    fontWeight: "600",
  },
  // iOS Modal mode
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  overlayBackground: {
    ...({ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const),
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  overlayTouchable: {
    flex: 1,
  },
  modalContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingBottom: spacing[8],
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.text,
  },
  doneButton: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  doneButtonText: {
    fontSize: 17,
    fontWeight: "600",
  },
  pickerContainer: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
  },
}));

export default DateTimePickerField;
