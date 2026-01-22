/**
 * Saved Cards Screen
 * Manage saved payment methods (cards) for student
 *
 * Features:
 * - View saved cards
 * - Set default payment method
 * - Delete saved cards
 * - Add new cards with consent using Stripe SDK
 */

import { useCallback, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  RefreshControl,
  LayoutAnimation,
  Platform,
  UIManager,
  Keyboard,
  type ViewStyle,
} from "react-native";
import { CreditCard, Plus, Trash2, Star, CheckCircle, Shield } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import Constants from "expo-constants";

/**
 * Check if we're running in Expo Go (no native module support)
 */
const isExpoGo = Constants.appOwnership === "expo";

/**
 * Type for card field details
 */
type CardFieldDetails = {
  complete: boolean;
  brand?: string;
  last4?: string;
  expiryMonth?: number;
  expiryYear?: number;
};

/**
 * Stripe SDK error type
 */
type StripeError = {
  message: string;
  code?: string;
  localizedMessage?: string;
  declineCode?: string;
};

/**
 * Type for the useStripe hook return value
 */
type UseStripeResult = {
  confirmSetupIntent: (
    clientSecret: string,
    params?: { paymentMethodType?: string }
  ) => Promise<{
    error?: StripeError;
    setupIntent?: { id: string };
  }>;
};

/**
 * Type for CardField props
 */
type CardFieldProps = {
  postalCodeEnabled?: boolean;
  placeholders?: { number?: string };
  cardStyle?: {
    backgroundColor?: string;
    textColor?: string;
    placeholderColor?: string;
    borderWidth?: number;
    borderColor?: string;
    borderRadius?: number;
  };
  style?: ViewStyle;
  onCardChange?: (details: CardFieldDetails) => void;
};

/**
 * Type for Stripe SDK module
 */
type StripeSDKModule = {
  useStripe: () => UseStripeResult;
  CardField: React.ComponentType<CardFieldProps>;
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

/** CardField component from SDK (or null if unavailable) */
const CardFieldComponent = loadedStripeModule?.CardField ?? null;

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

import { ScreenHeader, Button, BottomSheet, LoadingScreen } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useAuth, useFeedback, useConfirmation, useRequireStripeEnabled } from "@/hooks";
import { useStudentPaymentMethods, useSetupPaymentMethod } from "@/hooks";
import { useTranslation } from "@/i18n";
import { getCardBrandLabel, formatCardExpiry } from "@/types/stripe";
import { logger } from "@/utils/logger";
import { getErrorMessage } from "@/api/client";
import { syncSetupIntent } from "@/api/stripe.api";
import type { SavedPaymentMethod } from "@/types/stripe";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ============================================
// STYLES
// ============================================

const useSavedCardsStyles = createThemedStyles((colors) => ({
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
  // Card Item
  cardItem: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardItemDefault: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
  },
  cardIconContainer: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: {
    flex: 1,
  },
  cardBrand: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  cardNumber: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  defaultBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    backgroundColor: colors.primary + "15",
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  defaultBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary,
  },
  cardDetails: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cardExpiry: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  cardActionButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  setDefaultButton: {
    backgroundColor: colors.primary + "15",
  },
  deleteButton: {
    backgroundColor: colors.error + "15",
  },
  // Add Card Button
  addCardButton: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing[5],
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: "dashed",
    marginBottom: spacing[5],
  },
  addCardIconContainer: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[3],
  },
  addCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[1],
  },
  addCardText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
  },
  // Consent Section
  consentSection: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginTop: spacing[2],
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
  },
  // Empty State
  emptyState: {
    alignItems: "center",
    padding: spacing[8],
  },
  emptyStateIcon: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[4],
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
    textAlign: "center",
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    maxWidth: 280,
    marginBottom: spacing[5],
  },
  // Add Card Sheet
  sheetContent: {
    padding: spacing[4],
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing[2],
    textAlign: "center",
  },
  sheetText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing[5],
  },
  consentCheckbox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[3],
    backgroundColor: colors.surface,
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    marginBottom: spacing[4],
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
  // Card Field
  cardFieldContainer: {
    marginBottom: spacing[4],
  },
  cardFieldLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
    marginBottom: spacing[2],
  },
  cardField: {
    height: 50,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
  },
  sheetButtons: {
    gap: spacing[3],
  },
}));

// ============================================
// COMPONENTS
// ============================================

interface CardItemProps {
  card: SavedPaymentMethod;
  onSetDefault: () => void;
  onDelete: () => void;
  isSettingDefault: boolean;
  isDeleting: boolean;
}

