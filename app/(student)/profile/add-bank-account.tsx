/**
 * Add Bank Account Screen
 * Save SEPA bank account (IBAN) for future payments
 *
 * Features:
 * - Collect IBAN and account holder name
 * - SEPA Direct Debit mandate acceptance
 * - Save bank account with consent using Stripe SDK
 */

import { useCallback, useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { Building2, CheckCircle, Shield, AlertCircle } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import Constants from "expo-constants";

/**
 * Check if we're running in Expo Go (no native module support)
 */
const isExpoGo = Constants.appOwnership === "expo";

/**
 * Stripe SDK error type
 */
type StripeError = {
  message: string;
  code?: string;
  localizedMessage?: string;
};

/**
 * Type for SEPA Debit params
 */
type SepaDebitParams = {
  paymentMethodType: "SepaDebit";
  paymentMethodData: {
    iban: string;
    billingDetails: {
      name: string;
      email?: string;
    };
  };
};

/**
 * Type for the useStripe hook return value
 */
type UseStripeResult = {
  confirmSetupIntent: (
    clientSecret: string,
    params: SepaDebitParams
  ) => Promise<{
    error?: StripeError;
    setupIntent?: { id: string; status: string };
  }>;
};

/**
 * Type for Stripe SDK module
 */
type StripeSDKModule = {
  useStripe: () => UseStripeResult;
};

/**
 * Conditional Stripe SDK loading at module level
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
 * Fallback confirmSetupIntent function for when Stripe SDK is not available
 */
const fallbackConfirmSetupIntent: UseStripeResult["confirmSetupIntent"] = async () => ({
  error: { message: "Stripe SDK not available" },
  setupIntent: undefined,
});

/**
 * Fallback result when Stripe SDK is not available
 */
const fallbackStripeResult: UseStripeResult = {
  confirmSetupIntent: fallbackConfirmSetupIntent,
};

import { ScreenHeader, Button, LoadingScreen } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useAuth, useFeedback, useSepaSetupPaymentMethod, useRequireStripeEnabled } from "@/hooks";
import { useTranslation } from "@/i18n";
import { logger } from "@/utils/logger";
import { getErrorMessage } from "@/api/client";
import { syncSepaSetupIntent } from "@/api/stripe.api";
import { stripeQueryKeys } from "@/types/stripe";
import { useQueryClient } from "@tanstack/react-query";

// ============================================
// IBAN VALIDATION & FORMATTING
// ============================================

/**
 * Format IBAN for display (groups of 4 characters)
 */
const formatIban = (value: string): string => {
  // Remove all non-alphanumeric characters
  const cleaned = value.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  // Group into chunks of 4
  const groups = cleaned.match(/.{1,4}/g) || [];
  return groups.join(" ");
};

/**
 * Validate IBAN format (basic validation)
 * Full validation requires IBAN library, this is just a basic check
 */
const validateIban = (iban: string): { valid: boolean; error?: string } => {
  const cleaned = iban.replace(/\s/g, "").toUpperCase();

  // Basic length check (IBANs are 15-34 characters)
  if (cleaned.length < 15) {
    return { valid: false, error: "tooShort" };
  }
  if (cleaned.length > 34) {
    return { valid: false, error: "tooLong" };
  }

  // Check country code (2 letters)
  if (!/^[A-Z]{2}/.test(cleaned)) {
    return { valid: false, error: "invalidCountry" };
  }

  // Check check digits (2 numbers after country code)
  if (!/^[A-Z]{2}[0-9]{2}/.test(cleaned)) {
    return { valid: false, error: "invalidCheckDigits" };
  }

  // Check rest is alphanumeric
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(cleaned)) {
    return { valid: false, error: "invalidFormat" };
  }

  // German IBAN specific: DE + 2 check digits + 18 digits = 22 chars
  if (cleaned.startsWith("DE") && cleaned.length !== 22) {
    return { valid: false, error: "invalidGermanIban" };
  }

  return { valid: true };
};

