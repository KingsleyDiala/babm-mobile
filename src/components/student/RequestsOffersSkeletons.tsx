/**
 * Skeleton Components for Requests & Offers Screen
 * Loading placeholders that match the card layouts
 */

import { View } from "react-native";
import { createThemedStyles, spacing, borderRadius } from "@/styles";
import { Skeleton, SkeletonText, SkeletonBox } from "@/components/ui";

/**
 * Skeleton placeholder for a request card
 * Matches StudentRequestCard: row layout with 4px status strip + content
 */
export function RequestCardSkeleton() {
  const styles = useSkeletonStyles();

  return (
    <View style={styles.requestCard}>
      {/* Status strip (4px colored bar on the left) */}
      <View style={styles.statusStrip} />

      {/* Content */}
      <View style={styles.requestContent}>
        {/* Header: Status icon+text (left) | Expiry badge (right) */}
        <View style={styles.requestHeader}>
          <View style={styles.statusContainer}>
            <Skeleton width={16} height={16} borderRadius={4} />
            <SkeletonText width={60} height={13} />
          </View>
          <SkeletonBox width={55} height={22} borderRadius={borderRadius.sm} />
        </View>

        {/* Lesson type badge + duration */}
        <View style={styles.lessonTypeRow}>
          <SkeletonBox width={90} height={24} borderRadius={8} />
          <SkeletonText width={45} height={13} />
        </View>

        {/* Details section: Calendar row + Clock row */}
        <View style={styles.detailsSection}>
          <View style={styles.detailRow}>
            <Skeleton width={16} height={16} borderRadius={4} />
            <SkeletonText width="70%" height={14} />
          </View>
          <View style={styles.detailRow}>
            <Skeleton width={16} height={16} borderRadius={4} />
            <SkeletonText width="55%" height={14} />
          </View>
        </View>

        {/* Instructor section */}
        <View style={styles.instructorSection}>
          <Skeleton circle height={32} />
          <View style={styles.instructorTextContainer}>
            <SkeletonText width={60} height={11} style={styles.smallGap} />
            <SkeletonText width={110} height={14} />
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for an offer card
 * Matches OfferCard: header, instructor row with border-bottom, details grid, action buttons
 */
export function OfferCardSkeleton() {
  const styles = useSkeletonStyles();

  return (
    <View style={styles.offerCard}>
      {/* Header: Lesson type badge (left) | Expiry badge (right) */}
      <View style={styles.offerHeader}>
        <SkeletonBox width={100} height={24} borderRadius={8} />
        <SkeletonBox width={60} height={20} borderRadius={6} />
      </View>

      {/* Instructor row with border-bottom */}
      <View style={styles.offerInstructorRow}>
        <Skeleton circle height={44} />
        <View style={styles.instructorInfo}>
          <SkeletonText width={120} height={15} style={styles.smallGap} />
          <SkeletonText width={80} height={12} />
        </View>
      </View>

      {/* Details grid */}
      <View style={styles.offerDetailsGrid}>
        <SkeletonBox width={100} height={32} borderRadius={8} />
        <SkeletonBox width={80} height={32} borderRadius={8} />
      </View>

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        <SkeletonBox width="48%" height={44} borderRadius={999} />
        <SkeletonBox width="48%" height={44} borderRadius={999} />
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for a reschedule card
 * Matches RescheduleCard: header, instructor row with border-bottom, time comparison, action buttons
 */
export function RescheduleCardSkeleton() {
  const styles = useSkeletonStyles();

  return (
    <View style={styles.rescheduleCard}>
      {/* Header: Reschedule badge (left) | Expiry badge (right) */}
      <View style={styles.offerHeader}>
        <SkeletonBox width={130} height={24} borderRadius={8} />
        <SkeletonBox width={60} height={20} borderRadius={6} />
      </View>

      {/* Instructor row with border-bottom */}
      <View style={styles.offerInstructorRow}>
        <Skeleton circle height={44} />
        <View style={styles.instructorInfo}>
          <SkeletonText width={120} height={15} style={styles.smallGap} />
          <SkeletonText width={80} height={12} />
        </View>
      </View>

      {/* Time comparison blocks */}
      <View style={styles.timeComparisonRow}>
        <View style={styles.timeBlock}>
          <SkeletonText width={60} height={10} style={styles.smallGap} />
          <SkeletonText width={80} height={13} style={styles.smallGap} />
          <SkeletonText width={70} height={12} />
        </View>
        <SkeletonBox width={32} height={32} borderRadius={16} />
        <View style={styles.timeBlock}>
          <SkeletonText width={60} height={10} style={styles.smallGap} />
          <SkeletonText width={80} height={13} style={styles.smallGap} />
          <SkeletonText width={70} height={12} />
        </View>
      </View>

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        <SkeletonBox width="48%" height={44} borderRadius={999} />
        <SkeletonBox width="48%" height={44} borderRadius={999} />
      </View>
    </View>
  );
}

const useSkeletonStyles = createThemedStyles((colors) => ({
  // ============================================================
  // RequestCardSkeleton styles (matches StudentRequestCard)
  // ============================================================
  requestCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
    flexDirection: "row",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  statusStrip: {
    width: 4,
    backgroundColor: colors.border,
  },
  requestContent: {
    flex: 1,
    padding: spacing[4],
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  lessonTypeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  detailsSection: {
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  instructorSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  instructorTextContainer: {
    marginLeft: spacing[3],
  },

  // ============================================================
  // OfferCardSkeleton styles (matches OfferCard)
  // ============================================================
  offerCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  offerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  offerInstructorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  instructorInfo: {
    flex: 1,
  },
  offerDetailsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },

  // ============================================================
  // RescheduleCardSkeleton styles (matches RescheduleCard)
  // ============================================================
  rescheduleCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.warning + "40",
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  timeComparisonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  timeBlock: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
  },

  // ============================================================
  // Shared
  // ============================================================
  smallGap: {
    marginBottom: 4,
  },
}));
