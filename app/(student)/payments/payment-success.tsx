/**
 * Payment Success Screen
 * Step 3 of the payment flow - confirmation with celebration
 *
 * Features:
 * - Success animation with confetti
 * - Payment summary details
 * - Return to dashboard action
 */

import { useCallback, useState, useEffect, useRef } from "react";
import { View, Text, Animated, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Check, CreditCard, Wallet, Building2, Clock, AlertCircle, Tag } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { BlurredHeaderScreen, LoadingScreen } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useRequireStripeEnabled } from "@/hooks";
import { useTranslation } from "@/i18n";
import { formatAmount, getCardBrandLabel } from "@/types/stripe";

// ============================================
// CONFETTI ANIMATION
// ============================================

const CONFETTI_COLORS = [
  "#FF6B6B",
  "#4ECDC4",
  "#FFE66D",
  "#95E1D3",
  "#F38181",
  "#AA96DA",
  "#FCBAD3",
];

interface ConfettiParticle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  rotation: Animated.Value;
  translateY: Animated.Value;
  translateX: Animated.Value;
  opacity: Animated.Value;
  scale: Animated.Value;
}

function Confetti({ isActive }: { isActive: boolean }) {
  const [particles, setParticles] = useState<ConfettiParticle[]>([]);

  useEffect(() => {
    if (!isActive) return;

    const newParticles: ConfettiParticle[] = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      x: Math.random() * 300 - 150,
      y: Math.random() * 100 - 150,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)] ?? "#FF6B6B",
      size: Math.random() * 6 + 4,
      rotation: new Animated.Value(0),
      translateY: new Animated.Value(0),
      translateX: new Animated.Value(0),
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0),
    }));

    setParticles(newParticles);

    newParticles.forEach((particle, index) => {
      const delay = index * 30;
      const duration = 1500 + Math.random() * 1000;

      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(particle.opacity, {
              toValue: 1,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(particle.opacity, {
              toValue: 0,
              duration: duration - 100,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.spring(particle.scale, {
              toValue: 1,
              friction: 5,
              tension: 100,
              useNativeDriver: true,
            }),
            Animated.timing(particle.scale, {
              toValue: 0.3,
              duration: duration - 300,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(particle.translateY, {
            toValue: 200 + Math.random() * 100,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(particle.translateX, {
            toValue: (Math.random() - 0.5) * 100,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(particle.rotation, {
            toValue: Math.random() * 4 - 2,
            duration,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    });
  }, [isActive]);

  if (!isActive || particles.length === 0) return null;

  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      {particles.map((particle) => {
        const spin = particle.rotation.interpolate({
          inputRange: [0, 1],
          outputRange: ["0deg", "360deg"],
        });

        return (
          <Animated.View
            key={particle.id}
            style={{
              position: "absolute",
              width: particle.size,
              height: particle.size,
              borderRadius: Math.random() > 0.5 ? particle.size / 2 : 2,
              backgroundColor: particle.color,
              left: "50%",
              top: "50%",
              marginLeft: particle.x,
              marginTop: particle.y,
              opacity: particle.opacity,
              transform: [
                { translateX: particle.translateX },
                { translateY: particle.translateY },
                { scale: particle.scale },
                { rotate: spin },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

// ============================================
// STYLES
// ============================================

const usePaymentSuccessStyles = createThemedStyles((colors) => ({
  content: {
    flex: 1,
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[4],
  },
  // Icon Section
  iconSection: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingVertical: spacing[10],
    position: "relative" as const,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.success,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    shadowColor: colors.success,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  iconCircleProcessing: {
    backgroundColor: colors.warning,
    shadowColor: colors.warning,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: "700" as const,
    color: colors.text,
    textAlign: "center" as const,
    marginTop: spacing[6],
  },
  successSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center" as const,
    marginTop: spacing[2],
  },
  // Details Card
  detailsCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing[5],
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[5],
  },
  detailsHeader: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing[4],
    marginBottom: spacing[4],
  },
  detailsHeaderTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.textSecondary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginBottom: spacing[2],
  },
  detailsHeaderAmount: {
    fontSize: 32,
    fontWeight: "700" as const,
    color: colors.success,
  },
  detailsHeaderAmountProcessing: {
    color: colors.warning,
  },
  detailRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: spacing[3],
  },
  detailLabel: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: "500" as const,
    color: colors.text,
  },
  detailDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing[3],
  },
  // Payment Method Row
  paymentMethodRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    marginTop: spacing[1],
  },
  paymentMethodLeft: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[2],
  },
  paymentMethodIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  paymentMethodText: {
    fontSize: 15,
    fontWeight: "500" as const,
    color: colors.text,
  },
  // Total Row
  totalRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    backgroundColor: colors.success + "10",
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    marginTop: spacing[2],
  },
  totalRowProcessing: {
    backgroundColor: colors.warning + "10",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: colors.success,
  },
  totalValueProcessing: {
    color: colors.warning,
  },
  // Processing Info Note
  processingNote: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    backgroundColor: colors.warning + "15",
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[5],
    gap: spacing[3],
  },
  processingNoteText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
  },
  processingNoteTitle: {
    fontWeight: "600" as const,
    marginBottom: spacing[1],
  },
  // Status Badge
  statusBadge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    gap: spacing[1],
    alignSelf: "center" as const,
    marginTop: spacing[3],
  },
  statusBadgeSuccess: {
    backgroundColor: colors.success + "20",
  },
  statusBadgeProcessing: {
    backgroundColor: colors.warning + "20",
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: "600" as const,
  },
  statusBadgeTextSuccess: {
    color: colors.success,
  },
  statusBadgeTextProcessing: {
    color: colors.warning,
  },
  // Detail Value Large (for amount)
  detailValueLarge: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: colors.success,
  },
  // Done Button Container
  doneButtonContainer: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[4],
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  doneButtonInner: {
    backgroundColor: colors.primary,
    paddingVertical: spacing[4],
    borderRadius: borderRadius.lg,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
}));

// ============================================
// MAIN COMPONENT
// ============================================

export default function PaymentSuccessScreen() {
  const styles = usePaymentSuccessStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  // Protect screen - redirect if Stripe is disabled
  const { isAllowed, isChecking } = useRequireStripeEnabled();

  // Get params
  const {
    amount,
    invoiceCount,
    methodType,
    cardLast4,
    cardBrand,
    ibanLast4,
    bankName,
    status,
    couponCode,
    couponDiscountAmount,
  } = useLocalSearchParams<{
    amount: string;
    invoiceCount: string;
    methodType?: string;
    cardLast4?: string;
    cardBrand?: string;
    ibanLast4?: string;
    bankName?: string;
    status?: string;
    couponCode?: string;
    couponDiscountAmount?: string;
  }>();

  const parsedAmount = parseFloat(amount || "0");
  const parsedInvoiceCount = parseInt(invoiceCount || "0", 10);
  const parsedCouponDiscount = couponDiscountAmount ? parseFloat(couponDiscountAmount) : 0;

  // SEPA payments return "processing" status - they take 3-5 business days to settle
  // This applies to both new SEPA payments and saved SEPA bank accounts
  const isSepaPayment = methodType === "sepa" || methodType === "saved_sepa";
  const isProcessing = status === "processing" || (isSepaPayment && status !== "succeeded");

  // Animation
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    // Trigger success animation
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      tension: 100,
      useNativeDriver: true,
    }).start(() => {
      setShowConfetti(true);
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [scaleAnim]);

  // Get payment method icon and text
  const getPaymentMethodDisplay = useCallback(() => {
    if (methodType === "saved_card" && cardLast4 && cardBrand) {
      return {
        icon: <CreditCard size={iconSizes.sm} color={colors.primary} />,
        text: `${getCardBrandLabel(cardBrand)} ****${cardLast4}`,
      };
    }
    if (methodType === "saved_sepa" && ibanLast4) {
      return {
        icon: <Building2 size={iconSizes.sm} color={colors.primary} />,
        text: `${bankName || "Bank"} ****${ibanLast4}`,
      };
    }
    if (methodType === "apple_pay") {
      return {
        icon: <Wallet size={iconSizes.sm} color={colors.primary} />,
        text: "Apple Pay",
      };
    }
    if (methodType === "google_pay") {
      return {
        icon: <Wallet size={iconSizes.sm} color={colors.primary} />,
        text: "Google Pay",
      };
    }
    if (methodType === "sepa") {
      return {
        icon: <Building2 size={iconSizes.sm} color={colors.primary} />,
        text: "SEPA Lastschrift",
      };
    }
    return {
      icon: <CreditCard size={iconSizes.sm} color={colors.primary} />,
      text: t("payments.card") || "Karte",
    };
  }, [methodType, cardLast4, cardBrand, ibanLast4, bankName, iconSizes.sm, colors.primary, t]);

  const paymentMethod = getPaymentMethodDisplay();

  const handleDone = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Clear the entire payment flow stack and navigate to invoices
    // This ensures swiping back goes to the tab root, not payment screens
    router.dismissAll();
    router.navigate("/(student)/profile/invoices");
  }, []);

  // =============================================
  // EARLY RETURNS - Must be after all hooks
  // =============================================

  // Show loading while checking Stripe status
  if (isChecking) {
    return <LoadingScreen />;
  }

  // If not allowed, the hook will redirect; render null to prevent flicker
  if (!isAllowed) {
    return null;
  }

  return (
    <BlurredHeaderScreen
      title={isProcessing ? t("payments.paymentProcessing") : t("payments.paymentComplete")}
      scrollable={false}
      contentPadding={0}
    >
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Success/Processing Icon with Confetti */}
        <View style={styles.iconSection}>
          {!isProcessing && <Confetti isActive={showConfetti} />}
          <Animated.View
            style={[
              styles.iconCircle,
              isProcessing && styles.iconCircleProcessing,
              { transform: [{ scale: scaleAnim }] },
            ]}
          >
            {isProcessing ? (
              <Clock size={48} color="#FFFFFF" strokeWidth={2.5} />
            ) : (
              <Check size={48} color="#FFFFFF" strokeWidth={3} />
            )}
          </Animated.View>
          <Text style={styles.successTitle}>
            {isProcessing ? t("payments.paymentSubmitted") : t("payments.paymentSuccess")}
          </Text>
          <Text style={styles.successSubtitle}>
            {isProcessing
              ? t("payments.paymentProcessingText")
              : t("payments.paymentSuccessText", { amount: formatAmount(parsedAmount) })}
          </Text>

          {/* Status Badge */}
          <View
            style={[
              styles.statusBadge,
              isProcessing ? styles.statusBadgeProcessing : styles.statusBadgeSuccess,
            ]}
          >
            {isProcessing ? (
              <Clock size={14} color={colors.warning} />
            ) : (
              <Check size={14} color={colors.success} />
            )}
          </View>
        </View>

        {/* Payment Details Card */}
        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t("payments.amountPaid")}</Text>
            <Text style={styles.detailValueLarge}>{formatAmount(parsedAmount)}</Text>
          </View>
          <View style={styles.detailDivider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t("payments.invoicesPaid")}</Text>
            <Text style={styles.detailValue}>
              {parsedInvoiceCount === 1
                ? t("payments.oneInvoice")
                : t("payments.multipleInvoices", { count: parsedInvoiceCount })}
            </Text>
          </View>
          <View style={styles.detailDivider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t("payments.paymentMethod")}</Text>
            <View style={styles.paymentMethodLeft}>
              {paymentMethod.icon}
              <Text style={styles.paymentMethodText}>{paymentMethod.text}</Text>
            </View>
          </View>
          {couponCode && parsedCouponDiscount > 0 && (
            <>
              <View style={styles.detailDivider} />
              <View style={styles.detailRow}>
                <View style={styles.paymentMethodLeft}>
                  <Tag size={iconSizes.xs} color={colors.success} />
                  <Text style={[styles.detailLabel, { color: colors.success }]}>
                    {t("payments.couponDiscount")}
                  </Text>
                </View>
                <Text style={[styles.detailValue, { color: colors.success, fontWeight: "600" }]}>
                  -{formatAmount(parsedCouponDiscount)}
                </Text>
              </View>
            </>
          )}
          {isProcessing && (
            <>
              <View style={styles.detailDivider} />
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t("payments.expectedSettlement")}</Text>
                <Text style={styles.detailValue}>{t("payments.threeFiveBusinessDays")}</Text>
              </View>
            </>
          )}
        </View>

        {/* Processing Info Banner */}
        {isProcessing && (
          <View style={styles.processingNote}>
            <AlertCircle size={20} color={colors.warning} />
            <Text style={styles.processingNoteText}>{t("payments.sepaProcessingInfo")}</Text>
          </View>
        )}
      </ScrollView>

      {/* Done Button */}
      <View style={[styles.doneButtonContainer, { paddingBottom: insets.bottom || 20 }]}>
        <Pressable style={styles.doneButtonInner} onPress={handleDone}>
          <Text style={styles.doneButtonText}>{t("common.done")}</Text>
        </Pressable>
      </View>
    </BlurredHeaderScreen>
  );
}
