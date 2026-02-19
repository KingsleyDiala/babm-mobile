/**
 * PaymentSuccessSheet Component
 * Bottom sheet displayed after successful payment
 *
 * Features:
 * - Animated success celebration
 * - Payment summary display
 * - Haptic feedback
 * - Receipt/confirmation options
 */

import { useEffect, useRef } from "react";
import { View, Text, Animated } from "react-native";
import { CheckCircle, Receipt, Share2 } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { BottomSheet, type BottomSheetProps } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useTranslation } from "@/i18n";

interface PaymentSuccessSheetProps extends Omit<BottomSheetProps, "children" | "title"> {
  /** Amount captured (in EUR) */
  amountCaptured: number;
  /** Payment intent ID for reference */
  paymentIntentId?: string;
  /** Student name for the receipt */
  studentName?: string;
  /** Description of the payment */
  description?: string;
  /** Callback when user taps done */
  onDone: () => void;
  /** Callback to view/share receipt */
  onViewReceipt?: () => void;
  /** Callback to share confirmation */
  onShare?: () => void;
}

const useSuccessSheetStyles = createThemedStyles((colors) => ({
  container: {
    alignItems: "center",
    paddingVertical: spacing[4],
  },
  successIconContainer: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    backgroundColor: colors.success + "20",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[5],
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing[2],
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: spacing[6],
    textAlign: "center",
  },
  amountContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing[5],
    width: "100%",
    marginBottom: spacing[5],
  },
  amountLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing[1],
    textAlign: "center",
  },
  amountValue: {
    fontSize: 36,
    fontWeight: "700",
    color: colors.success,
    textAlign: "center",
  },
  detailsContainer: {
    width: "100%",
    gap: spacing[3],
    marginBottom: spacing[5],
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing[2],
  },
  detailLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
    maxWidth: "60%",
    textAlign: "right",
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing[2],
  },
  actionsContainer: {
    flexDirection: "row",
    gap: spacing[3],
    width: "100%",
    marginBottom: spacing[4],
  },
  actionButton: {
    flex: 1,
  },
  footer: {
    width: "100%",
    paddingTop: spacing[3],
  },
  referenceText: {
    fontSize: 12,
    color: colors.textTertiary,
    textAlign: "center",
  },
}));

/**
 * Success bottom sheet shown after payment completion
 *
 * @example
 * ```tsx
 * <PaymentSuccessSheet
 *   visible={showSuccess}
 *   onClose={handleClose}
 *   amountCaptured={45} // €45.00
 *   studentName="Max Mustermann"
 *   description="Fahrstunde"
 *   onDone={handleDone}
 *   onViewReceipt={handleReceipt}
 * />
 * ```
 */
export function PaymentSuccessSheet({
  visible,
  onClose,
  amountCaptured,
  paymentIntentId,
  studentName,
  description,
  onDone,
  onViewReceipt,
  onShare,
  ...bottomSheetProps
}: PaymentSuccessSheetProps) {
  const styles = useSuccessSheetStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const prefix = "lessonDetail.payment.successSheet";

  // Animation values
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const checkAnim = useRef(new Animated.Value(0)).current;

  // Trigger animations and haptics on visible
  useEffect(() => {
    if (visible) {
      // Reset animations
      scaleAnim.setValue(0);
      checkAnim.setValue(0);

      // Success haptic
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Animate icon
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          tension: 100,
          useNativeDriver: true,
        }),
        Animated.timing(checkAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, scaleAnim, checkAnim]);

  // Format amount for display
  const formattedAmount = new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(amountCaptured);

  // Format current time
  const timestamp = new Date().toLocaleString("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  // Format reference ID (shortened)
  const shortReference = paymentIntentId
    ? paymentIntentId.replace("pi_", "").slice(0, 8).toUpperCase()
    : null;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      showCloseButton={false}
      showHandle={true}
      testID="payment-success-sheet"
      {...bottomSheetProps}
    >
      <View style={styles.container}>
        {/* Animated success icon */}
        <Animated.View
          style={[
            styles.successIconContainer,
            {
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <Animated.View style={{ opacity: checkAnim }}>
            <CheckCircle size={48} color={colors.success} strokeWidth={2.5} />
          </Animated.View>
        </Animated.View>

        <Text style={styles.title} accessibilityRole="header">
          {t(`${prefix}.title`)}
        </Text>
        <Text style={styles.subtitle}>{t(`${prefix}.subtitle`)}</Text>

        {/* Amount display */}
        <View
          style={styles.amountContainer}
          accessibilityLabel={`${t(`${prefix}.amount`)}: ${formattedAmount}`}
        >
          <Text style={styles.amountLabel}>{t(`${prefix}.amount`)}</Text>
          <Text style={styles.amountValue}>{formattedAmount}</Text>
        </View>

        {/* Payment details */}
        <View style={styles.detailsContainer}>
          {studentName && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t(`${prefix}.student`)}</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {studentName}
              </Text>
            </View>
          )}

          {description && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t(`${prefix}.description`)}</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {description}
              </Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t(`${prefix}.date`)}</Text>
            <Text style={styles.detailValue}>{timestamp}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t(`${prefix}.paymentMethod`)}</Text>
            <Text style={styles.detailValue}>{t(`${prefix}.paymentMethodValue`)}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Action buttons */}
        <View style={styles.actionsContainer}>
          {onViewReceipt && (
            <View style={styles.actionButton}>
              <Button
                title={t(`${prefix}.receipt`)}
                variant="outline"
                color="primary"
                size="md"
                onPress={onViewReceipt}
                leftIcon={<Receipt size={iconSizes.sm} color={colors.primary} />}
                accessibilityLabel={t(`${prefix}.receiptAccessibility`)}
                accessibilityHint={t(`${prefix}.receiptHint`)}
                fullWidth
              />
            </View>
          )}

          {onShare && (
            <View style={styles.actionButton}>
              <Button
                title={t(`${prefix}.share`)}
                variant="outline"
                color="primary"
                size="md"
                onPress={onShare}
                leftIcon={<Share2 size={iconSizes.sm} color={colors.primary} />}
                accessibilityLabel={t(`${prefix}.shareAccessibility`)}
                accessibilityHint={t(`${prefix}.shareHint`)}
                fullWidth
              />
            </View>
          )}
        </View>

        {/* Done button */}
        <View style={styles.footer}>
          <Button
            title={t(`${prefix}.done`)}
            variant="solid"
            color="success"
            size="lg"
            onPress={onDone}
            accessibilityLabel={t(`${prefix}.doneAccessibility`)}
            fullWidth
          />

          {shortReference && (
            <Text style={styles.referenceText}>
              {t(`${prefix}.reference`, { id: shortReference })}
            </Text>
          )}
        </View>
      </View>
    </BottomSheet>
  );
}

export default PaymentSuccessSheet;
