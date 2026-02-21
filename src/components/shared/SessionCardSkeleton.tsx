/**
 * SessionCardSkeleton Component
 * Loading placeholder for SessionCard
 */

import { View } from "react-native";

import { createThemedStyles } from "@/styles";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";

// =============================================================================
// Component
// =============================================================================

export function SessionCardSkeleton() {
  const styles = useSkeletonStyles();

  return (
    <View style={styles.container}>
      {/* Device Icon */}
      <Skeleton circle height={48} style={styles.icon} />

      {/* Session Info */}
      <View style={styles.infoContainer}>
        {/* Device Name */}
        <SkeletonText width={140} height={18} style={styles.deviceName} />

        {/* Browser/OS */}
        <View style={styles.detailRow}>
          <Skeleton width={14} height={14} borderRadius={7} />
          <SkeletonText width={120} height={13} />
        </View>

        {/* Location */}
        <View style={styles.detailRow}>
          <Skeleton width={14} height={14} borderRadius={7} />
          <SkeletonText width={100} height={13} />
        </View>

        {/* Last Active */}
        <View style={styles.detailRow}>
          <Skeleton width={14} height={14} borderRadius={7} />
          <SkeletonText width={80} height={13} />
        </View>
      </View>
    </View>
  );
}

/**
 * Multiple session card skeletons for loading state
 */
export function SessionCardSkeletonList({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <SessionCardSkeleton key={index} />
      ))}
    </>
  );
}

// =============================================================================
// Styles
// =============================================================================

const useSkeletonStyles = createThemedStyles((colors, isDark) => ({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.2 : 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  icon: {
    marginRight: 12,
  },
  infoContainer: {
    flex: 1,
  },
  deviceName: {
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    gap: 6,
  },
}));

export default SessionCardSkeleton;