// ============================================
// STYLES
// ============================================

const useAddBankAccountStyles = createThemedStyles((colors) => ({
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
  // Info Section
  infoSection: {
    backgroundColor: colors.primary + "10",
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[5],
    borderWidth: 1,
    borderColor: colors.primary + "20",
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.primary,
  },
  infoText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  // Form
  formSection: {
    gap: spacing[4],
    marginBottom: spacing[5],
  },
  inputGroup: {
    gap: spacing[2],
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  inputContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  inputContainerFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  inputContainerError: {
    borderColor: colors.error,
  },
  input: {
    fontSize: 16,
    color: colors.text,
  },
  ibanInput: {
    fontSize: 18,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    letterSpacing: 1,
  },
  inputHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing[1],
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginTop: spacing[1],
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    marginTop: spacing[1],
  },
  // Consent Section
  consentSection: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[5],
  },
  consentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  consentTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  consentText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing[4],
  },
  consentCheckbox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[3],
    backgroundColor: colors.background,
    padding: spacing[3],
    borderRadius: borderRadius.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  consentCheckboxText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  // Security Info
  securitySection: {
    backgroundColor: colors.success + "10",
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[5],
  },
  securityHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  securityTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.success,
  },
  securityText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  // Buttons
  buttonsSection: {
    gap: spacing[3],
    marginTop: spacing[2],
  },
}));

// ============================================
// MAIN COMPONENT
// ============================================

