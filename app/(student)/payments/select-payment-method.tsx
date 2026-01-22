/**
 * Select Payment Method Screen
 * Step 2 of the payment flow - select how to pay
 *
 * Features:
 * - Saved cards selection
 * - Apple Pay / Google Pay options
 * - SEPA / Bank transfer option
 * - Add new card option (via Payment Sheet)
 * - Expandable selection details
 */

import { useCallback, useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { CreditCard, Check, Wallet, Building2, Plus, Clock, Shield } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import Constants from "expo-constants";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * Check if we're running in Expo Go (no native module support)
 */
const isExpoGo = Constants.appOwnership === "expo";

/**
 * Types for Stripe SDK
 */
type InitPaymentSheetFn = (params: {
  merchantDisplayName: string;
  customerId: string;
  customerEphemeralKeySecret: string;
  paymentIntentClientSecret: string;
  defaultBillingDetails?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: { country?: string };
  };
  allowsDelayedPaymentMethods?: boolean;
  applePay?: { merchantCountryCode: string };
  googlePay?: { merchantCountryCode: string; testEnv?: boolean };
}) => Promise<{ error?: { message: string } }>;

type PresentPaymentSheetFn = () => Promise<{
  error?: { code: string; message: string };
  paymentOption?: { label: string; image: string };
}>;

type StripeConfirmPaymentFn = (
  clientSecret: string,
  params?: {
    paymentMethodType?: string;
    paymentMethodData?: {
      paymentMethodId?: string;
      billingDetails?: {
        email?: string;
        name?: string;
        address?: {
          country?: string;
        };
      };
    };
  },
  options?: {
    setupFutureUsage?: string;
  }
) => Promise<{
  error?: { message: string; code?: string };
  paymentIntent?: { id: string };
}>;

/**
 * Platform Pay types (Apple Pay / Google Pay)
 */
type PlatformPayCartItem = {
  label: string;
  amount: string;
  paymentType?: "Immediate" | "Recurring" | "Deferred" | "AutomaticReload";
};

type ConfirmPlatformPayPaymentFn = (
  clientSecret: string,
  params: {
    applePay?: {
      cartItems: PlatformPayCartItem[];
      merchantCountryCode: string;
      currencyCode: string;
      requiredBillingContactFields?: string[];
    };
    googlePay?: {
      testEnv?: boolean;
      merchantName: string;
      merchantCountryCode: string;
      currencyCode: string;
      billingAddressConfig?: {
        isRequired?: boolean;
        format?: "MIN" | "FULL";
      };
    };
  }
) => Promise<{
  error?: { code: string; message: string };
  paymentIntent?: { id: string };
}>;

type IsPlatformPaySupportedFn = (params?: {
  googlePay?: { testEnv?: boolean };
}) => Promise<boolean>;

type StripeSDKModule = {
  useStripe: () => {
    confirmPayment: StripeConfirmPaymentFn;
    initPaymentSheet: InitPaymentSheetFn;
    presentPaymentSheet: PresentPaymentSheetFn;
  };
  usePlatformPay: () => {
    isPlatformPaySupported: boolean;
    confirmPlatformPayPayment: ConfirmPlatformPayPaymentFn;
  };
  PlatformPay: {
    isSupported: IsPlatformPaySupportedFn;
  };
};

/**
 * Conditional Stripe module loading at module level
 */
let loadedStripeModule: StripeSDKModule | null = null;

if (!isExpoGo) {
  try {
    loadedStripeModule = require("@stripe/stripe-react-native");
  } catch {
    // Stripe SDK not available
  }
}

/** Flag to check if Stripe SDK is available */
const isStripeSDKAvailable = loadedStripeModule !== null;

/**
 * Internal hook wrapper for Stripe SDK
 */
function useStripeInternal(): {
  confirmPayment: StripeConfirmPaymentFn;
  initPaymentSheet: InitPaymentSheetFn;
  presentPaymentSheet: PresentPaymentSheetFn;
} {
  const fallbackConfirmPayment: StripeConfirmPaymentFn = useCallback(
    async () => ({ error: { message: "Stripe SDK not available" }, paymentIntent: undefined }),
    []
  );

  const fallbackInitPaymentSheet: InitPaymentSheetFn = useCallback(
    async () => ({ error: { message: "Stripe SDK not available" } }),
    []
  );

  const fallbackPresentPaymentSheet: PresentPaymentSheetFn = useCallback(
    async () => ({ error: { code: "unavailable", message: "Stripe SDK not available" } }),
    []
  );

  if (!loadedStripeModule) {
    return {
      confirmPayment: fallbackConfirmPayment,
      initPaymentSheet: fallbackInitPaymentSheet,
      presentPaymentSheet: fallbackPresentPaymentSheet,
    };
  }

  return loadedStripeModule.useStripe();
}

/**
 * Internal hook wrapper for Platform Pay (Apple Pay / Google Pay)
 */
function usePlatformPayInternal(): {
  isPlatformPaySupported: boolean;
  confirmPlatformPayPayment: ConfirmPlatformPayPaymentFn;
} {
  const fallbackConfirmPlatformPayPayment: ConfirmPlatformPayPaymentFn = useCallback(
    async () => ({ error: { code: "unavailable", message: "Platform Pay not available" } }),
    []
  );

  if (!loadedStripeModule) {
    return {
      isPlatformPaySupported: false,
      confirmPlatformPayPayment: fallbackConfirmPlatformPayPayment,
    };
  }

  return loadedStripeModule.usePlatformPay();
}

import * as LocalAuthentication from "expo-local-authentication";

import { ScreenHeader, Button, LoadingScreen } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useAuth, useFeedback, useRequireStripeEnabled } from "@/hooks";
import { useStudentPaymentMethods, usePayInvoice } from "@/hooks";
import { useStripeEnabled } from "@/hooks/useStripeConfig";
import { useTranslation } from "@/i18n";
import { formatAmount, getCardBrandLabel, formatCardExpiry } from "@/types/stripe";
import { logger } from "@/utils/logger";
import { stripeApi } from "@/api/stripe.api";
import type { SavedPaymentMethod, SavedSepaBankAccount } from "@/types/stripe";

// ============================================
// TYPES
// ============================================

type PaymentMethodType =
  | "saved_card"
  | "saved_sepa"
  | "apple_pay"
  | "google_pay"
  | "sepa"
  | "klarna"
  | "paypal"
  | "new_card";

