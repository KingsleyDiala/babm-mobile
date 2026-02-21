/**
 * ExamEligibilityBlockedCard Component
 *
 * Displays a card explaining why exam booking is blocked,
 * with specific handling for expired license application cases.
 */

import { View, Text, Pressable, Animated } from "react-native";
import { useRef, useCallback } from "react";
import { AlertCircle, AlertTriangle, CheckCircle, XCircle, RefreshCw } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import type { ExamEligibilityResult, EligibilityCheck } from "@/types/license-application";

// ============================================
// TYPES
// ============================================

interface ExamEligibilityBlockedCardProps {
  /** The eligibility check result */
  eligibility: ExamEligibilityResult;
  /** Whether the license application is specifically expired */
  isApplicationExpired?: boolean;
  /** Class name for the expired application (for display) */
  className?: string;
  /** Callback when user wants to reapply */
  onReapply?: () => void;
  /** Callback when user wants to contact school */
  onContactSchool?: () => void;
  /** Whether reapply is loading */
  isReapplyLoading?: boolean;
}

// ============================================
// COMPONENT
// ============================================

export function ExamEligibilityBlockedCard({
  eligibility,
  isApplicationExpired,
  className,
  onReapply,
  onContactSchool,
  isReapplyLoading = false,
}: ExamEligibilityBlockedCardProps) {
  const styles = useCardStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Animation for buttons
  const reapplyScale = useRef(new Animated.Value(1)).current;
  const contactScale = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback((anim: Animated.Value) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(anim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  }, []);

  const handlePressOut = useCallback((anim: Animated.Value) => {
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, []);

  // Get check status icon
  const getCheckIcon = (check: EligibilityCheck) => {
    if (check.passed) {
      return <CheckCircle size={16} color={colors.success} />;
    }
    return <XCircle size={16} color={colors.error} />;
  };

  // Check keys mapped to translation keys
  const checkKeys = [
    { key: "age", check: eligibility.checks.ageCheck },
    { key: "compliance", check: eligibility.checks.complianceCheck },
    { key: "prerequisite", check: eligibility.checks.prerequisiteCheck },
    { key: "duplicate", check: eligibility.checks.duplicateCheck },
    { key: "application", check: eligibility.checks.applicationCheck },
    { key: "trainingProgress", check: eligibility.checks.trainingProgressCheck },
    { key: "documentSignature", check: eligibility.checks.documentSignatureCheck },
  ];

  // Filter to only failed checks for display
  const failedChecks = checkKeys.filter(({ check }) => !check.passed);

  return (
    <View style={styles.container}>
      {/* Header with warning icon */}
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <AlertTriangle size={24} color={colors.warning} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>{t("student.booking.examEligibility.cannotBook")}</Text>
          <Text style={styles.subtitle}>{t("student.booking.examEligibility.blockedReasons")}</Text>
        </View>
      </View>

      {/* Special message for expired application */}
      {isApplicationExpired && (
        <View style={styles.expiredBanner}>
          <AlertCircle size={20} color={colors.error} />
          <View style={styles.expiredContent}>
            <Text style={styles.expiredTitle}>
              {t("student.booking.examEligibility.applicationExpired")}
            </Text>
            <Text style={styles.expiredDesc}>
              {t("student.booking.examEligibility.applicationExpiredDesc", {
                className: className || "",
              })}
            </Text>
          </View>
        </View>
      )}

      {/* Failed checks list */}
      <View style={styles.checksList}>
        {failedChecks.map(({ key, check }) => (
          <View key={key} style={styles.checkItem}>
            {getCheckIcon(check)}
            <View style={styles.checkContent}>
              <Text style={styles.checkLabel}>
                {t(`student.booking.examEligibility.checks.${key}`)}
              </Text>
              {check.message && <Text style={styles.checkMessage}>{check.message}</Text>}
            </View>
          </View>
        ))}
      </View>

      {/* All reasons (from API) */}
      {eligibility.reasons.length > 0 && !isApplicationExpired && (
        <View style={styles.reasonsContainer}>
          {eligibility.reasons.map((reason, index) => (
            <View key={index} style={styles.reasonItem}>
              <View style={styles.reasonBullet} />
              <Text style={styles.reasonText}>{reason}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Action buttons */}
      <View style={styles.actions}>
        {isApplicationExpired && onReapply && (
          <Animated.View style={{ transform: [{ scale: reapplyScale }] }}>
            <Pressable
              style={[styles.button, styles.primaryButton]}
              onPress={onReapply}
              onPressIn={() => handlePressIn(reapplyScale)}
              onPressOut={() => handlePressOut(reapplyScale)}
              disabled={isReapplyLoading}
            >
              <RefreshCw
                size={18}
                color={colors.textInverse}
                style={isReapplyLoading ? styles.spinning : undefined}
              />
              <Text style={styles.primaryButtonText}>
                {t("student.booking.examEligibility.reapplyNow")}
              </Text>
            </Pressable>
          </Animated.View>
        )}

        {onContactSchool && (
          <Animated.View style={{ transform: [{ scale: contactScale }] }}>
            <Pressable
              style={[styles.button, styles.secondaryButton]}
              onPress={onContactSchool}
              onPressIn={() => handlePressIn(contactScale)}
              onPressOut={() => handlePressOut(contactScale)}
            >
              <Text style={styles.secondaryButtonText}>
                {t("student.booking.examEligibility.contactSchool")}
              </Text>
            </Pressable>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

// ============================================
// STYLES
// ============================================

const useCardStyles = createThemedStyles((colors) => ({
  container: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginVertical: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `${colors.warning}15`,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  expiredBanner: {
    flexDirection: "row",
    backgroundColor: `${colors.error}10`,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  expiredContent: {
    flex: 1,
    marginLeft: 12,
  },
  expiredTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.error,
    marginBottom: 4,
  },
  expiredDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  checksList: {
    marginBottom: 16,
  },
  checkItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  checkContent: {
    flex: 1,
    marginLeft: 10,
  },
  checkLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  checkMessage: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  reasonsContainer: {
    marginBottom: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  reasonItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  reasonBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.error,
    marginTop: 6,
    marginRight: 10,
  },
  reasonText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  actions: {
    flexDirection: "column",
    gap: 10,
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 999,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textInverse,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.text,
  },
  spinning: {
    // Animation would be applied via Animated.loop
  },
}));

export default ExamEligibilityBlockedCard;
