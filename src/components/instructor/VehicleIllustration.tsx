/**
 * VehicleIllustration Component
 * A stylized, modern vehicle illustration for empty states and placeholders
 * Includes type-specific illustrations: car, motorcycle, scooter, truck, bus, tractor, trailer
 */

import { useId } from "react";
import { View } from "react-native";
import Svg, { Path, Circle, Rect, Defs, LinearGradient, Stop, G } from "react-native-svg";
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

// ─── MDI Icon Paths for non-car vehicle types (Apache 2.0 License) ───────────
// Source: https://pictogrammers.com/library/mdi/

const MDI_PATHS = {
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

// ─── Shared MDI helper for non-car vehicle types ─────────────────────────────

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

function useVehicleColors(primaryColor?: string, accentColor?: string) {
  const { colors } = useStyles();
  return {
    primary: primaryColor || colors.primary,
    accent: accentColor || colors.textSecondary,
  };
}

// ─── Car (PKW) — detailed stylized illustration ─────────────────────────────

/**
 * A stylized modern car illustration
 * Used as placeholder when no vehicle image is available
 */
export function VehicleIllustration({
  size = 120,
  primaryColor,
  accentColor,
}: VehicleIllustrationProps) {
  const { colors } = useStyles();
  const styles = useIllustrationStyles();

  const primary = primaryColor || colors.primary;
  const accent = accentColor || colors.textSecondary;
  const height = size * 0.6;

  return (
    <View style={[styles.container, { width: size, height }]}>
      <Svg width={size} height={height} viewBox="0 0 200 120">
        <Defs>
          <LinearGradient id="bodyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={primary} stopOpacity={1} />
            <Stop offset="100%" stopColor={primary} stopOpacity={0.7} />
          </LinearGradient>

          <LinearGradient id="windowGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#87CEEB" stopOpacity={0.8} />
            <Stop offset="100%" stopColor="#5BA3C6" stopOpacity={0.9} />
          </LinearGradient>

          <LinearGradient id="shadowGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#000000" stopOpacity={0.1} />
            <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {/* Ground shadow */}
        <Path d="M30 105 Q100 115 170 105 L170 108 Q100 118 30 108 Z" fill="url(#shadowGradient)" />

        <G>
          {/* Lower body */}
          <Path
            d="M25 75
               L25 85
               Q25 95 35 95
               L50 95
               Q52 95 52 93
               L52 85
               L148 85
               L148 93
               Q148 95 150 95
               L165 95
               Q175 95 175 85
               L175 75
               Q175 70 170 68
               L30 68
               Q25 70 25 75 Z"
            fill="url(#bodyGradient)"
          />

          {/* Upper body / roof */}
          <Path
            d="M55 68
               L65 40
               Q67 35 75 35
               L130 35
               Q138 35 140 40
               L155 68 Z"
            fill="url(#bodyGradient)"
          />

          {/* Front windshield */}
          <Path
            d="M62 65
               L70 43
               Q71 40 75 40
               L90 40
               L90 65 Z"
            fill="url(#windowGradient)"
          />

          {/* Rear windshield */}
          <Path
            d="M110 40
               L125 40
               Q129 40 130 43
               L147 65
               L110 65 Z"
            fill="url(#windowGradient)"
          />

          {/* Side window */}
          <Path d="M92 40 L108 40 L108 65 L92 65 Z" fill="url(#windowGradient)" />

          {/* Window dividers */}
          <Path d="M90 40 L90 65" stroke={primary} strokeWidth={2} />
          <Path d="M110 40 L110 65" stroke={primary} strokeWidth={2} />

          {/* Headlight */}
          <Rect x={165} y={72} width={8} height={6} rx={2} fill="#FFFACD" opacity={0.9} />

          {/* Taillight */}
          <Rect x={27} y={72} width={6} height={6} rx={2} fill="#FF6B6B" opacity={0.9} />

          {/* Front grille lines */}
          <Path
            d="M160 76 L168 76 M160 79 L168 79 M160 82 L168 82"
            stroke={accent}
            strokeWidth={1}
            strokeOpacity={0.5}
          />

          {/* Door handle */}
          <Rect x={85} y={72} width={12} height={3} rx={1.5} fill={accent} opacity={0.4} />

          {/* Side mirror */}
          <Path d="M55 58 L50 55 L50 62 L55 62 Z" fill={primary} />

          {/* Roof highlight */}
          <Path
            d="M70 38 Q100 33 130 38"
            stroke="#FFFFFF"
            strokeWidth={1.5}
            strokeOpacity={0.3}
            fill="none"
          />
        </G>

        {/* Wheels */}
        <G>
          {/* Front wheel */}
          <Circle cx={145} cy={90} r={15} fill="#1a1a1a" />
          <Circle cx={145} cy={90} r={12} fill="#333333" />
          <Circle cx={145} cy={90} r={8} fill="#555555" />
          <Circle cx={145} cy={90} r={4} fill="#777777" />
          <Path
            d="M145 82 L145 98 M137 90 L153 90 M139 84 L151 96 M139 96 L151 84"
            stroke="#444444"
            strokeWidth={2}
          />
          <Circle cx={145} cy={90} r={2} fill="#999999" />

          {/* Rear wheel */}
          <Circle cx={55} cy={90} r={15} fill="#1a1a1a" />
          <Circle cx={55} cy={90} r={12} fill="#333333" />
          <Circle cx={55} cy={90} r={8} fill="#555555" />
          <Circle cx={55} cy={90} r={4} fill="#777777" />
          <Path
            d="M55 82 L55 98 M47 90 L63 90 M49 84 L61 96 M49 96 L61 84"
            stroke="#444444"
            strokeWidth={2}
          />
          <Circle cx={55} cy={90} r={2} fill="#999999" />
        </G>

        {/* Wheel well shadows */}
        <Path
          d="M40 85 Q55 75 70 85"
          stroke="#000000"
          strokeWidth={2}
          strokeOpacity={0.1}
          fill="none"
        />
        <Path
          d="M130 85 Q145 75 160 85"
          stroke="#000000"
          strokeWidth={2}
          strokeOpacity={0.1}
          fill="none"
        />
      </Svg>
    </View>
  );
}

// ─── Non-car vehicle types (MDI icons) ──────────────────────────────────────

function MotorcycleIllustration({
  size = 120,
  primaryColor,
  accentColor,
}: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.motorbike} size={size} primary={primary} id="moto" />;
}

function ScooterIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.moped} size={size} primary={primary} id="scoot" />;
}

function TruckIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.truck} size={size} primary={primary} id="truck" />;
}

function BusIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.busSide} size={size} primary={primary} id="bus" />;
}

function TractorIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.tractor} size={size} primary={primary} id="tractor" />;
}

function TrailerIllustration({ size = 120, primaryColor, accentColor }: VehicleIllustrationProps) {
  const { primary } = useVehicleColors(primaryColor, accentColor);
  return <MdiVehicle path={MDI_PATHS.truckTrailer} size={size} primary={primary} id="trailer" />;
}

// ─── Type-aware illustration router ─────────────────────────────────────────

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

// ─── Small car icon ─────────────────────────────────────────────────────────

/**
 * A minimal car icon for smaller contexts
 */
export function VehicleIcon({ size = 48, color }: { size?: number; color?: string }) {
  const { colors } = useStyles();
  const fillColor = color || colors.primary;

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="iconGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={fillColor} stopOpacity={1} />
          <Stop offset="100%" stopColor={fillColor} stopOpacity={0.7} />
        </LinearGradient>
      </Defs>

      {/* Car body */}
      <Path
        d="M8 28 L8 32 Q8 36 12 36 L14 36 L14 32 L34 32 L34 36 L36 36 Q40 36 40 32 L40 28 Q40 26 38 25 L32 22 L30 16 Q29 14 26 14 L22 14 Q19 14 18 16 L16 22 L10 25 Q8 26 8 28 Z"
        fill="url(#iconGradient)"
      />

      {/* Windows */}
      <Path
        d="M19 22 L21 16.5 Q21.5 15.5 23 15.5 L25 15.5 Q26.5 15.5 27 16.5 L29 22 Z"
        fill="#87CEEB"
        opacity={0.8}
      />

      {/* Wheels */}
      <Circle cx={15} cy={34} r={4} fill="#333333" />
      <Circle cx={15} cy={34} r={2} fill="#666666" />
      <Circle cx={33} cy={34} r={4} fill="#333333" />
      <Circle cx={33} cy={34} r={2} fill="#666666" />

      {/* Headlight */}
      <Rect x={37} y={27} width={2} height={3} rx={0.5} fill="#FFFACD" />

      {/* Taillight */}
      <Rect x={9} y={27} width={2} height={3} rx={0.5} fill="#FF6B6B" />
    </Svg>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const useIllustrationStyles = createThemedStyles(() => ({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
}));

export default VehicleIllustration;
