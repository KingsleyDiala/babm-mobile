/**
 * Avatar Component
 * User avatar with image or initials fallback
 * Supports loading state with skeleton animation
 * Handles image loading errors gracefully
 */

import { useRef, useEffect, useState } from "react";
import { View, Text, Image, ViewStyle, Animated } from "react-native";
import { User } from "lucide-react-native";
import { useStyles } from "@/styles";

type AvatarSize = "xs" | "sm" | "md" | "base" | "lg" | "xl" | "2xl" | "3xl";

interface AvatarProps {
  source?: string | null;
  name?: string;
  size?: AvatarSize;
  style?: ViewStyle;
  testID?: string;
  /** Show skeleton loading state */
  isLoading?: boolean;
}

export function Avatar({ source, name, size = "base", style, testID, isLoading }: AvatarProps) {
  const { colors, avatarSizes, palette } = useStyles();
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(!!source);

  // Reset error state when source changes
  useEffect(() => {
    setImageError(false);
    setImageLoading(!!source);
  }, [source]);

  // Skeleton shimmer animation
  const shimmerAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (!isLoading && !imageLoading) return;

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [isLoading, imageLoading, shimmerAnim]);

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
  };

  const baseContainerStyle = {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    overflow: "hidden" as const,
  };

  // Loading skeleton state
  if (isLoading) {
    return (
      <Animated.View
        style={[
          baseContainerStyle,
          { backgroundColor: colors.border, opacity: shimmerAnim },
          containerStyle,
          style,
        ]}
        testID={testID}
      />
    );
  }

  // If we have a valid image source and no error
  if (source && !imageError) {
    return (
      <View
        style={[baseContainerStyle, { backgroundColor: colors.primary }, containerStyle, style]}
        testID={testID}
      >
        {imageLoading && (
          <Animated.View
            style={{
              position: "absolute",
              width: "100%",
              height: "100%",
              backgroundColor: colors.border,
              opacity: shimmerAnim,
            }}
          />
        )}
        <Image
          source={{ uri: source }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
          onLoad={() => setImageLoading(false)}
          onError={() => {
            setImageError(true);
            setImageLoading(false);
          }}
        />
      </View>
    );
  }

  // If we have a name, show initials
  if (name) {
    return (
      <View
        style={[baseContainerStyle, { backgroundColor: colors.primary }, containerStyle, style]}
        testID={testID}
      >
        <Text
          style={{
            fontSize,
            color: palette.common.white,
            fontWeight: "600",
          }}
        >
          {getInitials(name)}
        </Text>
      </View>
    );
  }

  // Default: show user icon
  return (
    <View
      style={[baseContainerStyle, { backgroundColor: colors.surface }, containerStyle, style]}
      testID={testID}
    >
      <User size={iconSize} color={colors.textSecondary} />
    </View>
  );
}
