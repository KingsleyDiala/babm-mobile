/**
 * Pay Invoice Screen
 * Allows student to pay one or multiple invoices with saved payment method
 *
 * Features:
 * - Single invoice payment (via invoiceId param)
 * - Multi-invoice batch payment (via invoiceIds param, comma-separated)
 * - Invoice selection/deselection for batch payments
 * - Payment method selection
 * - Secure payment processing with Stripe SDK
 * - Success/error feedback
 */

import { useCallback, useState, useMemo, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  RefreshControl,
  type LayoutChangeEvent,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  CreditCard,
  Receipt,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Shield,
  Square,
  CheckSquare,
  Check,
  Settings,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import Constants from "expo-constants";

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
    paymentMethodData?: { paymentMethodId?: string };
  },
  options?: {
    setupFutureUsage?: string;
  }
) => Promise<{
  error?: { message: string };
  paymentIntent?: { id: string };
}>;

type StripeSDKModule = {
  useStripe: () => { confirmPayment: StripeConfirmPaymentFn };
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
 * Returns SDK functions or fallback when unavailable
 */
function useStripeInternal(): { confirmPayment: StripeConfirmPaymentFn } {
  // Fallback for when SDK is not available
  const fallbackConfirmPayment: StripeConfirmPaymentFn = useCallback(
    async () => ({ error: { message: "Stripe SDK not available" }, paymentIntent: undefined }),
    []
  );

  if (!loadedStripeModule) {
    return { confirmPayment: fallbackConfirmPayment };
  }

  return loadedStripeModule.useStripe();
}

import { ScreenHeader, Button } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useAuth, useFeedback } from "@/hooks";
import { useStudentPaymentMethods, usePayableInvoices, usePayInvoice } from "@/hooks";
import { useTranslation } from "@/i18n";
import { formatAmount, getCardBrandLabel, formatCardExpiry } from "@/types/stripe";
import { logger } from "@/utils/logger";
import type { SavedPaymentMethod } from "@/types/stripe";

// ============================================
// STYLES
// ============================================

