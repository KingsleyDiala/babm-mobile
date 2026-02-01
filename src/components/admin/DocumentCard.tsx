/**
 * DocumentCard Component
 * Displays a document with its signature status
 */

import { View, Text, Pressable, Animated } from "react-native";
import { useRef } from "react";
import { CheckCircle, FileText, Circle } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { SCALE, ANIMATION_DURATION } from "@/utils/animations";
import type { DocumentToSign } from "@/types";
import { useDeviceType } from "@/utils/responsive";

interface DocumentCardProps {
  document: DocumentToSign;
  onPress: () => void;
  isActive: boolean;
  disabled: boolean;
}

export function DocumentCard({ document, onPress, isActive, disabled }: DocumentCardProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { isTablet } = useDeviceType();
  const styles = useDocumentCardStyles(isTablet);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Use API-provided signature counts (fallback for backward compatibility)
  const requiredCount = document.required_signatures_count ?? (document.signature_required ? 1 : 0);
  const completedCount =
    document.completed_signatures_count ??
    (document.status === "SIGNED" || document.signed_at || document.student_signed_at ? 1 : 0);

  // Document is fully signed when all required signatures are complete
  // A document with 0 required signatures is considered "complete" but not "signed"
  const isFullySigned = requiredCount > 0 && completedCount >= requiredCount;

  // Document needs signing if there are required signatures that aren't complete
  const needsSignature = requiredCount > 0 && completedCount < requiredCount;

  // Document doesn't require any signatures (0/0)
  const noSignatureRequired = requiredCount === 0;

  // Get translated document type, fallback to raw value if translation not found
  const translatedDocumentType =
    t(`admin.signing.documentTypes.${document.document_type}`, {
      defaultValue: document.document_type,
    }) || document.document_type;

  const handlePressIn = () => {
    if (disabled) return;
    Animated.timing(scaleAnim, {
      toValue: SCALE.pressed,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
    >
      <Animated.View
        style={[
          styles.card,
          isActive && styles.cardActive,
          (isFullySigned || noSignatureRequired) && styles.cardSigned,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        {/* Icon */}
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: isFullySigned
                ? colors.success + "20"
                : noSignatureRequired
                  ? colors.textSecondary + "15"
                  : isActive
                    ? colors.primary + "20"
                    : colors.textSecondary + "15",
            },
          ]}
        >
          {isFullySigned ? (
            <CheckCircle size={isTablet ? 32 : 24} color={colors.success} />
          ) : isActive && needsSignature ? (
            <FileText size={isTablet ? 32 : 24} color={colors.primary} />
          ) : (
            <Circle size={isTablet ? 32 : 24} color={colors.textSecondary} />
          )}
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text
            style={[styles.title, (isFullySigned || noSignatureRequired) && styles.titleSigned]}
          >
            {document.document_name}
          </Text>
          <Text style={styles.category}>{translatedDocumentType}</Text>
          <View style={styles.signatureInfo}>
            <Text style={[styles.signatureCount, isFullySigned && styles.signatureCountSigned]}>
              {completedCount} / {requiredCount} {t("admin.signing.signaturesComplete")}
            </Text>
          </View>
        </View>

        {/* Status Badge - Only show for fully signed documents (not 0/0) */}
        {isFullySigned && (
          <View style={[styles.statusBadge, { backgroundColor: colors.success + "20" }]}>
            <CheckCircle size={isTablet ? 20 : 16} color={colors.success} />
            <Text style={[styles.statusText, { color: colors.success }]}>
              {t("admin.signing.signed")}
            </Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const useDocumentCardStyles = (isTablet: boolean) =>
  createThemedStyles((colors) => ({
    card: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      backgroundColor: colors.card,
      borderRadius: isTablet ? 16 : 12,
      padding: isTablet ? 20 : 16,
      borderWidth: 2,
      borderColor: colors.border,
      marginBottom: isTablet ? 16 : 12,
    },
    cardActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primary + "05",
    },
    cardSigned: {
      opacity: 0.7,
      borderColor: colors.success + "40",
    },
    iconContainer: {
      width: isTablet ? 64 : 48,
      height: isTablet ? 64 : 48,
      borderRadius: isTablet ? 32 : 24,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      marginRight: isTablet ? 16 : 12,
    },
    content: {
      flex: 1,
    },
    title: {
      fontSize: isTablet ? 20 : 16,
      fontWeight: "600" as const,
      color: colors.text,
      marginBottom: isTablet ? 6 : 4,
    },
    titleSigned: {
      color: colors.textSecondary,
    },
    category: {
      fontSize: isTablet ? 15 : 13,
      color: colors.textSecondary,
      marginBottom: isTablet ? 8 : 6,
    },
    signatureInfo: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
    },
    signatureCount: {
      fontSize: isTablet ? 14 : 12,
      fontWeight: "500" as const,
      color: colors.primary,
    },
    signatureCountSigned: {
      color: colors.success,
    },
    statusBadge: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: isTablet ? 6 : 4,
      paddingHorizontal: isTablet ? 12 : 8,
      paddingVertical: isTablet ? 6 : 4,
      borderRadius: isTablet ? 10 : 8,
    },
    statusText: {
      fontSize: isTablet ? 14 : 12,
      fontWeight: "600" as const,
    },
  }))();
