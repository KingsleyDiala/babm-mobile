/**
 * VehicleCard Component
 * Displays a single vehicle with image, details, and stats
 */

import { useRef } from "react";
import { View, Text, Image, StyleSheet, ViewStyle, Pressable, Animated } from "react-native";
import { Fuel, Gauge, CheckCircle, Wrench } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useStyles } from "@/styles";
import type { Vehicle } from "@/types/instructor";

interface VehicleCardProps {
  /** Vehicle data to display */
  vehicle: Vehicle;
  /** Custom width for carousel sizing */
  width?: number;
  /** Custom container style */
  style?: ViewStyle;
  /** Press handler — when provided, the card becomes tappable */
  onPress?: () => void;
}

/**
 * Vehicle card showing image, name, details, and stats
 */
export function VehicleCard({ vehicle, width, style, onPress }: VehicleCardProps) {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Determine status badge
  const isActive = vehicle.status === "ACTIVE";
  const isMaintenance = vehicle.status === "IN_MAINTENANCE";

  // Build vehicle name from brand and model
  const vehicleName =
    `${vehicle.brand || ""} ${vehicle.model || vehicle.name}`.trim() || vehicle.name;
  const modelLabel = t("instructor.profile.model");
  const vehicleDetails = `${vehicle.year || ""} ${modelLabel}${vehicle.color ? ` • ${vehicle.color}` : ""}`;

  // Default vehicle image placeholder
  const vehicleImageUri = "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400";

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true, friction: 8 }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
  };

  const Wrapper = onPress ? Pressable : View;
  const wrapperProps = onPress
    ? { onPress, onPressIn: handlePressIn, onPressOut: handlePressOut }
    : {};

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Wrapper
        {...wrapperProps}
        style={[styles.container, { backgroundColor: colors.surface, width: width }, style]}
      >
        {/* Vehicle Image */}
        <View style={styles.imageContainer}>
          <Image source={{ uri: vehicleImageUri }} style={styles.image} resizeMode="cover" />
          {/* Status Badge */}
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isActive
                  ? colors.success
                  : isMaintenance
                    ? colors.warning
                    : colors.textSecondary,
              },
            ]}
          >
            <Text style={styles.statusBadgeText}>
              {isActive
                ? t("instructor.profile.active")
                : isMaintenance
                  ? t("instructor.profile.maintenance")
                  : t("instructor.profile.archived")}
            </Text>
          </View>
        </View>

        {/* Vehicle Info */}
        <View style={styles.info}>
          <View style={styles.header}>
            <View style={styles.nameContainer}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {vehicleName}
              </Text>
              <Text style={[styles.details, { color: colors.textSecondary }]} numberOfLines={1}>
                {vehicleDetails}
              </Text>
            </View>
            <View style={styles.licensePlateContainer}>
              <Text style={[styles.licensePlateLabel, { color: colors.textSecondary }]}>
                {t("instructor.profile.licensePlate")}
              </Text>
              <View
                style={[
                  styles.licensePlate,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.licensePlateText, { color: colors.text }]}>
                  {vehicle.license_plate || "—"}
                </Text>
              </View>
            </View>
          </View>

          {/* Vehicle Stats */}
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Fuel size={16} color={colors.textSecondary} />
              <Text style={[styles.statText, { color: colors.text }]}>
                {vehicle.fuel_type || t("instructor.profile.fuel")}
              </Text>
            </View>
            <View style={styles.stat}>
              <Gauge size={16} color={colors.textSecondary} />
              <Text style={[styles.statText, { color: colors.text }]}>
                {vehicle.current_millage || "— km"}
              </Text>
            </View>
            <View style={styles.stat}>
              {isMaintenance ? (
                <Wrench size={16} color={colors.warning} />
              ) : (
                <CheckCircle size={16} color={colors.success} />
              )}
              <Text
                style={[
                  styles.statText,
                  { color: isMaintenance ? colors.warning : colors.success },
                ]}
              >
                {isMaintenance
                  ? t("instructor.profile.maintenance")
                  : t("instructor.profile.serviceOk")}
              </Text>
            </View>
          </View>
        </View>
      </Wrapper>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
    overflow: "hidden",
  },
  imageContainer: {
    position: "relative",
    height: 160,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  statusBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  info: {
    padding: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  nameContainer: {
    flex: 1,
    marginRight: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  details: {
    fontSize: 14,
  },
  licensePlateContainer: {
    alignItems: "flex-end",
  },
  licensePlateLabel: {
    fontSize: 11,
    marginBottom: 4,
  },
  licensePlate: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  licensePlateText: {
    fontSize: 14,
    fontWeight: "600",
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statText: {
    fontSize: 14,
  },
});

export default VehicleCard;
