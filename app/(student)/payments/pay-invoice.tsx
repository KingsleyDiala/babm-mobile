/**
 * Pay Invoice Screen
 * Step 1 of the payment flow - Invoice selection
 *
 * Features:
 * - Single invoice payment (via invoiceId param)
 * - Multi-invoice batch payment (via invoiceIds param, comma-separated)
 * - Invoice selection/deselection for batch payments
 * - Navigate to payment method selection screen
 */

import { useCallback, useState, useMemo, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  type LayoutChangeEvent,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Receipt, AlertCircle, Shield, Square, CheckSquare } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { BlurredHeaderScreen, Button, LoadingScreen } from "@/components/ui";
import { CouponInput } from "@/components/payment";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useAuth, useRequireStripeEnabled } from "@/hooks";
import { usePayableInvoices } from "@/hooks";
import { useCouponValidation } from "@/hooks/useCouponValidation";
import { useTranslation } from "@/i18n";
import { formatAmount } from "@/types/stripe";

// ============================================
// STYLES
// ============================================

const usePayInvoiceStyles = createThemedStyles((colors) => ({
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: spacing[10],
  },
  // Invoice Summary
  invoiceSummary: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing[5],
    marginBottom: spacing[5],
    borderWidth: 1,
    borderColor: colors.border,
  },
  invoiceHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  invoiceIconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  invoiceInfo: {
    flex: 1,
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  invoiceDate: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  invoiceDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing[3],
  },
  invoiceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing[2],
  },
  invoiceLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  invoiceValue: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  invoiceTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing[3],
    marginTop: spacing[2],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  invoiceTotalLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  invoiceTotalValue: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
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
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[3],
  },
  selectAllText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.primary,
  },
  // Invoice Selection Card (multi-invoice mode)
  invoiceSelectionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[2],
    borderWidth: 2,
    borderColor: colors.border,
    gap: spacing[3],
  },
  invoiceSelectionCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + "08",
  },
  invoiceCheckbox: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  invoiceSelectionInfo: {
    flex: 1,
  },
  invoiceSelectionNumber: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  invoiceSelectionDate: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  invoiceSelectionAmount: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  invoiceSelectionAmountSelected: {
    color: colors.primary,
  },
  invoiceTotalCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.primary + "10",
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginTop: spacing[2],
    marginBottom: spacing[6],
    borderWidth: 1,
    borderColor: colors.primary + "30",
  },
  // Security Note
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.surface,
    padding: spacing[3],
    borderRadius: borderRadius.md,
    marginBottom: spacing[5],
  },
  securityNoteText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  // Footer
  footer: {
    padding: spacing[4],
    paddingBottom: spacing[8],
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerAmount: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[4],
  },
  footerAmountLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  footerAmountValue: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
  },
  // Empty State
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[6],
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[4],
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
  },
}));

// ============================================
// MAIN COMPONENT
// ============================================

