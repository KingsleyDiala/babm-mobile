/**
 * VehicleIllustration Component
 * Professional vehicle illustrations using Material Design Icons (Apache 2.0)
 * Includes type-specific illustrations: car, motorcycle, scooter, truck, bus, tractor, trailer
 */

import { useId } from "react";
import { View } from "react-native";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";
import { createThemedStyles, useStyles } from "@/styles";
import { getVehicleCategory, type VehicleCategory } from "@/utils/vehicle-category";

interface VehicleIllustrationProps {
  /** Size of the illustration (width) */
  size?: number;
  /** Primary color (defaults to theme primary) */
  primaryColor?: string;
  /** Secondary color for accents */
  accentColor?: string;
  /** Whether to show animated shimmer effect */
  animated?: boolean;
}

interface VehicleTypeIllustrationProps extends VehicleIllustrationProps {
  /** Vehicle data to detect type from */
  vehicle: {
    vehicle_type?: string | null;
    name?: string;
    brand?: string;
    model?: string;
  };
}

// ─── MDI Icon Paths (Material Design Icons — Apache 2.0 License) ────────────
// Source: https://pictogrammers.com/library/mdi/
// All paths use viewBox "0 0 24 24"

const MDI_PATHS = {
  carSide:
    "M16,6L19,10H21C22.11,10 23,10.89 23,12V15H21A3,3 0 0,1 18,18A3,3 0 0,1 15,15H9A3,3 0 0,1 6,18A3,3 0 0,1 3,15H1V12C1,10.89 1.89,10 3,10L6,6H16M10.5,7.5H6.75L4.86,10H10.5V7.5M12,7.5V10H17.14L15.25,7.5H12M6,13.5A1.5,1.5 0 0,0 4.5,15A1.5,1.5 0 0,0 6,16.5A1.5,1.5 0 0,0 7.5,15A1.5,1.5 0 0,0 6,13.5M18,13.5A1.5,1.5 0 0,0 16.5,15A1.5,1.5 0 0,0 18,16.5A1.5,1.5 0 0,0 19.5,15A1.5,1.5 0 0,0 18,13.5Z",
  motorbike:
    "M17.42,10L13.41,6H9V8H12.59L14.59,10H6.5C4,10 2,12 2,14.5C2,17 4,19 6.5,19C8.72,19 10.56,17.38 10.92,15.27L13.04,14C13,14.17 13,14.33 13,14.5C13,17 15,19 17.5,19C20,19 22,17 22,14.5C22,12 20,10 17.5,10M8.84,15.26C8.5,16.27 7.58,17 6.47,17C5.09,17 3.97,15.88 3.97,14.5C3.97,13.12 5.09,12 6.47,12C7.59,12 8.5,12.74 8.84,13.75H6V15.25L8.84,15.26M17.47,17C16.09,17 14.97,15.88 14.97,14.5C14.97,13.12 16.09,12 17.47,12A2.5,2.5 0 0,1 19.97,14.5A2.5,2.5 0 0,1 17.47,17Z",
  moped:
    "M19 15C19.55 15 20 15.45 20 16C20 16.55 19.55 17 19 17S18 16.55 18 16C18 15.45 18.45 15 19 15M19 13C17.34 13 16 14.34 16 16S17.34 19 19 19 22 17.66 22 16 20.66 13 19 13M10 6H5V8H10V6M17 5H14V7H17V9.65L13.5 14H10V9H6C3.79 9 2 10.79 2 13V16H4C4 17.66 5.34 19 7 19S10 17.66 10 16H14.5L19 10.35V7C19 5.9 18.11 5 17 5M7 17C6.45 17 6 16.55 6 16H8C8 16.55 7.55 17 7 17Z",
  truck:
    "M18,18.5A1.5,1.5 0 0,1 16.5,17A1.5,1.5 0 0,1 18,15.5A1.5,1.5 0 0,1 19.5,17A1.5,1.5 0 0,1 18,18.5M19.5,9.5L21.46,12H17V9.5M6,18.5A1.5,1.5 0 0,1 4.5,17A1.5,1.5 0 0,1 6,15.5A1.5,1.5 0 0,1 7.5,17A1.5,1.5 0 0,1 6,18.5M20,8H17V4H3C1.89,4 1,4.89 1,6V17H3A3,3 0 0,0 6,20A3,3 0 0,0 9,17H15A3,3 0 0,0 18,20A3,3 0 0,0 21,17H23V12L20,8Z",
  busSide:
    "M3,6C1.89,6 1,6.89 1,8V15H3A3,3 0 0,0 6,18A3,3 0 0,0 9,15H15A3,3 0 0,0 18,18A3,3 0 0,0 21,15H23V8C23,6.89 22.11,6 21,6H3M2.5,7.5H6.5V10H2.5V7.5M8,7.5H12V10H8V7.5M13.5,7.5H17.5V10H13.5V7.5M19,7.5H21.5V13L19,11V7.5M6,13.5A1.5,1.5 0 0,1 7.5,15A1.5,1.5 0 0,1 6,16.5A1.5,1.5 0 0,1 4.5,15A1.5,1.5 0 0,1 6,13.5M18,13.5A1.5,1.5 0 0,1 19.5,15A1.5,1.5 0 0,1 18,16.5A1.5,1.5 0 0,1 16.5,15A1.5,1.5 0 0,1 18,13.5Z",
  tractor:
    "M5,4V11.26C3.2,11.9 2,13.6 2,15.5C2,18 4,20 6.5,20C8.79,20 10.71,18.28 10.97,16H15.17C15.06,16.32 15,16.66 15,17A3,3 0 0,0 18,20A3,3 0 0,0 21,17C21,16.66 20.94,16.32 20.82,16H22V13C22,11.89 21.11,11 20,11H15.04L13.65,4H5M7,6H12L13,11V14H10.74C10.16,12.38 8.71,11.23 7,11.03V6M6.5,13.25A2.25,2.25 0 0,1 8.75,15.5A2.25,2.25 0 0,1 6.5,17.75A2.25,2.25 0 0,1 4.25,15.5A2.25,2.25 0 0,1 6.5,13.25M18,15.5A1.5,1.5 0 0,1 19.5,17A1.5,1.5 0 0,1 18,18.5A1.5,1.5 0 0,1 16.5,17A1.5,1.5 0 0,1 18,15.5Z",
  truckTrailer:
    "M22,15V17H10A3,3 0 0,1 7,20A3,3 0 0,1 4,17H2V6A2,2 0 0,1 4,4H17A2,2 0 0,1 19,6V15H22M7,16A1,1 0 0,0 6,17A1,1 0 0,0 7,18A1,1 0 0,0 8,17A1,1 0 0,0 7,16Z",
};

