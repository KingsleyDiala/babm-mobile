/**
 * RequestCard Component
 * Displays a booking request card for instructors
 * Shows student info, lesson details, and expiry countdown
 */

import { useRef, useEffect, useState } from "react";
import { View, Text, Pressable, Animated, StyleSheet } from "react-native";
import { Calendar, Clock, MapPin, Timer } from "lucide-react-native";
import { format, parseISO, differenceInMinutes, differenceInHours } from "date-fns";
import { de } from "date-fns/locale";

import { useStyles, spacing, borderRadius, shadows } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";
import { Badge, Avatar } from "@/components/ui";
import { useTranslation } from "@/i18n";
import { getLessonTypeLabel } from "@/types/booking";
import type { InstructorBookingRequest } from "@/types/booking";

interface RequestCardProps {
  request: InstructorBookingRequest;
  onPress?: () => void;
  testID?: string;
}

export function RequestCard({ request, onPress, testID }: RequestCardProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isExpiringSoon, setIsExpiringSoon] = useState(false);

  // Only show expiry countdown for pending requests
  const isPending = request.status === "PENDING";

  // Calculate and update expiry countdown (only for pending requests)
  useEffect(() => {
    if (!isPending) {
      setTimeLeft("");
      setIsExpiringSoon(false);
      return;
    }

    const updateCountdown = () => {
      const now = new Date();
      const expiresAt = parseISO(request.expires_at);
      const minutesLeft = differenceInMinutes(expiresAt, now);
      const hoursLeft = differenceInHours(expiresAt, now);

      if (minutesLeft <= 0) {
        setTimeLeft(t("status.expired"));
        setIsExpiringSoon(true);
      } else if (minutesLeft < 60) {
        setTimeLeft(`${minutesLeft} Min`);
        setIsExpiringSoon(true);
      } else if (hoursLeft < 24) {
        setTimeLeft(`${hoursLeft} Std`);
        setIsExpiringSoon(hoursLeft < 2);
      } else {
        const daysLeft = Math.floor(hoursLeft / 24);
        setTimeLeft(`${daysLeft} ${daysLeft === 1 ? "Tag" : "Tage"}`);
        setIsExpiringSoon(false);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60000); // Update every minute
    return () => clearInterval(interval);
  }, [request.expires_at, request.status, isPending, t]);

  const handlePressIn = () => {
    if (onPress) {
      Animated.timing(scaleAnim, {
        toValue: SCALE.pressed,
        duration: ANIMATION_DURATION.instant,
        useNativeDriver: true,
      }).start();
    }
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  // Format dates
  const startDate = parseISO(request.requested_start);
  const endDate = parseISO(request.requested_end);
  const formattedDate = format(startDate, "EEEE, dd. MMM", { locale: de });
  const formattedTime = `${format(startDate, "HH:mm")} - ${format(endDate, "HH:mm")} Uhr`;
  const durationMinutes = differenceInMinutes(endDate, startDate);

  // Get student name
  const studentName = `${request.student.first_name} ${request.student.last_name}`;

  // Get status badge variant
  const getStatusVariant = () => {
    switch (request.status) {
      case "PENDING":
        return "warning";
      case "APPROVED":
        return "success";
      case "REJECTED":
        return "error";
      case "EXPIRED":
        return "secondary";
      case "CANCELLED":
        return "error";
      default:
        return "default";
    }
  };

  const content = (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: isPending && isExpiringSoon ? colors.warning : colors.border,
          borderWidth: isPending && isExpiringSoon ? 1.5 : 1,
        },
        { transform: [{ scale: scaleAnim }] },
      ]}
      testID={testID}
    >
      {/* Header: Expiry timer (pending only) + Status badge */}
      <View style={styles.header}>
        {isPending && timeLeft ? (
          <View
            style={[
              styles.expiryBadge,
              { backgroundColor: isExpiringSoon ? colors.warningLight + "30" : colors.surface },
            ]}
          >
            <Timer size={14} color={isExpiringSoon ? colors.warning : colors.textSecondary} />
            <Text
              style={[
                styles.expiryText,
                { color: isExpiringSoon ? colors.warning : colors.textSecondary },
              ]}
            >
              {timeLeft}
            </Text>
          </View>
        ) : (
          <View />
        )}
        <Badge
          label={t(`status.${request.status.toLowerCase()}`)}
          variant={getStatusVariant()}
          size="sm"
        />
      </View>

      {/* Student Info */}
      <View style={styles.studentSection}>
        <Avatar source={request.student.image?.url} name={studentName} size="md" />
        <View style={styles.studentInfo}>
          <Text style={[styles.studentName, { color: colors.text }]}>{studentName}</Text>
          {request.class && (
            <Text style={[styles.className, { color: colors.textSecondary }]}>
              Klasse {request.class.name}
            </Text>
          )}
        </View>
      </View>

      {/* Lesson Type Badge */}
      <View style={styles.lessonTypeRow}>
        <Badge label={getLessonTypeLabel(request.lesson_type)} variant="primary" size="sm" />
        <Text style={[styles.durationText, { color: colors.textSecondary }]}>
          {durationMinutes} Min
        </Text>
      </View>

      {/* Date and Time */}
      <View style={styles.detailsSection}>
        <View style={styles.row}>
          <Calendar size={16} color={colors.textSecondary} />
          <Text style={[styles.detailText, { color: colors.text }]}>{formattedDate}</Text>
        </View>

        <View style={styles.row}>
          <Clock size={16} color={colors.textSecondary} />
          <Text style={[styles.detailText, { color: colors.text }]}>{formattedTime}</Text>
        </View>

        {/* Pickup Location */}
        {request.pickup_location && (
          <View style={styles.row}>
            <MapPin size={16} color={colors.textSecondary} />
            <Text style={[styles.detailText, { color: colors.text }]} numberOfLines={1}>
              {request.pickup_location}
            </Text>
          </View>
        )}

        {/* Notes */}
        {request.notes && (
          <View style={[styles.notesContainer, { backgroundColor: colors.surface }]}>
            <Text style={[styles.notesLabel, { color: colors.textSecondary }]}>Notizen:</Text>
            <Text style={[styles.notesText, { color: colors.text }]} numberOfLines={2}>
              {request.notes}
            </Text>
          </View>
        )}
      </View>

      {/* Price */}
      {request.price !== null && request.price !== undefined && (
        <View style={[styles.priceRow, { borderTopColor: colors.borderLight }]}>
          <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>Preis</Text>
          <Text style={[styles.priceValue, { color: colors.primary }]}>
            {Number(request.price).toFixed(2)} €
          </Text>
        </View>
      )}
    </Animated.View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.base,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  expiryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  expiryText: {
    fontSize: 12,
    fontWeight: "600",
  },
  studentSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  studentInfo: {
    marginLeft: spacing[3],
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: "600",
  },
  className: {
    fontSize: 13,
    marginTop: 2,
  },
  lessonTypeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  durationText: {
    fontSize: 13,
    fontWeight: "500",
  },
  detailsSection: {
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  detailText: {
    fontSize: 14,
    flex: 1,
  },
  notesContainer: {
    padding: spacing[3],
    borderRadius: borderRadius.sm,
    marginTop: spacing[2],
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: spacing[1],
  },
  notesText: {
    fontSize: 13,
    lineHeight: 18,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing[3],
    borderTopWidth: 1,
    marginBottom: spacing[3],
  },
  priceLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "700",
  },
});

export default RequestCard;
