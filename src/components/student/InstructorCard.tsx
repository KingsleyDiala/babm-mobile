/**
 * InstructorCard Component
 * Displays instructor information with rating, badges, and contact buttons
 */

import { View, Text, StyleSheet, TouchableOpacity, Image, ViewStyle } from "react-native";
import { Phone, MessageCircle, Award } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { Badge, StarRating } from "@/components/ui";
import { spacing, textStyles, borderRadius, iconSizes } from "@/theme";

interface InstructorData {
  /** Instructor's full name */
  name: string;
  /** Profile image URL */
  image?: string;
  /** Rating out of 5 */
  rating: number;
  /** Years of experience */
  yearsExperience: number;
  /** Whether instructor is certified */
  isCertified?: boolean;
}

interface InstructorCardProps {
  /** Instructor data */
  instructor: InstructorData;
  /** Call button handler */
  onCall?: () => void;
  /** Message button handler */
  onMessage?: () => void;
  /** Custom container style */
  style?: ViewStyle;
  /** Test ID for testing */
  testID?: string;
}

export function InstructorCard({
  instructor,
  onCall,
  onMessage,
  style,
  testID,
}: InstructorCardProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const initials = instructor.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        style,
      ]}
      testID={testID}
    >
      {/* Instructor Info Row */}
      <View style={styles.infoRow}>
        {/* Avatar */}
        <View style={[styles.avatarContainer, { backgroundColor: colors.primary }]}>
          {instructor.image ? (
            <Image source={{ uri: instructor.image }} style={styles.avatar} />
          ) : (
            <Text style={[styles.initials, { color: colors.common.white }]}>{initials}</Text>
          )}
        </View>

        {/* Name, Rating, Badges */}
        <View style={styles.detailsContainer}>
          <Text style={[styles.name, { color: colors.text }]}>{instructor.name}</Text>

          <View style={styles.ratingRow}>
            <StarRating rating={instructor.rating} size="sm" showValue />
          </View>

          <View style={styles.badgesRow}>
            <Badge
              label={t("student.dashboard.yearsExperience", {
                years: instructor.yearsExperience,
              })}
              variant="default"
              size="sm"
            />
            {instructor.isCertified && (
              <Badge
                label={t("student.dashboard.certified")}
                variant="success"
                size="sm"
                icon={<Award size={12} color={colors.success} />}
              />
            )}
          </View>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        {onCall && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={onCall}
            activeOpacity={0.7}
          >
            <Phone size={iconSizes.sm} color={colors.common.white} />
            <Text style={[styles.actionText, { color: colors.common.white }]}>
              {t("student.dashboard.call")}
            </Text>
          </TouchableOpacity>
        )}

        {onMessage && (
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.actionButtonOutline,
              { borderColor: colors.border },
            ]}
            onPress={onMessage}
            activeOpacity={0.7}
          >
            <MessageCircle size={iconSizes.sm} color={colors.text} />
            <Text style={[styles.actionText, { color: colors.text }]}>
              {t("student.dashboard.message")}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.base,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: spacing.base,
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatar: {
    width: 56,
    height: 56,
  },
  initials: {
    ...textStyles.h4,
    fontWeight: "600",
  },
  detailsContainer: {
    flex: 1,
    marginLeft: spacing.md,
    justifyContent: "center",
  },
  name: {
    ...textStyles.h5,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  ratingRow: {
    marginBottom: spacing.sm,
  },
  badgesRow: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  actionsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  actionButtonOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
  },
  actionText: {
    ...textStyles.labelSmall,
    fontWeight: "600",
  },
});
