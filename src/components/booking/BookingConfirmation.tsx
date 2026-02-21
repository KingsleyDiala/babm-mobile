/**
 * BookingConfirmation Component
 * Summary card showing booking details before confirmation
 */

import React, { useRef, useEffect, useMemo, useCallback, memo } from "react";
import {
  View,
  Text,
  Image,
  TextInput,
  Animated,
  ViewStyle,
  StyleSheet,
  TextInputProps,
} from "react-native";
import {
  Calendar,
  Clock,
  MapPin,
  FileText,
  User,
  Car,
  Zap,
  AlertCircle,
  LucideIcon,
} from "lucide-react-native";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";

import { useStyles, spacing, borderRadius, shadows } from "@/styles";
import { useTranslation } from "@/i18n";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { getLessonTypeLabel } from "@/types/booking";
import type { LessonType } from "@/types";

// ============================================================================
// Types
// ============================================================================

interface InstructorInfo {
  id: string;
  firstName: string;
  lastName: string;
  profileImage?: string;
}

interface CancellationPolicyInfo {
  freeCancellationHours: number;
  lateCancellationFeePercentage: number;
}

interface BookingConfirmationProps {
  /** Lesson type */
  lessonType: LessonType;
  /** Instructor info */
  instructor: InstructorInfo;
  /** Selected date (ISO string) */
  date: string;
  /** Selected start time (HH:mm) */
  startTime: string;
  /** Selected end time (HH:mm) */
  endTime: string;
  /** Total duration in minutes */
  durationMins?: number;
  /** Pickup location */
  pickupLocation: string;
  /** Notes */
  notes: string;
  /** Pickup location change handler */
  onPickupLocationChange: (value: string) => void;
  /** Notes change handler */
  onNotesChange: (value: string) => void;
  /** Estimated price */
  price?: number;
  /** Whether instructor has auto-approve enabled */
  autoApprove?: boolean;
  /** Cancellation policy info */
  cancellationPolicy?: CancellationPolicyInfo;
  /** Custom style */
  style?: ViewStyle;
  /** Test ID */
  testID?: string;
}

interface SummaryRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  index: number;
}

interface InputFieldProps {
  icon: LucideIcon;
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  multiline?: boolean;
  numberOfLines?: number;
}

// ============================================================================
// Constants
// ============================================================================

const AVATAR_SIZE = 48;
const ICON_SIZE = {
  small: 16,
  medium: 20,
};
const MULTILINE_MIN_HEIGHT = 80;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generate initials from first and last name
 */
function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/**
 * Format price to German currency format
 */
function formatPrice(price: number): string {
  return `${Number(price).toFixed(2)} EUR`;
}

// ============================================================================
// Subcomponents
// ============================================================================

/**
 * Memoized summary row with staggered entrance animation
 */
const SummaryRow = memo(function SummaryRow({ icon, label, value, index }: SummaryRowProps) {
  const { colors } = useStyles();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(15)).current;

  useEffect(() => {
    const delay = index * STAGGER_DELAY;
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.normal,
        delay,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.normal,
        delay,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, index]);

  const iconContainerStyle = useMemo(
    () => [styles.iconContainer, { backgroundColor: `${colors.primary}10` }],
    [colors.primary]
  );

  return (
    <Animated.View
      style={[
        styles.row,
        {
          opacity: fadeAnim,
          transform: [{ translateX: slideAnim }],
        },
      ]}
    >
      <View style={iconContainerStyle}>{icon}</View>
      <View style={styles.content}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      </View>
    </Animated.View>
  );
});

/**
 * Reusable input field component with icon label
 */
const InputField = memo(function InputField({
  icon: Icon,
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  numberOfLines = 1,
}: InputFieldProps) {
  const { colors } = useStyles();

  const inputStyle = useMemo(
    () => [
      styles.input,
      multiline && styles.inputMultiline,
      {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        color: colors.text,
      },
    ],
    [colors.surface, colors.border, colors.text, multiline]
  );

  const textInputProps: TextInputProps = useMemo(
    () => ({
      style: inputStyle,
      placeholder,
      placeholderTextColor: colors.textTertiary,
      value,
      onChangeText,
      multiline,
      numberOfLines: multiline ? numberOfLines : undefined,
      textAlignVertical: multiline ? ("top" as const) : undefined,
    }),
    [inputStyle, placeholder, colors.textTertiary, value, onChangeText, multiline, numberOfLines]
  );

  return (
    <View style={styles.inputGroup}>
      <View style={styles.inputLabel}>
        <Icon size={ICON_SIZE.small} color={colors.textSecondary} />
        <Text style={[styles.inputLabelText, { color: colors.textSecondary }]}>{label}</Text>
      </View>
      <TextInput {...textInputProps} />
    </View>
  );
});