// ─── Shared helpers ──────────────────────────────────────────────────────────

function useVehicleColors(primaryColor?: string, accentColor?: string) {
  const { colors } = useStyles();
  return {
    primary: primaryColor || colors.primary,
    accent: accentColor || colors.textSecondary,
  };
}

/**
 * Wrapper for rendering an MDI icon path at a given size with gradient fill.
 * Uses a single Svg with viewBox="0 0 24 24" — the width/height props handle scaling.
 */
function MdiVehicle({
  path,
  size,
  primary,
  id,
}: {
  path: string;
  size: number;
  primary: string;
  id: string;
}) {
  const styles = useIllustrationStyles();
  const height = size * 0.6;
  const uniqueId = useId();
  const gradientId = `grad_${id}_${uniqueId}`;

  return (
    <View style={[styles.container, { width: size, height }]}>
      <Svg width={size} height={height} viewBox="0 0 24 24">
        <Defs>
          <LinearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={primary} stopOpacity={1} />
            <Stop offset="100%" stopColor={primary} stopOpacity={0.75} />
          </LinearGradient>
        </Defs>
        <Path d={path} fill={`url(#${gradientId})`} />
      </Svg>
    </View>
  );
}

// ─── Car (PKW) ───────────────────────────────────────────────────────────────

export function VehicleIllustration({
  size = 120,
  primaryColor,
  accentColor,
}: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.carSide} size={size} primary={primary} id="car" />;
}

// ─── Motorcycle (MOTORRAD) ───────────────────────────────────────────────────

function MotorcycleIllustration({
  size = 120,
  primaryColor,
  accentColor,
}: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.motorbike} size={size} primary={primary} id="moto" />;
}

// ─── Scooter / Mofa (MOFA) ──────────────────────────────────────────────────

function ScooterIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.moped} size={size} primary={primary} id="scoot" />;
}

// ─── Truck (LKW) ─────────────────────────────────────────────────────────────

function TruckIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.truck} size={size} primary={primary} id="truck" />;
}

// ─── Bus (BUS) ───────────────────────────────────────────────────────────────

function BusIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.busSide} size={size} primary={primary} id="bus" />;
}

// ─── Tractor (TRAKTOR) ──────────────────────────────────────────────────────

function TractorIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.tractor} size={size} primary={primary} id="tractor" />;
}

// ─── Trailer (ANHAENGER) ────────────────────────────────────────────────────

function TrailerIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.truckTrailer} size={size} primary={primary} id="trailer" />;
}

// ─── Type-aware illustration router ──────────────────────────────────────────

const ILLUSTRATION_MAP: Record<VehicleCategory, React.ComponentType<VehicleIllustrationProps>> = {
  PKW: VehicleIllustration,
  MOTORRAD: MotorcycleIllustration,
  MOFA: ScooterIllustration,
  LKW: TruckIllustration,
  BUS: BusIllustration,
  TRAKTOR: TractorIllustration,
  ANHAENGER: TrailerIllustration,
};

/**
 * Renders the correct vehicle illustration based on detected vehicle type.
 * Falls back to the generic car (PKW) illustration.
 */
export function VehicleTypeIllustration({ vehicle, ...props }: VehicleTypeIllustrationProps) {
  const category = getVehicleCategory(vehicle);
  const Component = ILLUSTRATION_MAP[category];
  return <Component {...props} />;
}

// ─── Small car icon ──────────────────────────────────────────────────────────

/**
 * A minimal car icon for smaller contexts (uses MDI car-side)
 */
export function VehicleIcon({ size = 48, color }: { size?: number; color?: string }) {
  const { colors } = useStyles();
  const fillColor = color || colors.primary;
  const uniqueId = useId();
  const gradientId = `iconGradient_${uniqueId}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={fillColor} stopOpacity={1} />
          <Stop offset="100%" stopColor={fillColor} stopOpacity={0.7} />
        </LinearGradient>
      </Defs>
      <Path d={MDI_PATHS.carSide} fill={`url(#${gradientId})`} />
    </Svg>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const useIllustrationStyles = createThemedStyles(() => ({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
}));

export default VehicleIllustration;
