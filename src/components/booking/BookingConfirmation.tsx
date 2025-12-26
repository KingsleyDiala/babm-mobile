/**
 * BookingConfirmation Component
 * Summary card showing booking details before confirmation
 */

import React, { useRef, useEffect } from "react";
import { View, Text, Image, TextInput, Animated, ViewStyle, StyleSheet } from "react-native";
import { Calendar, Clock, MapPin, FileText, User, Car } from "lucide-react-native";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";

import { useStyles, spacing, borderRadius, shadows } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { getLessonTypeLabel } from "@/types/booking";
import type { LessonType } from "@/types";

interface BookingConfirmationProps {
  /** Lesson type */
  lessonType: LessonType;
  /** Instructor info */
  instructor: {
    id: string;
    firstName: string;
    lastName: string;
    profileImage?: string;
  };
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

function SummaryRow({ icon, label, value, index }: SummaryRowProps) {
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
      <View style={[styles.iconContainer, { backgroundColor: `${colors.primary}10` }]}>{icon}</View>
      <View style={styles.content}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      </View>
    </Animated.View>
  );
}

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
  style,
  testID,
}: BookingConfirmationProps) {
  const { colors, palette } = useStyles();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.normal,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  // Format date and time
  const formattedDate = format(parseISO(date), "EEEE, d. MMMM yyyy", { locale: de });
  const durationText = durationMins ? ` (${durationMins} Min.)` : "";
  const formattedTime = `${startTime} - ${endTime} Uhr${durationText}`;
  const instructorName = `${instructor.firstName} ${instructor.lastName}`;
  const initials =
    `${instructor.firstName.charAt(0)}${instructor.lastName.charAt(0)}`.toUpperCase();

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
        <View style={[styles.instructorAvatar, { backgroundColor: colors.primary }]}>
          {instructor.profileImage ? (
            <Image source={{ uri: instructor.profileImage }} style={styles.avatarImage} />
          ) : (
            <Text style={[styles.avatarInitials, { color: palette.common.white }]}>{initials}</Text>
          )}
        </View>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Buchungsuebersicht</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Bitte ueberpruefen Sie Ihre Angaben
          </Text>
        </View>
      </View>

      {/* Summary rows */}
      <View style={[styles.summarySection, { borderBottomColor: colors.border }]}>
        <SummaryRow
          icon={<Car size={20} color={colors.primary} />}
          label="Fahrstundentyp"
          value={getLessonTypeLabel(lessonType)}
          index={0}
        />
        <SummaryRow
          icon={<User size={20} color={colors.primary} />}
          label="Fahrlehrer"
          value={instructorName}
          index={1}
        />
        <SummaryRow
          icon={<Calendar size={20} color={colors.primary} />}
          label="Datum"
          value={formattedDate}
          index={2}
        />
        <SummaryRow
          icon={<Clock size={20} color={colors.primary} />}
          label="Uhrzeit"
          value={formattedTime}
          index={3}
        />
      </View>

      {/* Optional fields */}
      <View style={[styles.optionalSection, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Zusaetzliche Angaben (optional)
        </Text>

        {/* Pickup location */}
        <View style={styles.inputGroup}>
          <View style={styles.inputLabel}>
            <MapPin size={16} color={colors.textSecondary} />
            <Text style={[styles.inputLabelText, { color: colors.textSecondary }]}>Abholort</Text>
          </View>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
            ]}
            placeholder="z.B. Hauptbahnhof, Marktplatz..."
            placeholderTextColor={colors.textTertiary}
            value={pickupLocation}
            onChangeText={onPickupLocationChange}
          />
        </View>

        {/* Notes */}
        <View style={styles.inputGroup}>
          <View style={styles.inputLabel}>
            <FileText size={16} color={colors.textSecondary} />
            <Text style={[styles.inputLabelText, { color: colors.textSecondary }]}>
              Anmerkungen
            </Text>
          </View>
          <TextInput
            style={[
              styles.input,
              styles.inputMultiline,
              { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
            ]}
            placeholder="Besondere Wuensche oder Hinweise..."
            placeholderTextColor={colors.textTertiary}
            value={notes}
            onChangeText={onNotesChange}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>
      </View>

      {/* Price (if available) */}
      {price !== undefined && (
        <View style={[styles.priceSection, { backgroundColor: `${colors.success}08` }]}>
          <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
            Geschaetzter Preis
          </Text>
          <Text style={[styles.priceValue, { color: colors.success }]}>{price.toFixed(2)} EUR</Text>
        </View>
      )}

      {/* Notice */}
      <View style={[styles.notice, { backgroundColor: colors.surface }]}>
        <Text style={[styles.noticeText, { color: colors.textTertiary }]}>
          Nach dem Absenden erhaelt Ihr Fahrlehrer eine Benachrichtigung und kann die Anfrage
          bestaetigen oder ablehnen.
        </Text>
      </View>
    </Animated.View>
  );
}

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
  instructorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
    minHeight: 80,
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
