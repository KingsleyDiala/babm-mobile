/**
 * Payment Methods Screen
 * Manage payment methods with credit cards and bank accounts (SEPA)
 * Connected to real Stripe API
 */

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  Building2,
  Plus,
  ChevronRight,
  Check,
  MoreVertical,
  Trash2,
  Star,
} from "lucide-react-native";

import {
  ScreenContainer,
  ScreenHeader,
  IconBackground,
  BottomSheet,
  LoadingScreen,
} from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useTranslation } from "@/i18n";
import { useAuth, useRequireStripeEnabled } from "@/hooks";
import { stripeApi } from "@/api/stripe.api";
import { stripeQueryKeys, formatCardExpiry, getCardBrandLabel } from "@/types/stripe";
import type { SavedPaymentMethod, SavedSepaBankAccount } from "@/types/stripe";

/**
 * Skeleton loading state for payment method card
 */
function PaymentCardSkeleton() {
  const styles = useScreenStyles();
  const shimmerAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  return (
    <Animated.View style={[styles.paymentCard, { opacity: shimmerAnim }]}>
      <View style={styles.skeletonIcon} />
      <View style={styles.paymentInfo}>
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonSubtitle} />
      </View>
    </Animated.View>
  );
}

export default function PaymentMethodsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Protect this screen - redirect if Stripe is disabled
  const { isAllowed, isChecking } = useRequireStripeEnabled();

  // Get student ID from auth
  const studentId = user?.entityId ?? "";

  // Feedback and confirmation hooks
  const { showSuccess, showError, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  const [showAddSheet, setShowAddSheet] = useState(false);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<SavedPaymentMethod | null>(null);
  const [selectedBankAccount, setSelectedBankAccount] = useState<SavedSepaBankAccount | null>(null);

  // Animation values for staggered entry
  const cardAnimations = useRef<Animated.Value[]>([]).current;

  // Fetch all payment methods (cards + SEPA bank accounts) from API
  const {
    data: allPaymentMethods,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useQuery({
    queryKey: stripeQueryKeys.studentPaymentMethods(studentId),
    queryFn: () => stripeApi.getAllStudentPaymentMethods(studentId),
    enabled: !!studentId,
    staleTime: 30_000,
  });

  // Extract cards and bank accounts from response
  const cards = useMemo(() => {
    if (!allPaymentMethods) return [];
    // Map SavedCard to SavedPaymentMethod for backward compatibility
    return allPaymentMethods.cards.map(
      (card): SavedPaymentMethod => ({
        id: card.id,
        stripePaymentMethodId: card.stripePaymentMethodId,
        cardBrand: card.cardBrand,
        cardLast4: card.cardLast4,
        cardExpMonth: card.cardExpMonth,
        cardExpYear: card.cardExpYear,
        status: "ACTIVE",
        isDefault: card.isDefault,
        nickname: null,
        createdAt: card.createdAt,
      })
    );
  }, [allPaymentMethods]);

  const bankAccounts = useMemo(() => {
    return allPaymentMethods?.sepaBankAccounts ?? [];
  }, [allPaymentMethods]);

  // Legacy alias for backward compatibility with existing code
  const paymentMethods = cards;

  // Delete card mutation
  const deleteMutation = useMutation({
    mutationFn: (paymentMethodId: string) => stripeApi.deletePaymentMethod(paymentMethodId),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("student.profile.paymentMethods.deleteSuccess"),
        message: "",
      });
      queryClient.invalidateQueries({ queryKey: stripeQueryKeys.studentPaymentMethods(studentId) });
    },
    onError: (err) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("student.profile.paymentMethods.deleteError"),
        message: err instanceof Error ? err.message : "",
      });
    },
  });

  // Delete SEPA bank account mutation
  const deleteBankAccountMutation = useMutation({
    mutationFn: (bankAccountId: string) => stripeApi.deleteSepaBankAccount(bankAccountId),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("student.profile.paymentMethods.deleteBankAccountSuccess"),
        message: "",
      });
      queryClient.invalidateQueries({ queryKey: stripeQueryKeys.studentPaymentMethods(studentId) });
    },
    onError: (err) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("student.profile.paymentMethods.deleteBankAccountError"),
        message: err instanceof Error ? err.message : "",
      });
    },
  });

  // Set default mutation
  const setDefaultMutation = useMutation({
    mutationFn: (paymentMethodId: string) =>
      stripeApi.setDefaultPaymentMethod(studentId, paymentMethodId),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("student.profile.paymentMethods.setDefaultSuccess"),
        message: "",
      });
      queryClient.invalidateQueries({ queryKey: stripeQueryKeys.studentPaymentMethods(studentId) });
    },
    onError: (err) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("student.profile.paymentMethods.setDefaultError"),
        message: err instanceof Error ? err.message : "",
      });
    },
  });

  // Setup animations when payment methods change
  useEffect(() => {
    if (!isLoading && paymentMethods.length > 0) {
      // Clear existing animations
      cardAnimations.length = 0;

      // Create new animation values
      paymentMethods.forEach(() => {
        cardAnimations.push(new Animated.Value(0));
      });

      // Add one more for the add button
      cardAnimations.push(new Animated.Value(0));

      // Run staggered animations
      const animations = cardAnimations.map((anim, index) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          delay: STAGGER_DELAY * index,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        })
      );

      Animated.parallel(animations).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, paymentMethods.length]);

  const handleAddCard = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowAddSheet(false);
    // Navigate to saved cards screen with add card flag
    router.push({
      pathname: "/(student)/payments/saved-cards",
      params: { addCard: "true" },
    });
  }, []);

  const handleAddBankAccount = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowAddSheet(false);
    // Navigate to add bank account screen
    router.push("/(student)/profile/add-bank-account");
  }, []);

  const handleSetDefault = useCallback(async () => {
    if (!selectedMethod || selectedMethod.isDefault) return;

    // Store the method before closing the sheet
    const methodToSetDefault = selectedMethod;

    // Close the action sheet first
    setShowActionSheet(false);
    setSelectedMethod(null);

    // Wait for sheet to animate out before performing action
    setTimeout(async () => {
      await setDefaultMutation.mutateAsync(methodToSetDefault.id);
    }, 350);
  }, [selectedMethod, setDefaultMutation]);

  const handleDeleteMethod = useCallback(async () => {
    if (!selectedMethod) return;

    // Store the method to delete before closing the sheet
    const methodToDelete = selectedMethod;

    // Close the action sheet first
    setShowActionSheet(false);
    setSelectedMethod(null);

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    // Wait for sheet to animate out before showing confirmation
    setTimeout(async () => {
      const confirmed = await confirm({
        type: "danger",
        title: t("student.profile.paymentMethods.deleteTitle"),
        message: t("student.profile.paymentMethods.deleteMessage", {
          name: getCardBrandLabel(methodToDelete.cardBrand),
          lastFour: methodToDelete.cardLast4,
        }),
        confirmText: t("common.delete"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        await deleteMutation.mutateAsync(methodToDelete.id);
      }
    }, 350);
  }, [selectedMethod, confirm, t, deleteMutation]);

  const openActionSheet = useCallback((method: SavedPaymentMethod) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMethod(method);
    setSelectedBankAccount(null);
    setShowActionSheet(true);
  }, []);

  const openBankAccountActionSheet = useCallback((bankAccount: SavedSepaBankAccount) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedBankAccount(bankAccount);
    setSelectedMethod(null);
    setShowActionSheet(true);
  }, []);

  const handleDeleteBankAccount = useCallback(async () => {
    if (!selectedBankAccount) return;

    // Store the bank account to delete before closing the sheet
    const bankAccountToDelete = selectedBankAccount;

    // Close the action sheet first
    setShowActionSheet(false);
    setSelectedBankAccount(null);

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    // Wait for sheet to animate out before showing confirmation
    setTimeout(async () => {
      const confirmed = await confirm({
        type: "danger",
        title: t("student.profile.paymentMethods.deleteBankAccountTitle"),
        message: t("student.profile.paymentMethods.deleteBankAccountMessage", {
          last4: bankAccountToDelete.ibanLast4,
        }),
        confirmText: t("common.delete"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        await deleteBankAccountMutation.mutateAsync(bankAccountToDelete.id);
      }
    }, 350);
  }, [selectedBankAccount, confirm, t, deleteBankAccountMutation]);

  const getAnimStyle = useCallback(
    (index: number) => {
      const anim = cardAnimations[index];
      if (!anim) return {};
      return {
        opacity: anim,
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
        ],
      };
    },
    [cardAnimations]
  );

  // Format expiry date for display
  const formatExpiry = useCallback(
    (method: SavedPaymentMethod) => {
      const expiryDate = formatCardExpiry(method.cardExpMonth, method.cardExpYear);
      return t("student.profile.paymentMethods.expires", { date: expiryDate });
    },
    [t]
  );

  // Memoize card list content
  const renderCardsContent = useMemo(() => {
    if (error) {
      return (
        <View style={styles.emptyState}>
          <IconBackground size="large" color={colors.error} opacity={10}>
            <CreditCard size={28} color={colors.error} />
          </IconBackground>
          <Text style={styles.emptyTitle}>{t("student.profile.paymentMethods.loadError")}</Text>
          <Pressable style={styles.retryButton} onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>{t("common.retry")}</Text>
          </Pressable>
        </View>
      );
    }

    if (isLoading) {
      return (
        <View style={styles.cardList}>
          <PaymentCardSkeleton />
          <PaymentCardSkeleton />
        </View>
      );
    }

    if (paymentMethods.length === 0) {
      return (
        <View style={styles.emptyStateSmall}>
          <Text style={styles.emptySubtitle}>{t("student.profile.paymentMethods.noCards")}</Text>
        </View>
      );
    }

    return (
      <View style={styles.cardList}>
        {paymentMethods.map((method, index) => (
          <Animated.View key={method.id} style={getAnimStyle(index)}>
            <Pressable style={styles.paymentCard} onPress={() => openActionSheet(method)}>
              <IconBackground size="medium" color={colors.primary} opacity={15}>
                <CreditCard size={22} color={colors.primary} />
              </IconBackground>

              <View style={styles.paymentInfo}>
                <View style={styles.paymentHeader}>
                  <Text style={styles.paymentName}>
                    {getCardBrandLabel(method.cardBrand)} ****{method.cardLast4}
                  </Text>
                  {method.isDefault && (
                    <View style={styles.defaultBadge}>
                      <Check size={12} color={colors.success} />
                      <Text style={styles.defaultText}>
                        {t("student.profile.paymentMethods.default")}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={styles.paymentSubtitle}>{formatExpiry(method)}</Text>
              </View>

              <MoreVertical size={20} color={colors.textSecondary} />
            </Pressable>
          </Animated.View>
        ))}
      </View>
    );
  }, [
    error,
    isLoading,
    paymentMethods,
    colors,
    styles,
    t,
    getAnimStyle,
    openActionSheet,
    formatExpiry,
    refetch,
  ]);

  // Memoize bank accounts content
  const renderBankAccountsContent = useMemo(() => {
    if (isLoading) {
      return (
        <View style={styles.cardList}>
          <PaymentCardSkeleton />
        </View>
      );
    }

    if (bankAccounts.length === 0) {
      return (
        <View style={styles.emptyStateSmall}>
          <Text style={styles.emptySubtitle}>
            {t("student.profile.paymentMethods.noBankAccounts")}
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.cardList}>
        {bankAccounts.map((bankAccount) => (
          <Pressable
            key={bankAccount.id}
            style={styles.paymentCard}
            onPress={() => openBankAccountActionSheet(bankAccount)}
          >
            <IconBackground size="medium" color={colors.primary} opacity={15}>
              <Building2 size={22} color={colors.primary} />
            </IconBackground>

            <View style={styles.paymentInfo}>
              <View style={styles.paymentHeader}>
                <Text style={styles.paymentName}>
                  {bankAccount.bankName || t("student.profile.paymentMethods.bankAccount")} ****
                  {bankAccount.ibanLast4}
                </Text>
                {bankAccount.isDefault && (
                  <View style={styles.defaultBadge}>
                    <Check size={12} color={colors.success} />
                    <Text style={styles.defaultText}>
                      {t("student.profile.paymentMethods.default")}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.paymentSubtitle}>
                {t("student.profile.paymentMethods.sepaDirectDebit")}
              </Text>
            </View>

            <MoreVertical size={20} color={colors.textSecondary} />
          </Pressable>
        ))}
      </View>
    );
  }, [isLoading, bankAccounts, colors, styles, t, openBankAccountActionSheet]);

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
    <ScreenContainer scrollable edges={[]} refreshing={isRefetching} onRefresh={refetch}>
      <ScreenHeader
        title={t("student.profile.paymentMethods.title")}
        includeSafeArea={false}
        backButtonEdge
      />

      {/* Cards Section */}
      <View style={[styles.section, styles.firstSection]}>
        <Text style={styles.sectionTitle}>{t("student.profile.paymentMethods.cardsTitle")}</Text>
        {renderCardsContent}
      </View>

      {/* Bank Accounts Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {t("student.profile.paymentMethods.bankAccountsTitle")}
        </Text>
        {renderBankAccountsContent}
      </View>

      {/* Add Payment Method Button */}
      {!isLoading && !error && (
        <Animated.View style={getAnimStyle(paymentMethods.length)}>
          <Pressable style={styles.addButton} onPress={() => setShowAddSheet(true)}>
            <IconBackground size="medium" color={colors.primary} opacity={15}>
              <Plus size={22} color={colors.primary} />
            </IconBackground>
            <View style={styles.addButtonContent}>
              <Text style={styles.addButtonTitle}>
                {t("student.profile.paymentMethods.addTitle")}
              </Text>
              <Text style={styles.addButtonSubtitle}>
                {t("student.profile.paymentMethods.addSubtitle")}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        </Animated.View>
      )}

      {/* Add Payment Method Bottom Sheet */}
      <BottomSheet
        visible={showAddSheet}
        onClose={() => setShowAddSheet(false)}
        title={t("student.profile.paymentMethods.addSheetTitle")}
        showHandle
      >
        <View style={styles.sheetContent}>
          <Text style={styles.sheetSubtitle}>
            {t("student.profile.paymentMethods.addSheetSubtitle")}
          </Text>

          {/* Add Card Option */}
          <Pressable style={styles.sheetOption} onPress={handleAddCard}>
            <IconBackground size="medium" color={colors.primary} opacity={15}>
              <CreditCard size={22} color={colors.primary} />
            </IconBackground>
            <View style={styles.sheetOptionContent}>
              <Text style={styles.sheetOptionTitle}>
                {t("student.profile.paymentMethods.cardOption")}
              </Text>
              <Text style={styles.sheetOptionSubtitle}>
                {t("student.profile.paymentMethods.cardOptionSubtitle")}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>

          {/* Add Bank Account Option */}
          <Pressable style={styles.sheetOption} onPress={handleAddBankAccount}>
            <IconBackground size="medium" color={colors.primary} opacity={15}>
              <Building2 size={22} color={colors.primary} />
            </IconBackground>
            <View style={styles.sheetOptionContent}>
              <Text style={styles.sheetOptionTitle}>
                {t("student.profile.paymentMethods.bankAccountOption")}
              </Text>
              <Text style={styles.sheetOptionSubtitle}>
                {t("student.profile.paymentMethods.bankAccountOptionSubtitle")}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
      </BottomSheet>

      {/* Action Sheet for Selected Payment Method (Card or Bank Account) */}
      <BottomSheet
        visible={showActionSheet}
        onClose={() => {
          setShowActionSheet(false);
          setSelectedMethod(null);
          setSelectedBankAccount(null);
        }}
        title={
          selectedMethod
            ? `${getCardBrandLabel(selectedMethod.cardBrand)} ****${selectedMethod.cardLast4}`
            : selectedBankAccount
              ? `${selectedBankAccount.bankName || t("student.profile.paymentMethods.bankAccount")} ****${selectedBankAccount.ibanLast4}`
              : ""
        }
        showHandle
      >
        <View style={styles.sheetContent}>
          <Text style={styles.sheetSubtitle}>
            {t("student.profile.paymentMethods.actionsTitle")}
          </Text>

          {/* Set Default - only for cards that aren't default */}
          {selectedMethod && !selectedMethod.isDefault && (
            <Pressable
              style={styles.sheetOption}
              onPress={handleSetDefault}
              disabled={setDefaultMutation.isPending}
            >
              <IconBackground size="medium" color={colors.success} opacity={15}>
                <Star size={22} color={colors.success} />
              </IconBackground>
              <View style={styles.sheetOptionContent}>
                <Text style={styles.sheetOptionTitle}>
                  {t("student.profile.paymentMethods.setDefault")}
                </Text>
                <Text style={styles.sheetOptionSubtitle}>
                  {t("student.profile.paymentMethods.setDefaultSubtitle")}
                </Text>
              </View>
            </Pressable>
          )}

          {/* Delete Card */}
          {selectedMethod && (
            <Pressable
              style={styles.sheetOption}
              onPress={handleDeleteMethod}
              disabled={deleteMutation.isPending}
            >
              <IconBackground size="medium" color={colors.error} opacity={15}>
                <Trash2 size={22} color={colors.error} />
              </IconBackground>
              <View style={styles.sheetOptionContent}>
                <Text style={[styles.sheetOptionTitle, { color: colors.error }]}>
                  {t("student.profile.paymentMethods.delete")}
                </Text>
                <Text style={styles.sheetOptionSubtitle}>
                  {t("student.profile.paymentMethods.deleteSubtitle")}
                </Text>
              </View>
            </Pressable>
          )}

          {/* Delete Bank Account */}
          {selectedBankAccount && (
            <Pressable
              style={styles.sheetOption}
              onPress={handleDeleteBankAccount}
              disabled={deleteBankAccountMutation.isPending}
            >
              <IconBackground size="medium" color={colors.error} opacity={15}>
                <Trash2 size={22} color={colors.error} />
              </IconBackground>
              <View style={styles.sheetOptionContent}>
                <Text style={[styles.sheetOptionTitle, { color: colors.error }]}>
                  {t("student.profile.paymentMethods.deleteBankAccount")}
                </Text>
                <Text style={styles.sheetOptionSubtitle}>
                  {t("student.profile.paymentMethods.deleteBankAccountSubtitle")}
                </Text>
              </View>
            </Pressable>
          )}
        </View>
      </BottomSheet>
      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </ScreenContainer>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  section: {
    marginBottom: 24,
  },
  firstSection: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 16,
  },
  cardList: {
    gap: 12,
  },
  paymentCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  paymentInfo: {
    flex: 1,
    marginLeft: 16,
  },
  paymentHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  paymentName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
  },
  defaultBadge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    backgroundColor: colors.success + "15",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  defaultText: {
    fontSize: 11,
    fontWeight: "500" as const,
    color: colors.success,
  },
  paymentSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  addButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed" as const,
  },
  addButtonContent: {
    flex: 1,
    marginLeft: 16,
  },
  addButtonTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.primary,
  },
  addButtonSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  emptyState: {
    alignItems: "center" as const,
    paddingVertical: 40,
    backgroundColor: colors.card,
    borderRadius: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center" as const,
    paddingHorizontal: 32,
  },
  emptyStateSmall: {
    alignItems: "center" as const,
    paddingVertical: 20,
    backgroundColor: colors.surface,
    borderRadius: 12,
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.background,
  },
  // Bottom Sheet Styles
  sheetContent: {
    gap: 16,
  },
  sheetSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  sheetOption: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  sheetOptionContent: {
    flex: 1,
    marginLeft: 16,
  },
  sheetOptionTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
  },
  sheetOptionSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Skeleton Styles
  skeletonIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  skeletonTitle: {
    width: 140,
    height: 16,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginBottom: 8,
  },
  skeletonSubtitle: {
    width: 100,
    height: 13,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
}));
