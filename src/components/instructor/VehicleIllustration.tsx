/**
 * VehicleIllustration Component
 * A stylized, modern vehicle illustration for empty states and placeholders
 */

import { View } from "react-native";
import Svg, { Path, Circle, Rect, Defs, LinearGradient, Stop, G } from "react-native-svg";
import { createThemedStyles, useStyles } from "@/styles";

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
          {/* Gradient for car body */}
          <LinearGradient id="bodyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={primary} stopOpacity={1} />
            <Stop offset="100%" stopColor={primary} stopOpacity={0.7} />
          </LinearGradient>

          {/* Gradient for windows */}
          <LinearGradient id="windowGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#87CEEB" stopOpacity={0.8} />
            <Stop offset="100%" stopColor="#5BA3C6" stopOpacity={0.9} />
          </LinearGradient>

          {/* Gradient for shadow */}
          <LinearGradient id="shadowGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#000000" stopOpacity={0.1} />
            <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {/* Ground shadow */}
        <Path d="M30 105 Q100 115 170 105 L170 108 Q100 118 30 108 Z" fill="url(#shadowGradient)" />

        {/* Car body - main shape */}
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
          {/* Wheel spokes */}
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
          {/* Wheel spokes */}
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

const useIllustrationStyles = createThemedStyles(() => ({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
}));

export default VehicleIllustration;
