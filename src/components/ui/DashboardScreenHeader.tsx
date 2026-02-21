/**
 * DashboardScreenHeader Component
 * Consistent header for dashboard-style screens with title, subtitle, and avatar
 * Used across student tab screens for visual consistency
 */

import { View, Text, StyleProp, ViewStyle, Animated } from "react-native";

import { createThemedStyles } from "@/styles";
import { Avatar } from "./Avatar";

interface DashboardScreenHeaderProps {
  /** Main title text */
  title: string;
  /** Subtitle text (e.g., date, description) */
  subtitle?: string;
  /** User's full name for avatar fallback */
  fullName?: string;
  /** Profile image URL */
  profileImage?: string;
  /** Whether data is loading */
  isLoading?: boolean;
  /** Whether to show the avatar (default: true) */
  showAvatar?: boolean;
  /** Optional animated style for entrance animation */
  animatedStyle?: Animated.WithAnimatedObject<ViewStyle>;
  /** Container style override */
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Header component for dashboard-style tab screens
 *
 * @example
 * <DashboardScreenHeader
 *   title={t("student.lessons.title")}
 *   subtitle={t("student.lessons.subtitle")}
 *   fullName={fullName}
 *   profileImage={user?.profileImage}
 *   animatedStyle={getAnimatedStyle(0)}
 * />
 */
export function DashboardScreenHeader({
  title,
  subtitle,
  fullName,
  profileImage,
  isLoading = false,
  showAvatar = true,
  animatedStyle,
  containerStyle,
}: DashboardScreenHeaderProps) {
  const styles = useHeaderStyles();

  const content = (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.textContainer}>
        <Text style={styles.title}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {showAvatar && (
        <View style={styles.avatarContainer}>
          <Avatar source={profileImage} name={fullName} size="lg" isLoading={isLoading} />
        </View>
      )}
    </View>
  );

  if (animatedStyle) {
    return <Animated.View style={animatedStyle}>{content}</Animated.View>;
  }

  return content;
}

const useHeaderStyles = createThemedStyles((colors) => ({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  avatarContainer: {
    marginLeft: 16,
  },
}));

export default DashboardScreenHeader;
