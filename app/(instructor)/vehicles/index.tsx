/**
 * Instructor Vehicles List Screen
 * Displays all vehicles assigned to the instructor
 */

import { useCallback, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  Animated,
  TextInput,
  Pressable,
  LayoutAnimation,
  Platform,
  UIManager,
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
  Search,
  X,
  ShieldAlert,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

import { useQueries } from "@tanstack/react-query";
import { useTranslation } from "@/i18n";
import { EmptyState, BlurredHeaderScreen } from "@/components/ui";
import { VehicleListSkeleton, VehicleIllustration } from "@/components/instructor";
import { useInstructorVehicles } from "@/hooks/useInstructorVehicles";
import { getVehicleIssueReports } from "@/api/vehicle.api";
import { createThemedStyles, useStyles, spacing, borderRadius, common } from "@/styles";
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
function VehicleCard({
  vehicle,
  onPress,
  openIssueCount,
}: {
  vehicle: Vehicle;
  onPress: () => void;
  openIssueCount: number;
}) {
  const styles = useVehicleCardStyles();
  const { colors, iconSizes, palette } = useStyles();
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

          {/* Open Issues Badge */}
          {openIssueCount > 0 && (
            <View style={styles.issueBadge}>
              <ShieldAlert size={14} color={palette.common.white} strokeWidth={2} />
              <Text style={styles.issueBadgeText}>
                {t("instructor.vehicles.openIssues", { count: openIssueCount })}
              </Text>
            </View>
          )}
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
  const { colors } = useStyles();
  const searchStyles = useSearchStyles();
  const { t } = useTranslation();
  const router = useRouter();
  const searchInputRef = useRef<TextInput>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);

  // Animation values for search bar
  const searchBarOpacity = useRef(new Animated.Value(0)).current;
  const searchBarTranslateY = useRef(new Animated.Value(-10)).current;

  const { vehicles, isLoading, isRefetching, refetch } = useInstructorVehicles();

  // Fetch issue reports for all vehicles in parallel (avoids N+1 queries in VehicleCard)
  const vehicleIds = useMemo(() => vehicles?.map((v) => v.id) ?? [], [vehicles]);
  const issueQueries = useQueries({
    queries: vehicleIds.map((id) => ({
      queryKey: ["vehicle-issue-reports", id],
      queryFn: () => getVehicleIssueReports(id),
      enabled: !!id,
      staleTime: 60_000,
    })),
  });

  const issueCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    vehicleIds.forEach((id, index) => {
      const data = issueQueries[index]?.data;
      const reports = Array.isArray(data) ? data : [];
      map[id] = reports.filter(
        (r: { status: string }) => r.status === "open" || r.status === "in_progress"
      ).length;
    });
    return map;
  }, [vehicleIds, issueQueries]);

  // Filter vehicles based on search query
  const filteredVehicles = useMemo(() => {
    if (!searchQuery.trim()) return vehicles;
    const query = searchQuery.toLowerCase().trim();
    return vehicles.filter((vehicle) => {
      const name = vehicle.name?.toLowerCase() || "";
      const brand = vehicle.brand?.toLowerCase() || "";
      const model = vehicle.model?.toLowerCase() || "";
      const plate = vehicle.license_plate?.toLowerCase() || "";
      return (
        name.includes(query) ||
        brand.includes(query) ||
        model.includes(query) ||
        plate.includes(query)
      );
    });
  }, [vehicles, searchQuery]);

  const handleSearchOpen = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext({
      duration: 300,
      create: {
        type: LayoutAnimation.Types.spring,
        springDamping: 0.82,
        property: LayoutAnimation.Properties.opacity,
      },
      update: { type: LayoutAnimation.Types.spring, springDamping: 0.82 },
    });
    setIsSearchActive(true);
    Animated.parallel([
      Animated.spring(searchBarOpacity, {
        toValue: 1,
        useNativeDriver: true,
        tension: 65,
        friction: 10,
      }),
      Animated.spring(searchBarTranslateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 10,
      }),
    ]).start(() => {
      searchInputRef.current?.focus();
    });
  }, [searchBarOpacity, searchBarTranslateY]);

  const handleSearchClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    searchInputRef.current?.blur();
    Animated.parallel([
      Animated.timing(searchBarOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(searchBarTranslateY, {
        toValue: -10,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      LayoutAnimation.configureNext({
        duration: 250,
        update: { type: LayoutAnimation.Types.spring, springDamping: 0.82 },
        delete: {
          type: LayoutAnimation.Types.spring,
          springDamping: 0.82,
          property: LayoutAnimation.Properties.opacity,
        },
      });
      setSearchQuery("");
      setIsSearchActive(false);
    });
  }, [searchBarOpacity, searchBarTranslateY]);

  const handleVehiclePress = useCallback(
    (vehicleId: string) => {
      router.push(`/(instructor)/vehicles/${vehicleId}`);
    },
    [router]
  );

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Search icon button for header
  const searchButton = useMemo(
    () => (
      <Pressable
        onPress={isSearchActive ? handleSearchClose : handleSearchOpen}
        hitSlop={8}
        style={searchStyles.searchButton}
      >
        {isSearchActive ? (
          <X size={22} color={colors.text} strokeWidth={2} />
        ) : (
          <Search size={22} color={colors.text} strokeWidth={2} />
        )}
      </Pressable>
    ),
    [isSearchActive, handleSearchClose, handleSearchOpen, searchStyles, colors.text]
  );

  // Loading state
  if (isLoading) {
    return (
      <BlurredHeaderScreen
        title={t("instructor.vehicles.myVehicles")}
        onBack={() => router.back()}
        scrollable={true}
      >
        <VehicleListSkeleton count={2} />
      </BlurredHeaderScreen>
    );
  }

  const hasVehicles = vehicles.length > 0;
  const showNoResults = isSearchActive && searchQuery.trim() && filteredVehicles.length === 0;

  return (
    <BlurredHeaderScreen
      title={t("instructor.vehicles.myVehicles")}
      onBack={() => router.back()}
      scrollable={true}
      refreshing={isRefetching}
      onRefresh={handleRefresh}
      rightElement={hasVehicles ? searchButton : undefined}
    >
      {/* Animated Search Bar */}
      {isSearchActive && (
        <Animated.View
          style={[
            searchStyles.searchBarContainer,
            {
              opacity: searchBarOpacity,
              transform: [{ translateY: searchBarTranslateY }],
            },
          ]}
        >
          <View style={searchStyles.searchBar}>
            <Search size={18} color={colors.textSecondary} strokeWidth={2} />
            <TextInput
              ref={searchInputRef}
              style={searchStyles.searchInput}
              placeholder={t("instructor.vehicles.searchPlaceholder")}
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                hitSlop={8}
              >
                <View style={searchStyles.clearButton}>
                  <X size={14} color={colors.textSecondary} strokeWidth={2.5} />
                </View>
              </Pressable>
            )}
          </View>
        </Animated.View>
      )}

      {!hasVehicles ? (
        <EmptyState
          icon={<VehicleIllustration size={160} primaryColor={colors.textSecondary} />}
          title={t("instructor.vehicles.noVehicles")}
          description={t("instructor.vehicles.noVehiclesDesc")}
          asCard={false}
        />
      ) : showNoResults ? (
        <EmptyState
          icon={<Search size={48} color={colors.textSecondary} strokeWidth={1.5} />}
          title={t("instructor.vehicles.noSearchResults")}
          asCard={false}
        />
      ) : (
        filteredVehicles.map((vehicle) => (
          <VehicleCard
            key={vehicle.id}
            vehicle={vehicle}
            onPress={() => handleVehiclePress(vehicle.id)}
            openIssueCount={issueCountMap[vehicle.id] || 0}
          />
        ))
      )}
    </BlurredHeaderScreen>
  );
}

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
  issueBadge: {
    position: "absolute",
    top: spacing[3],
    right: spacing[3],
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    backgroundColor: colors.error,
  },
  issueBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: common.white,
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

const useSearchStyles = createThemedStyles((colors) => ({
  searchButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: borderRadius.full,
  },
  searchBarContainer: {
    marginBottom: spacing[3],
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[3],
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing[2],
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    height: "100%",
    padding: 0,
  },
  clearButton: {
    width: 20,
    height: 20,
    borderRadius: borderRadius.full,
    backgroundColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
}));
