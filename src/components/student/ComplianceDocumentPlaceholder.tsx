/**
 * ComplianceDocumentPlaceholder Component
 * Displays a placeholder card for document types that haven't been uploaded yet
 */

import { useRef } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import { Heart, Eye, Stethoscope, Camera, Plus } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import React from "react";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useTranslation } from "@/i18n";
import {
  type ComplianceDocumentType,
  getComplianceDocumentTypeInfo,
} from "@/types/compliance-document";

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

interface ComplianceDocumentPlaceholderProps {
  /** The document type to display */
  documentType: ComplianceDocumentType;
  /** Callback when upload action is triggered */
  onUpload?: (documentType: ComplianceDocumentType) => void;
  /** Animation delay for staggered entry */
  animationDelay?: number;
}

export function ComplianceDocumentPlaceholder({
  documentType,
  onUpload,
  animationDelay = 0,
}: ComplianceDocumentPlaceholderProps) {
  const styles = usePlaceholderStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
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
  const TypeIcon = DOCUMENT_TYPE_ICONS[documentType] || Heart;
  const typeInfo = getComplianceDocumentTypeInfo(documentType);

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

  // Get validity description
  const getValidityText = (): string => {
    if (!typeInfo) return "";
    if (typeInfo.validityYears === null) {
      return t("compliance.validityLifetime");
    }
    return t("compliance.validityYears", { years: typeInfo.validityYears });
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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onUpload?.(documentType);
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
          { backgroundColor: colors.primary + "08", borderColor: colors.primary + "30" },
          pressed && styles.cardPressed,
        ]}
      >
        {/* Left Icon */}
        <View style={[styles.iconContainer, { backgroundColor: colors.textSecondary + "15" }]}>
          <TypeIcon size={24} color={colors.textSecondary} />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {getTypeLabel(documentType)}
          </Text>

          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t("compliance.notUploaded")}
          </Text>

          <Text style={[styles.validityText, { color: colors.textSecondary }]}>
            {getValidityText()}
          </Text>
        </View>

        {/* Upload Button */}
        <View style={[styles.uploadButton, { backgroundColor: colors.primary }]}>
          <Plus size={20} color="#FFFFFF" />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const usePlaceholderStyles = createThemedStyles((_colors) => ({
  card: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderStyle: "dashed" as const,
    marginBottom: spacing[3],
  },
  cardPressed: {
    opacity: 0.8,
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
  subtitle: {
    fontSize: 13,
    fontStyle: "italic" as const,
    marginBottom: 2,
  },
  validityText: {
    fontSize: 12,
  },
  uploadButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
}));

export default ComplianceDocumentPlaceholder;