const usePayInvoiceStyles = createThemedStyles((colors) => ({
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
  // Payment Method Card
  paymentMethodCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 2,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
  },
  paymentMethodCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + "08",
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
  checkIcon: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    borderColor: colors.border,
  },
  // Manage Cards Button
  manageCardsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[3],
    gap: spacing[2],
  },
  manageCardsText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.primary,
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
  // Success State
  successContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  successContent: {
    flex: 1,
    padding: spacing[5],
  },
  successIconSection: {
    alignItems: "center",
    paddingTop: spacing[8],
    paddingBottom: spacing[6],
    position: "relative",
  },
  confettiContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  confettiParticle: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  successIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#22C55E",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginTop: spacing[5],
    textAlign: "center",
  },
  // Payment Details Card
  successDetailsCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    marginTop: spacing[6],
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  successDetailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  successDetailHeaderTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  successDetailHeaderAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  successDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
  },
  successDetailLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  successDetailValue: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  successDetailDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing[4],
  },
  successTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  successTotalLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  successTotalValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.success,
  },
  // Payment Method Info
  successPaymentMethodSection: {
    marginTop: spacing[5],
  },
  successPaymentMethodTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: spacing[3],
  },
  successPaymentMethodCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing[3],
  },
  successPaymentMethodIcon: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  successPaymentMethodInfo: {
    flex: 1,
  },
  successPaymentMethodLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  successPaymentMethodDetails: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  successPaymentMethodCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  // Success Footer
  successFooter: {
    padding: spacing[4],
    paddingBottom: spacing[8],
    backgroundColor: colors.background,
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
// COMPONENTS
// ============================================

// Confetti particle colors
const CONFETTI_COLORS = [
  "#FF6B6B", // Red
  "#4ECDC4", // Teal
  "#FFE66D", // Yellow
  "#95E1D3", // Mint
  "#F38181", // Coral
  "#AA96DA", // Purple
  "#FF9671", // Orange
  "#00C9A7", // Green
  "#845EC2", // Violet
  "#FFC75F", // Gold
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

/**
 * Confetti animation component for success celebrations
 */
function Confetti({ isActive }: { isActive: boolean }) {
  const [particles, setParticles] = useState<ConfettiParticle[]>([]);

  useEffect(() => {
    if (!isActive) return;

    // Generate confetti particles
    const newParticles: ConfettiParticle[] = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      x: Math.random() * 300 - 150, // Random X position around center
      y: Math.random() * 100 - 150, // Start above the icon
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)] ?? "#FF6B6B",
      size: Math.random() * 6 + 4, // 4-10px
      rotation: new Animated.Value(0),
      translateY: new Animated.Value(0),
      translateX: new Animated.Value(0),
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0),
    }));

    setParticles(newParticles);

    // Animate each particle
    newParticles.forEach((particle, index) => {
      const delay = index * 30; // Stagger the animations
      const duration = 1500 + Math.random() * 1000;

      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          // Fade in quickly then fade out slowly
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
          // Scale up then shrink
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
          // Fall down
          Animated.timing(particle.translateY, {
            toValue: 200 + Math.random() * 100,
            duration,
            useNativeDriver: true,
          }),
          // Drift sideways
          Animated.timing(particle.translateX, {
            toValue: (Math.random() - 0.5) * 100,
            duration,
            useNativeDriver: true,
          }),
          // Rotate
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

interface PaymentMethodOptionProps {
  method: SavedPaymentMethod;
  isSelected: boolean;
  onSelect: () => void;
}

function PaymentMethodOption({ method, isSelected, onSelect }: PaymentMethodOptionProps) {
  const styles = usePayInvoiceStyles();
  const { colors, iconSizes } = useStyles();

  return (
    <Pressable
      style={[styles.paymentMethodCard, isSelected && styles.paymentMethodCardSelected]}
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
    >
      <View style={styles.paymentMethodIconContainer}>
        <CreditCard size={iconSizes.base} color={colors.primary} />
      </View>

      <View style={styles.paymentMethodInfo}>
        <Text style={styles.paymentMethodLabel}>
          {getCardBrandLabel(method.cardBrand)} ****{method.cardLast4}
        </Text>
        <Text style={styles.paymentMethodExpiry}>
          {formatCardExpiry(method.cardExpMonth, method.cardExpYear)}
        </Text>
      </View>

      {isSelected ? (
        <View style={styles.checkIcon}>
          <CheckCircle size={16} color="#FFFFFF" />
        </View>
      ) : (
        <View style={styles.radioOuter} />
      )}
    </Pressable>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function PayInvoiceScreen() {
  const styles = usePayInvoiceStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();
  // Support both single invoiceId and multiple invoiceIds (comma-separated)
  const { invoiceId, invoiceIds: invoiceIdsParam } = useLocalSearchParams<{
    invoiceId?: string;
    invoiceIds?: string;
  }>();
  const studentId = user?.entityId || null;

  // Feedback hook for showing success/error modals
  const { showError, FeedbackModalComponent } = useFeedback();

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

  // Check if Stripe SDK is available
  const stripeAvailable = isStripeSDKAvailable;

  // Stripe SDK hook - uses wrapper that handles conditional loading
  const { confirmPayment } = useStripeInternal();

  // Local state
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>(initialInvoiceIds);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [hasScrolledToSelected, setHasScrolledToSelected] = useState(false);
  const successScaleAnim = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<ScrollView>(null);
  const invoicePositionsRef = useRef<Map<string, number>>(new Map());

  // Pull-to-refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch data
  const {
    paymentMethods,
    isLoading: loadingMethods,
    refetch: refetchMethods,
  } = useStudentPaymentMethods({
    studentId,
  });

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

  // Get the selected payment method for success screen display
  const selectedPaymentMethod = useMemo(
    () => paymentMethods.find((m) => m.id === selectedMethodId),
    [paymentMethods, selectedMethodId]
  );

  // Auto-select default payment method
  useEffect(() => {
    if (!selectedMethodId && paymentMethods.length > 0) {
      const defaultMethod = paymentMethods.find((m) => m.isDefault);
      setSelectedMethodId(defaultMethod?.id ?? paymentMethods[0]?.id ?? null);
    }
  }, [paymentMethods, selectedMethodId]);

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
  const handleInvoiceLayout = useCallback((invoiceId: string, event: LayoutChangeEvent) => {
    const { y } = event.nativeEvent.layout;
    invoicePositionsRef.current.set(invoiceId, y);
  }, []);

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

  // Handlers
  const handleSelectMethod = useCallback((methodId: string) => {
    Haptics.selectionAsync();
    setSelectedMethodId(methodId);
  }, []);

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
      await Promise.all([refetchMethods(), refetchInvoices()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchMethods, refetchInvoices]);

  const handlePay = useCallback(async () => {
    if (!selectedMethodId || selectedInvoiceIds.length === 0 || totalBalanceDue <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsConfirmingPayment(true);

    try {
      // Step 1: Create PaymentIntent on backend and get client secret
      logger.info("Creating payment intent for invoices", {
        context: { invoiceIds: selectedInvoiceIds, totalAmount: totalBalanceDue },
      });
      const paymentResult = await payInvoice({
        invoiceIds: selectedInvoiceIds,
        paymentMethodId: selectedMethodId,
        amount: totalBalanceDue,
      });

      // Step 2: If backend returns a client secret, confirm with Stripe SDK
      // This handles 3D Secure and other authentication flows
      // Note: The StripeProvider is configured with urlScheme for 3D Secure redirects
      if (paymentResult.clientSecret) {
        // Get the Stripe payment method ID (pm_xxx), not our internal database ID
        const stripePaymentMethodId = selectedPaymentMethod?.stripePaymentMethodId;
        if (!stripePaymentMethodId) {
          logger.warn("Payment method missing Stripe ID", {
            context: { methodId: selectedMethodId },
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
          // Extract error message - Stripe SDK errors can have various structures
          // The error object may be: { code, message, localizedMessage, stripeErrorCode, declineCode }
          // or it could be nested: { error: { message } }
          let errorMessage = t("payments.paymentFailedText");

          if (typeof error === "string") {
            errorMessage = error;
          } else if (typeof error === "object" && error !== null) {
            const err = error as Record<string, unknown>;
            // Try direct properties first
            if (typeof err.message === "string" && err.message) {
              errorMessage = err.message;
            } else if (typeof err.localizedMessage === "string" && err.localizedMessage) {
              errorMessage = err.localizedMessage;
            } else if (typeof err.error === "object" && err.error !== null) {
              // Nested error structure
              const nestedErr = err.error as Record<string, unknown>;
              if (typeof nestedErr.message === "string" && nestedErr.message) {
                errorMessage = nestedErr.message;
              }
            } else {
              // Last resort - try to stringify
              try {
                errorMessage = JSON.stringify(error);
              } catch {
                errorMessage = "Unknown payment error";
              }
            }
          }

          // Use warn instead of error - this is an expected user-facing error, not an app bug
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

      // Payment succeeded
      setPaymentSuccess(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Animate success icon
      Animated.spring(successScaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }).start();
    } catch (error) {
      // Extract error message from various error formats
      let message = t("payments.paymentFailedText");
      if (error instanceof Error) {
        message = error.message;
      } else if (typeof error === "object" && error !== null) {
        // Handle Axios/API error response
        const apiError = error as { response?: { data?: { message?: string } }; message?: string };
        message = apiError.response?.data?.message || apiError.message || message;
      }
      // Use warn instead of error - this is an expected user-facing error, not an app bug
      logger.warn("Payment failed", { context: { error: message } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("payments.paymentFailed"),
        message,
      });
    } finally {
      setIsConfirmingPayment(false);
    }
  }, [
    selectedMethodId,
    selectedInvoiceIds,
    totalBalanceDue,
    payInvoice,
    confirmPayment,
    successScaleAnim,
    t,
    showError,
    selectedPaymentMethod,
  ]);

  const handleDone = useCallback(() => {
    router.back();
  }, []);

  const handleAddCard = useCallback(() => {
    router.push({
      pathname: "/(student)/payments/saved-cards",
      params: { addCard: "true" },
    });
  }, []);

  const handleManageCards = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(student)/payments/saved-cards");
  }, []);

  const isLoading = loadingMethods || loadingInvoices;
  const isProcessing = isPaying || isConfirmingPayment;
  const canPay =
    selectedMethodId && selectedInvoiceIds.length > 0 && totalBalanceDue > 0 && !isProcessing;

  // Stripe SDK not available (Expo Go)
  if (!stripeAvailable) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t("payments.payInvoice")} showBackButton />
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

  // Success State
  if (paymentSuccess) {
    return (
      <View style={styles.successContainer}>
        <ScreenHeader title={t("payments.paymentComplete")} />
        <ScrollView
          style={styles.successContent}
          contentContainerStyle={{ paddingBottom: spacing[4] }}
          showsVerticalScrollIndicator={false}
        >
          {/* Icon Section with Confetti */}
          <View style={styles.successIconSection}>
            {/* Confetti Animation */}
            <Confetti isActive={paymentSuccess} />

            {/* Animated Checkmark */}
            <Animated.View
              style={[styles.successIconCircle, { transform: [{ scale: successScaleAnim }] }]}
            >
              <Check size={48} color="#FFFFFF" strokeWidth={3} />
            </Animated.View>

            {/* Title */}
            <Text style={styles.successTitle}>{t("payments.paymentSuccess")}</Text>
          </View>

          {/* Payment Details Card */}
          <View style={styles.successDetailsCard}>
            {/* Header with Total */}
            <View style={styles.successDetailHeader}>
              <Text style={styles.successDetailHeaderTitle}>{t("payments.paymentDetails")}</Text>
              <Text style={styles.successDetailHeaderAmount}>{formatAmount(totalBalanceDue)}</Text>
            </View>

            {/* Invoice count */}
            <View style={styles.successDetailRow}>
              <Text style={styles.successDetailLabel}>{t("payments.invoicesPaid")}</Text>
              <Text style={styles.successDetailValue}>
                {selectedInvoices.length}{" "}
                {selectedInvoices.length === 1 ? t("payments.invoice") : t("payments.invoices")}
              </Text>
            </View>

            <View style={styles.successDetailDivider} />

            {/* Amount */}
            <View style={styles.successDetailRow}>
              <Text style={styles.successDetailLabel}>{t("payments.amount")}</Text>
              <Text style={styles.successDetailValue}>{formatAmount(totalBalanceDue)}</Text>
            </View>

            {/* Total Row */}
            <View style={styles.successTotalRow}>
              <Text style={styles.successTotalLabel}>{t("payments.total")}</Text>
              <Text style={styles.successTotalValue}>{formatAmount(totalBalanceDue)}</Text>
            </View>
          </View>

          {/* Payment Method Used */}
          {selectedPaymentMethod && (
            <View style={styles.successPaymentMethodSection}>
              <Text style={styles.successPaymentMethodTitle}>{t("payments.paidWith")}</Text>
              <View style={styles.successPaymentMethodCard}>
                <View style={styles.successPaymentMethodIcon}>
                  <CreditCard size={iconSizes.base} color={colors.primary} />
                </View>
                <View style={styles.successPaymentMethodInfo}>
                  <Text style={styles.successPaymentMethodLabel}>
                    {getCardBrandLabel(selectedPaymentMethod.cardBrand)} ****
                    {selectedPaymentMethod.cardLast4}
                  </Text>
                  <Text style={styles.successPaymentMethodDetails}>
                    {formatCardExpiry(
                      selectedPaymentMethod.cardExpMonth,
                      selectedPaymentMethod.cardExpYear
                    )}
                  </Text>
                </View>
                <View style={styles.successPaymentMethodCheck}>
                  <Check size={14} color="#FFFFFF" strokeWidth={3} />
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Footer with Done Button */}
        <View style={styles.successFooter}>
          <Button
            title={t("common.done")}
            variant="solid"
            color="primary"
            size="lg"
            onPress={handleDone}
            fullWidth
          />
        </View>
      </View>
    );
  }

  // No invoices available
  if (!isLoading && selectedInvoices.length === 0 && invoices.length === 0) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t("payments.payInvoice")} showBackButton />
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <AlertCircle size={32} color={colors.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>{t("payments.invoiceNotFound")}</Text>
          <Text style={styles.emptyText}>{t("payments.invoiceNotFoundText")}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title={t("payments.payInvoice")} showBackButton />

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

        {/* Payment Method Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("payments.selectPaymentMethod")}</Text>

          {paymentMethods.length > 0 ? (
            <>
              {paymentMethods.map((method) => (
                <PaymentMethodOption
                  key={method.id}
                  method={method}
                  isSelected={selectedMethodId === method.id}
                  onSelect={() => handleSelectMethod(method.id)}
                />
              ))}
              {/* Manage saved cards button */}
              <Pressable style={styles.manageCardsButton} onPress={handleManageCards}>
                <Settings size={18} color={colors.primary} />
                <Text style={styles.manageCardsText}>{t("payments.manageSavedCards")}</Text>
                <ChevronRight size={16} color={colors.primary} />
              </Pressable>
            </>
          ) : (
            <Pressable style={styles.paymentMethodCard} onPress={handleAddCard}>
              <View style={styles.paymentMethodIconContainer}>
                <CreditCard size={iconSizes.base} color={colors.textSecondary} />
              </View>
              <View style={styles.paymentMethodInfo}>
                <Text style={styles.paymentMethodLabel}>{t("payments.noPaymentMethods")}</Text>
                <Text style={styles.paymentMethodExpiry}>{t("payments.addCardToPayText")}</Text>
              </View>
              <ChevronRight size={iconSizes.sm} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        {/* Security Note */}
        <View style={styles.securityNote}>
          <Shield size={iconSizes.base} color={colors.success} />
          <Text style={styles.securityNoteText}>{t("payments.securityNote")}</Text>
        </View>
      </ScrollView>

      {/* Footer with Pay Button */}
      <View style={styles.footer}>
        <View style={styles.footerAmount}>
          <Text style={styles.footerAmountLabel}>
            {selectedInvoices.length > 1
              ? t("payments.totalForInvoices", { count: selectedInvoices.length })
              : t("payments.total")}
          </Text>
          <Text style={styles.footerAmountValue}>{formatAmount(totalBalanceDue)}</Text>
        </View>

        <Button
          title={isProcessing ? t("payments.processing") : t("payments.payNow")}
          variant="solid"
          color="primary"
          size="lg"
          onPress={handlePay}
          disabled={!canPay}
          loading={isProcessing}
          fullWidth
        />
      </View>

      {/* Feedback Modal */}
      <FeedbackModalComponent />
    </View>
  );
}