function CardItem({ card, onSetDefault, onDelete, isSettingDefault, isDeleting }: CardItemProps) {
  const styles = useSavedCardsStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;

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

  return (
    <Animated.View
      style={[
        styles.cardItem,
        card.isDefault && styles.cardItemDefault,
        { transform: [{ scale: scaleAnim }] },
      ]}
    >
      <Pressable onPressIn={handlePressIn} onPressOut={handlePressOut}>
        <View style={styles.cardHeader}>
          <View style={styles.cardIconContainer}>
            <CreditCard size={iconSizes.lg} color={colors.primary} />
          </View>

          <View style={styles.cardInfo}>
            <Text style={styles.cardBrand}>{getCardBrandLabel(card.cardBrand)}</Text>
            <Text style={styles.cardNumber}>****{card.cardLast4}</Text>
          </View>

          {card.isDefault && (
            <View style={styles.defaultBadge}>
              <Star size={12} color={colors.primary} fill={colors.primary} />
              <Text style={styles.defaultBadgeText}>{t("payments.default")}</Text>
            </View>
          )}
        </View>

        <View style={styles.cardDetails}>
          <Text style={styles.cardExpiry}>
            {t("payments.expires")} {formatCardExpiry(card.cardExpMonth, card.cardExpYear)}
          </Text>

          <View style={styles.cardActions}>
            {!card.isDefault && (
              <Pressable
                style={[styles.cardActionButton, styles.setDefaultButton]}
                onPress={onSetDefault}
                disabled={isSettingDefault}
                accessibilityRole="button"
                accessibilityLabel={t("payments.setAsDefault")}
              >
                <Star size={iconSizes.sm} color={colors.primary} />
              </Pressable>
            )}

            <Pressable
              style={[styles.cardActionButton, styles.deleteButton]}
              onPress={onDelete}
              disabled={isDeleting}
              accessibilityRole="button"
              accessibilityLabel={t("payments.deleteCard")}
            >
              <Trash2 size={iconSizes.sm} color={colors.error} />
            </Pressable>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function SavedCardsScreen() {
  const styles = useSavedCardsStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();
  const studentId = user?.entityId || null;

  // Protect screen - redirect if Stripe is disabled
  const { isAllowed, isChecking } = useRequireStripeEnabled();

  // Feedback hook for showing success/error modals
  const { showSuccess, showError, showWarning, FeedbackModalComponent } = useFeedback();

  // Confirmation hook for delete confirmations
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Check if Stripe SDK is available
  const stripeAvailable = isStripeSDKAvailable;

  // Stripe SDK hook - only call if SDK is available
  // Since isStripeSDKAvailable is determined at module load and never changes,
  // this conditional is safe and consistent across renders

  const stripeHookResult = loadedStripeModule ? loadedStripeModule.useStripe() : null;
  const confirmSetupIntent =
    stripeHookResult?.confirmSetupIntent ?? fallbackStripeResult.confirmSetupIntent;

  // Local state
  const [showAddCardSheet, setShowAddCardSheet] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cardDetails, setCardDetails] = useState<CardFieldDetails | null>(null);
  const [isConfirmingSetup, setIsConfirmingSetup] = useState(false);

  // Fetch payment methods
  const {
    paymentMethods,
    isLoading,
    refetch,
    deletePaymentMethod,
    setDefaultPaymentMethod,
    isDeleting,
    isSettingDefault,
  } = useStudentPaymentMethods({ studentId });

  // Setup intent mutation
  const { createSetupIntent, isCreating } = useSetupPaymentMethod({
    onError: (error) => {
      showError({
        title: t("payments.addCardErrorTitle"),
        message: error.message || t("payments.addCardErrorText"),
      });
    },
  });

  // Handlers
  const handleAddCard = useCallback(() => {
    // Check if Stripe SDK is available
    if (!stripeAvailable) {
      showWarning({
        title: t("payments.stripeNotAvailable"),
        message: t("payments.stripeNotAvailableText"),
      });
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowAddCardSheet(true);
  }, [stripeAvailable, t, showWarning]);

  const handleCloseAddCard = useCallback(() => {
    setShowAddCardSheet(false);
    setConsentGiven(false);
    setCardDetails(null);
  }, []);

  const handleToggleConsent = useCallback(() => {
    Haptics.selectionAsync();
    setConsentGiven((prev) => !prev);
  }, []);

  const handleCardChange = useCallback((details: CardFieldDetails) => {
    setCardDetails(details);
  }, []);

  const handleConfirmAddCard = useCallback(async () => {
    if (!consentGiven || !studentId || !cardDetails?.complete) return;

    // Dismiss keyboard before processing
    Keyboard.dismiss();

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsConfirmingSetup(true);

    try {
      // Step 1: Create SetupIntent on backend
      logger.info("Creating setup intent for card save");
      const setupIntent = await createSetupIntent({
        studentId,
        consent: { given: true },
      });

      // Step 2: Confirm SetupIntent with Stripe SDK
      logger.info("Confirming setup intent with Stripe SDK");
      const { error, setupIntent: confirmedSetupIntent } = await confirmSetupIntent(
        setupIntent.clientSecret,
        {
          paymentMethodType: "Card",
        }
      );

      if (error) {
        // Extract error message - Stripe errors can have various structures
        const errorMessage =
          typeof error.message === "string"
            ? error.message
            : error.localizedMessage || t("payments.addCardErrorText");

        // Use warn instead of error - this is an expected user-facing error, not an app bug
        logger.warn("Setup intent confirmation failed", {
          context: {
            code: error.code || "unknown",
            message: errorMessage,
            declineCode: error.declineCode || "none",
          },
        });

        // Close the sheet first so feedback modal can be displayed
        setShowAddCardSheet(false);
        setConsentGiven(false);
        setCardDetails(null);

        // Show error feedback after a brief delay to let the sheet close
        // This prevents the modal from being blocked by the sheet animation
        setTimeout(() => {
          showError({
            title: t("payments.addCardErrorTitle"),
            message: errorMessage,
          });
        }, 400);
        return;
      }

      if (confirmedSetupIntent) {
        // Step 3: Sync the payment method to our database
        // This ensures the card is saved without waiting for webhooks
        logger.info("Syncing payment method to database", {
          context: { setupIntentId: confirmedSetupIntent.id },
        });
        try {
          await syncSetupIntent(confirmedSetupIntent.id, studentId);
          logger.info("Payment method synced successfully");
        } catch (syncError) {
          // Log but don't fail - webhook will also try to save the card
          logger.warn("Payment method sync failed, will rely on webhook", {
            context: { error: syncError instanceof Error ? syncError.message : String(syncError) },
          });
        }

        logger.info("Card saved successfully", {
          context: { setupIntentId: confirmedSetupIntent.id },
        });

        // Close the sheet first
        setShowAddCardSheet(false);
        setConsentGiven(false);
        setCardDetails(null);

        // Refetch payment methods to show the new card
        refetch();

        // Show success feedback after a brief delay to let the sheet close
        // This prevents the modal from being blocked by the sheet animation
        setTimeout(() => {
          showSuccess({
            title: t("payments.addCardSuccessTitle"),
            message: t("payments.addCardSuccessText"),
          });
        }, 400);
      }
    } catch (error) {
      // Extract user-friendly error message from Axios/API errors
      const message = getErrorMessage(error);
      // Use warn for user-facing errors to avoid triggering error overlay
      logger.warn("Card save failed", {
        context: { message: error instanceof Error ? error.message : String(error) },
      });

      // Close the sheet first so feedback modal can be displayed
      setShowAddCardSheet(false);
      setConsentGiven(false);
      setCardDetails(null);

      // Show error feedback after a brief delay to let the sheet close
      setTimeout(() => {
        showError({
          title: t("payments.addCardErrorTitle"),
          message,
        });
      }, 400);
    } finally {
      setIsConfirmingSetup(false);
    }
  }, [
    consentGiven,
    studentId,
    cardDetails,
    createSetupIntent,
    confirmSetupIntent,
    t,
    refetch,
    showSuccess,
    showError,
  ]);

  const handleSetDefault = useCallback(
    async (cardId: string) => {
      // Find the card info for the success message
      const card = paymentMethods.find((c) => c.id === cardId);

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      try {
        await setDefaultPaymentMethod(cardId);
        // Refetch to ensure UI is updated
        refetch();
        // Show success feedback with card info
        showSuccess({
          title: t("payments.defaultCardSuccess.title"),
          message: t("payments.defaultCardSuccess.message", {
            brand: card ? getCardBrandLabel(card.cardBrand) : "",
            last4: card?.cardLast4 || "",
          }),
        });
      } catch (error) {
        const message = getErrorMessage(error);
        showError({
          title: t("payments.defaultCardError.title"),
          message: message || t("payments.defaultCardError.message"),
        });
      }
    },
    [setDefaultPaymentMethod, refetch, t, paymentMethods, showSuccess, showError]
  );

  const handleDeleteCard = useCallback(
    async (card: SavedPaymentMethod) => {
      // Show confirmation modal
      const confirmed = await confirm({
        type: "danger",
        title: t("payments.deleteCardTitle"),
        message: t("payments.deleteCardConfirm", {
          brand: getCardBrandLabel(card.cardBrand),
          last4: card.cardLast4,
        }),
        confirmText: t("common.delete"),
        cancelText: t("common.cancel"),
      });

      if (!confirmed) return;

      // User confirmed deletion
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setDeletingId(card.id);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      try {
        await deletePaymentMethod(card.id);
        setDeletingId(null);
        // Show success feedback after a brief delay
        setTimeout(() => {
          showSuccess({
            title: t("payments.deleteCardSuccess.title"),
            message: t("payments.deleteCardSuccess.message"),
          });
        }, 300);
      } catch (error) {
        setDeletingId(null);
        const message = getErrorMessage(error);
        showError({
          title: t("payments.deleteCardError.title"),
          message: message || t("payments.deleteCardError.message"),
        });
      }
    },
    [t, deletePaymentMethod, showSuccess, showError, confirm]
  );

  const isProcessing = isCreating || isConfirmingSetup;
  const canSubmit = consentGiven && cardDetails?.complete && !isProcessing;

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
      <ScreenHeader title={t("payments.savedCards")} showBackButton />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />
        }
      >
        {/* Add Card Button */}
        <Pressable
          style={styles.addCardButton}
          onPress={handleAddCard}
          accessibilityRole="button"
          accessibilityLabel={t("payments.addCard")}
        >
          <View style={styles.addCardIconContainer}>
            <Plus size={iconSizes.lg} color={colors.primary} />
          </View>
          <Text style={styles.addCardTitle}>{t("payments.addCard")}</Text>
          <Text style={styles.addCardText}>{t("payments.addCardDescription")}</Text>
        </Pressable>

        {/* Saved Cards List */}
        {paymentMethods.length > 0 ? (
          paymentMethods.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              onSetDefault={() => handleSetDefault(card.id)}
              onDelete={() => handleDeleteCard(card)}
              isSettingDefault={isSettingDefault}
              isDeleting={isDeleting && deletingId === card.id}
            />
          ))
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyStateIcon}>
              <CreditCard size={36} color={colors.textSecondary} />
            </View>
            <Text style={styles.emptyStateTitle}>{t("payments.noSavedCards")}</Text>
            <Text style={styles.emptyStateText}>{t("payments.noSavedCardsText")}</Text>
          </View>
        )}

        {/* Security Info */}
        <View style={styles.consentSection}>
          <View style={styles.consentHeader}>
            <Shield size={iconSizes.base} color={colors.success} />
            <Text style={styles.consentTitle}>{t("payments.secureStorage")}</Text>
          </View>
          <Text style={styles.consentText}>{t("payments.secureStorageText")}</Text>
        </View>
      </ScrollView>

      {/* Add Card Bottom Sheet */}
      <BottomSheet visible={showAddCardSheet} onClose={handleCloseAddCard} showHandle>
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>{t("payments.addPaymentMethod")}</Text>
          <Text style={styles.sheetText}>{t("payments.addPaymentMethodText")}</Text>

          {/* Card Input Field */}
          <View style={styles.cardFieldContainer}>
            <Text style={styles.cardFieldLabel}>{t("payments.cardDetails")}</Text>
            {CardFieldComponent ? (
              <CardFieldComponent
                postalCodeEnabled={false}
                placeholders={{
                  number: "4242 4242 4242 4242",
                }}
                cardStyle={{
                  backgroundColor: colors.surface,
                  textColor: colors.text,
                  placeholderColor: colors.textSecondary,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: borderRadius.md,
                }}
                style={styles.cardField}
                onCardChange={handleCardChange}
              />
            ) : (
              <View
                style={[
                  styles.cardField,
                  {
                    backgroundColor: colors.surface,
                    justifyContent: "center",
                    paddingHorizontal: 12,
                  },
                ]}
              >
                <Text style={{ color: colors.textSecondary }}>
                  {t("payments.stripeNotAvailable")}
                </Text>
              </View>
            )}
          </View>

          {/* Consent Checkbox */}
          <Pressable
            style={styles.consentCheckbox}
            onPress={handleToggleConsent}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consentGiven }}
          >
            <View style={[styles.checkbox, consentGiven && styles.checkboxChecked]}>
              {consentGiven && <CheckCircle size={16} color="#FFFFFF" />}
            </View>
            <Text style={styles.consentCheckboxText}>{t("payments.consentText")}</Text>
          </Pressable>

          {/* Buttons */}
          <View style={styles.sheetButtons}>
            <Button
              title={isProcessing ? t("common.loading") : t("payments.saveCard")}
              variant="solid"
              color="primary"
              size="lg"
              onPress={handleConfirmAddCard}
              disabled={!canSubmit}
              loading={isProcessing}
              fullWidth
            />
            <Button
              title={t("common.cancel")}
              variant="outline"
              color="secondary"
              size="lg"
              onPress={handleCloseAddCard}
              disabled={isProcessing}
              fullWidth
            />
          </View>
        </View>
      </BottomSheet>

      {/* Feedback Modal */}
      <FeedbackModalComponent />

      {/* Confirmation Modal */}
      <ConfirmationModalComponent />
    </View>
  );
}
