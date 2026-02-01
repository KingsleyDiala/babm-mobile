/**
 * SEPA Direct Debit Payment Screen
 * Custom SEPA payment form that bypasses Stripe Payment Sheet
 *
 * Features:
 * - IBAN input with real-time validation
 * - Account holder name (pre-filled from profile)
 * - SEPA mandate acceptance (legally required)
 * - Direct Stripe confirmPayment with SepaDebit
 */

import { useCallback, useState, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  LayoutAnimation,
  UIManager,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Building2, Check, AlertCircle, Shield, Info } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import * as LocalAuthentication from "expo-local-authentication";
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
type StripeConfirmPaymentFn = (
  clientSecret: string,
  params?: {
    paymentMethodType?: string;
    paymentMethodData?: {
      billingDetails?: {
        name?: string;
        email?: string;
      };
      iban?: string;
    };
  },
  options?: {
    setupFutureUsage?: string;
  }
) => Promise<{
  error?: { code?: string; message: string };
  paymentIntent?: { id: string; status: string };
}>;

type StripeSDKModule = {
  useStripe: () => {
    confirmPayment: StripeConfirmPaymentFn;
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
} {
  const fallbackConfirmPayment: StripeConfirmPaymentFn = useCallback(
    async () => ({ error: { message: "Stripe SDK not available" }, paymentIntent: undefined }),
    []
  );

  if (!loadedStripeModule) {
    return {
      confirmPayment: fallbackConfirmPayment,
    };
  }

  return loadedStripeModule.useStripe();
}

import { BlurredHeaderScreen, Button, LoadingScreen } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useAuth, useFeedback, useRequireStripeEnabled } from "@/hooks";
import { useStripeEnabled } from "@/hooks/useStripeConfig";
import { useTranslation } from "@/i18n";
import { formatAmount } from "@/types/stripe";
import { logger } from "@/utils/logger";
import { stripeApi } from "@/api/stripe.api";
import { cleanIban, formatIban, validateIban, validateIbanWithMessage } from "@/utils/iban";

// ============================================
// STYLES
// ============================================

const useSepaPaymentStyles = createThemedStyles((colors) => ({
  keyboardView: {
    flex: 1,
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
  // Amount Card
  amountCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    marginBottom: spacing[5],
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[3],
  },
  amountIconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary + "20",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  amountInfo: {
    flex: 1,
  },
  amountLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  amountValue: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: colors.text,
  },
  invoiceCount: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Form Section
  formSection: {
    marginBottom: spacing[4],
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: spacing[2],
  },
  inputContainer: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingHorizontal: spacing[4],
  },
  inputContainerFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  inputContainerError: {
    borderColor: colors.error,
  },
  inputContainerValid: {
    borderColor: colors.success,
  },
  input: {
    flex: 1,
    paddingVertical: spacing[4],
    fontSize: 16,
    color: colors.text,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    letterSpacing: 1,
  },
  inputRegular: {
    fontFamily: undefined,
    letterSpacing: 0,
  },
  inputIcon: {
    marginLeft: spacing[2],
  },
  errorText: {
    fontSize: 13,
    color: colors.error,
    marginTop: spacing[2],
    flexDirection: "row" as const,
    alignItems: "center" as const,
  },
  errorContainer: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    marginTop: spacing[2],
    gap: spacing[1],
  },
  hintText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing[2],
  },
  // Mandate Section
  mandateSection: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[5],
    borderWidth: 1,
    borderColor: colors.border,
  },
  mandateHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  mandateTitle: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: colors.text,
  },
  mandateText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing[4],
  },
  checkboxRow: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: spacing[3],
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
  },
  // Info Note
  infoNote: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    backgroundColor: colors.info + "15",
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[5],
    gap: spacing[3],
  },
  infoNoteText: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    lineHeight: 20,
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
  // Footer
  footer: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[4],
    paddingBottom: spacing[4],
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
}));

// ============================================
// SPRING CONFIG
// ============================================

