/**
 * DocumentAlertBanner Component
 * Shows an alert banner when documents require signature
 * Blocks appointment booking until documents are signed
 */

import { Text, Pressable, Animated, Easing } from "react-native";
import { View } from "react-native";
import { useRef, useEffect, useState } from "react";
import { router } from "expo-router";
import { FileWarning, ChevronRight } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { createThemedStyles } from "@/styles";
import { useStudentDocuments } from "@/hooks";

interface DocumentAlertBannerProps {
  /** Animation value for coordinated entrance animation */
  animatedStyle?: object;
}

export function DocumentAlertBanner({ animatedStyle }: DocumentAlertBannerProps) {
  const styles = useBannerStyles();
  const { t } = useTranslation();

  // Fetch documents data
  const { pendingCount, isLoading } = useStudentDocuments();

  // Track if we should show the banner (for entrance animation)
  const [shouldShow, setShouldShow] = useState(false);

  // Entrance animation
  const entranceAnim = useRef(new Animated.Value(0)).current;

  // Pulse animation for the badge
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Handle showing/hiding with animation
  useEffect(() => {
    const shouldDisplay = !isLoading && pendingCount > 0;

    if (shouldDisplay && !shouldShow) {
      // Show with entrance animation
      setShouldShow(true);
      entranceAnim.setValue(0);
      Animated.spring(entranceAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }).start();
    } else if (!shouldDisplay && shouldShow) {
      // Hide with exit animation
      Animated.timing(entranceAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start(() => {
        setShouldShow(false);
      });
    }
  }, [isLoading, pendingCount, shouldShow, entranceAnim]);

  // Pulse animation for badge
  useEffect(() => {
    if (pendingCount <= 0 || !shouldShow) {
      return;
    }

    const pulse = Animated.sequence([
      Animated.timing(pulseAnim, {
        toValue: 1.1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]);

    const loop = Animated.loop(pulse);
    loop.start();

    return () => loop.stop();
  }, [pendingCount, pulseAnim, shouldShow]);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/(student)/profile/documents" as never);
  };

  // Don't render if not showing
  if (!shouldShow) {
    return null;
  }

  // Combine parent animated style with entrance animation
  const containerAnimatedStyle = {
    opacity: entranceAnim,
    transform: [
      {
        translateY: entranceAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [-20, 0],
        }),
      },
      {
        scale: entranceAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.95, 1],
        }),
      },
    ],
  };

  return (
    <Animated.View style={[animatedStyle, containerAnimatedStyle]}>
      <Pressable
        style={({ pressed }) => [styles.banner, pressed && styles.bannerPressed]}
        onPress={handlePress}
      >
        <View style={styles.iconContainer}>
          <FileWarning size={22} color="#FFFFFF" />
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>
            {t("student.documents.alertTitle", { count: pendingCount })}
          </Text>
          <Text style={styles.subtitle}>{t("student.documents.alertSubtitle")}</Text>
        </View>

        <Animated.View style={[styles.badge, { transform: [{ scale: pulseAnim }] }]}>
          <Text style={styles.badgeText}>{pendingCount}</Text>
        </Animated.View>

        <ChevronRight size={20} color="rgba(255, 255, 255, 0.7)" />
      </Pressable>
    </Animated.View>
  );
}

const useBannerStyles = createThemedStyles((colors) => ({
  banner: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.warning,
    borderRadius: 16,
    padding: 14,
    gap: 12,
    marginBottom: 16,
  },
  bannerPressed: {
    opacity: 0.9,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  subtitle: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.85)",
    marginTop: 2,
  },
  badge: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 28,
    alignItems: "center" as const,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: colors.warning,
  },
}));

export default DocumentAlertBanner;
