/**
 * Instructor Vehicles List Screen
 * Displays all vehicles assigned to the instructor
 */

import { useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Image,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Car,
  Fuel,
  Gauge,
  Settings2,
  ChevronRight,
  AlertTriangle,
  Archive,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { EmptyState, ScreenHeader } from "@/components/ui";
import { VehicleListSkeleton, VehicleIllustration } from "@/components/instructor";
import { useInstructorVehicles } from "@/hooks/useInstructorVehicles";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import type { Vehicle, VehicleStatus } from "@/types/instructor";

/**
 * Get status badge color based on vehicle status
 */
function getStatusColor(status: VehicleStatus, colors: ReturnType<typeof useStyles>["colors"]) {
  switch (status) {
    case "ACTIVE":
      return { bg: colors.success + "20", text: colors.success };
    case "IN_MAINTENANCE":
      return { bg: colors.warning + "20", text: colors.warning };
    case "ARCHIVED":
      return { bg: colors.textSecondary + "20", text: colors.textSecondary };
    default:
      return { bg: colors.border, text: colors.textSecondary };
  }
}

/**
 * Get status icon based on vehicle status
 */
function getStatusIcon(status: VehicleStatus) {
  switch (status) {
    case "ACTIVE":
      return Car;
    case "IN_MAINTENANCE":
      return AlertTriangle;
    case "ARCHIVED":
      return Archive;
    default:
      return Car;
  }
}

/**
 * Vehicle Card Component
 */
function VehicleCard({ vehicle, onPress }: { vehicle: Vehicle; onPress: () => void }) {
  const styles = useVehicleCardStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const statusColors = getStatusColor(vehicle.status, colors);
  const StatusIcon = getStatusIcon(vehicle.status);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  // Build display name from brand/model or name
  const displayName =
    vehicle.brand && vehicle.model ? `${vehicle.brand} ${vehicle.model}` : vehicle.name;

  // Build subtitle
  const subtitle = [
    vehicle.year,
    vehicle.color,
    vehicle.transmission && t(`instructor.vehicles.transmissionTypes.${vehicle.transmission}`),
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
    >
      <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
        {/* Vehicle Image Placeholder */}
        <View style={styles.imageContainer}>
          {vehicle.image_id ? (
            <Image
              source={{ uri: `https://api.example.com/files/${vehicle.image_id}` }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <VehicleIllustration size={140} primaryColor={colors.primary} />
            </View>
          )}

          {/* Status Badge */}
          <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
            <StatusIcon size={14} color={statusColors.text} strokeWidth={2} />
            <Text style={[styles.statusText, { color: statusColors.text }]}>
              {t(`instructor.vehicles.status.${vehicle.status}`)}
            </Text>
          </View>
        </View>

        {/* Vehicle Info */}
        <View style={styles.cardContent}>
          {/* Header Row */}
          <View style={styles.headerRow}>
            <View style={styles.titleContainer}>
              <Text style={styles.title} numberOfLines={1}>
                {displayName}
              </Text>
              {subtitle && (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              )}
            </View>

            {/* License Plate */}
            <View style={styles.licensePlateContainer}>
              <View style={styles.licensePlate}>
                <Text style={styles.licensePlateText}>{vehicle.license_plate}</Text>
              </View>
            </View>
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            {vehicle.fuel_type && (
              <View style={styles.statItem}>
                <Fuel size={iconSizes.sm} color={colors.textSecondary} strokeWidth={2} />
                <Text style={styles.statText}>
                  {t(`instructor.vehicles.fuelTypes.${vehicle.fuel_type}`)}
                </Text>
              </View>
            )}

            {vehicle.current_millage && (
              <View style={styles.statItem}>
                <Gauge size={iconSizes.sm} color={colors.textSecondary} strokeWidth={2} />
                <Text style={styles.statText}>
                  {parseInt(vehicle.current_millage, 10).toLocaleString()} km
                </Text>
              </View>
            )}

            {vehicle.transmission && (
              <View style={styles.statItem}>
                <Settings2 size={iconSizes.sm} color={colors.textSecondary} strokeWidth={2} />
                <Text style={styles.statText}>
                  {t(`instructor.vehicles.transmissionTypes.${vehicle.transmission}`)}
                </Text>
              </View>
            )}

            {/* Chevron */}
            <View style={styles.chevronContainer}>
              <ChevronRight size={20} color={colors.textSecondary} strokeWidth={2} />
            </View>
          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function InstructorVehiclesScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const router = useRouter();

  const { vehicles, isLoading, isRefetching, refetch } = useInstructorVehicles();

  const handleVehiclePress = useCallback(
    (vehicleId: string) => {
      router.push(`/(instructor)/vehicles/${vehicleId}`);
    },
    [router]
  );

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t("instructor.vehicles.myVehicles")} />
        <VehicleListSkeleton count={2} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title={t("instructor.vehicles.myVehicles")} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {vehicles.length === 0 ? (
          <EmptyState
            icon={<VehicleIllustration size={160} primaryColor={colors.textSecondary} />}
            title={t("instructor.vehicles.noVehicles")}
            description={t("instructor.vehicles.noVehiclesDesc")}
            asCard={false}
          />
        ) : (
          vehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              onPress={() => handleVehiclePress(vehicle.id)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
}));

const useVehicleCardStyles = createThemedStyles((colors) => ({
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
    backgroundColor: colors.surface,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadge: {
    position: "absolute",
    top: spacing[3],
    left: spacing[3],
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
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
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[1],
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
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
  licensePlateText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: 0.5,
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
  statText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chevronContainer: {
    marginLeft: "auto",
  },
}));
