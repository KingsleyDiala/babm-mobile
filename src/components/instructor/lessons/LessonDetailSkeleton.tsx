/**
 * Lesson Detail Skeleton
 * Loading placeholder for the lesson detail screen
 */

import { View } from "react-native";
import { router } from "expo-router";

import { BlurredHeaderScreen, Skeleton, SkeletonText, SkeletonBox } from "@/components/ui";
import { useScreenStyles } from "./styles";

export function LessonDetailSkeleton() {
  const styles = useScreenStyles();

  return (
    <BlurredHeaderScreen title="" onBack={() => router.back()}>
      {/* Student Hero Skeleton */}
      <View style={styles.studentHero}>
        <Skeleton circle height={80} />
        <SkeletonText width={160} height={22} />
        <SkeletonBox width={100} height={32} borderRadius={16} />
      </View>

      {/* Quick Actions Skeleton */}
      <View style={styles.quickActionsRow}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={{ alignItems: "center", gap: 6 }}>
            <SkeletonBox width={48} height={48} borderRadius={24} />
            <SkeletonText width={40} height={12} />
          </View>
        ))}
      </View>

      {/* Lesson Summary Skeleton */}
      <View style={styles.lessonSummaryCard}>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
          <SkeletonBox width={140} height={36} borderRadius={10} />
          <SkeletonBox width={60} height={32} borderRadius={8} />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <SkeletonBox width={16} height={16} borderRadius={4} />
          <SkeletonText width={80} height={14} />
          <SkeletonBox width={16} height={16} borderRadius={4} />
          <SkeletonText width={100} height={14} />
        </View>
      </View>

      {/* Info Card Skeleton */}
      <View style={styles.infoCard}>
        <SkeletonText width={120} height={16} style={{ marginBottom: 16 }} />
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.infoRow, { marginBottom: 16 }]}>
            <SkeletonBox width={36} height={36} borderRadius={10} />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <SkeletonText width={80} height={12} style={{ marginBottom: 4 }} />
              <SkeletonText width="80%" height={14} />
            </View>
          </View>
        ))}
      </View>

      {/* Route Card Skeleton */}
      <View style={styles.routeCard}>
        <SkeletonText width={100} height={16} style={{ marginBottom: 16 }} />
        <SkeletonBox width="100%" height={160} borderRadius={12} />
      </View>
    </BlurredHeaderScreen>
  );
}
