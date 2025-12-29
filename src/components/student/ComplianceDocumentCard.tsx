/**
 * ComplianceDocumentCard Component
 * Displays a compliance document with status, expiry info, and actions
 */

import { useRef } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import {
  Heart,
  Eye,
  Stethoscope,
  Camera,
  Upload,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChevronRight,
  RefreshCw,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useTranslation } from "@/i18n";
import {
  type ComplianceDocument,
  type ComplianceDocumentType,
  getComplianceStatusColor,
  isDocumentVerified,
  isDocumentRejected,
  isDocumentExpired,
  isExpiringSoon,
  getDaysUntilExpiry,
  requiresStudentAction,
  isPendingVerification,
} from "@/types/compliance-document";
import { format } from "date-fns";
import { de, enUS } from "date-fns/locale";

// Icon mapping for document types
const DOCUMENT_TYPE_ICONS: Record<
  ComplianceDocumentType,
  React.ComponentType<{ size: number; color: string }>
> = {
  FIRST_AID: Heart,
  EYE_TEST_GROUP1: Eye,
  EYE_TEST_GROUP2: Eye,
  MEDICAL_EXAM: Stethoscope,
  BIOMETRIC_PHOTO: Camera,
};

interface ComplianceDocumentCardProps {
  /** The compliance document data */
  document: ComplianceDocument;
  /** Callback when card is pressed */
  onPress?: (document: ComplianceDocument) => void;
  /** Callback when upload/reupload action is triggered */
  onUpload?: (document: ComplianceDocument) => void;
  /** Callback when view action is triggered */
  onView?: (document: ComplianceDocument) => void;
  /** Animation delay for staggered entry */
  animationDelay?: number;
}

