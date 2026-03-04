/**
 * LeaveBalanceCard Component
 * Displays annual vacation balance with a visual progress indicator
 */

import { View, Text } from "react-native";
import { Calendar, Clock, CheckCircle, Hourglass } from "lucide-react-native";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { SkeletonBox, SkeletonText } from "@/components/ui/Skeleton";
import { useTranslation } from "@/i18n";
import type { LeaveBalance } from "@/types/leave-request";

// ============================================================================
// Types
// ============================================================================

interface LeaveBalanceCardProps {
  /** Leave balance data */
  balance: LeaveBalance;
}

// ============================================================================
// Component
// ============================================================================

export function LeaveBalanceCard({ balance }: LeaveBalanceCardProps) {
  const styles = useBalanceStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();

  const usedPercentage =
    balance.annual_vacation_days > 0
      ? Math.min((balance.used_days / balance.annual_vacation_days) * 100, 100)
      : 0;

  const pendingPercentage =
    balance.annual_vacation_days > 0
      ? Math.min((balance.pending_days / balance.annual_vacation_days) * 100, 100)
      : 0;

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Calendar size={iconSizes.sm} color={colors.primary} />
          <Text style={styles.title}>{t("instructor.vacation.balance.title")}</Text>
        </View>
        <Text style={styles.yearLabel}>{balance.year}</Text>
      </View>

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressUsed, { width: `${usedPercentage}%` }]} />
          <View style={[styles.progressPending, { width: `${pendingPercentage}%` }]} />
        </View>
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: `${colors.primary}15` }]}>
            <Calendar size={14} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.statValue}>{balance.annual_vacation_days}</Text>
            <Text style={styles.statLabel}>{t("instructor.vacation.balance.annual")}</Text>
          </View>
        </View>

        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: `${colors.success}15` }]}>
            <CheckCircle size={14} color={colors.success} />
          </View>
          <View>
            <Text style={styles.statValue}>{balance.used_days}</Text>
            <Text style={styles.statLabel}>{t("instructor.vacation.balance.used")}</Text>
          </View>
        </View>

        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: `${colors.warning}15` }]}>
            <Hourglass size={14} color={colors.warning} />
          </View>
          <View>
            <Text style={styles.statValue}>{balance.pending_days}</Text>
            <Text style={styles.statLabel}>{t("instructor.vacation.balance.pending")}</Text>
          </View>
        </View>

        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: `${colors.primary}15` }]}>
            <Clock size={14} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {balance.remaining_days}
            </Text>
            <Text style={styles.statLabel}>{t("instructor.vacation.balance.remaining")}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// ============================================================================
// Skeleton
// ============================================================================

export function LeaveBalanceCardSkeleton() {
  const styles = useBalanceStyles();
  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <SkeletonBox width={18} height={18} borderRadius={4} />
          <SkeletonText width={120} height={16} />
        </View>
        <SkeletonText width={40} height={14} />
      </View>

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <SkeletonBox width="100%" height={8} borderRadius={4} />
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={styles.statItem}>
            <SkeletonBox width={28} height={28} borderRadius={14} />
            <View>
              <SkeletonText width={20} height={16} />
              <SkeletonText width={40} height={11} style={{ marginTop: 2 }} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// ============================================================================
// Styles
// ============================================================================

const useBalanceStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[4],
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  yearLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  progressContainer: {
    marginBottom: spacing[4],
  },
  progressTrack: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 4,
    overflow: "hidden",
    flexDirection: "row",
  },
  progressUsed: {
    height: 8,
    backgroundColor: colors.success,
    borderRadius: 4,
  },
  progressPending: {
    height: 8,
    backgroundColor: colors.warning,
    borderRadius: 4,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
}));
