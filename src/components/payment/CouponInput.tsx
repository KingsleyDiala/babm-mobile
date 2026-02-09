/**
 * CouponInput Component
 * Animated coupon code input for the student payment flow
 *
 * Features:
 * - Text input with "Apply" button
 * - Loading state during validation
 * - Success card with discount info and "Remove" button
 * - Error message display
 * - Haptic feedback
 */

import { useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Animated,
  ActivityIndicator,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { Tag, X, CheckCircle, AlertCircle } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useTranslation } from "@/i18n";
import { formatAmount } from "@/types/stripe";
import type { CouponData } from "@/api/coupon.api";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const springConfig = {
  duration: 300,
  create: {
    type: LayoutAnimation.Types.spring,
    property: LayoutAnimation.Properties.opacity,
    springDamping: 0.8,
  },
  update: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
  delete: {
    type: LayoutAnimation.Types.spring,
    property: LayoutAnimation.Properties.opacity,
    springDamping: 0.8,
  },
};

// ============================================
// STYLES
// ============================================

const useCouponInputStyles = createThemedStyles((colors) => ({
  container: {
    marginBottom: spacing[4],
  },
  label: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: spacing[2],
  },
  // Input row
  inputRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[2],
  },
  inputWrapper: {
    flex: 1,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing[3],
    height: 48,
  },
  inputWrapperError: {
    borderColor: colors.error,
  },
  inputIcon: {
    marginRight: spacing[2],
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 0,
  },
  applyButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    height: 48,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    minWidth: 80,
  },
  applyButtonDisabled: {
    opacity: 0.5,
  },
  applyButtonText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  // Error message
  errorText: {
    fontSize: 13,
    color: colors.error,
    marginTop: spacing[2],
    flexDirection: "row" as const,
    alignItems: "center" as const,
  },
  errorRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[1],
    marginTop: spacing[2],
  },
  // Applied coupon card
  appliedCard: {
    backgroundColor: colors.success + "10",
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.success + "30",
    padding: spacing[4],
  },
  appliedHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    marginBottom: spacing[2],
  },
  appliedHeaderLeft: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[2],
  },
  appliedTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.success,
  },
  removeButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
    backgroundColor: colors.error + "10",
  },
  removeButtonText: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: colors.error,
  },
  appliedInfo: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
  },
  appliedCode: {
    fontSize: 14,
    color: colors.text,
  },
  appliedDiscount: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: colors.success,
  },
}));

// ============================================
// PROPS
// ============================================

interface CouponInputProps {
  /** Current coupon code text */
  couponCode: string;
  /** Set coupon code text */
  onChangeCouponCode: (code: string) => void;
  /** Applied coupon data (null if none) */
  appliedCoupon: CouponData | null;
  /** Whether validation is in progress */
  isValidating: boolean;
  /** Error message from last validation */
  error: string | null;
  /** Validate the entered code */
  onApply: () => void;
  /** Remove the applied coupon */
  onRemove: () => void;
}

// ============================================
// COMPONENT
// ============================================

export function CouponInput({
  couponCode,
  onChangeCouponCode,
  appliedCoupon,
  isValidating,
  error,
  onApply,
  onRemove,
}: CouponInputProps) {
  const styles = useCouponInputStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();

  // Scale animation for the applied card
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (appliedCoupon) {
      LayoutAnimation.configureNext(springConfig);
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 100,
        useNativeDriver: true,
      }).start();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [appliedCoupon, scaleAnim]);

  const handleApply = () => {
    if (!couponCode.trim() || isValidating) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onApply();
  };

  const handleRemove = () => {
    LayoutAnimation.configureNext(springConfig);
    Haptics.selectionAsync();
    onRemove();
  };

  const canApply = couponCode.trim().length > 0 && !isValidating;

  // Applied coupon view
  if (appliedCoupon) {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>{t("payments.couponCode")}</Text>
        <Animated.View style={[styles.appliedCard, { transform: [{ scale: scaleAnim }] }]}>
          <View style={styles.appliedHeader}>
            <View style={styles.appliedHeaderLeft}>
              <CheckCircle size={iconSizes.sm} color={colors.success} />
              <Text style={styles.appliedTitle}>{t("payments.couponApplied")}</Text>
            </View>
            <Pressable style={styles.removeButton} onPress={handleRemove}>
              <X size={14} color={colors.error} />
              <Text style={styles.removeButtonText}>{t("payments.removeCoupon")}</Text>
            </Pressable>
          </View>
          <View style={styles.appliedInfo}>
            <Text style={styles.appliedCode}>
              {appliedCoupon.code} — {appliedCoupon.name}
            </Text>
            <Text style={styles.appliedDiscount}>
              -{formatAmount(appliedCoupon.discountAmount)}
            </Text>
          </View>
        </Animated.View>
      </View>
    );
  }

  // Input view
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t("payments.couponCode")}</Text>
      <View style={styles.inputRow}>
        <View style={[styles.inputWrapper, error ? styles.inputWrapperError : undefined]}>
          <Tag size={iconSizes.sm} color={colors.textSecondary} style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            placeholder={t("payments.couponPlaceholder")}
            placeholderTextColor={colors.textSecondary}
            value={couponCode}
            onChangeText={onChangeCouponCode}
            autoCapitalize="characters"
            returnKeyType="go"
            onSubmitEditing={handleApply}
            editable={!isValidating}
          />
        </View>
        <Pressable
          style={[styles.applyButton, !canApply && styles.applyButtonDisabled]}
          onPress={handleApply}
          disabled={!canApply}
        >
          {isValidating ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.applyButtonText}>{t("payments.applyCoupon")}</Text>
          )}
        </Pressable>
      </View>
      {error && (
        <View style={styles.errorRow}>
          <AlertCircle size={14} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}
