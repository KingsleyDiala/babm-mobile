/**
 * RefundSection Component
 * Displays refund history inline within the lesson detail screen.
 * Only shown when a payment has associated refunds.
 * View-only — refund creation is handled by admins via the web dashboard.
 */

import { View, Text, ActivityIndicator } from "react-native";
import { RotateCcw, CreditCard, Wallet } from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";

import { useTranslation } from "@/i18n";
import { stripeApi } from "@/api/stripe.api";
import { createThemedStyles, useStyles, spacing, borderRadius, primary, semantic } from "@/styles";
import type { StripeRefund, StripeRefundStatus } from "@/types/stripe";

interface RefundSectionProps {
  paymentIntentId: string;
}

const STATUS_COLORS: Record<StripeRefundStatus, string> = {
  SUCCEEDED: semantic.success,
  PENDING: semantic.warning,
  FAILED: semantic.error,
  CANCELED: "#95A5A6",
};

export function RefundSection({ paymentIntentId }: RefundSectionProps) {
  const { t } = useTranslation();
  const styles = useRefundStyles();
  const { colors } = useStyles();

  const { data: refunds, isLoading } = useQuery({
    queryKey: ["refunds", "payment-intent", paymentIntentId],
    queryFn: () => stripeApi.getRefundsForPayment(paymentIntentId),
    staleTime: 60_000,
    enabled: !!paymentIntentId,
  });

  // Don't render anything while loading or if no refunds
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={colors.textSecondary} />
      </View>
    );
  }

  if (!refunds || refunds.length === 0) {
    return null;
  }

  const prefix = "lessonDetail.payment.refunds";

  return (
    <View style={styles.container}>
      {/* Section header */}
      <View style={styles.header}>
        <RotateCcw size={16} color={colors.textSecondary} />
        <Text style={styles.headerTitle}>{t(`${prefix}.title`)}</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>{refunds.length}</Text>
        </View>
      </View>

      {/* Refund cards */}
      {refunds.map((refund) => (
        <RefundCard key={refund.id} refund={refund} t={t} prefix={prefix} styles={styles} />
      ))}
    </View>
  );
}

// --- Refund Card ---

interface RefundCardProps {
  refund: StripeRefund;
  t: (key: string, options?: Record<string, string | number>) => string;
  prefix: string;
  styles: ReturnType<typeof useRefundStyles>;
}

function RefundCard({ refund, t, prefix, styles }: RefundCardProps) {
  const statusColor = STATUS_COLORS[refund.status];
  const isFullRefund = refund.type === "FULL";
  const isToCard = refund.destination === "CARD";

  const formattedAmount = new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: refund.currency || "EUR",
  }).format(typeof refund.amount === "string" ? parseFloat(refund.amount) : refund.amount);

  const formattedDate = refund.created_at
    ? format(parseISO(refund.created_at), "dd.MM.yyyy", { locale: de })
    : "";

  // Map reason to translation key
  const reasonKey =
    refund.reason === "duplicate" ||
    refund.reason === "fraudulent" ||
    refund.reason === "requested_by_customer"
      ? refund.reason
      : null;

  return (
    <View style={styles.card}>
      {/* Top row: type + status */}
      <View style={styles.cardTopRow}>
        <Text style={styles.cardType}>
          {isFullRefund ? t(`${prefix}.fullRefund`) : t(`${prefix}.partialRefund`)}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {t(`${prefix}.status.${refund.status}`)}
          </Text>
        </View>
      </View>

      {/* Amount + destination */}
      <View style={styles.cardAmountRow}>
        <Text style={styles.cardAmount}>{formattedAmount}</Text>
        <View style={styles.destinationChip}>
          {isToCard ? (
            <CreditCard size={12} color={primary.DEFAULT} />
          ) : (
            <Wallet size={12} color={primary.DEFAULT} />
          )}
          <Text style={styles.destinationText}>
            {isToCard ? t(`${prefix}.toCard`) : t(`${prefix}.toBalance`)}
          </Text>
        </View>
      </View>

      {/* Date */}
      {formattedDate && <Text style={styles.cardDate}>{formattedDate}</Text>}

      {/* Reason */}
      {reasonKey && <Text style={styles.cardReason}>{t(`${prefix}.reasons.${reasonKey}`)}</Text>}
      {!reasonKey && refund.reason_text && (
        <Text style={styles.cardReason}>{refund.reason_text}</Text>
      )}
    </View>
  );
}

// --- Styles ---

const useRefundStyles = createThemedStyles((colors) => ({
  container: {
    marginTop: spacing[4],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  loadingContainer: {
    paddingVertical: spacing[2],
    alignItems: "center" as const,
  },

  // Header
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.textSecondary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  countBadge: {
    backgroundColor: `${primary.DEFAULT}20`,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: primary.DEFAULT,
  },

  // Card
  card: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    padding: spacing[3],
    marginBottom: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTopRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: spacing[2],
  },
  cardType: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.text,
  },

  // Status badge
  statusBadge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "500" as const,
  },

  // Amount row
  cardAmountRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    marginBottom: spacing[1],
  },
  cardAmount: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: colors.text,
  },
  destinationChip: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    backgroundColor: `${primary.DEFAULT}10`,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  destinationText: {
    fontSize: 12,
    color: primary.DEFAULT,
    fontWeight: "500" as const,
  },

  // Date & reason
  cardDate: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing[1],
  },
  cardReason: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: "italic" as const,
    marginTop: spacing[1],
  },
}));

export default RefundSection;
