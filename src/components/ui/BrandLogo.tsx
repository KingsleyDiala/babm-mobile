/**
 * Brand Logo Component
 * Displays the BAFahrschule logo with image and styled text
 */

import { View, Text, Image, ViewStyle, StyleSheet } from "react-native";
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
    <View style={[styles.container, style]}>
      <Image
        source={require("../../../assets/images/logo.png")}
        style={[styles.image, { width: sizeConfig.image, height: sizeConfig.image }]}
        resizeMode="contain"
      />
      {showText && (
        <View style={styles.textContainer}>
          <Text style={[styles.textBold, { fontSize: sizeConfig.fontSize }]}>
            <Text style={[styles.textExtrabold, { color: colors.primary.navy }]}>BA</Text>
            <Text style={[styles.textSemibold, { color: colors.primary.cyan }]}>Fahrschule</Text>
          </Text>
        </View>
      )}
      {showTagline && (
        <Text
          style={[
            styles.tagline,
            {
              fontSize: sizeConfig.taglineSize,
              color: isDark ? colors.dark.textSecondary : colors.light.textSecondary,
              lineHeight: 20,
            },
          ]}
        >
          Verbindung zwischen{"\n"}Fahrlehrer und Fahrschüler
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  image: {
    marginBottom: 8,
  },
  textContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  textBold: {
    fontWeight: "700",
  },
  textExtrabold: {
    fontWeight: "800",
  },
  textSemibold: {
    fontWeight: "600",
  },
  tagline: {
    textAlign: "center",
    marginTop: 8,
  },
});
