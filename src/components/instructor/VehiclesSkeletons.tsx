/**
 * Skeleton Components for Instructor Vehicles Screens
 * Loading placeholders that match the vehicle card layouts
 */

import { View, ScrollView } from "react-native";
import { createThemedStyles, spacing, borderRadius } from "@/styles";
import { Skeleton, SkeletonText, SkeletonBox } from "@/components/ui";

/**
 * Skeleton placeholder for a vehicle card in the list view
 */
export function VehicleCardSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.card}>
      {/* Vehicle Image Placeholder */}
      <SkeletonBox width="100%" height={160} borderRadius={0} />

      {/* Vehicle Info */}
      <View style={styles.cardContent}>
        {/* Header: Status badge and license plate */}
        <View style={styles.headerRow}>
          <SkeletonBox width={70} height={24} borderRadius={12} />
          <View style={styles.licensePlate}>
            <SkeletonBox width={90} height={28} borderRadius={6} />
          </View>
        </View>

        {/* Make and Model */}
        <SkeletonText width={180} height={20} style={styles.titleText} />
        <SkeletonText width={140} height={14} style={styles.subtitleText} />

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Skeleton width={16} height={16} borderRadius={4} />
            <SkeletonText width={60} height={14} />
          </View>
          <View style={styles.statItem}>
            <Skeleton width={16} height={16} borderRadius={4} />
            <SkeletonText width={70} height={14} />
          </View>
          <View style={styles.statItem}>
            <Skeleton width={16} height={16} borderRadius={4} />
            <SkeletonText width={50} height={14} />
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for vehicle detail header
 */
export function VehicleDetailHeaderSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.detailHeader}>
      {/* Large Vehicle Image */}
      <SkeletonBox width="100%" height={220} borderRadius={0} />

      {/* Status and Info Overlay */}
      <View style={styles.detailOverlay}>
        <View style={styles.detailHeaderContent}>
          <View>
            <SkeletonText width={200} height={24} style={styles.titleText} />
            <SkeletonText width={150} height={16} style={styles.subtitleText} />
          </View>
          <SkeletonBox width={80} height={28} borderRadius={14} />
        </View>
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for vehicle info section
 */
export function VehicleInfoSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.infoSection}>
      <SkeletonText width={160} height={18} style={styles.sectionTitle} />

      <View style={styles.infoGrid}>
        {/* Row 1 */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <SkeletonText width={60} height={12} style={styles.labelText} />
            <SkeletonText width={100} height={16} />
          </View>
          <View style={styles.infoItem}>
            <SkeletonText width={50} height={12} style={styles.labelText} />
            <SkeletonText width={80} height={16} />
          </View>
        </View>

        {/* Row 2 */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <SkeletonText width={70} height={12} style={styles.labelText} />
            <SkeletonText width={90} height={16} />
          </View>
          <View style={styles.infoItem}>
            <SkeletonText width={40} height={12} style={styles.labelText} />
            <SkeletonText width={60} height={16} />
          </View>
        </View>

        {/* Row 3 */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <SkeletonText width={80} height={12} style={styles.labelText} />
            <SkeletonText width={110} height={16} />
          </View>
          <View style={styles.infoItem}>
            <SkeletonText width={55} height={12} style={styles.labelText} />
            <SkeletonText width={70} height={16} />
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for availability checker section
 */
export function AvailabilityCheckerSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.availabilitySection}>
      <SkeletonText width={180} height={18} style={styles.sectionTitle} />

      <View style={styles.dateTimeRow}>
        <View style={styles.dateTimeItem}>
          <SkeletonText width={50} height={12} style={styles.labelText} />
          <SkeletonBox width="100%" height={48} borderRadius={12} />
        </View>
      </View>

      <View style={styles.dateTimeRow}>
        <View style={styles.dateTimeItem}>
          <SkeletonText width={60} height={12} style={styles.labelText} />
          <SkeletonBox width="100%" height={48} borderRadius={12} />
        </View>
        <View style={styles.dateTimeItem}>
          <SkeletonText width={50} height={12} style={styles.labelText} />
          <SkeletonBox width="100%" height={48} borderRadius={12} />
        </View>
      </View>

      <SkeletonBox width="100%" height={48} borderRadius={12} style={styles.checkButton} />
    </View>
  );
}

