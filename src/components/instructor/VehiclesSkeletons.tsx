/**
 * Skeleton Components for Instructor Vehicles Screens
 * Loading placeholders that match the vehicle card layouts
 */

import { View } from "react-native";
import { createThemedStyles, spacing, borderRadius } from "@/styles";
import { Skeleton, SkeletonText, SkeletonBox } from "@/components/ui";

/**
 * Skeleton placeholder for a vehicle card in the list view
 * Matches the structure of VehicleCard in vehicles/index.tsx
 */
export function VehicleCardSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.card}>
      {/* Vehicle Image Area (relative container for status badge overlay) */}
      <View style={styles.imageContainer}>
        <SkeletonBox width="100%" height={160} borderRadius={0} />

        {/* Status Badge (absolute, top-left) */}
        <View style={styles.statusBadge}>
          <SkeletonBox width={90} height={26} borderRadius={999} />
        </View>
      </View>

      {/* Vehicle Info */}
      <View style={styles.cardContent}>
        {/* Header Row: Title+Subtitle (left) | License Plate (right) */}
        <View style={styles.headerRow}>
          <View style={styles.titleContainer}>
            <SkeletonText width={180} height={18} style={styles.titleText} />
            <SkeletonText width={140} height={14} />
          </View>

          {/* License Plate */}
          <View style={styles.licensePlateContainer}>
            <View style={styles.licensePlate}>
              <SkeletonBox width={80} height={22} borderRadius={4} />
            </View>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Skeleton width={16} height={16} borderRadius={4} />
            <SkeletonText width={55} height={13} />
          </View>
          <View style={styles.statItem}>
            <Skeleton width={16} height={16} borderRadius={4} />
            <SkeletonText width={65} height={13} />
          </View>
          <View style={styles.statItem}>
            <Skeleton width={16} height={16} borderRadius={4} />
            <SkeletonText width={50} height={13} />
          </View>

          {/* Chevron */}
          <View style={styles.chevronContainer}>
            <Skeleton width={20} height={20} borderRadius={4} />
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for vehicle detail header
 * Matches headerSection in vehicles/[id].tsx: image (200px) + headerInfo below
 */
export function VehicleDetailHeaderSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.detailHeaderSection}>
      {/* Vehicle Image (200px) */}
      <View style={styles.detailImageContainer}>
        <SkeletonBox width="100%" height={200} borderRadius={0} />
      </View>

      {/* Header Info */}
      <View style={styles.detailHeaderInfo}>
        {/* Title Row: Vehicle Name (left) | Status Badge (right) */}
        <View style={styles.detailHeaderTitleRow}>
          <SkeletonText width={180} height={22} style={styles.detailVehicleName} />
          <SkeletonBox width={90} height={26} borderRadius={999} />
        </View>

        {/* License Plate Row */}
        <View style={styles.detailLicensePlateRow}>
          <View style={styles.detailLicensePlate}>
            <SkeletonBox width={100} height={20} borderRadius={4} />
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Single info row skeleton matching InfoRow in vehicles/[id].tsx
 * 36x36 icon circle | label + value text
 */
function InfoRowSkeleton({ labelWidth, valueWidth }: { labelWidth: number; valueWidth: number }) {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.infoRowItem}>
      {/* Icon circle (36x36) */}
      <Skeleton width={36} height={36} borderRadius={18} />
      {/* Text container */}
      <View style={styles.infoRowTextContainer}>
        <SkeletonText width={labelWidth} height={12} style={styles.infoRowLabel} />
        <SkeletonText width={valueWidth} height={15} />
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for vehicle info section
 * Matches InfoRow pattern in vehicles/[id].tsx with icon circles + label/value
 */
export function VehicleInfoSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.section}>
      <SkeletonText width={140} height={16} style={styles.sectionTitle} />

      <View style={styles.infoCard}>
        <InfoRowSkeleton labelWidth={50} valueWidth={120} />
        <InfoRowSkeleton labelWidth={55} valueWidth={100} />
        <InfoRowSkeleton labelWidth={40} valueWidth={50} />
        <InfoRowSkeleton labelWidth={45} valueWidth={60} />
        <InfoRowSkeleton labelWidth={80} valueWidth={100} />
        <InfoRowSkeleton labelWidth={60} valueWidth={80} />
        <InfoRowSkeleton labelWidth={70} valueWidth={90} />
        <InfoRowSkeleton labelWidth={65} valueWidth={110} />
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for assigned tags section (instructors/classes)
 * Matches sectionNoHorizontalPadding + horizontal ScrollView tags
 */
