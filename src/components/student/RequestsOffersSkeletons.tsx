/**
 * Skeleton Components for Requests & Offers Screen
 * Loading placeholders that match the card layouts
 */

import { View } from "react-native";
import { createThemedStyles } from "@/styles";
import { Skeleton, SkeletonText, SkeletonBox } from "@/components/ui";

/**
 * Skeleton placeholder for a request card
 */
export function RequestCardSkeleton() {
  const styles = useSkeletonStyles();

  return (
    <View style={styles.card}>
      {/* Header row */}
      <View style={styles.row}>
        <SkeletonBox width={80} height={20} borderRadius={10} />
        <SkeletonBox width={50} height={20} borderRadius={10} />
      </View>

      {/* Badge row */}
      <View style={styles.badgeRow}>
        <SkeletonBox width={80} height={24} borderRadius={12} />
        <SkeletonText width={50} height={14} />
      </View>

      {/* Content lines */}
      <SkeletonText width="80%" height={14} style={styles.textLine} />
      <SkeletonText width="60%" height={14} style={styles.textLine} />

      {/* Footer with avatar */}
      <View style={styles.footer}>
        <Skeleton circle height={32} />
        <View style={styles.footerText}>
          <SkeletonText width={60} height={10} style={styles.smallText} />
          <SkeletonText width={100} height={14} />
        </View>
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for an offer card
 */
export function OfferCardSkeleton() {
  const styles = useSkeletonStyles();

  return (
    <View style={styles.card}>
      {/* Header row */}
      <View style={styles.row}>
        <SkeletonBox width={100} height={24} borderRadius={12} />
        <SkeletonBox width={60} height={20} borderRadius={10} />
      </View>

      {/* Instructor row */}
      <View style={styles.instructorRow}>
        <Skeleton circle height={44} />
        <View style={styles.instructorInfo}>
          <SkeletonText width={120} height={16} style={styles.smallText} />
          <SkeletonText width={80} height={12} />
        </View>
      </View>

      {/* Details grid */}
      <View style={styles.detailsRow}>
        <SkeletonBox width={100} height={32} borderRadius={8} />
        <SkeletonBox width={80} height={32} borderRadius={8} />
      </View>

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        <SkeletonBox width="48%" height={44} borderRadius={12} />
        <SkeletonBox width="48%" height={44} borderRadius={12} />
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for a reschedule card
 */
export function RescheduleCardSkeleton() {
  const styles = useSkeletonStyles();

  return (
    <View style={styles.rescheduleCard}>
      {/* Header row */}
      <View style={styles.row}>
        <SkeletonBox width={130} height={24} borderRadius={12} />
        <SkeletonBox width={60} height={20} borderRadius={10} />
      </View>

      {/* Instructor row */}
      <View style={styles.instructorRow}>
        <Skeleton circle height={44} />
        <View style={styles.instructorInfo}>
          <SkeletonText width={120} height={16} style={styles.smallText} />
          <SkeletonText width={80} height={12} />
        </View>
      </View>

      {/* Time comparison blocks */}
      <View style={styles.timeComparisonRow}>
        <View style={styles.timeBlock}>
          <SkeletonText width={60} height={10} style={styles.smallText} />
          <SkeletonText width={80} height={14} style={styles.smallText} />
          <SkeletonText width={70} height={12} />
        </View>
        <SkeletonBox width={32} height={32} borderRadius={16} />
        <View style={styles.timeBlock}>
          <SkeletonText width={60} height={10} style={styles.smallText} />
          <SkeletonText width={80} height={14} style={styles.smallText} />
          <SkeletonText width={70} height={12} />
        </View>
      </View>

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        <SkeletonBox width="48%" height={44} borderRadius={12} />
        <SkeletonBox width="48%" height={44} borderRadius={12} />
      </View>
    </View>
  );
}

const useSkeletonStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  rescheduleCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.warning + "40",
    padding: 16,
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  textLine: {
    marginBottom: 8,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: {
    marginLeft: 12,
  },
  smallText: {
    marginBottom: 4,
  },
  instructorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  instructorInfo: {
    flex: 1,
  },
  detailsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  timeComparisonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  timeBlock: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
  },
}));

export default { RequestCardSkeleton, OfferCardSkeleton, RescheduleCardSkeleton };
