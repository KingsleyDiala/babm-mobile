/**
 * Brand Logo Component
 * Displays the BAFahrschule logo with image and styled text
 */

import { View, Text, Image, ViewStyle } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { colors } from "@/theme/colors";

interface BrandLogoProps {
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Whether to show the text below the logo */
  showText?: boolean;
  /** Whether to show the tagline */
  showTagline?: boolean;
  /** Custom container style */
  style?: ViewStyle;
}

const logoSizes = {
  sm: { image: 80, fontSize: 20, taglineSize: 12 },
  md: { image: 120, fontSize: 24, taglineSize: 14 },
  lg: { image: 160, fontSize: 32, taglineSize: 16 },
};

export function BrandLogo({
  size = "md",
  showText = true,
  showTagline = false,
  style,
}: BrandLogoProps) {
  const { isDark } = useTheme();
  const sizeConfig = logoSizes[size];

  return (
    <View className="items-center" style={style}>
      <Image
        source={require("../../../assets/images/logo.png")}
        className="mb-2"
        style={{ width: sizeConfig.image, height: sizeConfig.image }}
        resizeMode="contain"
      />
      {showText && (
        <View className="flex-row items-center">
          <Text className="font-bold" style={{ fontSize: sizeConfig.fontSize }}>
            <Text className="font-extrabold" style={{ color: colors.primary.navy }}>
              BA
            </Text>
            <Text className="font-semibold" style={{ color: colors.primary.cyan }}>
              Fahrschule
            </Text>
          </Text>
        </View>
      )}
      {showTagline && (
        <Text
          className="text-center mt-2"
          style={{
            fontSize: sizeConfig.taglineSize,
            color: isDark ? colors.dark.textSecondary : colors.light.textSecondary,
            lineHeight: 20,
          }}
        >
          Verbindung zwischen{"\n"}Fahrlehrer und Fahrschüler
        </Text>
      )}
    </View>
  );
}
