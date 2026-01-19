/**
 * Invoices Screen
 * Display student invoices with status filtering and PDF download
 */

import { View, Text, Pressable, Animated, Alert } from "react-native";
import { useRef, useEffect, useCallback, useState } from "react";
import * as Haptics from "expo-haptics";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";
import {
  Receipt,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Download,
  Calendar,
  Wallet,
  CreditCard,
} from "lucide-react-native";

import { useTranslation, getCurrentLocale } from "@/i18n";
import { ScreenContainer, ScreenHeader, IconBackground, EmptyState } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { useStudentInvoices } from "@/hooks";
import type { Invoice, InvoiceStatus, InvoiceType } from "@/types/invoice";
import { formatCurrency } from "@/types/invoice";

/**
 * Invoice Card Skeleton
 */
function InvoiceCardSkeleton() {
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
    <Animated.View style={[styles.invoiceCard, { opacity: shimmerAnim }]}>
      <View style={styles.skeletonIcon} />
      <View style={styles.invoiceInfo}>
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonAmount} />
        <View style={styles.skeletonStatus} />
      </View>
    </Animated.View>
  );
}

export default function InvoicesScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  // Fetch invoices
  const {
    invoices,
    unpaidInvoices,
    overdueInvoices,
    totalCount,
    isLoading,
    isFetching,
    refetch,
    downloadInvoice,
    isDownloading,
  } = useStudentInvoices({ limit: 50 });

  // Animation values for staggered entry
  const cardAnimations = useRef<Animated.Value[]>([]).current;

  // Update animations array when invoices change
  useEffect(() => {
    const needed = invoices.length - cardAnimations.length;
    if (needed > 0) {
      for (let i = 0; i < needed; i++) {
        cardAnimations.push(new Animated.Value(0));
      }
    }
  }, [invoices.length, cardAnimations]);

  // Trigger animations when loading completes
  useEffect(() => {
    if (!isLoading && invoices.length > 0) {
      const animations = cardAnimations.slice(0, invoices.length).map((anim, index) =>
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
  }, [isLoading, invoices.length, cardAnimations]);

  // Get icon for invoice type
  const getInvoiceIcon = useCallback((type: InvoiceType, color: string) => {
    const iconSize = 22;
    const iconMap: Record<InvoiceType, React.ReactNode> = {
      REGISTRATION: <CreditCard size={iconSize} color={color} />,
      ADVANCE_PAYMENT: <Wallet size={iconSize} color={color} />,
      SERVICE: <Receipt size={iconSize} color={color} />,
      CREDIT_NOTE: <FileText size={iconSize} color={color} />,
      STATEMENT: <FileText size={iconSize} color={color} />,
    };
    return iconMap[type] || <Receipt size={iconSize} color={color} />;
  }, []);

  // Get icon color based on invoice status
  const getInvoiceIconColor = useCallback(
    (status: InvoiceStatus): string => {
      const colorMap: Record<InvoiceStatus, string> = {
        DRAFT: colors.textSecondary,
        SENT: colors.info,
        PAID: colors.success,
        PARTIALLY_PAID: colors.warning,
        OVERDUE: colors.error,
        VOID: colors.textSecondary,
        CANCELLED: colors.textSecondary,
      };
      return colorMap[status] || colors.primary;
    },
    [colors]
  );

  // Get status badge config
  const getStatusConfig = useCallback(
    (status: InvoiceStatus) => {
      const statusConfigs: Record<
        InvoiceStatus,
        { label: string; color: string; icon: typeof CheckCircle }
      > = {
        DRAFT: {
          label: t("invoices.status.draft"),
          color: colors.textSecondary,
          icon: Clock,
        },
        SENT: {
          label: t("invoices.status.sent"),
          color: colors.info,
          icon: FileText,
        },
        PAID: {
          label: t("invoices.status.paid"),
          color: colors.success,
          icon: CheckCircle,
        },
        PARTIALLY_PAID: {
          label: t("invoices.status.partiallyPaid"),
          color: colors.warning,
          icon: Clock,
        },
        OVERDUE: {
          label: t("invoices.status.overdue"),
          color: colors.error,
          icon: AlertCircle,
        },
        VOID: {
          label: t("invoices.status.void"),
          color: colors.textSecondary,
          icon: XCircle,
        },
        CANCELLED: {
          label: t("invoices.status.cancelled"),
          color: colors.textSecondary,
          icon: XCircle,
        },
      };
      return statusConfigs[status] || statusConfigs.DRAFT;
    },
    [t, colors]
  );

  // Format invoice date
  const formatInvoiceDate = useCallback(
    (dateStr: string | null) => {
      if (!dateStr) return "";
      try {
        return format(parseISO(dateStr), "dd. MMM yyyy", { locale: dateLocale });
      } catch {
        return "";
      }
    },
    [dateLocale]
  );

  const getAnimStyle = (index: number) => {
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
  };

  // Invoice card press handler
  const handleInvoicePress = useCallback(
    async (invoice: Invoice) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedInvoice(invoice);

      try {
        await downloadInvoice(invoice);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert(
          locale === "de" ? "Fehler" : "Error",
          error instanceof Error ? error.message : t("invoices.downloadFailed")
        );
      } finally {
        setSelectedInvoice(null);
      }
    },
    [downloadInvoice, locale, t]
  );

  // Combined refresh handler
  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Show empty state only if invoice list is empty
  const hasNoInvoices = !isLoading && invoices.length === 0;

  // Combined loading/fetching state
  const isRefreshing = isFetching && !isLoading;

  return (
    <ScreenContainer scrollable edges={[]} refreshing={isRefreshing} onRefresh={handleRefresh}>
      <ScreenHeader title={t("invoices.title")} includeSafeArea={false} />

      {/* Summary Section */}
      {!isLoading && invoices.length > 0 && (
        <View style={styles.summarySection}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>{t("invoices.summary.total")}</Text>
                <Text style={styles.summaryValue}>{totalCount}</Text>
              </View>
              {unpaidInvoices.length > 0 && (
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>{t("invoices.summary.unpaid")}</Text>
                  <Text style={[styles.summaryValue, { color: colors.warning }]}>
                    {unpaidInvoices.length}
                  </Text>
                </View>
              )}
              {overdueInvoices.length > 0 && (
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>{t("invoices.summary.overdue")}</Text>
                  <Text style={[styles.summaryValue, { color: colors.error }]}>
                    {overdueInvoices.length}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Empty State */}
      {hasNoInvoices && (
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={<Receipt size={48} color={colors.textSecondary} />}
            title={t("invoices.noInvoices")}
            description={t("invoices.noInvoicesDescription")}
          />
        </View>
      )}

      {/* Overdue Section */}
      {overdueInvoices.length > 0 && !isLoading && (
        <View style={styles.overdueSection}>
          <View style={styles.alertSection}>
            <View style={styles.alertHeader}>
              <AlertCircle size={18} color={colors.error} />
              <Text style={styles.alertTitle}>{t("invoices.overdueAlert")}</Text>
            </View>
            <Text style={styles.alertSubtitle}>{t("invoices.overdueAlertDescription")}</Text>
          </View>
        </View>
      )}

      {/* Invoice List */}
      {(invoices.length > 0 || isLoading) && (
        <View style={[styles.section, styles.firstSection]}>
          <Text style={styles.sectionTitle}>{t("invoices.allInvoices")}</Text>

          <View style={styles.invoiceList}>
            {isLoading
              ? Array.from({ length: 4 }).map((_, index) => <InvoiceCardSkeleton key={index} />)
              : invoices.map((invoice, index) => {
                  const statusConfig = getStatusConfig(invoice.status);
                  const StatusIcon = statusConfig.icon;
                  const iconColor = getInvoiceIconColor(invoice.status);
                  const isOverdue = invoice.status === "OVERDUE";
                  const isCurrentlyDownloading =
                    isDownloading && selectedInvoice?.id === invoice.id;

                  return (
                    <Animated.View key={invoice.id} style={getAnimStyle(index)}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.invoiceCard,
                          isOverdue && styles.invoiceCardOverdue,
                          pressed && styles.invoiceCardPressed,
                        ]}
                        onPress={() => handleInvoicePress(invoice)}
                        disabled={isDownloading}
                      >
                        <IconBackground size="medium" color={iconColor} opacity={15}>
                          {getInvoiceIcon(invoice.invoice_type, iconColor)}
                        </IconBackground>

                        <View style={styles.invoiceInfo}>
                          <Text style={styles.invoiceNumber} numberOfLines={1}>
                            {invoice.invoice_number}
                          </Text>
                          <Text style={styles.invoiceAmount}>
                            {formatCurrency(invoice.total_amount)}
                          </Text>
                          <View style={styles.invoiceMeta}>
                            <View
                              style={[
                                styles.statusBadge,
                                { backgroundColor: statusConfig.color + "15" },
                              ]}
                            >
                              <StatusIcon size={12} color={statusConfig.color} />
                              <Text style={[styles.statusText, { color: statusConfig.color }]}>
                                {statusConfig.label}
                              </Text>
                            </View>
                            {invoice.issue_date && (
                              <View style={styles.dateRow}>
                                <Calendar size={12} color={colors.textSecondary} />
                                <Text style={styles.dateText}>
                                  {formatInvoiceDate(invoice.issue_date)}
                                </Text>
                              </View>
                            )}
                          </View>
                          {invoice.balance_due !== "0" &&
                            invoice.status !== "PAID" &&
                            invoice.status !== "VOID" && (
                              <View style={styles.balanceRow}>
                                <Text style={styles.balanceLabel}>{t("invoices.balanceDue")}:</Text>
                                <Text
                                  style={[
                                    styles.balanceValue,
                                    isOverdue && { color: colors.error },
                                  ]}
                                >
                                  {formatCurrency(invoice.balance_due)}
                                </Text>
                              </View>
                            )}
                        </View>

                        {isCurrentlyDownloading ? (
                          <View style={styles.downloadingIndicator}>
                            <Text style={styles.downloadingText}>...</Text>
                          </View>
                        ) : (
                          <Download size={20} color={colors.textSecondary} />
                        )}
                      </Pressable>
                    </Animated.View>
                  );
                })}
          </View>
        </View>
      )}
    </ScreenContainer>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  section: {
    marginBottom: 24,
  },
  overdueSection: {
    marginTop: 8,
    marginBottom: 24,
  },
  firstSection: {},
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    paddingTop: 100,
  },
  summarySection: {
    marginTop: 8,
    marginBottom: 8,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: "row" as const,
    justifyContent: "space-around" as const,
  },
  summaryItem: {
    alignItems: "center" as const,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: colors.text,
  },
  alertSection: {
    backgroundColor: colors.error + "10",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  alertHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    marginBottom: 4,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.error,
  },
  alertSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginLeft: 26,
  },
  invoiceList: {
    gap: 12,
  },
  invoiceCard: {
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
  invoiceCardOverdue: {
    borderWidth: 1,
    borderColor: colors.error + "40",
  },
  invoiceCardPressed: {
    opacity: 0.7,
  },
  invoiceInfo: {
    flex: 1,
    marginLeft: 16,
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 4,
  },
  invoiceAmount: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: colors.text,
    marginBottom: 8,
  },
  invoiceMeta: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
    flexWrap: "wrap" as const,
  },
  statusBadge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "500" as const,
  },
  dateRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
  },
  dateText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  balanceRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    marginTop: 8,
  },
  balanceLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  balanceValue: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.warning,
  },
  downloadingIndicator: {
    width: 20,
    height: 20,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },
  downloadingText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  // Skeleton Styles
  skeletonIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  skeletonTitle: {
    width: 120,
    height: 16,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginBottom: 8,
  },
  skeletonAmount: {
    width: 80,
    height: 20,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginBottom: 8,
  },
  skeletonStatus: {
    width: 60,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.border,
  },
}));
