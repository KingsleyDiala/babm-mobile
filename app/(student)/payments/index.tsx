/**
 * Payments Screen
 * Student payment overview with payable invoices and saved cards
 *
 * Features:
 * - View unpaid invoices
 * - Quick pay functionality
 * - Navigate to saved cards management
 * - Payment history summary
 */

import { useCallback, useMemo, useRef } from "react";
import { View, Text, ScrollView, Pressable, RefreshControl, Animated } from "react-native";
import { router } from "expo-router";
import { CreditCard, Receipt, AlertCircle, ChevronRight, Plus, Clock } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { ScreenHeader } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useAuth } from "@/hooks";
import { useStudentPayments, useStripeEnabled } from "@/hooks";
import { useTranslation } from "@/i18n";
import { formatAmount, getCardBrandLabel, formatCardExpiry } from "@/types/stripe";
import type { PayableInvoice, SavedPaymentMethod } from "@/types/stripe";

// ============================================
// STYLES
// ============================================

const usePaymentsStyles = createThemedStyles((colors) => ({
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
  // Balance Card
  balanceCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    padding: spacing[5],
    marginBottom: spacing[5],
  },
  balanceLabel: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
    marginBottom: spacing[1],
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: spacing[2],
  },
  balanceSubtext: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.7)",
  },
  // Section
  section: {
    marginBottom: spacing[5],
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  sectionAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  sectionActionText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.primary,
  },
  // Invoice Card
  invoiceCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  invoiceCardOverdue: {
    borderColor: colors.error,
    borderWidth: 1.5,
  },
  invoiceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing[2],
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  invoiceAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  invoiceDetails: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  invoiceDetailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  invoiceDetailText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  overdueTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    backgroundColor: colors.error + "15",
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  overdueText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.error,
  },
  payButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing[3],
    alignItems: "center",
  },
  payButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  // Payment Method Card
  paymentMethodCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
  },
  paymentMethodIconContainer: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentMethodInfo: {
    flex: 1,
  },
  paymentMethodLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  paymentMethodExpiry: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  defaultBadge: {
    backgroundColor: colors.success + "20",
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  defaultBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.success,
  },
  // Add Card Button
  addCardButton: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
  },
  addCardText: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.primary,
  },
  // Empty State
  emptyState: {
    alignItems: "center",
    padding: spacing[6],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
  },
  emptyStateIcon: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[3],
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[1],
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
  },
  // Disabled State
  disabledContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[6],
  },
  disabledIcon: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[4],
  },
  disabledTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
    textAlign: "center",
  },
  disabledText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    maxWidth: 280,
  },
}));

// ============================================
// COMPONENTS
// ============================================

interface InvoiceCardProps {
  invoice: PayableInvoice;
  onPay: () => void;
}

function InvoiceCard({ invoice, onPay }: InvoiceCardProps) {
  const styles = usePaymentsStyles();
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

  const handlePay = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPay();
  };

  const formattedDate = new Date(invoice.issueDate).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <Animated.View
      style={[
        styles.invoiceCard,
        invoice.isOverdue && styles.invoiceCardOverdue,
        { transform: [{ scale: scaleAnim }] },
      ]}
    >
      <View style={styles.invoiceHeader}>
        <Text style={styles.invoiceNumber}>{invoice.invoiceNumber}</Text>
        <Text style={styles.invoiceAmount}>{formatAmount(invoice.balanceDue)}</Text>
      </View>

      <View style={styles.invoiceDetails}>
        <View style={styles.invoiceDetailItem}>
          <Clock size={iconSizes.sm} color={colors.textSecondary} />
          <Text style={styles.invoiceDetailText}>{formattedDate}</Text>
        </View>

        {invoice.isOverdue && (
          <View style={styles.overdueTag}>
            <AlertCircle size={12} color={colors.error} />
            <Text style={styles.overdueText}>{t("payments.overdue")}</Text>
          </View>
        )}
      </View>

      <Pressable
        style={styles.payButton}
        onPress={handlePay}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={t("payments.payNow")}
      >
        <Text style={styles.payButtonText}>{t("payments.payNow")}</Text>
      </Pressable>
    </Animated.View>
  );
}

interface PaymentMethodCardProps {
  method: SavedPaymentMethod;
  onPress: () => void;
}

