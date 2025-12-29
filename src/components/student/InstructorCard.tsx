/**
 * InstructorCard Component
 * Displays instructor information for dashboard horizontal scroll
 * Shows real data from database (no hardcoded values)
 * Matches original card design with new data fields
 */

import { useMemo, useCallback } from "react";
import {
  View,
  Text,
  Image,
  ViewStyle,
  StyleSheet,
  Pressable,
  GestureResponderEvent,
} from "react-native";
import { Phone, MessageCircle, Calendar } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { Badge } from "@/components/ui";
import { useStyles, spacing, borderRadius, shadows } from "@/styles";
import type { StudentInstructor } from "@/types/student";
import { getInitials, calculateYearsActive, formatFullName } from "./shared";

// ============================================================================
// Types
// ============================================================================

interface InstructorCardProps {
  /** Instructor data from API */
  instructor: StudentInstructor;
  /** Card press handler (for navigation to detail) */
  onPress?: () => void;
  /** Call button handler */
  onCall?: () => void;
  /** Message button handler */
  onMessage?: () => void;
  /** Custom container style */
  style?: ViewStyle;
  /** Test ID for testing */
  testID?: string;
}

// ============================================================================
// Constants
// ============================================================================

/** Maximum number of training class badges to show before truncating */
const MAX_VISIBLE_BADGES = 3;

// ============================================================================
// Component
// ============================================================================

export function InstructorCard({
  instructor,
  onPress,
  onCall,
  onMessage,
  style,
  testID,
}: InstructorCardProps) {
  const { colors, palette } = useStyles();
  const { t } = useTranslation();

  // Memoize computed values to prevent recalculation on re-renders
  const fullName = useMemo(
    () => formatFullName(instructor.first_name, instructor.last_name),
    [instructor.first_name, instructor.last_name]
  );

  const initials = useMemo(
    () => getInitials(instructor.first_name, instructor.last_name),
    [instructor.first_name, instructor.last_name]
  );

  const yearsActive = useMemo(
    () => calculateYearsActive(instructor.active_since),
    [instructor.active_since]
  );

  const trainingClasses = useMemo(
    () => instructor.training_classes ?? [],
    [instructor.training_classes]
  );
  const imageUrl = instructor.image?.url;

  // Memoize badge calculations
  const visibleBadges = useMemo(
    () => trainingClasses.slice(0, MAX_VISIBLE_BADGES),
    [trainingClasses]
  );

  const remainingBadgeCount = useMemo(
    () => trainingClasses.length - MAX_VISIBLE_BADGES,
    [trainingClasses]
  );

  // Memoize event handlers to prevent re-creation
  const handleCallPress = useCallback(
    (e: GestureResponderEvent) => {
      e.stopPropagation();
      onCall?.();
    },
    [onCall]
  );

  const handleMessagePress = useCallback(
    (e: GestureResponderEvent) => {
      e.stopPropagation();
      onMessage?.();
    },
    [onMessage]
  );

  const hasActions = onCall !== undefined || onMessage !== undefined;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: colors.card, borderColor: colors.border },
        pressed && { opacity: 0.95, transform: [{ scale: 0.98 }] },
        style,
      ]}
      testID={testID}
    >
      {/* Instructor Info Row */}
      <View style={styles.infoRow}>
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.avatarImage} />
          ) : (
            <Text style={[styles.initialsText, { color: palette.common.white }]}>{initials}</Text>
          )}
        </View>

        {/* Name and Badges */}
        <View style={styles.detailsContainer}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {fullName}
          </Text>

          {/* Training classes */}
          <View style={styles.badgesRow}>
            {visibleBadges.map((cls) => (
              <Badge key={cls} label={cls} variant="primary" size="sm" />
            ))}
            {remainingBadgeCount > 0 && (
              <Badge label={`+${remainingBadgeCount}`} variant="default" size="sm" />
            )}
          </View>

          {/* Years active */}
          {yearsActive !== null && (
            <View style={styles.yearsRow}>
              <Calendar size={12} color={colors.textSecondary} />
              <Text style={[styles.yearsText, { color: colors.textSecondary }]}>
                {t("student.dashboard.yearsActive", { years: yearsActive })}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Action Buttons */}
      {hasActions && (
        <View style={styles.actionsRow}>
          {onCall && (
            <Pressable
              style={({ pressed }) => [
                styles.callButton,
                { backgroundColor: colors.primary },
                pressed && styles.buttonPressed,
              ]}
              onPress={handleCallPress}
            >
              <Phone size={14} color={palette.common.white} />
              <Text style={[styles.callButtonText, { color: palette.common.white }]}>
                {t("student.dashboard.call")}
              </Text>
            </Pressable>
          )}

          {onMessage && (
            <Pressable
              style={({ pressed }) => [
                styles.messageButton,
                { borderColor: colors.border },
                pressed && styles.buttonPressed,
              ]}
              onPress={handleMessagePress}
            >
              <MessageCircle size={14} color={colors.text} />
              <Text style={[styles.messageButtonText, { color: colors.text }]}>
                {t("student.dashboard.message")}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 280,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing[4],
    ...shadows.sm,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: spacing[3],
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 48,
    height: 48,
  },
  initialsText: {
    fontSize: 16,
    fontWeight: "600",
  },
  detailsContainer: {
    flex: 1,
    marginLeft: spacing[3],
    justifyContent: "center",
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing[1],
  },
  badgesRow: {
    flexDirection: "row",
    gap: spacing[1],
    flexWrap: "wrap",
    marginBottom: spacing[1],
  },
  yearsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  yearsText: {
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: "row",
    gap: spacing[2],
  },
  callButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[2],
    borderRadius: borderRadius.base,
    gap: spacing[1],
  },
  callButtonText: {
    fontSize: 12,
    fontWeight: "600",
  },
  messageButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[2],
    borderRadius: borderRadius.base,
    gap: spacing[1],
    backgroundColor: "transparent",
    borderWidth: 1,
  },
  messageButtonText: {
    fontSize: 12,
    fontWeight: "600",
  },
  buttonPressed: {
    opacity: 0.8,
  },
});

export default InstructorCard;