interface PaymentMethodOption {
  id: string;
  type: PaymentMethodType;
  title: string;
  subtitle: string;
  icon: "card" | "wallet" | "bank" | "plus";
  savedCard?: SavedPaymentMethod;
  savedSepa?: SavedSepaBankAccount;
}

// ============================================
// STYLES
// ============================================

const useSelectPaymentMethodStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: spacing[10],
  },
  // Header Section
  headerSection: {
    marginBottom: spacing[5],
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: colors.text,
    marginBottom: spacing[1],
  },
  headerSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  // Amount Summary
  amountSummary: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    marginBottom: spacing[5],
    borderWidth: 1,
    borderColor: colors.border,
  },
  amountRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
  },
  amountLabel: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  amountValue: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: colors.text,
  },
  invoiceCount: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing[1],
  },
  // Section
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: colors.textSecondary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginBottom: spacing[3],
    marginTop: spacing[2],
  },
  // Payment Method Card
  methodCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden" as const,
  },
  methodCardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  methodCardContent: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: spacing[4],
  },
  methodIconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surface,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginRight: spacing[3],
  },
  methodIconContainerSelected: {
    backgroundColor: colors.primary + "20",
  },
  methodInfo: {
    flex: 1,
  },
  methodTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 2,
  },
  methodSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  radioOuterSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  defaultBadge: {
    backgroundColor: colors.primary + "20",
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginLeft: spacing[2],
  },
  defaultBadgeText: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: colors.primary,
  },
  // Expanded Details
  expandedDetails: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: spacing[3],
  },
  detailLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: colors.text,
  },
  detailDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing[3],
  },
  totalRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginTop: spacing[1],
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: colors.primary,
  },
  // Action Buttons in Expanded
  actionButtons: {
    flexDirection: "row" as const,
    gap: spacing[3],
    marginTop: spacing[4],
  },
  cancelButton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing[3],
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
  },
  payButton: {
    flex: 2,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing[3],
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  // Security Note
  securityNote: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingVertical: spacing[4],
    gap: spacing[2],
  },
  securityText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  // Empty State
  emptyContainer: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    padding: spacing[6],
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surface,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginBottom: spacing[4],
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    textAlign: "center" as const,
    marginBottom: spacing[2],
  },
  emptyText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center" as const,
    marginBottom: spacing[4],
  },
  // Loading
  loadingContainer: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
}));

// ============================================
// SPRING CONFIG
// ============================================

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
// COMPONENT: PaymentMethodCard
// ============================================

interface PaymentMethodCardProps {
  option: PaymentMethodOption;
  isSelected: boolean;
  isExpanded: boolean;
  onSelect: () => void;
  totalAmount: number;
  invoiceCount: number;
  onCancel: () => void;
  onPay: () => void;
  isProcessing: boolean;
  /** Whether student absorbs transaction fees (based on admin config) */
  showFees: boolean;
  /** Fee rates for calculating actual fees */
  feeRates?: {
    card: { percentage: number; fixed: number };
    sepa: { percentage: number; fixed: number };
  };
}