export default function AddBankAccountScreen() {
  const styles = useAddBankAccountStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const studentId = user?.entityId || null;

  // Protect this screen - redirect if Stripe is disabled
  const { isAllowed, isChecking } = useRequireStripeEnabled();

  // Feedback hook for showing success/error modals
  const { showSuccess, showError, showWarning, FeedbackModalComponent } = useFeedback();

  // Stripe SDK hook
  const stripeAvailable = isStripeSDKAvailable;
  const stripeHookResult = loadedStripeModule ? loadedStripeModule.useStripe() : null;
  const confirmSetupIntent =
    stripeHookResult?.confirmSetupIntent ?? fallbackStripeResult.confirmSetupIntent;

  // Local state
  const [accountHolderName, setAccountHolderName] = useState("");
  const [iban, setIban] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [focusedField, setFocusedField] = useState<"name" | "iban" | null>(null);
  const [ibanError, setIbanError] = useState<string | null>(null);

  // Refs for input focus
  const ibanInputRef = useRef<TextInput>(null);

  // SEPA setup intent hook
  const { createSepaSetupIntent, isCreating } = useSepaSetupPaymentMethod({
    onError: (error) => {
      showError({
        title: t("payments.addBankAccountErrorTitle"),
        message: error.message || t("payments.addBankAccountErrorText"),
      });
    },
  });

  // Validation
  const cleanedIban = iban.replace(/\s/g, "").toUpperCase();
  const ibanValidation = validateIban(cleanedIban);
  const isFormValid = accountHolderName.trim().length >= 2 && ibanValidation.valid && consentGiven;

  // Handlers
  const handleAccountHolderNameChange = useCallback((value: string) => {
    setAccountHolderName(value);
  }, []);

  const handleIbanChange = useCallback((value: string) => {
    const formatted = formatIban(value);
    setIban(formatted);
    setIbanError(null); // Clear error while typing
  }, []);

  const handleIbanBlur = useCallback(() => {
    setFocusedField(null);
    if (iban.length > 0) {
      const validation = validateIban(iban.replace(/\s/g, ""));
      if (!validation.valid && validation.error) {
        setIbanError(validation.error);
      }
    }
  }, [iban]);

  const handleToggleConsent = useCallback(() => {
    Haptics.selectionAsync();
    setConsentGiven((prev) => !prev);
  }, []);

  const handleSaveBankAccount = useCallback(async () => {
    if (!isFormValid || !studentId) return;

    // Check if Stripe SDK is available
    if (!stripeAvailable) {
      showWarning({
        title: t("payments.stripeNotAvailable"),
        message: t("payments.stripeNotAvailableText"),
      });
      return;
    }

    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);

    try {
      // Step 1: Create SEPA SetupIntent on backend
      logger.info("Creating SEPA setup intent for bank account save");
      const setupIntent = await createSepaSetupIntent({
        studentId,
        accountHolderName: accountHolderName.trim(),
        consent: { given: true },
      });

      // Step 2: Confirm SetupIntent with Stripe SDK
      logger.info("Confirming SEPA setup intent with Stripe SDK");
      const { error, setupIntent: confirmedSetupIntent } = await confirmSetupIntent(
        setupIntent.clientSecret,
        {
          paymentMethodType: "SepaDebit",
          paymentMethodData: {
            iban: cleanedIban,
            billingDetails: {
              name: accountHolderName.trim(),
              email: user?.email,
            },
          },
        }
      );

      if (error) {
        const errorMessage =
          typeof error.message === "string"
            ? error.message
            : error.localizedMessage || t("payments.addBankAccountErrorText");

        logger.warn("SEPA setup intent confirmation failed", {
          context: {
            code: error.code || "unknown",
            message: errorMessage,
          },
        });

        showError({
          title: t("payments.addBankAccountErrorTitle"),
          message: errorMessage,
        });
        return;
      }

      if (confirmedSetupIntent) {
        // Step 3: Sync the payment method to our database
        logger.info("Syncing SEPA payment method to database", {
          context: { setupIntentId: confirmedSetupIntent.id },
        });

        try {
          const syncResult = await syncSepaSetupIntent(confirmedSetupIntent.id, studentId);
          logger.info("SEPA payment method synced successfully", {
            context: { isNew: syncResult.isNew },
          });
        } catch (syncError) {
          // Log but don't fail - webhook will also try to save
          logger.warn("SEPA payment method sync failed, will rely on webhook", {
            context: { error: syncError instanceof Error ? syncError.message : String(syncError) },
          });
        }

        // Invalidate payment methods query to refresh the list
        queryClient.invalidateQueries({
          queryKey: stripeQueryKeys.studentPaymentMethods(studentId),
        });

        // Show success and navigate back
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showSuccess({
          title: t("payments.addBankAccountSuccessTitle"),
          message: t("payments.addBankAccountSuccessText"),
        });

        // Navigate back after showing success
        setTimeout(() => {
          router.back();
        }, 1500);
      }
    } catch (error) {
      const message = getErrorMessage(error);
      logger.warn("Bank account save failed", {
        context: { message: error instanceof Error ? error.message : String(error) },
      });

      showError({
        title: t("payments.addBankAccountErrorTitle"),
        message,
      });
    } finally {
      setIsProcessing(false);
    }
  }, [
    isFormValid,
    studentId,
    stripeAvailable,
    accountHolderName,
    cleanedIban,
    user?.email,
    createSepaSetupIntent,
    confirmSetupIntent,
    queryClient,
    t,
    showSuccess,
    showError,
    showWarning,
  ]);

  const getIbanErrorMessage = (error: string): string => {
    const errorMessages: Record<string, string> = {
      tooShort: t("payments.ibanTooShort"),
      tooLong: t("payments.ibanTooLong"),
      invalidCountry: t("payments.ibanInvalidCountry"),
      invalidCheckDigits: t("payments.ibanInvalidCheckDigits"),
      invalidFormat: t("payments.ibanInvalidFormat"),
      invalidGermanIban: t("payments.ibanInvalidGerman"),
    };
    return errorMessages[error] || t("payments.ibanInvalid");
  };

  const processing = isCreating || isProcessing;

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
    <View style={styles.container}>
      <ScreenHeader title={t("payments.addBankAccount")} showBackButton />

      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Info Section */}
          <View style={styles.infoSection}>
            <View style={styles.infoHeader}>
              <Building2 size={iconSizes.base} color={colors.primary} />
              <Text style={styles.infoTitle}>{t("payments.sepaDirectDebit")}</Text>
            </View>
            <Text style={styles.infoText}>{t("payments.sepaInfoText")}</Text>
          </View>

          {/* Form */}
          <View style={styles.formSection}>
            {/* Account Holder Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("payments.accountHolderName")}</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === "name" && styles.inputContainerFocused,
                ]}
              >
                <TextInput
                  style={styles.input}
                  value={accountHolderName}
                  onChangeText={handleAccountHolderNameChange}
                  onFocus={() => setFocusedField("name")}
                  onBlur={() => setFocusedField(null)}
                  placeholder={t("payments.accountHolderNamePlaceholder")}
                  placeholderTextColor={colors.textSecondary}
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="next"
                  onSubmitEditing={() => ibanInputRef.current?.focus()}
                />
              </View>
            </View>

            {/* IBAN */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("payments.iban")}</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === "iban" && styles.inputContainerFocused,
                  ibanError && styles.inputContainerError,
                ]}
              >
                <TextInput
                  ref={ibanInputRef}
                  style={[styles.input, styles.ibanInput]}
                  value={iban}
                  onChangeText={handleIbanChange}
                  onFocus={() => setFocusedField("iban")}
                  onBlur={handleIbanBlur}
                  placeholder="DE89 3704 0044 0532 0130 00"
                  placeholderTextColor={colors.textSecondary}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  keyboardType="default"
                  returnKeyType="done"
                  maxLength={42} // Max IBAN length with spaces
                />
              </View>
              {ibanError ? (
                <View style={styles.errorContainer}>
                  <AlertCircle size={14} color={colors.error} />
                  <Text style={styles.errorText}>{getIbanErrorMessage(ibanError)}</Text>
                </View>
              ) : (
                <Text style={styles.inputHint}>{t("payments.ibanHint")}</Text>
              )}
            </View>
          </View>

          {/* Consent Section */}
          <View style={styles.consentSection}>
            <View style={styles.consentHeader}>
              <Shield size={iconSizes.base} color={colors.text} />
              <Text style={styles.consentTitle}>{t("payments.sepaMandate")}</Text>
            </View>
            <Text style={styles.consentText}>{t("payments.sepaMandateText")}</Text>

            <Pressable
              style={styles.consentCheckbox}
              onPress={handleToggleConsent}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consentGiven }}
            >
              <View style={[styles.checkbox, consentGiven && styles.checkboxChecked]}>
                {consentGiven && <CheckCircle size={16} color="#FFFFFF" />}
              </View>
              <Text style={styles.consentCheckboxText}>{t("payments.sepaConsentText")}</Text>
            </Pressable>
          </View>

          {/* Security Info */}
          <View style={styles.securitySection}>
            <View style={styles.securityHeader}>
              <Shield size={iconSizes.base} color={colors.success} />
              <Text style={styles.securityTitle}>{t("payments.secureStorage")}</Text>
            </View>
            <Text style={styles.securityText}>{t("payments.sepaSecurityText")}</Text>
          </View>

          {/* Buttons */}
          <View style={styles.buttonsSection}>
            <Button
              title={processing ? t("common.loading") : t("payments.saveBankAccount")}
              variant="solid"
              color="primary"
              size="lg"
              onPress={handleSaveBankAccount}
              disabled={!isFormValid || processing}
              loading={processing}
              fullWidth
            />
            <Button
              title={t("common.cancel")}
              variant="outline"
              color="secondary"
              size="lg"
              onPress={() => router.back()}
              disabled={processing}
              fullWidth
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Feedback Modal */}
      <FeedbackModalComponent />
    </View>
  );
}