/**
 * Skeleton placeholder for an appointment card
 */
export function AppointmentCardSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.appointmentCard}>
      {/* Header: Type badge and time */}
      <View style={styles.appointmentHeader}>
        <SkeletonBox width={80} height={24} borderRadius={12} />
        <SkeletonText width={70} height={14} />
      </View>

      {/* Date and Time */}
      <View style={styles.appointmentRow}>
        <Skeleton width={16} height={16} borderRadius={4} />
        <SkeletonText width={120} height={14} />
      </View>

      <View style={styles.appointmentRow}>
        <Skeleton width={16} height={16} borderRadius={4} />
        <SkeletonText width={100} height={14} />
      </View>

      {/* Student info */}
      <View style={styles.studentRow}>
        <Skeleton circle height={32} />
        <View style={styles.studentInfo}>
          <SkeletonText width={100} height={14} />
          <SkeletonText width={60} height={12} />
        </View>
      </View>
    </View>
  );
}

/**
 * Full vehicle list loading skeleton
 */
export function VehicleListSkeleton({ count = 2 }: { count?: number }) {
  const styles = useVehicleSkeletonStyles();

  return (
    <ScrollView style={styles.listContainer} contentContainerStyle={styles.listContent}>
      {Array.from({ length: count }).map((_, index) => (
        <VehicleCardSkeleton key={index} />
      ))}
    </ScrollView>
  );
}

/**
 * Full vehicle detail loading skeleton
 */
export function VehicleDetailSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <ScrollView style={styles.detailContainer} contentContainerStyle={styles.detailContent}>
      <VehicleDetailHeaderSkeleton />
      <View style={styles.detailSections}>
        <VehicleInfoSkeleton />
        <AvailabilityCheckerSkeleton />
        <View style={styles.appointmentsSection}>
          <SkeletonText width={180} height={18} style={styles.sectionTitle} />
          <AppointmentCardSkeleton />
          <AppointmentCardSkeleton />
        </View>
      </View>
    </ScrollView>
  );
}

const useVehicleSkeletonStyles = createThemedStyles((colors) => ({
  // Card styles
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    overflow: "hidden",
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardContent: {
    padding: spacing[4],
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  licensePlate: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[1],
  },
  titleText: {
    marginBottom: spacing[2],
  },
  subtitleText: {
    marginBottom: spacing[3],
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },

  // Detail styles
  detailContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  detailContent: {
    paddingBottom: spacing[6],
  },
  detailHeader: {
    position: "relative",
  },
  detailOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.3)",
    padding: spacing[4],
  },
  detailHeaderContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  detailSections: {
    padding: spacing[4],
    gap: spacing[5],
  },

  // Info section styles
  infoSection: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
  },
  sectionTitle: {
    marginBottom: spacing[4],
  },
  infoGrid: {
    gap: spacing[4],
  },
  infoRow: {
    flexDirection: "row",
    gap: spacing[4],
  },
  infoItem: {
    flex: 1,
    gap: spacing[1],
  },
  labelText: {
    marginBottom: spacing[1],
  },

  // Availability section styles
  availabilitySection: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
  },
  dateTimeRow: {
    flexDirection: "row",
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  dateTimeItem: {
    flex: 1,
    gap: spacing[2],
  },
  checkButton: {
    marginTop: spacing[2],
  },

  // Appointment card styles
  appointmentCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  appointmentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  appointmentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing[2],
  },
  studentInfo: {
    flex: 1,
    gap: spacing[1],
  },

  // Appointments section
  appointmentsSection: {
    gap: spacing[3],
  },

  // List styles
  listContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing[4],
  },
}));

export default {
  VehicleCardSkeleton,
  VehicleDetailHeaderSkeleton,
  VehicleInfoSkeleton,
  AvailabilityCheckerSkeleton,
  AppointmentCardSkeleton,
  VehicleListSkeleton,
  VehicleDetailSkeleton,
};
