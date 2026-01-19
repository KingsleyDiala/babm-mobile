/**
 * OfferCard Component
 * Displays a lesson offer from an instructor with accept/decline actions
 */

import { useMemo, useCallback } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import { Clock, CheckCircle, XCircle, Calendar, Car, MapPin } from "lucide-react-native";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { Avatar } from "@/components/ui";
import { getLessonTypeLabel, type LessonOffer } from "@/types/booking";
import { formatTimeRemaining, isExpiringSoon } from "@/utils/date-helpers";
import { usePressAnimation, formatFullName } from "./shared";
import { DetailItem } from "./DetailItem";

// ============================================================================
// Types
// ============================================================================

interface OfferCardProps {
  /** The lesson offer data */
  offer: LessonOffer;
  /** Callback when accept button is pressed */
  onAccept: () => void;
  /** Callback when decline button is pressed */
  onDecline: () => void;
  /** Whether accept action is in progress */
  isAccepting: boolean;
  /** Whether decline action is in progress */
  isDeclining: boolean;
}

// ============================================================================
// Component
// ============================================================================

/**
 * Card component for displaying a lesson offer
 * Features animated press feedback and urgency indicators
 */
export function OfferCard({
  offer,
  onAccept,
  onDecline,
  isAccepting,
  isDeclining,
}: OfferCardProps) {
  const styles = useOfferCardStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Use shared press animation hook
  const { scaleAnim, handlePressIn, handlePressOut } = usePressAnimation();

  // Memoize computed values
  const lessonDate = useMemo(() => parseISO(offer.requested_start), [offer.requested_start]);
  const lessonEndDate = useMemo(() => parseISO(offer.requested_end), [offer.requested_end]);
  const expiringSoon = useMemo(() => isExpiringSoon(offer.expires_at), [offer.expires_at]);
  const isProcessing = isAccepting || isDeclining;

  // Memoize formatted strings
  const formattedDate = useMemo(
    () => format(lessonDate, "EEEE, d. MMMM", { locale: de }),
    [lessonDate]
  );

  const formattedTimeRange = useMemo(
    () => `${format(lessonDate, "HH:mm")} - ${format(lessonEndDate, "HH:mm")} Uhr`,
    [lessonDate, lessonEndDate]
  );

  const instructorName = useMemo(
    () => formatFullName(offer.instructor.first_name, offer.instructor.last_name),
    [offer.instructor.first_name, offer.instructor.last_name]
  );

  const timeRemaining = useMemo(
    () => formatTimeRemaining(offer.expires_at, t),
    [offer.expires_at, t]
  );

  const formattedPrice = useMemo(
    () =>
      offer.price !== null && offer.price !== undefined
        ? `${Number(offer.price).toFixed(2)} EUR`
        : null,
    [offer.price]
  );

  // Memoize icon colors for detail items
  const iconColors = useMemo(
    () => ({
      calendar: { icon: colors.primary, bg: colors.primary + "15" },
      clock: { icon: colors.info, bg: colors.info + "15" },
      car: { icon: colors.success, bg: colors.success + "15" },
      location: { icon: colors.error, bg: colors.error + "15" },
    }),
    [colors]
  );

  // Memoize callbacks
  const handleAccept = useCallback(() => {
    if (!isProcessing) onAccept();
  }, [isProcessing, onAccept]);

  const handleDecline = useCallback(() => {
    if (!isProcessing) onDecline();
  }, [isProcessing, onDecline]);

  return (
    <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.lessonTypeBadge}>
          <Text style={styles.lessonTypeText}>{getLessonTypeLabel(offer.lesson_type)}</Text>
        </View>
        <View style={[styles.expiryBadge, expiringSoon && styles.expiryBadgeUrgent]}>
          <Clock size={12} color={expiringSoon ? colors.error : colors.textSecondary} />
          <Text style={[styles.expiryText, expiringSoon && styles.expiryTextUrgent]}>
            {timeRemaining}
          </Text>
        </View>
      </View>

      {/* Instructor Info */}
      <View style={styles.instructorRow}>
        <Avatar source={offer.instructor.image?.url} name={instructorName} size="md" />
        <View style={styles.instructorInfo}>
          <Text style={styles.instructorName}>{instructorName}</Text>
          <Text style={styles.instructorLabel}>{t("student.offers.yourInstructor")}</Text>
        </View>
      </View>

      {/* Lesson Details */}
      <View style={styles.detailsGrid}>
        <DetailItem
          icon={<Calendar size={14} color={iconColors.calendar.icon} />}
          iconBg={iconColors.calendar.bg}
          text={formattedDate}
        />
        <DetailItem
          icon={<Clock size={14} color={iconColors.clock.icon} />}
          iconBg={iconColors.clock.bg}
          text={formattedTimeRange}
        />
        {offer.vehicle && (
          <DetailItem
            icon={<Car size={14} color={iconColors.car.icon} />}
            iconBg={iconColors.car.bg}
            text={offer.vehicle.name}
          />
        )}
        {offer.pickup_location && (
          <DetailItem
            icon={<MapPin size={14} color={iconColors.location.icon} />}
            iconBg={iconColors.location.bg}
            text={offer.pickup_location}
            numberOfLines={1}
          />
        )}
      </View>

      {/* Price */}
      {formattedPrice && (
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>{t("student.offers.price")}</Text>
          <Text style={styles.priceValue}>{formattedPrice}</Text>
        </View>
      )}

      {/* Notes */}
      {offer.notes && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesLabel}>{t("student.offers.instructorNotes")}</Text>
          <Text style={styles.notesText}>{offer.notes}</Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <Pressable
          style={[styles.declineButton, isProcessing && styles.buttonDisabled]}
          onPress={handleDecline}
          disabled={isProcessing}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
          <XCircle size={18} color={colors.error} />
          <Text style={styles.declineButtonText}>
            {isDeclining ? t("common.loading") : t("student.offers.decline")}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.acceptButton, isProcessing && styles.buttonDisabled]}
          onPress={handleAccept}
          disabled={isProcessing}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
          <CheckCircle size={18} color="#FFFFFF" />
          <Text style={styles.acceptButtonText}>
            {isAccepting ? t("common.loading") : t("student.offers.accept")}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const useOfferCardStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  lessonTypeBadge: {
    backgroundColor: colors.primary + "15",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  lessonTypeText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },
  expiryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  expiryBadgeUrgent: {
    backgroundColor: colors.error + "15",
  },
  expiryText: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  expiryTextUrgent: {
    color: colors.error,
  },
  instructorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  instructorInfo: {
    flex: 1,
  },
  instructorName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  instructorLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  detailsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderRadius: 10,
    marginBottom: 14,
  },
  priceLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  notesContainer: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  notesText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  declineButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: colors.error + "12",
    borderWidth: 1,
    borderColor: colors.error + "30",
  },
  declineButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.error,
  },
  acceptButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: colors.success,
  },
  acceptButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
}));

export default OfferCard;
