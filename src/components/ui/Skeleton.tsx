/**
 * Skeleton Component
 * Animated placeholder for loading states
 */

import { useEffect, useRef } from "react";
import { View, Animated, ViewStyle, StyleSheet, DimensionValue } from "react-native";

import { createThemedStyles, useStyles } from "@/styles";

export interface SkeletonProps {
  /** Width of the skeleton (number for pixels, string for percentage) */
  width?: DimensionValue;
  /** Height of the skeleton */
  height?: number;
  /** Border radius */
  borderRadius?: number;
  /** Whether the skeleton is circular */
  circle?: boolean;
  /** Additional styles */
  style?: ViewStyle;
}

/**
 * Animated skeleton placeholder component
 */
export function Skeleton({
  width = "100%",
  height = 16,
  borderRadius = 8,
  circle = false,
  style,
}: SkeletonProps) {
  const styles = useSkeletonStyles();
  const { colors } = useStyles();
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();

    return () => animation.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  const size = circle ? (typeof height === "number" ? height : 40) : undefined;

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: circle ? size : width,
          height: circle ? size : height,
          borderRadius: circle ? (size || 40) / 2 : borderRadius,
          opacity,
          backgroundColor: colors.border,
        },
        style,
      ]}
    />
  );
}

/**
 * Skeleton text line - commonly used for text placeholders
 */
export function SkeletonText({
  width = "100%",
  height = 14,
  style,
}: Omit<SkeletonProps, "circle">) {
  return <Skeleton width={width} height={height} borderRadius={4} style={style} />;
}

/**
 * Skeleton avatar - circular placeholder for avatars
 */
export function SkeletonAvatar({ size = 48, style }: { size?: number; style?: ViewStyle }) {
  return <Skeleton circle height={size} style={style} />;
}

/**
 * Skeleton box - rectangular placeholder
 */
export function SkeletonBox({
  width = "100%",
  height = 100,
  borderRadius = 12,
  style,
}: SkeletonProps) {
  return <Skeleton width={width} height={height} borderRadius={borderRadius} style={style} />;
}

/**
 * Pre-built skeleton layouts for common patterns
 */
export const SkeletonLayouts = {
  /** Profile header skeleton */
  ProfileHeader: function ProfileHeaderSkeleton() {
    const styles = useSkeletonStyles();
    return (
      <View style={styles.profileHeaderSkeleton}>
        <SkeletonAvatar size={96} />
        <View style={styles.profileHeaderContent}>
          <SkeletonText width={160} height={24} style={styles.mb8} />
          <SkeletonText width={120} height={14} style={styles.mb12} />
          <View style={styles.row}>
            <Skeleton width={80} height={24} borderRadius={12} style={styles.mr8} />
            <Skeleton width={80} height={24} borderRadius={12} style={styles.mr8} />
            <Skeleton width={80} height={24} borderRadius={12} />
          </View>
        </View>
      </View>
    );
  },

  /** Stats row skeleton */
  StatsRow: function StatsRowSkeleton() {
    const styles = useSkeletonStyles();
    return (
      <View style={styles.statsRow}>
        <SkeletonBox height={80} style={styles.statBox} />
        <SkeletonBox height={80} style={styles.statBox} />
        <SkeletonBox height={80} style={styles.statBox} />
      </View>
    );
  },

  /** Card with fields skeleton */
  InfoCard: function InfoCardSkeleton({ fields = 3 }: { fields?: number }) {
    const styles = useSkeletonStyles();
    return (
      <View style={styles.card}>
        {Array.from({ length: fields }).map((_, index) => (
          <View key={index} style={[styles.fieldRow, index === fields - 1 && styles.lastField]}>
            <SkeletonText width={100} height={12} style={styles.mb8} />
            <View style={styles.fieldContent}>
              <Skeleton width={24} height={24} borderRadius={6} style={styles.mr12} />
              <SkeletonText width="70%" height={16} />
            </View>
          </View>
        ))}
      </View>
    );
  },

  /** Vehicle card skeleton */
  VehicleCard: function VehicleCardSkeleton() {
    const styles = useSkeletonStyles();
    return (
      <View style={styles.vehicleCard}>
        <SkeletonBox height={160} borderRadius={0} />
        <View style={styles.vehicleInfo}>
          <View style={styles.vehicleHeader}>
            <View>
              <SkeletonText width={140} height={18} style={styles.mb8} />
              <SkeletonText width={180} height={14} />
            </View>
            <View style={styles.licensePlate}>
              <SkeletonText width={60} height={10} style={styles.mb4} />
              <SkeletonBox width={80} height={28} borderRadius={6} />
            </View>
          </View>
          <View style={styles.vehicleStats}>
            <SkeletonText width={80} height={14} />
            <SkeletonText width={80} height={14} />
            <SkeletonText width={80} height={14} />
          </View>
        </View>
      </View>
    );
  },

  /** Settings list skeleton */
  SettingsList: function SettingsListSkeleton({ items = 3 }: { items?: number }) {
    const styles = useSkeletonStyles();
    return (
      <View style={styles.card}>
        {Array.from({ length: items }).map((_, index) => (
          <View key={index} style={[styles.settingRow, index === items - 1 && styles.lastField]}>
            <View style={styles.settingLeft}>
              <Skeleton width={24} height={24} borderRadius={6} style={styles.mr12} />
              <SkeletonText width={120} height={16} />
            </View>
            <Skeleton width={48} height={28} borderRadius={14} />
          </View>
        ))}
      </View>
    );
  },

  /** Instructor select card skeleton */
  InstructorCard: function InstructorCardSkeleton() {
    const styles = useSkeletonStyles();
    return (
      <View style={styles.instructorCard}>
        <SkeletonAvatar size={56} style={styles.mr12} />
        <View style={styles.instructorContent}>
          <SkeletonText width={140} height={16} style={styles.mb8} />
          <SkeletonText width={100} height={14} />
        </View>
      </View>
    );
  },

  /** Instructor cards list skeleton */
  InstructorList: function InstructorListSkeleton({ count = 2 }: { count?: number }) {
    const styles = useSkeletonStyles();
    return (
      <View style={styles.instructorList}>
        {Array.from({ length: count }).map((_, index) => (
          <SkeletonLayouts.InstructorCard key={index} />
        ))}
      </View>
    );
  },
};

const useSkeletonStyles = createThemedStyles((colors) => ({
  skeleton: {
    backgroundColor: colors.border,
  },
  profileHeaderSkeleton: {
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  profileHeaderContent: {
    alignItems: "center",
    marginTop: 16,
  },
  mb4: {
    marginBottom: 4,
  },
  mb8: {
    marginBottom: 8,
  },
  mb12: {
    marginBottom: 12,
  },
  mr8: {
    marginRight: 8,
  },
  mr12: {
    marginRight: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  statBox: {
    flex: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  fieldRow: {
    marginBottom: 16,
  },
  lastField: {
    marginBottom: 0,
  },
  fieldContent: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 14,
    borderRadius: 12,
  },
  vehicleCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  vehicleInfo: {
    padding: 16,
  },
  vehicleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  licensePlate: {
    alignItems: "flex-end",
  },
  vehicleStats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  instructorCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  instructorContent: {
    flex: 1,
  },
  instructorList: {
    gap: 12,
  },
}));

export default Skeleton;