export function ComplianceDocumentCard({
  document,
  onPress,
  onUpload,
  onView,
  animationDelay = 0,
}: ComplianceDocumentCardProps) {
  const styles = useCardStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Entrance animation
  React.useEffect(() => {
    const timer = setTimeout(() => {
      Animated.spring(fadeAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }, animationDelay);

    return () => clearTimeout(timer);
  }, [fadeAnim, animationDelay]);

  // Get the icon component for document type
  const TypeIcon = DOCUMENT_TYPE_ICONS[document.document_type] || Heart;

  // Status info
  const statusColor = getComplianceStatusColor(document.status);
  const isVerified = isDocumentVerified(document);
  const isRejected = isDocumentRejected(document);
  const isExpired = isDocumentExpired(document);
  const expiringSoon = isExpiringSoon(document);
  const needsAction = requiresStudentAction(document);
  const isPending = isPendingVerification(document);
  const daysUntilExpiry = getDaysUntilExpiry(document);

  // Get translated document type label
  const getTypeLabel = (type: ComplianceDocumentType): string => {
    const labels: Record<ComplianceDocumentType, string> = {
      FIRST_AID: t("compliance.types.firstAid"),
      EYE_TEST_GROUP1: t("compliance.types.eyeTestGroup1"),
      EYE_TEST_GROUP2: t("compliance.types.eyeTestGroup2"),
      MEDICAL_EXAM: t("compliance.types.medicalExam"),
      BIOMETRIC_PHOTO: t("compliance.types.biometricPhoto"),
    };
    return labels[type] || type;
  };

  // Get status label
  const getStatusLabel = (): string => {
    if (isExpired) return t("compliance.status.expired");
    if (isRejected) return t("compliance.status.rejected");
    if (isVerified) return t("compliance.status.verified");
    if (isPending) return t("compliance.status.pendingVerification");
    return t("compliance.status.pendingUpload");
  };

  // Get status icon
  const getStatusIcon = () => {
    if (isExpired) return AlertTriangle;
    if (isRejected) return XCircle;
    if (isVerified) return CheckCircle;
    if (isPending) return Clock;
    return Upload;
  };

  const StatusIcon = getStatusIcon();

  // Format dates
  const formatDate = (dateStr: string) => {
    return format(new Date(dateStr), "dd.MM.yyyy", {
      locale: locale === "de" ? de : enUS,
    });
  };

  // Handle press animations
  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.(document);
  };

  const handleActionPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (needsAction) {
      onUpload?.(document);
    } else {
      onView?.(document);
    }
  };

  return (
    <Animated.View
      style={[
        {
          opacity: fadeAnim,
          transform: [
            { scale: scaleAnim },
            {
              translateY: fadeAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
          pressed && styles.cardPressed,
          needsAction && styles.cardNeedsAction,
          isRejected && { borderColor: colors.error },
        ]}
      >
        {/* Left Icon */}
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: isVerified
                ? colors.success + "20"
                : isRejected
                  ? colors.error + "20"
                  : colors.primary + "20",
            },
          ]}
        >
          <TypeIcon
            size={24}
            color={isVerified ? colors.success : isRejected ? colors.error : colors.primary}
          />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {getTypeLabel(document.document_type)}
          </Text>

          {/* Status Row */}
          <View style={styles.statusRow}>
            <StatusIcon size={14} color={statusColor} />
            <Text style={[styles.statusText, { color: statusColor }]}>{getStatusLabel()}</Text>
          </View>

          {/* Additional Info */}
          {document.issue_date && !needsAction && (
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>
              {t("compliance.issuedOn")}: {formatDate(document.issue_date)}
            </Text>
          )}

          {/* Expiry Warning */}
          {expiringSoon && daysUntilExpiry !== null && daysUntilExpiry > 0 && (
            <View style={[styles.warningBadge, { backgroundColor: colors.warning + "20" }]}>
              <AlertTriangle size={12} color={colors.warning} />
              <Text style={[styles.warningText, { color: colors.warning }]}>
                {t("compliance.expiresIn", { days: daysUntilExpiry })}
              </Text>
            </View>
          )}

          {/* Rejection Reason */}
          {isRejected && document.rejection_reason && (
            <View style={[styles.rejectionBadge, { backgroundColor: colors.error + "10" }]}>
              <Text style={[styles.rejectionText, { color: colors.error }]} numberOfLines={2}>
                {document.rejection_reason}
              </Text>
            </View>
          )}
        </View>

        {/* Action Button */}
        <Pressable
          onPress={handleActionPress}
          style={({ pressed }) => [
            styles.actionButton,
            {
              backgroundColor: needsAction ? colors.primary : colors.background,
            },
            pressed && styles.actionButtonPressed,
          ]}
        >
          {needsAction ? (
            isRejected ? (
              <RefreshCw size={18} color="#FFFFFF" />
            ) : (
              <Upload size={18} color="#FFFFFF" />
            )
          ) : (
            <ChevronRight size={20} color={colors.textSecondary} />
          )}
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

// Need to import React for useEffect
import React from "react";

const useCardStyles = createThemedStyles((_colors) => ({
  card: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing[3],
  },
  cardPressed: {
    opacity: 0.9,
  },
  cardNeedsAction: {
    borderStyle: "dashed" as const,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginRight: spacing[3],
  },
  content: {
    flex: 1,
    marginRight: spacing[2],
  },
  title: {
    fontSize: 16,
    fontWeight: "600" as const,
    marginBottom: spacing[1],
  },
  statusRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[1],
    marginBottom: spacing[1],
  },
  statusText: {
    fontSize: 13,
    fontWeight: "500" as const,
  },
  dateText: {
    fontSize: 12,
  },
  warningBadge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
    marginTop: spacing[1],
    alignSelf: "flex-start" as const,
  },
  warningText: {
    fontSize: 11,
    fontWeight: "500" as const,
  },
  rejectionBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
    marginTop: spacing[1],
  },
  rejectionText: {
    fontSize: 12,
    fontStyle: "italic" as const,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  actionButtonPressed: {
    opacity: 0.8,
  },
}));

export default ComplianceDocumentCard;