function PaymentMethodCard({ method, onPress }: PaymentMethodCardProps) {
  const styles = usePaymentsStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();

  return (
    <Pressable style={styles.paymentMethodCard} onPress={onPress} accessibilityRole="button">
      <View style={styles.paymentMethodIconContainer}>
        <CreditCard size={iconSizes.base} color={colors.primary} />
      </View>

      <View style={styles.paymentMethodInfo}>
        <Text style={styles.paymentMethodLabel}>
          {getCardBrandLabel(method.cardBrand)} ****{method.cardLast4}
        </Text>
        <Text style={styles.paymentMethodExpiry}>
          {t("payments.expires")} {formatCardExpiry(method.cardExpMonth, method.cardExpYear)}
        </Text>
      </View>

      {method.isDefault && (
        <View style={styles.defaultBadge}>
          <Text style={styles.defaultBadgeText}>{t("payments.default")}</Text>
        </View>
      )}

      <ChevronRight size={iconSizes.sm} color={colors.textSecondary} />
    </Pressable>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function PaymentsScreen() {
  const styles = usePaymentsStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();
  const studentId = user?.entityId || null;

  // Check if Stripe is enabled
  const { isEnabled: stripeEnabled, isLoading: stripeLoading } = useStripeEnabled();

  // Fetch payment data
  const {
    paymentMethods,
    payableInvoices,
    totalBalance,
    isLoadingPaymentMethods,
    isLoadingInvoices,
    refetchAll,
  } = useStudentPayments({ studentId, enabled: stripeEnabled });

  const isLoading = isLoadingPaymentMethods || isLoadingInvoices || stripeLoading;

  // Handlers
  const handlePayInvoice = useCallback((invoiceId: string) => {
    router.push({
      pathname: "/(student)/payments/pay-invoice",
      params: { invoiceId },
    });
  }, []);

  const handleManageCards = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(student)/payments/saved-cards");
  }, []);

  const handleAddCard = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/(student)/payments/saved-cards",
      params: { addCard: "true" },
    });
  }, []);

  // Memoized values
  const displayedPaymentMethods = useMemo(() => paymentMethods.slice(0, 2), [paymentMethods]);

  const hasMoreCards = useMemo(() => paymentMethods.length > 2, [paymentMethods]);

  // If Stripe is not enabled, show disabled state
  if (!stripeLoading && !stripeEnabled) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t("payments.title")} showBackButton />
        <View style={styles.disabledContainer}>
          <View style={styles.disabledIcon}>
            <CreditCard size={36} color={colors.textSecondary} />
          </View>
          <Text style={styles.disabledTitle}>{t("payments.notAvailableTitle")}</Text>
          <Text style={styles.disabledText}>{t("payments.notAvailableText")}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title={t("payments.title")} showBackButton />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetchAll}
            tintColor={colors.primary}
          />
        }
      >
        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>{t("payments.openBalance")}</Text>
          <Text style={styles.balanceAmount}>{formatAmount(totalBalance)}</Text>
          <Text style={styles.balanceSubtext}>
            {t("payments.openInvoices", { count: payableInvoices.length })}
          </Text>
        </View>

        {/* Payable Invoices Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t("payments.openInvoicesTitle")}</Text>
          </View>

          {payableInvoices.length > 0 ? (
            payableInvoices.map((invoice) => (
              <InvoiceCard
                key={invoice.id}
                invoice={invoice}
                onPay={() => handlePayInvoice(invoice.id)}
              />
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyStateIcon}>
                <Receipt size={iconSizes.lg} color={colors.primary} />
              </View>
              <Text style={styles.emptyStateTitle}>{t("payments.noOpenInvoices")}</Text>
              <Text style={styles.emptyStateText}>{t("payments.noOpenInvoicesText")}</Text>
            </View>
          )}
        </View>

        {/* Payment Methods Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t("payments.paymentMethods")}</Text>
            {paymentMethods.length > 0 && (
              <Pressable
                style={styles.sectionAction}
                onPress={handleManageCards}
                accessibilityRole="button"
              >
                <Text style={styles.sectionActionText}>{t("payments.manage")}</Text>
                <ChevronRight size={iconSizes.sm} color={colors.primary} />
              </Pressable>
            )}
          </View>

          {displayedPaymentMethods.map((method) => (
            <PaymentMethodCard key={method.id} method={method} onPress={handleManageCards} />
          ))}

          {hasMoreCards && (
            <Pressable style={styles.sectionAction} onPress={handleManageCards}>
              <Text style={styles.sectionActionText}>
                +{paymentMethods.length - 2} {t("payments.moreCards")}
              </Text>
            </Pressable>
          )}

          <Pressable
            style={styles.addCardButton}
            onPress={handleAddCard}
            accessibilityRole="button"
            accessibilityLabel={t("payments.addCard")}
          >
            <Plus size={iconSizes.base} color={colors.primary} />
            <Text style={styles.addCardText}>{t("payments.addCard")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