/**
 * Instructor avatar with image or initials fallback
 */
const InstructorAvatar = memo(function InstructorAvatar({
  instructor,
}: {
  instructor: InstructorInfo;
}) {
  const { colors, palette } = useStyles();
  const initials = useMemo(
    () => getInitials(instructor.firstName, instructor.lastName),
    [instructor.firstName, instructor.lastName]
  );

  return (
    <View style={[styles.instructorAvatar, { backgroundColor: colors.primary }]}>
      {instructor.profileImage ? (
        <Image source={{ uri: instructor.profileImage }} style={styles.avatarImage} />
      ) : (
        <Text style={[styles.avatarInitials, { color: palette.common.white }]}>{initials}</Text>
      )}
    </View>
  );
});

/**
 * Auto-approve instant confirmation banner
 */
const AutoApproveBanner = memo(function AutoApproveBanner() {
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <View style={[styles.autoApproveBanner, { backgroundColor: `${colors.success}12` }]}>
      <Zap size={ICON_SIZE.small} color={colors.success} />
      <Text style={[styles.autoApproveText, { color: colors.success }]}>
        {t("student.booking.instantConfirmation")}
      </Text>
    </View>
  );
});

/**
 * Price display section
 */
const PriceSection = memo(function PriceSection({ price }: { price: number }) {
  const { colors } = useStyles();
  const formattedPrice = useMemo(() => formatPrice(price), [price]);

  return (
    <View style={[styles.priceSection, { backgroundColor: `${colors.success}08` }]}>
      <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>Geschaetzter Preis</Text>
      <Text style={[styles.priceValue, { color: colors.success }]}>{formattedPrice}</Text>
    </View>
  );
});

/**
 * Cancellation policy information section
 */
const CancellationSection = memo(function CancellationSection({
  policy,
}: {
  policy: CancellationPolicyInfo;
}) {
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <View style={[styles.cancellationSection, { backgroundColor: colors.surface }]}>
      <View style={styles.cancellationHeader}>
        <AlertCircle size={ICON_SIZE.small} color={colors.info} />
        <Text style={[styles.cancellationTitle, { color: colors.text }]}>
          {t("student.booking.cancellationPolicy")}
        </Text>
      </View>
      <Text style={[styles.cancellationText, { color: colors.textSecondary }]}>
        {t("student.booking.freeCancellation", {
          hours: policy.freeCancellationHours,
        })}
      </Text>
      {policy.lateCancellationFeePercentage > 0 && (
        <Text style={[styles.cancellationWarning, { color: colors.warning }]}>
          {t("student.booking.lateCancellationFee", {
            percentage: policy.lateCancellationFeePercentage,
          })}
        </Text>
      )}
    </View>
  );
});

// ============================================================================
// Main Component
// ============================================================================

