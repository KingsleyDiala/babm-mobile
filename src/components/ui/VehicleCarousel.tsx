/**
 * VehicleCarousel Component
 * Horizontal swipeable carousel for displaying multiple vehicles
 */

import { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Text,
  Animated,
} from "react-native";
import { Car } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useStyles } from "@/styles";
import { VehicleCard } from "./VehicleCard";
import { SkeletonBox, SkeletonText } from "./Skeleton";
import type { Vehicle } from "@/types/instructor";

const CARD_MARGIN = 16;
const CARD_GAP = 12;

interface VehicleCarouselProps {
  /** Array of vehicles to display */
  vehicles: Vehicle[];
  /** Show skeleton loading state */
  isLoading?: boolean;
  /** Called when a vehicle card is pressed */
  onVehiclePress?: (vehicleId: string) => void;
}

/**
 * Single animated dot component
 */
function AnimatedDot({
  isActive,
  activeColor,
  inactiveColor,
}: {
  isActive: boolean;
  activeColor: string;
  inactiveColor: string;
}) {
  const animValue = useRef(new Animated.Value(isActive ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(animValue, {
      toValue: isActive ? 1 : 0,
      useNativeDriver: false,
      friction: 8,
      tension: 100,
    }).start();
  }, [isActive, animValue]);

  // Interpolate all values from the single animation value
  const width = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [6, 20],
  });

  const scale = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });

  const opacity = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });

  const backgroundColor = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [inactiveColor, activeColor],
  });

  return (
    <Animated.View
      style={[
        styles.dot,
        {
          width,
          backgroundColor,
          transform: [{ scale }],
          opacity,
        },
      ]}
    />
  );
}

/**
 * Pagination dots component with elegant animations
 */
function PaginationDots({
  total,
  current,
  activeColor,
  inactiveColor,
}: {
  total: number;
  current: number;
  activeColor: string;
  inactiveColor: string;
}) {
  if (total <= 1) return null;

  return (
    <View style={styles.pagination}>
      {Array.from({ length: total }).map((_, index) => (
        <AnimatedDot
          key={index}
          isActive={index === current}
          activeColor={activeColor}
          inactiveColor={inactiveColor}
        />
      ))}
    </View>
  );
}

/**
 * Empty state when no vehicles assigned
 */
function EmptyVehicleState() {
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <View style={[styles.emptyContainer, { backgroundColor: colors.surface }]}>
      <View style={[styles.emptyIconContainer, { backgroundColor: colors.background }]}>
        <Car size={32} color={colors.textSecondary} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>
        {t("instructor.profile.noVehicleAssigned") || "Kein Fahrzeug zugewiesen"}
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
        {t("instructor.profile.noVehicleDescription") ||
          "Sie haben derzeit kein Fahrzeug zugewiesen."}
      </Text>
    </View>
  );
}

/**
 * Skeleton loading state
 */
function VehicleCardSkeleton() {
  const { colors } = useStyles();

  return (
    <View style={[styles.skeletonCard, { backgroundColor: colors.surface }]}>
      {/* Skeleton Image */}
      <SkeletonBox height={160} borderRadius={0} />

      {/* Skeleton Info */}
      <View style={styles.skeletonInfo}>
        <View style={styles.skeletonHeader}>
          <View>
            <SkeletonText width={140} height={18} style={{ marginBottom: 8 }} />
            <SkeletonText width={180} height={14} />
          </View>
          <View style={styles.skeletonLicensePlate}>
            <SkeletonText width={60} height={11} style={{ marginBottom: 4 }} />
            <SkeletonBox width={80} height={28} borderRadius={6} />
          </View>
        </View>

        {/* Skeleton Stats */}
        <View style={styles.skeletonStats}>
          <SkeletonText width={80} height={14} />
          <SkeletonText width={80} height={14} />
          <SkeletonText width={80} height={14} />
        </View>
      </View>
    </View>
  );
}

/**
 * Horizontal carousel for vehicles with pagination dots
 */
export function VehicleCarousel({
  vehicles,
  isLoading = false,
  onVehiclePress,
}: VehicleCarouselProps) {
  const { colors } = useStyles();
  const { width: screenWidth } = useWindowDimensions();
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  // Calculate card width dynamically based on screen width
  const cardWidth = screenWidth - CARD_MARGIN * 2;

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / (cardWidth + CARD_GAP));
      setCurrentIndex(Math.max(0, Math.min(index, vehicles.length - 1)));
    },
    [vehicles.length, cardWidth]
  );

  // Show skeleton while loading
  if (isLoading) {
    return <VehicleCardSkeleton />;
  }

  // Show empty state if no vehicles
  if (!vehicles || vehicles.length === 0) {
    return <EmptyVehicleState />;
  }

  // Single vehicle - no carousel needed
  const firstVehicle = vehicles[0];
  if (vehicles.length === 1 && firstVehicle) {
    return (
      <VehicleCard
        vehicle={firstVehicle}
        onPress={onVehiclePress ? () => onVehiclePress(firstVehicle.id) : undefined}
      />
    );
  }

  // Multiple vehicles - show carousel
  return (
    <View>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled={false}
        snapToInterval={cardWidth + CARD_GAP}
        snapToAlignment="start"
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
      >
        {vehicles.map((vehicle, index) => (
          <View
            key={vehicle.id}
            style={[styles.cardWrapper, index === vehicles.length - 1 && styles.lastCardWrapper]}
          >
            <VehicleCard
              vehicle={vehicle}
              width={cardWidth}
              onPress={onVehiclePress ? () => onVehiclePress(vehicle.id) : undefined}
            />
          </View>
        ))}
      </ScrollView>

      <PaginationDots
        total={vehicles.length}
        current={currentIndex}
        activeColor={colors.primary}
        inactiveColor={colors.border}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingLeft: 0,
  },
  cardWrapper: {
    marginRight: CARD_GAP,
  },
  lastCardWrapper: {
    marginRight: 0,
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    gap: 6,
    paddingVertical: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  emptyContainer: {
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  skeletonCard: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  skeletonInfo: {
    padding: 16,
  },
  skeletonHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  skeletonLicensePlate: {
    alignItems: "flex-end",
  },
  skeletonStats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

export default VehicleCarousel;