export function TagsSectionSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.sectionNoHorizontalPadding}>
      <SkeletonText width={160} height={16} style={styles.sectionTitlePadded} />
      <View style={styles.tagScrollRow}>
        <SkeletonBox width={120} height={36} borderRadius={999} />
        <SkeletonBox width={100} height={36} borderRadius={999} />
        <SkeletonBox width={110} height={36} borderRadius={999} />
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for availability checker section
 * Matches AvailabilityChecker in vehicles/[id].tsx with bordered card container
 */
export function AvailabilityCheckerSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.section}>
      <View style={styles.availabilityCard}>
        <SkeletonText width={180} height={16} style={styles.availabilitySectionTitle} />

        {/* Date field */}
        <View style={styles.availabilityFieldContainer}>
          <SkeletonText width={70} height={13} style={styles.availabilityFieldLabel} />
          <View style={styles.availabilityPickerButton}>
            <Skeleton width={20} height={20} borderRadius={4} />
            <SkeletonText width={150} height={15} />
          </View>
        </View>

        {/* Time row: Start + End */}
        <View style={styles.availabilityTimeRow}>
          <View style={styles.availabilityTimeField}>
            <SkeletonText width={60} height={13} style={styles.availabilityFieldLabel} />
            <View style={styles.availabilityPickerButton}>
              <Skeleton width={20} height={20} borderRadius={4} />
              <SkeletonText width={50} height={15} />
            </View>
          </View>
          <View style={styles.availabilityTimeField}>
            <SkeletonText width={50} height={13} style={styles.availabilityFieldLabel} />
            <View style={styles.availabilityPickerButton}>
              <Skeleton width={20} height={20} borderRadius={4} />
              <SkeletonText width={50} height={15} />
            </View>
          </View>
        </View>

        {/* Check button */}
        <SkeletonBox
          width="100%"
          height={48}
          borderRadius={borderRadius.md}
          style={styles.availabilityCheckButton}
        />
      </View>
    </View>
  );
}

/**
 * Skeleton placeholder for blocked dates section
 */
export function BlockedDatesSectionSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.section}>
      <SkeletonText width={130} height={16} style={styles.sectionTitle} />
      {/* Block button placeholder */}
      <View style={styles.blockedAddButton}>
        <Skeleton width={18} height={18} borderRadius={4} />
        <SkeletonText width={120} height={15} />
      </View>
      {/* Empty state placeholder */}
      <SkeletonBox width="100%" height={80} borderRadius={borderRadius.lg} />
    </View>
  );
}

/**
 * Skeleton placeholder for maintenance history section
 */
export function MaintenanceSectionSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.section}>
      <SkeletonText width={170} height={16} style={styles.sectionTitle} />
      <SkeletonBox width="100%" height={80} borderRadius={borderRadius.lg} />
    </View>
  );
}

/**
 * Skeleton placeholder for issue reports section
 */
export function IssueReportsSectionSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.section}>
      <SkeletonText width={130} height={16} style={styles.sectionTitle} />
      <SkeletonBox width="100%" height={80} borderRadius={borderRadius.lg} />
    </View>
  );
}

/**
 * Skeleton placeholder for an appointment card
 * Matches AppointmentCard in vehicles/[id].tsx
 */
export function AppointmentCardSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View style={styles.appointmentCard}>
      {/* Header: Type badge (left) | Status text (right) */}
      <View style={styles.appointmentHeader}>
        <SkeletonBox width={80} height={24} borderRadius={999} />
        <SkeletonText width={70} height={12} />
      </View>

      {/* Date row */}
      <View style={styles.appointmentInfoRow}>
        <Skeleton width={16} height={16} borderRadius={4} />
        <SkeletonText width={150} height={14} />
      </View>

      {/* Time row */}
      <View style={styles.appointmentInfoRow}>
        <Skeleton width={16} height={16} borderRadius={4} />
        <SkeletonText width={100} height={14} />
      </View>

      {/* Student row */}
      <View style={styles.appointmentStudentRow}>
        <Skeleton width={32} height={32} borderRadius={16} />
        <SkeletonText width={120} height={14} />
      </View>
    </View>
  );
}

/**
 * Full vehicle list loading skeleton
 * Renders cards directly (no ScrollView — parent BlurredHeaderScreen provides scrolling)
 */
export function VehicleListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View>
      {Array.from({ length: count }).map((_, index) => (
        <VehicleCardSkeleton key={index} />
      ))}
    </View>
  );
}

/**
 * Full vehicle detail loading skeleton
 * No ScrollView — BlurredHeaderScreen provides scrolling
 * Matches the section order from vehicles/[id].tsx
 */
