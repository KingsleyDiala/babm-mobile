/**
 * More Screen - Quick access to additional instructor features
 * Redesigned to match mockup with profile card and menu items
 */

import { View, Text, Pressable, Animated, ScrollView, RefreshControl } from "react-native";
import { useState, useEffect, useRef, useCallback } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Settings,
  HelpCircle,
  Info,
  LogOut,
  ChevronRight,
  AlertTriangle,
  Bell,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useInstructorProfile } from "@/hooks/useInstructorProfile";
import { useInstructorRequests } from "@/hooks/useInstructorRequests";
import { Avatar, BottomSheet, Button, IconBackground } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";

/**
 * Profile Card Skeleton - Shimmer loading state
 */
function ProfileCardSkeleton() {
  const styles = useScreenStyles();
  const shimmerAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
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
  }, [shimmerAnim]);

  return (
    <Animated.View style={[styles.profileCardSkeleton, { opacity: shimmerAnim }]}>
      {/* Avatar skeleton */}
      <View style={styles.skeletonAvatar} />
      {/* Text skeletons */}
      <View style={styles.skeletonTextContainer}>
        <View style={styles.skeletonName} />
        <View style={styles.skeletonEmail} />
      </View>
    </Animated.View>
  );
}

export default function MoreScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { logout } = useAuth();
  const { profile, fullName, isLoading, refetch, isRefetching } = useInstructorProfile();
  const { pendingCount } = useInstructorRequests();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Animation values for entry animation
  const headerAnim = useRef(new Animated.Value(0)).current;
  const profileAnim = useRef(new Animated.Value(0)).current;
  const menuAnim = useRef(new Animated.Value(0)).current;
  const logoutAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations with bottom-to-top slide
  useEffect(() => {
    const animations = [headerAnim, profileAnim, menuAnim, logoutAnim];

    const createSlideIn = (anim: Animated.Value, delay: number) => {
      return Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        delay,
        useNativeDriver: true,
      });
    };

    Animated.parallel(animations.map((anim, index) => createSlideIn(anim, index * 60))).start();
  }, [headerAnim, profileAnim, menuAnim, logoutAnim]);

  // Helper to create animated style with translateY
  const getAnimatedStyle = (anim: Animated.Value) => ({
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [30, 0],
        }),
      },
    ],
  });

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refetch();
    setTimeout(() => setRefreshing(false), 1000);
  }, [refetch]);

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
  };

  const menuItems = [
    {
      icon: Bell,
      label: t("instructor.requests.title"),
      subtitle: t("instructor.requests.subtitle"),
      onPress: () => router.push("/(instructor)/requests"),
      iconColor: colors.warning,
      iconBgColor: colors.warning,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      icon: Settings,
      label: t("instructor.settings.title"),
      subtitle: t("more.settings.subtitle"),
      onPress: () => router.push("/(instructor)/settings"),
      iconColor: colors.primary,
      iconBgColor: colors.primary,
    },
    {
      icon: HelpCircle,
      label: t("more.helpSupport.title"),
      subtitle: t("more.helpSupport.subtitle"),
      onPress: () => router.push("/(instructor)/help-support"),
      iconColor: colors.success,
      iconBgColor: colors.success,
    },
    {
      icon: Info,
      label: t("more.aboutUs.title"),
      subtitle: t("more.aboutUs.subtitle"),
      onPress: () => router.push("/(instructor)/about-us"),
      iconColor: colors.info,
      iconBgColor: colors.info,
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <Animated.View style={[styles.header, getAnimatedStyle(headerAnim)]}>
          <Text style={styles.title}>BA Fahrschule</Text>
        </Animated.View>

        {/* Profile Card */}
        <Animated.View style={getAnimatedStyle(profileAnim)}>
          {isLoading ? (
            <ProfileCardSkeleton />
          ) : (
            <Pressable
              style={styles.profileCard}
              onPress={() => router.push("/(instructor)/profile")}
            >
              <Avatar source={profile?.image?.url} name={fullName} size="xl" />
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{fullName || "—"}</Text>
                <Text style={styles.profileEmail}>{profile?.email || "—"}</Text>
              </View>
            </Pressable>
          )}
        </Animated.View>

        {/* Menu Items */}
        <Animated.View style={[styles.menuSection, getAnimatedStyle(menuAnim)]}>
          {menuItems.map((item) => (
            <Pressable key={item.label} style={styles.menuCard} onPress={item.onPress}>
              <View style={styles.iconWrapper}>
                <IconBackground size="medium" color={item.iconBgColor} opacity={15}>
                  <item.icon size={22} color={item.iconColor} />
                </IconBackground>
                {item.badge !== undefined && item.badge > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.badge > 99 ? "99+" : item.badge}</Text>
                  </View>
                )}
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>
          ))}
        </Animated.View>

        {/* Logout Card */}
        <Animated.View style={getAnimatedStyle(logoutAnim)}>
          <Pressable style={styles.logoutCard} onPress={() => setShowLogoutConfirm(true)}>
            <IconBackground size="medium" color={colors.error} opacity={15}>
              <LogOut size={22} color={colors.error} />
            </IconBackground>
            <View style={styles.menuContent}>
              <Text style={styles.logoutLabel}>{t("auth.logout")}</Text>
              <Text style={styles.menuSubtitle}>{t("more.logout.subtitle")}</Text>
            </View>
          </Pressable>
        </Animated.View>
      </ScrollView>

      {/* Logout Confirmation Bottom Sheet */}
      <BottomSheet
        visible={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        showCloseButton={false}
        showHandle={true}
      >
        <View style={styles.logoutContent}>
          {/* Warning Icon */}
          <View style={styles.logoutIcon}>
            <AlertTriangle size={32} color={colors.error} />
          </View>

          {/* Title */}
          <Text style={styles.logoutTitle}>{t("auth.logout")}</Text>

          {/* Message */}
          <Text style={styles.logoutMessage}>{t("auth.logoutConfirmMessage")}</Text>

          {/* Buttons */}
          <View style={styles.logoutButtons}>
            <Button title={t("auth.logout")} color="danger" onPress={handleLogout} fullWidth />
            <Button
              title={t("common.cancel")}
              variant="outline"
              onPress={() => setShowLogoutConfirm(false)}
              fullWidth
            />
          </View>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.text,
    textAlign: "center",
  },
  // Profile Card
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  profileInfo: {
    marginLeft: 16,
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
  },
  // Menu Section
  menuSection: {
    gap: 12,
    marginBottom: 16,
  },
  menuCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  iconWrapper: {
    position: "relative" as const,
  },
  badge: {
    position: "absolute" as const,
    top: -6,
    right: -6,
    backgroundColor: colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700" as const,
  },
  menuContent: {
    flex: 1,
    marginLeft: 16,
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  // Logout Card
  logoutCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  logoutLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.error,
    marginBottom: 2,
  },
  // Logout Bottom Sheet
  logoutContent: {
    alignItems: "center",
  },
  logoutIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.error + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  logoutTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
    color: colors.text,
  },
  logoutMessage: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 24,
    color: colors.textSecondary,
  },
  logoutButtons: {
    flexDirection: "column",
    gap: 8,
    width: "100%",
  },
  // Profile Card Skeleton
  profileCardSkeleton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  skeletonAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  skeletonTextContainer: {
    marginLeft: 16,
    flex: 1,
    gap: 8,
  },
  skeletonName: {
    width: 140,
    height: 18,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  skeletonEmail: {
    width: 180,
    height: 14,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
}));
