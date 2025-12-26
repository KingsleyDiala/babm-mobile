/**
 * InstructorCard Component
 * Displays instructor information with rating, badges, and contact buttons
 */

import { View, Text, TouchableOpacity, Image, ViewStyle, StyleSheet } from "react-native";
import { Phone, MessageCircle, Award } from "lucide-react-native";
import { useTranslation } from "@/i18n";
import { Badge, StarRating } from "@/components/ui";
import { useStyles } from "@/styles";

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
  const { colors, spacing, borderRadius, fontSize, fontWeight, iconSizes, palette, shadows } =
    useStyles();
  const { t } = useTranslation();

  const initials = instructor.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const styles = StyleSheet.create({
    container: {
      borderRadius: borderRadius.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing[4],
      backgroundColor: colors.card,
      // Shadow
      ...shadows.base,
    },
    infoRow: {
      flexDirection: "row",
      marginBottom: spacing[4],
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      backgroundColor: colors.primary,
    },
    avatarImage: {
      width: 56,
      height: 56,
    },
    initialsText: {
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
      color: palette.common.white,
    },
    detailsContainer: {
      flex: 1,
      marginLeft: spacing[3],
      justifyContent: "center",
    },
    name: {
      fontSize: fontSize.xl,
      fontWeight: fontWeight.semibold,
      marginBottom: spacing[1],
      color: colors.text,
    },
    ratingContainer: {
      marginBottom: spacing[2],
    },
    badgesRow: {
      flexDirection: "row",
      gap: spacing[2],
      flexWrap: "wrap",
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
      paddingHorizontal: spacing[3],
      borderRadius: borderRadius.base,
      gap: spacing[1],
      backgroundColor: colors.primary,
    },
    callButtonText: {
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
      color: palette.common.white,
    },
    messageButton: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: spacing[2],
      paddingHorizontal: spacing[3],
      borderRadius: borderRadius.base,
      gap: spacing[1],
      backgroundColor: "transparent",
      borderWidth: 1,
      borderColor: colors.border,
    },
    messageButtonText: {
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
      color: colors.text,
    },
  });

  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* Instructor Info Row */}
      <View style={styles.infoRow}>
        {/* Avatar */}
        <View style={styles.avatar}>
          {instructor.image ? (
            <Image source={{ uri: instructor.image }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.initialsText}>{initials}</Text>
          )}
        </View>

        {/* Name, Rating, Badges */}
        <View style={styles.detailsContainer}>
          <Text style={styles.name}>{instructor.name}</Text>

          <View style={styles.ratingContainer}>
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
          <TouchableOpacity style={styles.callButton} onPress={onCall} activeOpacity={0.7}>
            <Phone size={iconSizes.sm} color={palette.common.white} />
            <Text style={styles.callButtonText}>{t("student.dashboard.call")}</Text>
          </TouchableOpacity>
        )}

        {onMessage && (
          <TouchableOpacity style={styles.messageButton} onPress={onMessage} activeOpacity={0.7}>
            <MessageCircle size={iconSizes.sm} color={colors.text} />
            <Text style={styles.messageButtonText}>{t("student.dashboard.message")}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