export function VehicleDetailSkeleton() {
  const styles = useVehicleSkeletonStyles();

  return (
    <View>
      {/* Header: Image + Info */}
      <VehicleDetailHeaderSkeleton />

      {/* Vehicle Info (InfoRow pattern) */}
      <VehicleInfoSkeleton />

      {/* Assigned Instructors Tags */}
      <TagsSectionSkeleton />

      {/* Assigned Classes Tags */}
      <TagsSectionSkeleton />

      {/* Availability Checker */}
      <AvailabilityCheckerSkeleton />

      {/* Blocked Dates */}
      <BlockedDatesSectionSkeleton />

      {/* Maintenance History */}
      <MaintenanceSectionSkeleton />

      {/* Issue Reports */}
      <IssueReportsSectionSkeleton />

      {/* Upcoming Appointments */}
      <View style={styles.section}>
        <SkeletonText width={180} height={16} style={styles.sectionTitle} />
        <AppointmentCardSkeleton />
        <AppointmentCardSkeleton />
      </View>
    </View>
  );
}

const useVehicleSkeletonStyles = createThemedStyles((colors, isDark) => ({
  // ============================================================
  // Card styles (matches VehicleCard in vehicles/index.tsx)
  // ============================================================
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    overflow: "hidden",
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  imageContainer: {
    height: 160,
    backgroundColor: isDark ? colors.surface : colors.sheet,
    position: "relative",
  },
  statusBadge: {
    position: "absolute",
    top: spacing[3],
    left: spacing[3],
  },
  cardContent: {
    padding: spacing[4],
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing[3],
  },
  titleContainer: {
    flex: 1,
    marginRight: spacing[3],
  },
  titleText: {
    marginBottom: spacing[1],
  },
  licensePlateContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[1],
  },
  licensePlate: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderWidth: 1,
    borderColor: colors.border,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing[4],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  chevronContainer: {
    marginLeft: "auto",
  },

  // ============================================================
  // Detail Header styles (matches headerSection in [id].tsx)
  // ============================================================
  detailHeaderSection: {
    backgroundColor: colors.card,
    marginHorizontal: spacing[4],
    marginTop: spacing[4],
    marginBottom: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  detailImageContainer: {
    height: 200,
    backgroundColor: isDark ? colors.surface : colors.sheet,
  },
  detailHeaderInfo: {
    padding: spacing[4],
  },
  detailHeaderTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  detailVehicleName: {
    flex: 1,
    marginRight: spacing[3],
  },
  detailLicensePlateRow: {
    flexDirection: "row",
  },
  detailLicensePlate: {
    backgroundColor: isDark ? colors.surface : colors.sheet,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
  },

  // ============================================================
  // Section styles (matches section in [id].tsx)
  // ============================================================
  section: {
    paddingHorizontal: spacing[4],
    marginBottom: spacing[5],
  },
  sectionTitle: {
    marginBottom: spacing[3],
  },
  sectionNoHorizontalPadding: {
    marginBottom: spacing[5],
  },
  sectionTitlePadded: {
    paddingHorizontal: spacing[4],
    marginBottom: spacing[3],
  },

  // ============================================================
  // Info Card & InfoRow styles (matches InfoRow + infoCard in [id].tsx)
  // ============================================================
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoRowItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoRowTextContainer: {
    flex: 1,
    marginLeft: spacing[3],
  },
  infoRowLabel: {
    marginBottom: 2,
  },

  // ============================================================
  // Tags section styles (matches tag scroll in [id].tsx)
  // ============================================================
  tagScrollRow: {
    flexDirection: "row",
    paddingHorizontal: spacing[4],
    gap: spacing[2],
  },

  // ============================================================
  // Availability checker styles (matches AvailabilityChecker in [id].tsx)
  // ============================================================
  availabilityCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  availabilitySectionTitle: {
    marginBottom: spacing[4],
  },
  availabilityFieldContainer: {
    marginBottom: spacing[4],
  },
  availabilityFieldLabel: {
    marginBottom: spacing[2],
  },
  availabilityPickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  availabilityTimeRow: {
    flexDirection: "row",
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  availabilityTimeField: {
    flex: 1,
  },
  availabilityCheckButton: {
    marginTop: spacing[2],
  },

  // ============================================================
  // Blocked dates section styles
  // ============================================================
  blockedAddButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },

  // ============================================================
  // Appointment card styles (matches AppointmentCard in [id].tsx)
  // ============================================================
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
  appointmentInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  appointmentStudentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing[2],
  },
}));

export default {
  VehicleCardSkeleton,
  VehicleDetailHeaderSkeleton,
  VehicleInfoSkeleton,
  TagsSectionSkeleton,
  AvailabilityCheckerSkeleton,
  BlockedDatesSectionSkeleton,
  MaintenanceSectionSkeleton,
  IssueReportsSectionSkeleton,
  AppointmentCardSkeleton,
  VehicleListSkeleton,
  VehicleDetailSkeleton,
};