function PaymentMethodCard({
  option,
  isSelected,
  isExpanded,
  onSelect,
  totalAmount,
  invoiceCount,
  onCancel,
  onPay,
  isProcessing,
  showFees,
  feeRates,
}: PaymentMethodCardProps) {
  const styles = useSelectPaymentMethodStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();

  const IconComponent = useMemo(() => {
    switch (option.icon) {
      case "card":
        return CreditCard;
      case "wallet":
        return Wallet;
      case "bank":
        return Building2;
      case "plus":
        return Plus;
      default:
        return CreditCard;
    }
  }, [option.icon]);

  // Calculate actual fee when student absorbs fees
  const calculatedFee = useMemo(() => {
    if (!showFees || totalAmount <= 0) return null;

    const amountInCents = Math.round(totalAmount * 100);
    // saved_sepa uses SEPA rates, sepa (new SEPA) also uses SEPA rates
    const methodType = option.type === "sepa" || option.type === "saved_sepa" ? "sepa" : "card";
    const rates = feeRates?.[methodType] || {
      percentage: methodType === "card" ? 1.5 : 0,
      fixed: methodType === "card" ? 25 : 35,
    };

    const percentageFee = Math.round((amountInCents * rates.percentage) / 100);
    const feeInCents = percentageFee + rates.fixed;
    return feeInCents / 100; // Convert to EUR
  }, [showFees, totalAmount, option.type, feeRates]);

  const getTransactionFeeText = (): string | null => {
    // Don't show fees if student doesn't absorb them
    if (!showFees) return null;

    // Show calculated fee if available
    if (calculatedFee !== null) {
      return new Intl.NumberFormat("de-DE", {
        style: "currency",
        currency: "EUR",
      }).format(calculatedFee);
    }

    // Fallback to rate display
    switch (option.type) {
      case "sepa":
      case "saved_sepa":
        return "0,35 €";
      case "klarna":
        return "~1,4%"; // Klarna has slightly lower rates
      case "paypal":
        return "~3,4%"; // PayPal has higher rates
      case "apple_pay":
      case "google_pay":
      case "saved_card":
      case "new_card":
      default:
        return "~1,5%";
    }
  };

  const getArrivalText = () => {
    switch (option.type) {
      case "sepa":
      case "saved_sepa":
        return t("payments.arrival3to5days") || "3-5 Werktage";
      case "klarna":
      case "paypal":
      case "apple_pay":
      case "google_pay":
      case "saved_card":
      case "new_card":
        return t("payments.arrivalInstant") || "Sofort";
      default:
        return t("payments.arrivalInstant") || "Sofort";
    }
  };

  return (
    <Pressable
      style={[styles.methodCard, isSelected && styles.methodCardSelected]}
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
    >
      <View style={styles.methodCardContent}>
        <View
          style={[styles.methodIconContainer, isSelected && styles.methodIconContainerSelected]}
        >
          <IconComponent
            size={iconSizes.base}
            color={isSelected ? colors.primary : colors.textSecondary}
          />
        </View>

        <View style={styles.methodInfo}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={styles.methodTitle}>{option.title}</Text>
            {(option.savedCard?.isDefault || option.savedSepa?.isDefault) && (
              <View style={styles.defaultBadge}>
                <Text style={styles.defaultBadgeText}>{t("payments.default")}</Text>
              </View>
            )}
          </View>
          <Text style={styles.methodSubtitle}>{option.subtitle}</Text>
        </View>

        <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
          {isSelected && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
        </View>
      </View>

      {isExpanded && (
        <Animated.View style={styles.expandedDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>
              {showFees ? t("payments.invoiceAmount") || "Rechnungsbetrag" : t("payments.amount")}
            </Text>
            <Text style={styles.detailValue}>{formatAmount(totalAmount)}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t("payments.invoicesPaid")}</Text>
            <Text style={styles.detailValue}>
              {invoiceCount} {invoiceCount === 1 ? t("payments.invoice") : t("payments.invoices")}
            </Text>
          </View>

          {showFees && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                {t("payments.transactionFee") || "Transaktionsgebühr"}
              </Text>
              <Text style={styles.detailValue}>{getTransactionFeeText()}</Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>
              {t("payments.estimatedArrival") || "Voraussichtliche Ankunft"}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Clock size={14} color={colors.textSecondary} />
              <Text style={styles.detailValue}>{getArrivalText()}</Text>
            </View>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{t("payments.total")}</Text>
            <Text style={styles.totalValue}>
              {formatAmount(calculatedFee !== null ? totalAmount + calculatedFee : totalAmount)}
            </Text>
          </View>

          <View style={styles.actionButtons}>
            <Pressable style={styles.cancelButton} onPress={onCancel}>
              <Text style={styles.cancelButtonText}>{t("common.cancel")}</Text>
            </Pressable>
            <Pressable
              style={[styles.payButton, isProcessing && styles.payButtonDisabled]}
              onPress={onPay}
              disabled={isProcessing}
            >
              <Text style={styles.payButtonText}>
                {isProcessing ? t("payments.processing") : t("payments.payNow")}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      )}
    </Pressable>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function SelectPaymentMethodScreen() {
  const styles = useSelectPaymentMethodStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();
  const {
    studentAbsorbsFees,
    feeRates,
    applePayEnabled,
    googlePayEnabled,
    cardEnabled,
    sepaEnabled,
    klarnaEnabled,
    paypalEnabled,
  } = useStripeEnabled();

  // Protect screen - redirect if Stripe is disabled
  const { isAllowed, isChecking } = useRequireStripeEnabled();

  // Get params from navigation
  const { invoiceIds: invoiceIdsParam, totalAmount: totalAmountParam } = useLocalSearchParams<{
    invoiceIds: string;
    totalAmount: string;
  }>();

  const studentId = user?.entityId || null;

  // Parse params
  const invoiceIds = useMemo(() => {
    if (invoiceIdsParam) {
      return invoiceIdsParam.split(",").filter(Boolean);
    }
    return [];
  }, [invoiceIdsParam]);

  const totalAmount = useMemo(() => {
    if (totalAmountParam) {
      return parseFloat(totalAmountParam);
    }
    return 0;
  }, [totalAmountParam]);

  // Feedback hook
  const { showError, FeedbackModalComponent } = useFeedback();

  // Stripe SDK hooks
  const { confirmPayment, initPaymentSheet, presentPaymentSheet } = useStripeInternal();
  const { isPlatformPaySupported, confirmPlatformPayPayment } = usePlatformPayInternal();
  const stripeAvailable = isStripeSDKAvailable;

  // Local state
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch saved payment methods (cards + SEPA bank accounts)
  const { paymentMethods, sepaBankAccounts } = useStudentPaymentMethods({
    studentId,
  });

  // Pay invoice mutation
  const { payInvoice, isPaying } = usePayInvoice({
    studentId,
    onError: (error) => {
      showError({
        title: t("payments.paymentFailed"),
        message: error.message || t("payments.paymentFailedText"),
      });
    },
  });

  // Helper to calculate fee for subtitle
  const calculateFeeForSubtitle = useCallback(
    (methodType: "card" | "sepa"): string => {
      if (!studentAbsorbsFees || totalAmount <= 0) return "";

      const amountInCents = Math.round(totalAmount * 100);
      const rates = feeRates?.[methodType] || {
        percentage: methodType === "card" ? 1.5 : 0,
        fixed: methodType === "card" ? 25 : 35,
      };

      const percentageFee = Math.round((amountInCents * rates.percentage) / 100);
      const feeInCents = percentageFee + rates.fixed;
      const feeEur = feeInCents / 100;

      return (
        new Intl.NumberFormat("de-DE", {
          style: "currency",
          currency: "EUR",
        }).format(feeEur) + ` ${t("payments.fee") || "Gebühr"}`
      );
    },
    [studentAbsorbsFees, totalAmount, feeRates, t]
  );

  // Build payment method options (filtered by admin-enabled payment methods)
  const paymentOptions: PaymentMethodOption[] = useMemo(() => {
    const options: PaymentMethodOption[] = [];
    const instantArrival = t("payments.arrivalInstant") || "Sofort";
    const sepaArrival = t("payments.arrival3to5days") || "3-5 Werktage";

    const cardFee = studentAbsorbsFees ? calculateFeeForSubtitle("card") : "";
    const sepaFee = studentAbsorbsFees ? calculateFeeForSubtitle("sepa") : "";

    // Add saved cards (only if card payments are enabled by admin)
    if (cardEnabled) {
      paymentMethods.forEach((card) => {
        options.push({
          id: card.id,
          type: "saved_card",
          title: `${getCardBrandLabel(card.cardBrand)} ****${card.cardLast4}`,
          subtitle: `${formatCardExpiry(card.cardExpMonth, card.cardExpYear)} • ${instantArrival}`,
          icon: "card",
          savedCard: card,
        });
      });
    }

    // Add saved SEPA bank accounts (only if SEPA is enabled by admin)
    if (sepaEnabled) {
      sepaBankAccounts.forEach((sepa) => {
        const bankLabel = sepa.bankName || "Bank";
        options.push({
          id: sepa.id,
          type: "saved_sepa",
          title: `${bankLabel} ****${sepa.ibanLast4}`,
          subtitle: sepaFee ? `${sepaFee} • ${sepaArrival}` : sepaArrival,
          icon: "bank",
          savedSepa: sepa,
        });
      });
    }

    // Apple Pay option (iOS only, when supported and enabled by admin)
    if (Platform.OS === "ios" && isPlatformPaySupported && applePayEnabled) {
      options.push({
        id: "apple_pay",
        type: "apple_pay",
        title: "Apple Pay",
        subtitle: cardFee ? `${cardFee} • ${instantArrival}` : instantArrival,
        icon: "wallet",
      });
    }

    // Google Pay option (Android only, when supported and enabled by admin)
    if (Platform.OS === "android" && isPlatformPaySupported && googlePayEnabled) {
      options.push({
        id: "google_pay",
        type: "google_pay",
        title: "Google Pay",
        subtitle: cardFee ? `${cardFee} • ${instantArrival}` : instantArrival,
        icon: "wallet",
      });
    }

    // SEPA Direct Debit (new bank account) - only if SEPA is enabled by admin
    if (sepaEnabled) {
      options.push({
        id: "sepa",
        type: "sepa",
        title: t("payments.newSepaAccount") || "Neues Bankkonto",
        subtitle: sepaFee ? `${sepaFee} • ${sepaArrival}` : sepaArrival,
        icon: "bank",
      });
    }

    // Klarna/Online Banking - redirect-based instant bank transfer (only if enabled by admin)
    if (klarnaEnabled) {
      // Klarna uses card-like fees (~1.4% + €0.25) but with instant confirmation
      const klarnaFee = studentAbsorbsFees ? calculateFeeForSubtitle("card") : "";
      options.push({
        id: "klarna",
        type: "klarna",
        title: t("payments.klarna") || "Klarna / Online-Banking",
        subtitle: klarnaFee ? `${klarnaFee} • ${instantArrival}` : instantArrival,
        icon: "bank",
      });
    }

    // PayPal - redirect-based payment (only if enabled by admin)
    if (paypalEnabled) {
      // PayPal uses ~3.4% + €0.35 fees with instant confirmation
      const paypalFee = studentAbsorbsFees ? calculateFeeForSubtitle("card") : "";
      options.push({
        id: "paypal",
        type: "paypal",
        title: t("payments.paypal") || "PayPal",
        subtitle: paypalFee ? `${paypalFee} • ${instantArrival}` : instantArrival,
        icon: "wallet",
      });
    }

    // Add new card option - only if card payments are enabled by admin
    if (cardEnabled) {
      options.push({
        id: "new_card",
        type: "new_card",
        title: t("payments.addNewCard"),
        subtitle: cardFee ? `${cardFee} • ${instantArrival}` : instantArrival,
        icon: "plus",
      });
    }

    return options;
  }, [
    paymentMethods,
    sepaBankAccounts,
    t,
    studentAbsorbsFees,
    calculateFeeForSubtitle,
    isPlatformPaySupported,
    applePayEnabled,
    googlePayEnabled,
    cardEnabled,
    sepaEnabled,
    klarnaEnabled,
    paypalEnabled,
  ]);

  // Auto-select default payment method
  useEffect(() => {
    if (!selectedMethodId && paymentOptions.length > 0) {
      // Check for default card first, then default SEPA
      const defaultCard = paymentOptions.find((opt) => opt.savedCard?.isDefault);
      const defaultSepa = paymentOptions.find((opt) => opt.savedSepa?.isDefault);
      const defaultMethod = defaultCard || defaultSepa;
      setSelectedMethodId(defaultMethod?.id ?? paymentOptions[0]?.id ?? null);
    }
  }, [paymentOptions, selectedMethodId]);

  // Get selected option
  const selectedOption = useMemo(
    () => paymentOptions.find((opt) => opt.id === selectedMethodId),
    [paymentOptions, selectedMethodId]
  );

  // Handle method selection
  const handleSelectMethod = useCallback((methodId: string) => {
    LayoutAnimation.configureNext(springConfig);
    Haptics.selectionAsync();
    setSelectedMethodId(methodId);
  }, []);

  // Handle cancel
  const handleCancel = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, []);

  // Pay with saved card
  const handlePayWithSavedCard = useCallback(async () => {
    if (!selectedOption?.savedCard || invoiceIds.length === 0 || totalAmount <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);

    try {
      // Step 1: Create PaymentIntent on backend
      logger.info("Creating payment intent for invoices", {
        context: { invoiceIds, totalAmount },
      });

      const paymentResult = await payInvoice({
        invoiceIds,
        paymentMethodId: selectedOption.savedCard.id,
        amount: totalAmount,
        paymentMethodType: "card", // Saved cards are always card type
      });

      // Step 2: If backend returns a client secret, confirm with Stripe SDK (3D Secure)
      if (paymentResult.clientSecret) {
        const stripePaymentMethodId = selectedOption.savedCard.stripePaymentMethodId;
        if (!stripePaymentMethodId) {
          logger.warn("Payment method missing Stripe ID", {
            context: { methodId: selectedOption.savedCard.id },
          });
          showError({
            title: t("payments.paymentFailed"),
            message: t("payments.paymentFailedText"),
          });
          return;
        }

        logger.info("Confirming payment with Stripe SDK", { context: { stripePaymentMethodId } });
        const { error, paymentIntent } = await confirmPayment(paymentResult.clientSecret, {
          paymentMethodType: "Card",
          paymentMethodData: {
            paymentMethodId: stripePaymentMethodId,
          },
        });

        if (error) {
          let errorMessage = t("payments.paymentFailedText");
          if (typeof error === "string") {
            errorMessage = error;
          } else if (typeof error === "object" && error !== null) {
            const err = error as Record<string, unknown>;
            if (typeof err.message === "string" && err.message) {
              errorMessage = err.message;
            } else if (typeof err.localizedMessage === "string" && err.localizedMessage) {
              errorMessage = err.localizedMessage;
            }
          }

          logger.warn("Payment confirmation failed", { context: { error: errorMessage } });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          showError({
            title: t("payments.paymentFailed"),
            message: errorMessage,
          });
          return;
        }

        if (paymentIntent) {
          logger.info("Payment confirmed", { context: { paymentIntentId: paymentIntent.id } });
        }
      }

      // Payment succeeded - navigate to success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({
        pathname: "/(student)/payments/payment-success",
        params: {
          amount: totalAmount.toString(),
          invoiceCount: invoiceIds.length.toString(),
          methodType: "saved_card",
          cardLast4: selectedOption.savedCard.cardLast4,
          cardBrand: selectedOption.savedCard.cardBrand,
        },
      });
    } catch (error) {
      let message = t("payments.paymentFailedText");
      if (error instanceof Error) {
        message = error.message;
      } else if (typeof error === "object" && error !== null) {
        const apiError = error as { response?: { data?: { message?: string } }; message?: string };
        message = apiError.response?.data?.message || apiError.message || message;
      }
      logger.warn("Payment failed", { context: { error: message } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("payments.paymentFailed"),
        message,
      });
    } finally {
      setIsProcessing(false);
    }
  }, [selectedOption, invoiceIds, totalAmount, payInvoice, confirmPayment, t, showError]);

  // Pay with native Apple Pay or Google Pay (bypasses Payment Sheet)
  const handlePayWithPlatformPay = useCallback(async () => {
    if (!studentId || invoiceIds.length === 0 || totalAmount <= 0 || !selectedOption) return;

    const isApplePay = selectedOption.type === "apple_pay";
    const isGooglePay = selectedOption.type === "google_pay";

    if (!isApplePay && !isGooglePay) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);

    try {
      // Step 1: Create PaymentIntent on backend to get client secret
      logger.info(`Creating PaymentIntent for ${isApplePay ? "Apple Pay" : "Google Pay"}`, {
        context: { invoiceIds, totalAmount },
      });

      const sheetParams = await stripeApi.createPaymentSheet(studentId, {
        amount: totalAmount,
        invoiceIds,
        description:
          invoiceIds.length > 1
            ? t("payments.paymentForInvoices", { count: invoiceIds.length })
            : t("payments.paymentForInvoice"),
        paymentMethodType: "card", // Apple Pay & Google Pay are card types
      });

      // Step 2: Calculate totals for cart display
      const invoiceAmountStr = totalAmount.toFixed(2);
      let feeStr = "0.00";
      let totalStr = invoiceAmountStr;

      // If student absorbs fees, show fee breakdown
      if (studentAbsorbsFees && feeRates) {
        const amountInCents = Math.round(totalAmount * 100);
        const rates = feeRates.card;
        const percentageFee = Math.round((amountInCents * rates.percentage) / 100);
        const feeInCents = percentageFee + rates.fixed;
        const feeEur = feeInCents / 100;
        const totalEur = totalAmount + feeEur;

        feeStr = feeEur.toFixed(2);
        totalStr = totalEur.toFixed(2);
      }

      // Step 3: Confirm payment with native Apple Pay or Google Pay
      logger.info(`Confirming ${isApplePay ? "Apple Pay" : "Google Pay"} payment`);

      const confirmParams: Parameters<ConfirmPlatformPayPaymentFn>[1] = {};

      if (isApplePay) {
        // Apple Pay configuration
        const cartItems: PlatformPayCartItem[] = [
          {
            label: t("payments.invoiceAmount") || "Rechnungsbetrag",
            amount: invoiceAmountStr,
            paymentType: "Immediate",
          },
        ];

        // Add fee line item if student absorbs fees
        if (studentAbsorbsFees && feeStr !== "0.00") {
          cartItems.push({
            label: t("payments.transactionFee") || "Transaktionsgebühr",
            amount: feeStr,
            paymentType: "Immediate",
          });
        }

        // Total line (Apple Pay requires a final line with merchant name)
        cartItems.push({
          label: "BABM Fahrschule",
          amount: totalStr,
          paymentType: "Immediate",
        });

        confirmParams.applePay = {
          cartItems,
          merchantCountryCode: "DE",
          currencyCode: "EUR",
        };
      } else {
        // Google Pay configuration
        confirmParams.googlePay = {
          testEnv: __DEV__,
          merchantName: "BABM Fahrschule",
          merchantCountryCode: "DE",
          currencyCode: "EUR",
          billingAddressConfig: {
            isRequired: false,
          },
        };
      }

      const { error, paymentIntent } = await confirmPlatformPayPayment(
        sheetParams.paymentIntent,
        confirmParams
      );

      if (error) {
        // User cancelled
        if (error.code === "Canceled" || error.code === "canceled") {
          logger.info(`User cancelled ${isApplePay ? "Apple Pay" : "Google Pay"}`);
          return;
        }

        logger.warn(`${isApplePay ? "Apple Pay" : "Google Pay"} payment failed`, {
          context: { error: error.message },
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showError({
          title: t("payments.paymentFailed"),
          message: error.message || t("payments.paymentFailedText"),
        });
        return;
      }

      // Step 4: Payment succeeded!
      logger.info(`${isApplePay ? "Apple Pay" : "Google Pay"} payment succeeded`, {
        context: { paymentIntentId: paymentIntent?.id },
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({
        pathname: "/(student)/payments/payment-success",
        params: {
          amount: totalAmount.toString(),
          invoiceCount: invoiceIds.length.toString(),
          methodType: selectedOption.type,
        },
      });
    } catch (error) {
      let message = t("payments.paymentFailedText");
      if (error instanceof Error) {
        message = error.message;
      } else if (typeof error === "object" && error !== null) {
        const apiError = error as { response?: { data?: { message?: string } }; message?: string };
        message = apiError.response?.data?.message || apiError.message || message;
      }
      logger.warn(`${isApplePay ? "Apple Pay" : "Google Pay"} flow failed`, {
        context: { error: message },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("payments.paymentFailed"),
        message,
      });
    } finally {
      setIsProcessing(false);
    }
  }, [
    studentId,
    invoiceIds,
    totalAmount,
    selectedOption,
    studentAbsorbsFees,
    feeRates,
    confirmPlatformPayPayment,
    t,
    showError,
  ]);

  // Pay with Payment Sheet (SEPA, new card)
  const handlePayWithPaymentSheet = useCallback(async () => {
    if (!studentId || invoiceIds.length === 0 || totalAmount <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);

    try {
      // Step 1: Get Payment Sheet params from backend
      logger.info("Creating Payment Sheet params", {
        context: { invoiceIds, totalAmount },
      });

      // Determine payment method type for fee calculation
      const paymentMethodType = selectedOption?.type === "sepa" ? "sepa" : "card";

      const sheetParams = await stripeApi.createPaymentSheet(studentId, {
        amount: totalAmount,
        invoiceIds,
        description:
          invoiceIds.length > 1
            ? t("payments.paymentForInvoices", { count: invoiceIds.length })
            : t("payments.paymentForInvoice"),
        paymentMethodType, // Pass type for fee calculation
      });

      // Step 2: Initialize Payment Sheet
      logger.info("Initializing Payment Sheet");
      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: "BABM Fahrschule",
        customerId: sheetParams.customer,
        customerEphemeralKeySecret: sheetParams.ephemeralKey,
        paymentIntentClientSecret: sheetParams.paymentIntent,
        defaultBillingDetails: {
          address: { country: "DE" },
        },
        allowsDelayedPaymentMethods: true,
        applePay: { merchantCountryCode: "DE" },
        googlePay: { merchantCountryCode: "DE", testEnv: __DEV__ },
      });

      if (initError) {
        logger.warn("Payment Sheet initialization failed", {
          context: { error: initError.message },
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showError({
          title: t("payments.paymentFailed"),
          message: initError.message || t("payments.paymentSheetInitFailed"),
        });
        return;
      }

      // Step 3: Present Payment Sheet to user
      logger.info("Presenting Payment Sheet");
      const { error: presentError } = await presentPaymentSheet();

      if (presentError) {
        if (presentError.code === "Canceled") {
          logger.info("User cancelled Payment Sheet");
          return;
        }

        logger.warn("Payment Sheet presentation failed", {
          context: { error: presentError.message },
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showError({
          title: t("payments.paymentFailed"),
          message: presentError.message || t("payments.paymentFailedText"),
        });
        return;
      }

      // Step 4: Payment succeeded!
      logger.info("Payment Sheet payment succeeded", {
        context: { paymentIntentId: sheetParams.paymentIntentId },
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({
        pathname: "/(student)/payments/payment-success",
        params: {
          amount: totalAmount.toString(),
          invoiceCount: invoiceIds.length.toString(),
          methodType: selectedOption?.type || "new_card",
        },
      });
    } catch (error) {
      let message = t("payments.paymentFailedText");
      if (error instanceof Error) {
        message = error.message;
      } else if (typeof error === "object" && error !== null) {
        const apiError = error as { response?: { data?: { message?: string } }; message?: string };
        message = apiError.response?.data?.message || apiError.message || message;
      }
      logger.warn("Payment Sheet flow failed", { context: { error: message } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("payments.paymentFailed"),
        message,
      });
    } finally {
      setIsProcessing(false);
    }
  }, [
    studentId,
    invoiceIds,
    totalAmount,
    t,
    initPaymentSheet,
    presentPaymentSheet,
    showError,
    selectedOption,
  ]);

  // Handle new SEPA payment - navigate to custom SEPA screen
  const handlePayWithSepa = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/(student)/payments/sepa-payment",
      params: {
        invoiceIds: invoiceIds.join(","),
        totalAmount: totalAmount.toString(),
      },
    });
  }, [invoiceIds, totalAmount]);

  // Handle saved SEPA payment - pay with saved bank account
  const handlePayWithSavedSepa = useCallback(async () => {
    if (!selectedOption?.savedSepa || invoiceIds.length === 0 || totalAmount <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);

    try {
      // Pay invoice with saved SEPA bank account
      logger.info("Paying invoices with saved SEPA bank account", {
        context: { invoiceIds, totalAmount, bankAccountId: selectedOption.savedSepa.id },
      });

      const paymentResult = await payInvoice({
        invoiceIds,
        paymentMethodId: selectedOption.savedSepa.id,
        amount: totalAmount,
        paymentMethodType: "sepa", // Use SEPA for saved bank accounts
      });

      // If backend returns a client secret, we need to confirm with Stripe SDK
      if (paymentResult.clientSecret) {
        const stripePaymentMethodId = selectedOption.savedSepa.stripePaymentMethodId;
        if (!stripePaymentMethodId) {
          logger.warn("SEPA bank account missing Stripe ID", {
            context: { bankAccountId: selectedOption.savedSepa.id },
          });
          showError({
            title: t("payments.paymentFailed"),
            message: t("payments.paymentFailedText"),
          });
          return;
        }

        logger.info("Confirming SEPA payment with Stripe SDK", {
          context: { stripePaymentMethodId },
        });
        const { error, paymentIntent } = await confirmPayment(paymentResult.clientSecret, {
          paymentMethodType: "SepaDebit",
          paymentMethodData: {
            paymentMethodId: stripePaymentMethodId,
          },
        });

        if (error) {
          let errorMessage = t("payments.paymentFailedText");
          if (typeof error === "string") {
            errorMessage = error;
          } else if (typeof error === "object" && error !== null) {
            const err = error as Record<string, unknown>;
            if (typeof err.message === "string" && err.message) {
              errorMessage = err.message;
            } else if (typeof err.localizedMessage === "string" && err.localizedMessage) {
              errorMessage = err.localizedMessage;
            }
          }

          logger.warn("SEPA payment confirmation failed", { context: { error: errorMessage } });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          showError({
            title: t("payments.paymentFailed"),
            message: errorMessage,
          });
          return;
        }

        if (paymentIntent) {
          logger.info("SEPA payment confirmed", { context: { paymentIntentId: paymentIntent.id } });
        }
      }

      // Payment succeeded - navigate to success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({
        pathname: "/(student)/payments/payment-success",
        params: {
          amount: totalAmount.toString(),
          invoiceCount: invoiceIds.length.toString(),
          methodType: "saved_sepa",
          ibanLast4: selectedOption.savedSepa.ibanLast4,
          bankName: selectedOption.savedSepa.bankName || "Bank",
        },
      });
    } catch (error) {
      let message = t("payments.paymentFailedText");
      if (error instanceof Error) {
        message = error.message;
      } else if (typeof error === "object" && error !== null) {
        const apiError = error as { response?: { data?: { message?: string } }; message?: string };
        message = apiError.response?.data?.message || apiError.message || message;
      }
      logger.warn("SEPA payment failed", { context: { error: message } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("payments.paymentFailed"),
        message,
      });
    } finally {
      setIsProcessing(false);
    }
  }, [selectedOption, invoiceIds, totalAmount, payInvoice, confirmPayment, t, showError]);

  // Handle Klarna payment - uses confirmPayment with redirect handling
  // Klarna is a redirect-based payment method that opens the user's banking app
  const handlePayWithKlarna = useCallback(async () => {
    if (!studentId || invoiceIds.length === 0 || totalAmount <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);

    try {
      // Step 1: Create PaymentIntent on backend for Klarna
      logger.info("Creating PaymentIntent for Klarna", {
        context: { invoiceIds, totalAmount },
      });

      const sheetParams = await stripeApi.createPaymentSheet(studentId, {
        amount: totalAmount,
        invoiceIds,
        description:
          invoiceIds.length > 1
            ? t("payments.paymentForInvoices", { count: invoiceIds.length })
            : t("payments.paymentForInvoice"),
        paymentMethodType: "klarna", // Klarna - skip setup_future_usage on backend
      });

      // Step 2: Confirm payment with Klarna payment method
      // The SDK will handle the redirect to Klarna's authentication page automatically
      logger.info("Confirming Klarna payment with Stripe SDK");
      const { error, paymentIntent } = await confirmPayment(sheetParams.paymentIntent, {
        paymentMethodType: "Klarna",
        paymentMethodData: {
          billingDetails: {
            email: user?.email || undefined,
            address: {
              country: "DE",
            },
          },
        },
      });

      if (error) {
        // Check if user cancelled the Klarna flow
        if (error.code === "Canceled" || error.message?.includes("cancel")) {
          logger.info("User cancelled Klarna payment");
          return;
        }

        let errorMessage = t("payments.paymentFailedText");
        if (typeof error === "string") {
          errorMessage = error;
        } else if (typeof error === "object" && error !== null) {
          const err = error as Record<string, unknown>;
          if (typeof err.message === "string" && err.message) {
            errorMessage = err.message;
          } else if (typeof err.localizedMessage === "string" && err.localizedMessage) {
            errorMessage = err.localizedMessage;
          }
        }

        logger.warn("Klarna payment confirmation failed", { context: { error: errorMessage } });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showError({
          title: t("payments.paymentFailed"),
          message: errorMessage,
        });
        return;
      }

      // Step 3: Payment succeeded!
      if (paymentIntent) {
        logger.info("Klarna payment succeeded", {
          context: { paymentIntentId: paymentIntent.id },
        });
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({
        pathname: "/(student)/payments/payment-success",
        params: {
          amount: totalAmount.toString(),
          invoiceCount: invoiceIds.length.toString(),
          methodType: "klarna",
        },
      });
    } catch (error) {
      let message = t("payments.paymentFailedText");
      if (error instanceof Error) {
        message = error.message;
      } else if (typeof error === "object" && error !== null) {
        const apiError = error as { response?: { data?: { message?: string } }; message?: string };
        message = apiError.response?.data?.message || apiError.message || message;
      }
      logger.warn("Klarna payment flow failed", { context: { error: message } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("payments.paymentFailed"),
        message,
      });
    } finally {
      setIsProcessing(false);
    }
  }, [studentId, invoiceIds, totalAmount, t, user?.email, confirmPayment, showError]);

  // Handle PayPal payment - uses confirmPayment with redirect handling
  // PayPal is a redirect-based payment method that opens the PayPal app or website
  const handlePayWithPaypal = useCallback(async () => {
    if (!studentId || invoiceIds.length === 0 || totalAmount <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);

    try {
      // Step 1: Create PaymentIntent on backend for PayPal
      logger.info("Creating PaymentIntent for PayPal", {
        context: { invoiceIds, totalAmount },
      });

      const sheetParams = await stripeApi.createPaymentSheet(studentId, {
        amount: totalAmount,
        invoiceIds,
        description:
          invoiceIds.length > 1
            ? t("payments.paymentForInvoices", { count: invoiceIds.length })
            : t("payments.paymentForInvoice"),
        paymentMethodType: "paypal", // PayPal - skip setup_future_usage on backend
      });

      // Step 2: Confirm payment with PayPal payment method
      // The SDK will handle the redirect to PayPal's authentication page automatically
      logger.info("Confirming PayPal payment with Stripe SDK");
      const { error, paymentIntent } = await confirmPayment(sheetParams.paymentIntent, {
        paymentMethodType: "PayPal",
        paymentMethodData: {
          billingDetails: {
            email: user?.email || undefined,
            address: {
              country: "DE",
            },
          },
        },
      });

      if (error) {
        // Check if user cancelled the PayPal flow
        if (error.code === "Canceled" || error.message?.includes("cancel")) {
          logger.info("User cancelled PayPal payment");
          return;
        }

        let errorMessage = t("payments.paymentFailedText");
        if (typeof error === "string") {
          errorMessage = error;
        } else if (typeof error === "object" && error !== null) {
          const err = error as Record<string, unknown>;
          if (typeof err.message === "string" && err.message) {
            errorMessage = err.message;
          } else if (typeof err.localizedMessage === "string" && err.localizedMessage) {
            errorMessage = err.localizedMessage;
          }
        }

        logger.warn("PayPal payment confirmation failed", { context: { error: errorMessage } });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showError({
          title: t("payments.paymentFailed"),
          message: errorMessage,
        });
        return;
      }

      // Step 3: Payment succeeded!
      if (paymentIntent) {
        logger.info("PayPal payment succeeded", {
          context: { paymentIntentId: paymentIntent.id },
        });
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({
        pathname: "/(student)/payments/payment-success",
        params: {
          amount: totalAmount.toString(),
          invoiceCount: invoiceIds.length.toString(),
          methodType: "paypal",
        },
      });
    } catch (error) {
      let message = t("payments.paymentFailedText");
      if (error instanceof Error) {
        message = error.message;
      } else if (typeof error === "object" && error !== null) {
        const apiError = error as { response?: { data?: { message?: string } }; message?: string };
        message = apiError.response?.data?.message || apiError.message || message;
      }
      logger.warn("PayPal payment flow failed", { context: { error: message } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("payments.paymentFailed"),
        message,
      });
    } finally {
      setIsProcessing(false);
    }
  }, [studentId, invoiceIds, totalAmount, t, user?.email, confirmPayment, showError]);

  // Handle pay button - requires biometric/passcode authentication for security
  const handlePay = useCallback(async () => {
    if (!selectedOption) return;

    // Security: Require biometric or device passcode authentication before payment
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (hasHardware) {
        const authResult = await LocalAuthentication.authenticateAsync({
          promptMessage: t("payments.authenticateToPayment"),
          fallbackLabel: t("security.biometric.usePasscode"),
          cancelLabel: t("common.cancel"),
          disableDeviceFallback: false, // Allow passcode fallback
        });

        if (!authResult.success) {
          // User cancelled or authentication failed
          if (authResult.error !== "user_cancel") {
            logger.warn("Payment authentication failed", { context: { error: authResult.error } });
            showError({
              title: t("payments.authenticationFailed"),
              message: t("payments.authenticationFailedMessage"),
            });
          }
          return;
        }

        logger.info("Payment authenticated successfully");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (!isEnrolled) {
        // No biometric hardware or not enrolled - proceed without auth
        // This handles devices without biometric capabilities
        logger.info("No biometric hardware available, proceeding without authentication");
      }
    } catch (error) {
      logger.error("Payment authentication error", error);
      showError({
        title: t("payments.authenticationFailed"),
        message: t("payments.authenticationFailedMessage"),
      });
      return;
    }

    // Proceed with payment after successful authentication
    if (selectedOption.type === "saved_card") {
      handlePayWithSavedCard();
    } else if (selectedOption.type === "saved_sepa") {
      // Saved SEPA bank account - pay with off_session
      handlePayWithSavedSepa();
    } else if (selectedOption.type === "apple_pay" || selectedOption.type === "google_pay") {
      // Apple Pay / Google Pay - use native platform pay (no Payment Sheet)
      handlePayWithPlatformPay();
    } else if (selectedOption.type === "sepa") {
      // New SEPA - use custom SEPA screen (no Payment Sheet)
      handlePayWithSepa();
    } else if (selectedOption.type === "klarna") {
      // Klarna - redirect-based instant bank transfer
      handlePayWithKlarna();
    } else if (selectedOption.type === "paypal") {
      // PayPal - redirect-based payment via Stripe
      handlePayWithPaypal();
    } else {
      // New card - use Payment Sheet
      handlePayWithPaymentSheet();
    }
  }, [
    selectedOption,
    handlePayWithSavedCard,
    handlePayWithSavedSepa,
    handlePayWithPlatformPay,
    handlePayWithSepa,
    handlePayWithKlarna,
    handlePayWithPaypal,
    handlePayWithPaymentSheet,
    t,
    showError,
  ]);

  const processingPayment = isPaying || isProcessing;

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

  // Stripe SDK not available (Expo Go)
  if (!stripeAvailable) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t("payments.selectPaymentMethod")} showBackButton />
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <CreditCard size={32} color={colors.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>{t("payments.stripeNotAvailable")}</Text>
          <Text style={styles.emptyText}>{t("payments.stripeNotAvailableText")}</Text>
        </View>
      </View>
    );
  }

  // No invoices to pay
  if (invoiceIds.length === 0 || totalAmount <= 0) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t("payments.selectPaymentMethod")} showBackButton />
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <CreditCard size={32} color={colors.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>{t("payments.invoiceNotFound")}</Text>
          <Text style={styles.emptyText}>{t("payments.invoiceNotFoundText")}</Text>
          <Button title={t("common.back")} onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title={t("payments.selectPaymentMethod")} showBackButton />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={styles.headerSection}>
          <Text style={styles.headerTitle}>{t("payments.selectPaymentMethod")}</Text>
          <Text style={styles.headerSubtitle}>
            {t("payments.selectPaymentMethodSubtitle") || "Wählen Sie, wie Sie bezahlen möchten"}
          </Text>
        </View>

        {/* Amount Summary */}
        <View style={styles.amountSummary}>
          <View style={styles.amountRow}>
            <Text style={styles.amountLabel}>{t("payments.totalAmount")}</Text>
            <Text style={styles.amountValue}>{formatAmount(totalAmount)}</Text>
          </View>
          <Text style={styles.invoiceCount}>
            {invoiceIds.length}{" "}
            {invoiceIds.length === 1 ? t("payments.invoice") : t("payments.invoices")}
          </Text>
        </View>

        {/* Saved Cards Section - only show if card payments are enabled */}
        {cardEnabled && paymentMethods.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>{t("payments.savedCards")}</Text>
            {paymentOptions
              .filter((opt) => opt.type === "saved_card")
              .map((option) => (
                <PaymentMethodCard
                  key={option.id}
                  option={option}
                  isSelected={selectedMethodId === option.id}
                  isExpanded={selectedMethodId === option.id}
                  onSelect={() => handleSelectMethod(option.id)}
                  totalAmount={totalAmount}
                  invoiceCount={invoiceIds.length}
                  onCancel={handleCancel}
                  onPay={handlePay}
                  isProcessing={processingPayment}
                  showFees={studentAbsorbsFees}
                  feeRates={feeRates}
                />
              ))}
          </>
        )}

        {/* Saved SEPA Bank Accounts Section - only show if SEPA is enabled */}
        {sepaEnabled && sepaBankAccounts.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>
              {t("payments.savedBankAccounts") || "Gespeicherte Bankkonten"}
            </Text>
            {paymentOptions
              .filter((opt) => opt.type === "saved_sepa")
              .map((option) => (
                <PaymentMethodCard
                  key={option.id}
                  option={option}
                  isSelected={selectedMethodId === option.id}
                  isExpanded={selectedMethodId === option.id}
                  onSelect={() => handleSelectMethod(option.id)}
                  totalAmount={totalAmount}
                  invoiceCount={invoiceIds.length}
                  onCancel={handleCancel}
                  onPay={handlePay}
                  isProcessing={processingPayment}
                  showFees={studentAbsorbsFees}
                  feeRates={feeRates}
                />
              ))}
          </>
        )}

        {/* Other Payment Methods Section */}
        <Text style={styles.sectionTitle}>
          {t("payments.otherPaymentMethods") || "Andere Zahlungsmethoden"}
        </Text>
        {paymentOptions
          .filter((opt) => opt.type !== "saved_card" && opt.type !== "saved_sepa")
          .map((option) => (
            <PaymentMethodCard
              key={option.id}
              option={option}
              isSelected={selectedMethodId === option.id}
              isExpanded={selectedMethodId === option.id}
              onSelect={() => handleSelectMethod(option.id)}
              totalAmount={totalAmount}
              invoiceCount={invoiceIds.length}
              onCancel={handleCancel}
              onPay={handlePay}
              isProcessing={processingPayment}
              showFees={studentAbsorbsFees}
              feeRates={feeRates}
            />
          ))}

        {/* Security Note */}
        <View style={styles.securityNote}>
          <Shield size={16} color={colors.textSecondary} />
          <Text style={styles.securityText}>{t("payments.securityNote")}</Text>
        </View>
      </ScrollView>

      <FeedbackModalComponent />
    </View>
  );
}