export function BookingConfirmation({
  lessonType,
  instructor,
  date,
  startTime,
  endTime,
  durationMins,
  pickupLocation,
  notes,
  onPickupLocationChange,
  onNotesChange,
  price,
  autoApprove,
  cancellationPolicy,
  style,
  testID,
}: BookingConfirmationProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Entrance animation
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.normal,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  // Memoized computed values
  const formattedDate = useMemo(
    () => format(parseISO(date), "EEEE, d. MMMM yyyy", { locale: de }),
    [date]
  );

  const formattedTime = useMemo(() => {
    const durationText = durationMins ? ` (${durationMins} Min.)` : "";
    return `${startTime} - ${endTime} Uhr${durationText}`;
  }, [startTime, endTime, durationMins]);

  const instructorName = useMemo(
    () => `${instructor.firstName} ${instructor.lastName}`,
    [instructor.firstName, instructor.lastName]
  );

  const lessonTypeLabel = useMemo(() => getLessonTypeLabel(lessonType), [lessonType]);

  // Memoized handlers for input fields
  const handlePickupLocationChange = useCallback(
    (text: string) => {
      onPickupLocationChange(text);
    },
    [onPickupLocationChange]
  );

  const handleNotesChange = useCallback(
    (text: string) => {
      onNotesChange(text);
    },
    [onNotesChange]
  );

  // Notice text based on auto-approve status
  const noticeText = useMemo(
    () =>
      autoApprove
        ? t("student.booking.autoApproveNotice")
        : t("student.booking.manualApproveNotice"),
    [autoApprove, t]
  );

  // Memoized summary row data
  const summaryRows = useMemo(
    () => [
      {
        icon: <Car size={ICON_SIZE.medium} color={colors.primary} />,
        label: "Fahrstundentyp",
        value: lessonTypeLabel,
      },
      {
        icon: <User size={ICON_SIZE.medium} color={colors.primary} />,
        label: "Fahrlehrer",
        value: instructorName,
      },
      {
        icon: <Calendar size={ICON_SIZE.medium} color={colors.primary} />,
        label: "Datum",
        value: formattedDate,
      },
      {
        icon: <Clock size={ICON_SIZE.medium} color={colors.primary} />,
        label: "Uhrzeit",
        value: formattedTime,
      },
    ],
    [colors.primary, lessonTypeLabel, instructorName, formattedDate, formattedTime]
  );

  return (
    <Animated.View
      style={[styles.container, { backgroundColor: colors.card }, { opacity: fadeAnim }, style]}
      testID={testID}
    >
      {/* Header with instructor */}
      <View
        style={[
          styles.header,
          { backgroundColor: `${colors.primary}08`, borderBottomColor: colors.border },
        ]}
      >
        <InstructorAvatar instructor={instructor} />
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Buchungsuebersicht</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Bitte ueberpruefen Sie Ihre Angaben
          </Text>
        </View>
      </View>

      {/* Auto-approve indicator */}
      {autoApprove && <AutoApproveBanner />}

      {/* Summary rows */}
      <View style={[styles.summarySection, { borderBottomColor: colors.border }]}>
        {summaryRows.map((row, index) => (
          <SummaryRow
            key={row.label}
            icon={row.icon}
            label={row.label}
            value={row.value}
            index={index}
          />
        ))}
      </View>

      {/* Optional fields */}
      <View style={[styles.optionalSection, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Zusaetzliche Angaben (optional)
        </Text>

        <InputField
          icon={MapPin}
          label="Abholort"
          value={pickupLocation}
          onChangeText={handlePickupLocationChange}
          placeholder="z.B. Hauptbahnhof, Marktplatz..."
        />

        <InputField
          icon={FileText}
          label="Anmerkungen"
          value={notes}
          onChangeText={handleNotesChange}
          placeholder="Besondere Wuensche oder Hinweise..."
          multiline
          numberOfLines={3}
        />
      </View>

      {/* Price (if available) */}
      {price !== undefined && <PriceSection price={price} />}

      {/* Cancellation Policy */}
      {cancellationPolicy && <CancellationSection policy={cancellationPolicy} />}

      {/* Notice */}
      <View style={[styles.notice, { backgroundColor: colors.surface }]}>
        <Text style={[styles.noticeText, { color: colors.textTertiary }]}>{noticeText}</Text>
      </View>
    </Animated.View>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    ...shadows.md,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[4],
    borderBottomWidth: 1,
  },
  autoApproveBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    gap: spacing[2],
  },
  autoApproveText: {
    fontSize: 13,
    fontWeight: "600",
  },
  instructorAvatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  avatarImage: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: "600",
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: spacing[1],
  },
  headerSubtitle: {
    fontSize: 13,
  },
  summarySection: {
    padding: spacing[4],
    borderBottomWidth: 1,
  },
  optionalSection: {
    padding: spacing[4],
    borderBottomWidth: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: spacing[3],
  },
  inputGroup: {
    marginBottom: spacing[3],
  },
  inputLabel: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing[2],
  },
  inputLabelText: {
    marginLeft: spacing[2],
    fontSize: 13,
    fontWeight: "500",
  },
  input: {
    borderRadius: borderRadius.base,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    fontSize: 15,
  },
  inputMultiline: {
    minHeight: MULTILINE_MIN_HEIGHT,
  },
  priceSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing[4],
  },
  priceLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  priceValue: {
    fontSize: 20,
    fontWeight: "700",
  },
  cancellationSection: {
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  cancellationHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  cancellationTitle: {
    fontSize: 14,
    fontWeight: "600",
  },
  cancellationText: {
    fontSize: 13,
    lineHeight: 18,
  },
  cancellationWarning: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: spacing[1],
  },
  notice: {
    padding: spacing[4],
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.base,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  content: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 2,
  },
  value: {
    fontSize: 15,
    fontWeight: "600",
  },
});

export default BookingConfirmation;
