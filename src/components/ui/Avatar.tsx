/**
 * Avatar Component
 * User avatar with image or initials fallback
 */

import { View, Text, Image, StyleSheet, ViewStyle } from "react-native";
import { User } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { avatarSizes } from "@/theme";

type AvatarSize = "xs" | "sm" | "md" | "base" | "lg" | "xl" | "2xl" | "3xl";

interface AvatarProps {
  source?: string | null;
  name?: string;
  size?: AvatarSize;
  style?: ViewStyle;
  testID?: string;
}

export function Avatar({ source, name, size = "base", style, testID }: AvatarProps) {
  const { colors } = useTheme();

  const avatarSize = avatarSizes[size];
  const fontSize = avatarSize * 0.4;
  const iconSize = avatarSize * 0.5;

  const getInitials = (fullName?: string): string => {
    if (!fullName) return "";
    const parts = fullName.trim().split(" ");
    const firstPart = parts[0];
    const lastPart = parts[parts.length - 1];
    if (parts.length === 1 && firstPart) {
      return firstPart.charAt(0).toUpperCase();
    }
    if (firstPart && lastPart) {
      return (firstPart.charAt(0) + lastPart.charAt(0)).toUpperCase();
    }
    return "";
  };

  const containerStyle: ViewStyle = {
    width: avatarSize,
    height: avatarSize,
    borderRadius: avatarSize / 2,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  };

  // If we have a valid image source
  if (source) {
    return (
      <View style={[containerStyle, style]} testID={testID}>
        <Image source={{ uri: source }} style={styles.image} resizeMode="cover" />
      </View>
    );
  }

  // If we have a name, show initials
  if (name) {
    return (
      <View style={[containerStyle, style]} testID={testID}>
        <Text
          style={[
            styles.initials,
            {
              fontSize,
              color: colors.common.white,
            },
          ]}
        >
          {getInitials(name)}
        </Text>
      </View>
    );
  }

  // Default: show user icon
  return (
    <View style={[containerStyle, { backgroundColor: colors.surface }, style]} testID={testID}>
      <User size={iconSize} color={colors.textSecondary} />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    width: "100%",
    height: "100%",
  },
  initials: {
    fontWeight: "600",
  },
});