const springConfig = {
  duration: 250,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
  update: { type: LayoutAnimation.Types.easeInEaseOut },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function SepaPaymentScreen() {
  const styles = useSepaPaymentStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();
  const { studentAbsorbsFees, feeRates } = useStripeEnabled();
  const insets = useSafeAreaInsets();
  const stripeAvailable = isStripeSDKAvailable;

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

  // Calculate SEPA fee
  const sepaFee = useMemo(() => {
    if (!studentAbsorbsFees || totalAmount <= 0) return 0;

    const amountInCents = Math.round(totalAmount * 100);
    const rates = feeRates?.sepa || { percentage: 0, fixed: 35 };
    const percentageFee = Math.round((amountInCents * rates.percentage) / 100);
    const feeInCents = percentageFee + rates.fixed;
    return feeInCents / 100;
  }, [studentAbsorbsFees, totalAmount, feeRates]);

  const totalWithFee = totalAmount + sepaFee;

  // Feedback hook
  const { showError, FeedbackModalComponent } = useFeedback();

  // Stripe SDK
  const { confirmPayment } = useStripeInternal();

  // Form state
  const [iban, setIban] = useState("");
  const [accountHolder, setAccountHolder] = useState(fullName || "");
  const [mandateAccepted, setMandateAccepted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Input focus state
  const [ibanFocused, setIbanFocused] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);

  // Validation state
  const [ibanError, setIbanError] = useState<string | null>(null);
  const [ibanValid, setIbanValid] = useState(false);

  // Refs
  const ibanInputRef = useRef<TextInput>(null);
  const nameInputRef = useRef<TextInput>(null);

  // Pre-fill account holder from user data
  useEffect(() => {
    if (fullName && !accountHolder) {
      setAccountHolder(fullName);
    }
  }, [fullName, accountHolder]);

  // Validate IBAN on change
  const handleIbanChange = useCallback(
    (text: string) => {
      // Format as user types
      const cleaned = cleanIban(text);
      const formatted = formatIban(cleaned);
      setIban(formatted);

      // Clear previous error
      setIbanError(null);
      setIbanValid(false);

      // Validate if enough characters
      if (cleaned.length >= 15) {
        const validation = validateIbanWithMessage(cleaned, t);
        if (!validation.isValid) {
          setIbanError(validation.error || null);
        } else {
          setIbanValid(true);
        }
      }
    },
    [t]
  );

  // Toggle mandate checkbox
  const handleMandateToggle = useCallback(() => {
    LayoutAnimation.configureNext(springConfig);
    Haptics.selectionAsync();
    setMandateAccepted((prev) => !prev);
  }, []);

  // Check if form is valid
  const isFormValid = useMemo(() => {
    const cleanedIban = cleanIban(iban);
    return (
      cleanedIban.length >= 15 &&
      validateIban(cleanedIban) &&
      accountHolder.trim().length >= 2 &&
      mandateAccepted
    );
  }, [iban, accountHolder, mandateAccepted]);

  // Handle payment
  const handlePay = useCallback(async () => {
    if (!studentId || !isFormValid || isProcessing) return;

    const cleanedIban = cleanIban(iban);

    // Final validation
    const validation = validateIbanWithMessage(cleanedIban, t);
    if (!validation.isValid) {
      setIbanError(validation.error || t("payments.sepa.ibanInvalid"));
      return;
    }

    // Security: Require biometric or device passcode authentication before payment
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();

      if (hasHardware) {
        const authResult = await LocalAuthentication.authenticateAsync({
          promptMessage: t("payments.authenticateToPayment"),
          fallbackLabel: t("security.biometric.usePasscode"),
          cancelLabel: t("common.cancel"),
          disableDeviceFallback: false,
        });

        if (!authResult.success) {
          if (authResult.error !== "user_cancel") {
            logger.warn("SEPA payment authentication failed", {
              context: { error: authResult.error },
            });
            showError({
              title: t("payments.authenticationFailed"),
              message: t("payments.authenticationFailedMessage"),
            });
          }
          return;
        }
        logger.info("SEPA payment authenticated successfully");
      }
    } catch (error) {
      logger.error("SEPA payment authentication error", error);
      showError({
        title: t("payments.authenticationFailed"),
        message: t("payments.authenticationFailedMessage"),
      });
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);

    try {
      // Step 1: Create PaymentIntent on backend
      logger.info("Creating PaymentIntent for SEPA Direct Debit", {
        context: { invoiceIds, totalAmount },
      });

      const sheetParams = await stripeApi.createPaymentSheet(studentId, {
        amount: totalAmount,
        invoiceIds,
        description:
          invoiceIds.length > 1
            ? t("payments.paymentForInvoices", { count: invoiceIds.length })
            : t("payments.paymentForInvoice"),
        paymentMethodType: "sepa",
      });

      // Step 2: Confirm SEPA payment with Stripe SDK
      logger.info("Confirming SEPA Direct Debit payment");

      const { error, paymentIntent } = await confirmPayment(sheetParams.paymentIntent, {
        paymentMethodType: "SepaDebit",
        paymentMethodData: {
          billingDetails: {
            name: accountHolder.trim(),
            email: user?.email,
          },
          iban: cleanedIban,
        },
      });

      if (error) {
        // User cancelled or error
        if (error.code === "Canceled" || error.code === "canceled") {
          logger.info("User cancelled SEPA payment");
          return;
        }

        logger.warn("SEPA payment failed", { context: { error: error.message } });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showError({
          title: t("payments.paymentFailed"),
          message: error.message || t("payments.paymentFailedText"),
        });
        return;
      }

      // Step 3: Payment confirmed - SEPA returns "processing" status (not "succeeded")
      // This is expected - SEPA is async, actual settlement happens in 3-5 business days
      const status = paymentIntent?.status || "processing";
      logger.info("SEPA payment confirmed", {
        context: { paymentIntentId: paymentIntent?.id, status },
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({
        pathname: "/(student)/payments/payment-success",
        params: {
          amount: totalAmount.toString(),
          invoiceCount: invoiceIds.length.toString(),
          methodType: "sepa",
          status, // Pass status so success screen can show "processing" state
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
      logger.warn("SEPA payment flow failed", { context: { error: message } });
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
    isFormValid,
    isProcessing,
    iban,
    accountHolder,
    invoiceIds,
    totalAmount,
    confirmPayment,
    t,
    showError,
    user?.email,
  ]);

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
      <BlurredHeaderScreen
        title={t("payments.sepa.title")}
        onBack={() => router.back()}
        scrollable={false}
      >
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Building2 size={32} color={colors.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>{t("payments.stripeNotAvailable")}</Text>
          <Text style={styles.emptyText}>{t("payments.stripeNotAvailableText")}</Text>
        </View>
      </BlurredHeaderScreen>
    );
  }

  // No invoices to pay
  if (invoiceIds.length === 0 || totalAmount <= 0) {
    return (
      <BlurredHeaderScreen
        title={t("payments.sepa.title")}
        onBack={() => router.back()}
        scrollable={false}
      >
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Building2 size={32} color={colors.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>{t("payments.invoiceNotFound")}</Text>
          <Text style={styles.emptyText}>{t("payments.invoiceNotFoundText")}</Text>
          <Button title={t("common.back")} onPress={() => router.back()} />
        </View>
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen
      title={t("payments.sepa.title")}
      onBack={() => router.back()}
      scrollable={false}
      contentPadding={0}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Section */}
          <View style={styles.headerSection}>
            <Text style={styles.headerTitle}>{t("payments.sepa.title")}</Text>
            <Text style={styles.headerSubtitle}>{t("payments.sepa.subtitle")}</Text>
          </View>

          {/* Amount Card */}
          <View style={styles.amountCard}>
            <View style={styles.amountIconContainer}>
              <Building2 size={iconSizes.lg} color={colors.primary} />
            </View>
            <View style={styles.amountInfo}>
              <Text style={styles.amountLabel}>{t("payments.totalAmount")}</Text>
              <Text style={styles.amountValue}>{formatAmount(totalWithFee)}</Text>
              <Text style={styles.invoiceCount}>
                {invoiceIds.length}{" "}
                {invoiceIds.length === 1 ? t("payments.invoice") : t("payments.invoices")}
                {sepaFee > 0 && ` • ${formatAmount(sepaFee)} ${t("payments.fee")}`}
              </Text>
            </View>
          </View>

          {/* IBAN Input */}
          <View style={styles.formSection}>
            <Text style={styles.inputLabel}>{t("payments.sepa.iban")}</Text>
            <View
              style={[
                styles.inputContainer,
                ibanFocused && styles.inputContainerFocused,
                ibanError && styles.inputContainerError,
                ibanValid && styles.inputContainerValid,
              ]}
            >
              <TextInput
                ref={ibanInputRef}
                style={styles.input}
                value={iban}
                onChangeText={handleIbanChange}
                onFocus={() => setIbanFocused(true)}
                onBlur={() => setIbanFocused(false)}
                placeholder={t("payments.sepa.ibanPlaceholder")}
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="characters"
                autoCorrect={false}
                autoComplete="off"
                maxLength={27} // DE + 20 digits + 5 spaces
                returnKeyType="next"
                onSubmitEditing={() => nameInputRef.current?.focus()}
              />
              {ibanValid && (
                <View style={styles.inputIcon}>
                  <Check size={20} color={colors.success} />
                </View>
              )}
              {ibanError && (
                <View style={styles.inputIcon}>
                  <AlertCircle size={20} color={colors.error} />
                </View>
              )}
            </View>
            {ibanError && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{ibanError}</Text>
              </View>
            )}
            {!ibanError && !ibanValid && (
              <Text style={styles.hintText}>{t("payments.sepa.ibanHint")}</Text>
            )}
          </View>

          {/* Account Holder Input */}
          <View style={styles.formSection}>
            <Text style={styles.inputLabel}>{t("payments.sepa.accountHolder")}</Text>
            <View style={[styles.inputContainer, nameFocused && styles.inputContainerFocused]}>
              <TextInput
                ref={nameInputRef}
                style={[styles.input, styles.inputRegular]}
                value={accountHolder}
                onChangeText={setAccountHolder}
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
                placeholder={t("payments.sepa.accountHolderPlaceholder")}
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="words"
                autoCorrect={false}
                autoComplete="name"
                returnKeyType="done"
              />
            </View>
          </View>

          {/* SEPA Info Note */}
          <View style={styles.infoNote}>
            <Info size={20} color={colors.info} />
            <Text style={styles.infoNoteText}>{t("payments.sepa.processingNote")}</Text>
          </View>

          {/* Mandate Section */}
          <View style={styles.mandateSection}>
            <View style={styles.mandateHeader}>
              <Shield size={18} color={colors.primary} />
              <Text style={styles.mandateTitle}>{t("payments.sepa.mandateTitle")}</Text>
            </View>
            <Text style={styles.mandateText}>{t("payments.sepa.mandateText")}</Text>

            <Pressable style={styles.checkboxRow} onPress={handleMandateToggle}>
              <View style={[styles.checkbox, mandateAccepted && styles.checkboxChecked]}>
                {mandateAccepted && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
              </View>
              <Text style={styles.checkboxLabel}>{t("payments.sepa.mandateAccept")}</Text>
            </Pressable>
          </View>

          {/* Security Note */}
          <View style={styles.securityNote}>
            <Shield size={16} color={colors.textSecondary} />
            <Text style={styles.securityText}>{t("payments.securityNote")}</Text>
          </View>
        </ScrollView>

        {/* Footer with Pay Button */}
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing[4]) }]}>
          <Button
            title={
              isProcessing
                ? t("payments.processing")
                : `${t("payments.payNow")} ${formatAmount(totalWithFee)}`
            }
            onPress={handlePay}
            disabled={!isFormValid || isProcessing}
            loading={isProcessing}
            size="lg"
            fullWidth
          />
        </View>
      </KeyboardAvoidingView>

      <FeedbackModalComponent />
    </BlurredHeaderScreen>
  );
}
