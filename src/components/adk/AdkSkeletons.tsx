/**
 * ADK Skeleton Components
 *
 * Loading placeholders that match the shape of AdkStageCard and AdkTopicRow.
 * Use while progress data is being fetched.
 */

import { View } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { useEffect } from "react";
import { createThemedStyles, useStyles } from "@/styles";

function usePulseAnimation() {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.4, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [opacity]);

  return useAnimatedStyle(() => ({ opacity: opacity.value }));
}

function SkeletonBox({
  width,
  height,
  borderRadius = 6,
}: {
  width: number | string;
  height: number;
  borderRadius?: number;
}) {
  const { colors } = useStyles();
  const pulse = usePulseAnimation();

  return (
    <Animated.View
      style={[
        {
          width: width as number,
          height,
          borderRadius,
          backgroundColor: colors.border,
        },
        pulse,
      ]}
    />
  );
}

/** Skeleton for a single stage card (collapsed state) */
export function AdkStageCardSkeleton() {
  const styles = useAdkSkeletonStyles();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <SkeletonBox width={120} height={14} borderRadius={4} />
          <SkeletonBox width={70} height={11} borderRadius={4} />
        </View>
        <View style={styles.headerRight}>
          <SkeletonBox width={60} height={12} borderRadius={4} />
          <SkeletonBox width={18} height={18} borderRadius={4} />
        </View>
      </View>
    </View>
  );
}

/** Full ADK progress skeleton — several collapsed stage cards */
export function AdkProgressSkeleton({ count = 5 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <AdkStageCardSkeleton key={i} />
      ))}
    </>
  );
}

const useAdkSkeletonStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  header: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    padding: 16,
  },
  headerContent: {
    flex: 1,
    gap: 6,
  },
  headerRight: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
}));
