/**
 * StudentRequestCard Component
 * Displays a booking request card for students
 * Shows instructor info, lesson details, status, and expiry countdown
 */

import { useRef, useEffect, useState } from "react";
import { View, Text, Pressable, Animated, StyleSheet } from "react-native";
import {
  Calendar,
  Clock,
  MapPin,
  Timer,
  User,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react-native";
import { format, parseISO, differenceInMinutes, differenceInHours, isPast } from "date-fns";
import { de } from "date-fns/locale";

import { useStyles, spacing, borderRadius, shadows } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";
import { Badge, Avatar } from "@/components/ui";
import { useTranslation } from "@/i18n";
import { getLessonTypeLabel, getRejectionReasonLabel } from "@/types/booking";
import type { BookingRequest, BookingRequestStatus, RejectionReasonEnum } from "@/types/booking";

interface StudentRequestCardProps {
  request: BookingRequest;
  onPress?: () => void;
  onCancel?: () => void;
  testID?: string;
}

export function StudentRequestCard({
  request,
  onPress,
  onCancel,
  testID,
}: StudentRequestCardProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isExpiringSoon, setIsExpiringSoon] = useState(false);

  // Calculate and update expiry countdown for pending requests
  useEffect(() => {
    if (request.status !== "PENDING") {
      setTimeLeft("");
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
  }, [request.expires_at, request.status, t]);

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

  // Get instructor name
  const instructorName = request.instructor
    ? `${request.instructor.first_name} ${request.instructor.last_name}`
    : t("common.unknown");

  // Get status config
  const getStatusConfig = (status: BookingRequestStatus) => {
    switch (status) {
      case "PENDING":
        return {
          variant: "warning" as const,
          icon: Timer,
          label: t("status.pending"),
          color: colors.warning,
        };
      case "APPROVED":
        return {
          variant: "success" as const,
          icon: CheckCircle,
          label: t("status.approved"),
          color: colors.success,
        };
      case "REJECTED":
        return {
          variant: "error" as const,
          icon: XCircle,
          label: t("status.rejected"),
          color: colors.error,
        };
      case "EXPIRED":
        return {
          variant: "secondary" as const,
          icon: AlertTriangle,
          label: t("status.expired"),
          color: colors.textSecondary,
        };
      case "CANCELLED":
        return {
          variant: "secondary" as const,
          icon: XCircle,
          label: t("status.cancelled"),
          color: colors.textSecondary,
        };
      default:
        return {
          variant: "default" as const,
          icon: User,
          label: status,
          color: colors.textSecondary,
        };
    }
  };

  const statusConfig = getStatusConfig(request.status);
  const StatusIcon = statusConfig.icon;
  const isPending = request.status === "PENDING";
  const lessonInPast = isPast(startDate);

  // Get border color based on status
  const getBorderColor = () => {
    if (isPending && isExpiringSoon) return colors.warning;
    switch (request.status) {
      case "APPROVED":
        return colors.success;
      case "REJECTED":
        return colors.error;
      default:
        return colors.border;
    }
  };

  const content = (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: getBorderColor(),
          borderWidth: request.status !== "PENDING" || isExpiringSoon ? 1.5 : 1,
        },
        { transform: [{ scale: scaleAnim }] },
      ]}
      testID={testID}
    >
      {/* Status indicator strip */}
      <View style={[styles.statusStrip, { backgroundColor: statusConfig.color }]} />

      <View style={styles.content}>
        {/* Header: Status + Expiry timer */}
        <View style={styles.header}>
          <View style={styles.statusContainer}>
            <StatusIcon size={16} color={statusConfig.color} />
            <Text style={[styles.statusText, { color: statusConfig.color }]}>
              {statusConfig.label}
            </Text>
          </View>
          {isPending && timeLeft && (
            <View
              style={[
                styles.expiryBadge,
                { backgroundColor: isExpiringSoon ? colors.warning + "20" : colors.surface },
              ]}
            >
              <Timer size={12} color={isExpiringSoon ? colors.warning : colors.textSecondary} />
              <Text
                style={[
                  styles.expiryText,
                  { color: isExpiringSoon ? colors.warning : colors.textSecondary },
                ]}
              >
                {timeLeft}
              </Text>
            </View>
          )}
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
        </View>

        {/* Instructor Info */}
        <View style={[styles.instructorSection, { borderTopColor: colors.borderLight }]}>
          <Avatar source={request.instructor?.image?.url} name={instructorName} size="sm" />
          <View style={styles.instructorInfo}>
            <Text style={[styles.instructorLabel, { color: colors.textSecondary }]}>
              {t("student.requests.instructor")}
            </Text>
            <Text style={[styles.instructorName, { color: colors.text }]}>{instructorName}</Text>
          </View>
        </View>

        {/* Rejection Reason (only for rejected requests) */}
        {request.status === "REJECTED" && request.rejection_reason_enum && (
          <View style={[styles.rejectionContainer, { backgroundColor: colors.error + "10" }]}>
            <Text style={[styles.rejectionLabel, { color: colors.error }]}>
              {t("student.requests.rejectionReason")}
            </Text>
            <Text style={[styles.rejectionText, { color: colors.text }]}>
              {getRejectionReasonLabel(request.rejection_reason_enum as RejectionReasonEnum)}
            </Text>
            {request.rejection_reason && request.rejection_reason_enum === "OTHER" && (
              <Text style={[styles.rejectionCustomText, { color: colors.textSecondary }]}>
                {request.rejection_reason}
              </Text>
            )}
          </View>
        )}

        {/* Notes if any */}
        {request.notes && (
          <View style={[styles.notesContainer, { backgroundColor: colors.surface }]}>
            <Text style={[styles.notesLabel, { color: colors.textSecondary }]}>
              {t("student.requests.yourNotes")}
            </Text>
            <Text style={[styles.notesText, { color: colors.text }]} numberOfLines={2}>
              {request.notes}
            </Text>
          </View>
        )}

        {/* Cancel Button (only for pending requests that haven't passed) */}
        {isPending && !lessonInPast && onCancel && (
          <Pressable
            style={({ pressed }) => [
              styles.cancelButton,
              { borderColor: colors.error },
              pressed && { opacity: 0.7 },
            ]}
            onPress={onCancel}
          >
            <XCircle size={16} color={colors.error} />
            <Text style={[styles.cancelButtonText, { color: colors.error }]}>
              {t("student.requests.cancelRequest")}
            </Text>
          </Pressable>
        )}
      </View>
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
    marginBottom: spacing[3],
    flexDirection: "row",
    overflow: "hidden",
    ...shadows.base,
  },
  statusStrip: {
    width: 4,
  },
  content: {
    flex: 1,
    padding: spacing[4],
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  statusText: {
    fontSize: 13,
    fontWeight: "600",
  },
  expiryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  expiryText: {
    fontSize: 11,
    fontWeight: "600",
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
  instructorSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: spacing[3],
    borderTopWidth: 1,
  },
  instructorInfo: {
    marginLeft: spacing[3],
    flex: 1,
  },
  instructorLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  instructorName: {
    fontSize: 14,
    fontWeight: "600",
  },
  rejectionContainer: {
    padding: spacing[3],
    borderRadius: borderRadius.sm,
    marginTop: spacing[3],
  },
  rejectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: spacing[1],
  },
  rejectionText: {
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },
  rejectionCustomText: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: spacing[1],
    fontStyle: "italic",
  },
  notesContainer: {
    padding: spacing[3],
    borderRadius: borderRadius.sm,
    marginTop: spacing[3],
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: spacing[1],
  },
  notesText: {
    fontSize: 13,
    lineHeight: 18,
  },
  cancelButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    marginTop: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
});

export default StudentRequestCard;