export default function PayInvoiceScreen() {
  const styles = usePayInvoiceStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();

  // Protect screen - redirect if Stripe is disabled
  const { isAllowed, isChecking } = useRequireStripeEnabled();

  // Support both single invoiceId and multiple invoiceIds (comma-separated)
  const { invoiceId, invoiceIds: invoiceIdsParam } = useLocalSearchParams<{
    invoiceId?: string;
    invoiceIds?: string;
  }>();
  const studentId = user?.entityId || null;

  // Parse invoice IDs from params
  const initialInvoiceIds = useMemo(() => {
    if (invoiceIdsParam) {
      return invoiceIdsParam.split(",").filter(Boolean);
    }
    if (invoiceId) {
      return [invoiceId];
    }
    return [];
  }, [invoiceId, invoiceIdsParam]);

  // Local state
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>(initialInvoiceIds);
  const [hasScrolledToSelected, setHasScrolledToSelected] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const invoicePositionsRef = useRef<Map<string, number>>(new Map());

  // Pull-to-refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch invoices
  const {
    invoices,
    isLoading: loadingInvoices,
    refetch: refetchInvoices,
  } = usePayableInvoices({
    studentId,
  });

  // Get selected invoices (filter payable invoices by selected IDs)
  const selectedInvoices = useMemo(
    () => invoices.filter((inv) => selectedInvoiceIds.includes(inv.id)),
    [invoices, selectedInvoiceIds]
  );

  // Calculate total balance due for selected invoices
  const totalBalanceDue = useMemo(
    () => selectedInvoices.reduce((sum, inv) => sum + inv.balanceDue, 0),
    [selectedInvoices]
  );

  // Coupon validation hook
  const {
    couponData: appliedCoupon,
    couponCode,
    setCouponCode,
    isValidating: isCouponValidating,
    error: couponError,
    validate: validateCoupon,
    removeCoupon,
  } = useCouponValidation({
    studentId,
    purchaseAmount: totalBalanceDue,
  });

  // Effective total after coupon discount
  const effectiveTotal = useMemo(
    () => Math.max(0, totalBalanceDue - (appliedCoupon?.discountAmount ?? 0)),
    [totalBalanceDue, appliedCoupon]
  );

  // Check if this is multi-invoice mode (more than 1 invoice passed in params)
  const isMultiInvoiceMode = initialInvoiceIds.length > 1 || invoices.length > 1;

  // Check if all invoices are selected
  const allSelected = useMemo(
    () => invoices.length > 0 && selectedInvoiceIds.length === invoices.length,
    [invoices.length, selectedInvoiceIds.length]
  );

  // For single invoice mode, keep backward compatibility
  const invoice = useMemo(
    () => (selectedInvoices.length === 1 ? selectedInvoices[0] : null),
    [selectedInvoices]
  );

  // Scroll to selected invoice when data loads (for deep links / navigation with specific invoiceId)
  useEffect(() => {
    if (
      hasScrolledToSelected ||
      !isMultiInvoiceMode ||
      invoices.length === 0 ||
      initialInvoiceIds.length === 0
    ) {
      return;
    }

    // Wait a bit for layout to complete, then scroll to the first selected invoice
    const timeoutId = setTimeout(() => {
      const targetInvoiceId = initialInvoiceIds[0];
      if (!targetInvoiceId) return;

      const targetPosition = invoicePositionsRef.current.get(targetInvoiceId);

      if (targetPosition !== undefined && scrollViewRef.current) {
        // Scroll to position with some offset for better visibility
        scrollViewRef.current.scrollTo({
          y: Math.max(0, targetPosition - 100),
          animated: true,
        });
        setHasScrolledToSelected(true);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [invoices.length, initialInvoiceIds, isMultiInvoiceMode, hasScrolledToSelected]);

  // Handler to track invoice item positions
  const handleInvoiceLayout = useCallback((invoiceIdToTrack: string, event: LayoutChangeEvent) => {
    const { y } = event.nativeEvent.layout;
    invoicePositionsRef.current.set(invoiceIdToTrack, y);
  }, []);

  // Handlers
  const handleToggleInvoice = useCallback((invoiceIdToToggle: string) => {
    Haptics.selectionAsync();
    setSelectedInvoiceIds((prev) => {
      if (prev.includes(invoiceIdToToggle)) {
        // Don't allow deselecting the last invoice
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== invoiceIdToToggle);
      }
      return [...prev, invoiceIdToToggle];
    });
  }, []);

  const handleToggleSelectAll = useCallback(() => {
    Haptics.selectionAsync();
    if (allSelected) {
      // Deselect all except first (must have at least one selected)
      const firstInvoice = invoices[0];
      setSelectedInvoiceIds(firstInvoice ? [firstInvoice.id] : []);
    } else {
      // Select all
      setSelectedInvoiceIds(invoices.map((inv) => inv.id));
    }
  }, [invoices, allSelected]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetchInvoices();
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchInvoices]);

  const handleContinueToPayment = useCallback(() => {
    if (selectedInvoiceIds.length === 0 || totalBalanceDue <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Navigate to payment method selection screen
    router.push({
      pathname: "/(student)/payments/select-payment-method",
      params: {
        invoiceIds: selectedInvoiceIds.join(","),
        totalAmount: effectiveTotal.toString(),
        ...(appliedCoupon
          ? {
              couponCode: appliedCoupon.code,
              couponDiscountAmount: appliedCoupon.discountAmount.toString(),
            }
          : {}),
      },
    });
  }, [selectedInvoiceIds, totalBalanceDue, effectiveTotal, appliedCoupon]);

  const isLoading = loadingInvoices;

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

  // No invoices available
  if (!isLoading && selectedInvoices.length === 0 && invoices.length === 0) {
    return (
      <BlurredHeaderScreen
        title={t("payments.payInvoice")}
        onBack={() => router.back()}
        scrollable={false}
      >
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <AlertCircle size={32} color={colors.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>{t("payments.invoiceNotFound")}</Text>
          <Text style={styles.emptyText}>{t("payments.invoiceNotFoundText")}</Text>
        </View>
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen
      title={t("payments.payInvoice")}
      onBack={() => router.back()}
      scrollable={false}
      contentPadding={0}
    >
      <ScrollView
        ref={scrollViewRef}
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Invoice Selection / Summary */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {isMultiInvoiceMode ? t("payments.selectInvoices") : t("payments.invoiceSummary")}
            </Text>
            {isMultiInvoiceMode && invoices.length > 1 && (
              <Pressable onPress={handleToggleSelectAll}>
                <Text style={styles.selectAllText}>
                  {allSelected ? t("payments.deselectAll") : t("payments.selectAll")}
                </Text>
              </Pressable>
            )}
          </View>

          {/* Single Invoice Mode - Detailed View */}
          {!isMultiInvoiceMode && invoice && (
            <View style={styles.invoiceSummary}>
              <View style={styles.invoiceHeader}>
                <View style={styles.invoiceIconContainer}>
                  <Receipt size={iconSizes.lg} color={colors.primary} />
                </View>
                <View style={styles.invoiceInfo}>
                  <Text style={styles.invoiceNumber}>{invoice.invoiceNumber}</Text>
                  <Text style={styles.invoiceDate}>
                    {new Date(invoice.issueDate).toLocaleDateString("de-DE")}
                  </Text>
                </View>
              </View>

              <View style={styles.invoiceDivider} />

              <View style={styles.invoiceRow}>
                <Text style={styles.invoiceLabel}>{t("payments.totalAmount")}</Text>
                <Text style={styles.invoiceValue}>{formatAmount(invoice.totalAmount)}</Text>
              </View>

              <View style={styles.invoiceRow}>
                <Text style={styles.invoiceLabel}>{t("payments.amountPaid")}</Text>
                <Text style={styles.invoiceValue}>{formatAmount(invoice.amountPaid)}</Text>
              </View>

              <View style={styles.invoiceTotalRow}>
                <Text style={styles.invoiceTotalLabel}>{t("payments.balanceDue")}</Text>
                <Text style={styles.invoiceTotalValue}>{formatAmount(invoice.balanceDue)}</Text>
              </View>
            </View>
          )}

          {/* Multi-Invoice Mode - List with checkboxes */}
          {isMultiInvoiceMode &&
            invoices.map((inv) => {
              const isSelected = selectedInvoiceIds.includes(inv.id);
              return (
                <View key={inv.id} onLayout={(e) => handleInvoiceLayout(inv.id, e)}>
                  <Pressable
                    style={[
                      styles.invoiceSelectionCard,
                      isSelected && styles.invoiceSelectionCardSelected,
                    ]}
                    onPress={() => handleToggleInvoice(inv.id)}
                  >
                    <View style={styles.invoiceCheckbox}>
                      {isSelected ? (
                        <CheckSquare size={22} color={colors.primary} />
                      ) : (
                        <Square size={22} color={colors.textSecondary} />
                      )}
                    </View>
                    <View style={styles.invoiceSelectionInfo}>
                      <Text style={styles.invoiceSelectionNumber}>{inv.invoiceNumber}</Text>
                      <Text style={styles.invoiceSelectionDate}>
                        {new Date(inv.issueDate).toLocaleDateString("de-DE")}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.invoiceSelectionAmount,
                        isSelected && styles.invoiceSelectionAmountSelected,
                      ]}
                    >
                      {formatAmount(inv.balanceDue)}
                    </Text>
                  </Pressable>
                </View>
              );
            })}

          {/* Total for multi-invoice mode */}
          {isMultiInvoiceMode && selectedInvoices.length > 0 && (
            <View style={styles.invoiceTotalCard}>
              <Text style={styles.invoiceTotalLabel}>
                {t("payments.selectedTotal", { count: selectedInvoices.length })}
              </Text>
              <Text style={styles.invoiceTotalValue}>{formatAmount(totalBalanceDue)}</Text>
            </View>
          )}
        </View>

        {/* Coupon Input */}
        {selectedInvoices.length > 0 && (
          <CouponInput
            couponCode={couponCode}
            onChangeCouponCode={setCouponCode}
            appliedCoupon={appliedCoupon}
            isValidating={isCouponValidating}
            error={couponError}
            onApply={validateCoupon}
            onRemove={removeCoupon}
          />
        )}

        {/* Security Note */}
        <View style={styles.securityNote}>
          <Shield size={iconSizes.base} color={colors.success} />
          <Text style={styles.securityNoteText}>{t("payments.securityNote")}</Text>
        </View>
      </ScrollView>

      {/* Footer with Continue Button */}
      <View style={styles.footer}>
        <View style={styles.footerAmount}>
          <Text style={styles.footerAmountLabel}>
            {selectedInvoices.length > 1
              ? t("payments.totalForInvoices", { count: selectedInvoices.length })
              : t("payments.total")}
          </Text>
          <Text style={styles.footerAmountValue}>{formatAmount(effectiveTotal)}</Text>
        </View>

        <Button
          title={t("common.continue")}
          variant="solid"
          color="primary"
          size="lg"
          onPress={handleContinueToPayment}
          disabled={selectedInvoiceIds.length === 0 || effectiveTotal <= 0}
          fullWidth
        />
      </View>
    </BlurredHeaderScreen>
  );
}
