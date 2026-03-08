/**
 * Student More/Profile Screen
 * Organized with grouped sections matching instructor layout
 */

import {
  View,
  Text,
  Pressable,
  Animated,
  ScrollView,
  RefreshControl,
  Platform,
  Linking,
} from "react-native";
import { useState, useEffect, useRef, useCallback } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  User,
  FileText,
  CreditCard,
  HelpCircle,
  ChevronRight,
  LogOut,
  AlertTriangle,
  Star,
  Send,
  Info,
  Receipt,
  Settings,
} from "lucide-react-native";
import * as StoreReview from "expo-store-review";
import Constants from "expo-constants";

import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { useStudentLessonOffersCount } from "@/hooks/useStudentLessonOffers";
import { useStripeEnabled } from "@/hooks/useStripeConfig";
import { Avatar, BottomSheet, Button, IconBackground, BlurredHeaderScreen } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";

interface MenuItem {
  icon: typeof User;
  label: string;
  subtitle: string;
  onPress: () => void;
  iconColor: string;
  iconBgColor: string;
  badge?: number;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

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
      <View style={styles.skeletonAvatar} />
      <View style={styles.skeletonTextContainer}>
        <View style={styles.skeletonName} />
        <View style={styles.skeletonEmail} />
      </View>
    </Animated.View>
  );
}

/**
 * Menu Card Component
 */
function MenuCard({
  item,
  isFirst,
  isLast,
}: {
  item: MenuItem;
  isFirst: boolean;
  isLast: boolean;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      tension: 150,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    item.onPress();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={[
          styles.menuCard,
          isFirst && styles.menuCardFirst,
          isLast && styles.menuCardLast,
          !isLast && styles.menuCardWithBorder,
        ]}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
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
    </Animated.View>
  );
}

export default function StudentMoreScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const { logout } = useAuth();
  const { profile, fullName, isLoading, refetch, isRefetching } = useStudentProfile();
  const insets = useSafeAreaInsets();
  // Only show badge for offers (requires student action), not requests (waiting on instructor)
  const { count: offersCount } = useStudentLessonOffersCount();
  // Check if Stripe payments are enabled
  const { isEnabled: isStripeEnabled } = useStripeEnabled();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Animation values for entry animation
  const headerAnim = useRef(new Animated.Value(0)).current;
  const profileAnim = useRef(new Animated.Value(0)).current;
  const accountAnim = useRef(new Animated.Value(0)).current;
  const preferencesAnim = useRef(new Animated.Value(0)).current;
  const supportAnim = useRef(new Animated.Value(0)).current;
  const logoutAnim = useRef(new Animated.Value(0)).current;

  // Section animation refs array for dynamic access
  // Fallback animated value (fully visible) in case sections exceed array length
  const fallbackAnim = useRef(new Animated.Value(1)).current;
  const sectionAnims = [accountAnim, preferencesAnim, supportAnim];

  // Run entrance animations with bottom-to-top slide
  useEffect(() => {
    const animations = [
      headerAnim,
      profileAnim,
      accountAnim,
      preferencesAnim,
      supportAnim,
      logoutAnim,
    ];

    const createSlideIn = (anim: Animated.Value, delay: number) => {
      return Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        delay,
        useNativeDriver: true,
      });
    };

    Animated.parallel(animations.map((anim, index) => createSlideIn(anim, index * 50))).start();
  }, [headerAnim, profileAnim, accountAnim, preferencesAnim, supportAnim, logoutAnim]);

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

  const handleLogout = useCallback(async () => {
    setShowLogoutConfirm(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  }, [logout]);

  // Handle rate app - uses native in-app review when available, falls back to store
  const handleRateApp = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const isAvailable = await StoreReview.isAvailableAsync();
    if (isAvailable) {
      await StoreReview.requestReview();
      return;
    }

    const storeUrl = Platform.select({
      ios: "itms-apps://apps.apple.com/app/id6740216290?action=write-review",
      android: "market://details?id=com.bafahrschule.mobile",
    });

    if (storeUrl) {
      const canOpen = await Linking.canOpenURL(storeUrl);
      if (canOpen) {
        await Linking.openURL(storeUrl);
      } else {
        const webUrl = Platform.select({
          ios: "https://apps.apple.com/app/id6740216290",
          android: "https://play.google.com/store/apps/details?id=com.bafahrschule.mobile",
        });
        if (webUrl) {
          await Linking.openURL(webUrl);
        }
      }
    }
  }, []);

  // Get app version
  const appVersion = Constants.expoConfig?.version || "1.0.0";

  // Format member since date
  const memberSinceFormatted = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(locale === "de" ? "de-DE" : "en-US", {
        month: "short",
        year: "numeric",
      })
    : "";

  // ACCOUNT section items
  const accountItems: MenuItem[] = [
    {
      icon: User,
      label: t("student.profile.personalInfo"),
      subtitle: t("more.personalInfo.subtitle"),
      onPress: () => router.push("/(student)/profile/personal-info"),
      iconColor: colors.primary,
      iconBgColor: colors.primary,
    },
    {
      icon: FileText,
      label: t("student.profile.documents"),
      subtitle: t("more.documents.subtitle"),
      onPress: () => router.push("/(student)/profile/documents"),
      iconColor: colors.warning,
      iconBgColor: colors.warning,
    },
    {
      icon: Receipt,
      label: t("invoices.title"),
      subtitle: t("invoices.subtitle"),
      onPress: () => router.push("/(student)/profile/invoices"),
      iconColor: colors.info,
      iconBgColor: colors.info,
    },
    ...(isStripeEnabled
      ? [
          {
            icon: CreditCard,
            label: t("more.paymentMethods.title"),
            subtitle: t("more.paymentMethods.subtitle"),
            onPress: () => router.push("/(student)/profile/payment-methods"),
            iconColor: colors.success,
            iconBgColor: colors.success,
          },
        ]
      : []),
    {
      icon: Send,
      label: t("student.requestsOffers.title"),
      subtitle: t("more.requestsOffers.subtitle"),
      onPress: () => router.push("/(student)/requests-offers"),
      iconColor: colors.warning,
      iconBgColor: colors.warning,
      badge: offersCount > 0 ? offersCount : undefined,
    },
  ];

  // PREFERENCES section items (Settings only)
  const preferencesItems: MenuItem[] = [
    {
      icon: Settings,
      label: t("instructor.settings.title"),
      subtitle: t("more.settings.subtitle"),
      onPress: () => router.push("/(student)/settings"),
      iconColor: colors.primary,
      iconBgColor: colors.primary,
    },
  ];

  // SUPPORT section items
  const supportItems: MenuItem[] = [
    {
      icon: HelpCircle,
      label: t("more.helpSupport.title"),
      subtitle: t("more.helpSupport.subtitle"),
      onPress: () => router.push("/(student)/help"),
      iconColor: colors.success,
      iconBgColor: colors.success,
    },
    {
      icon: Star,
      label: t("aboutUs.rateApp"),
      subtitle: t("more.rateApp.subtitle"),
      onPress: handleRateApp,
      iconColor: colors.warning,
      iconBgColor: colors.warning,
    },
    {
      icon: Info,
      label: t("more.aboutUs.title"),
      subtitle: t("more.aboutUs.subtitle"),
      onPress: () => router.push("/(student)/about"),
      iconColor: colors.info,
      iconBgColor: colors.info,
    },
  ];

  // All menu sections
  const menuSections: MenuSection[] = [
    { title: t("more.sections.account"), items: accountItems },
    { title: t("more.sections.preferences"), items: preferencesItems },
    { title: t("more.sections.support"), items: supportItems },
  ];

  return (
    <BlurredHeaderScreen showHeader={false} scrollable={false} contentPadding={0}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Header */}
        <Animated.View style={[styles.header, getAnimatedStyle(headerAnim)]}>
          <Text style={styles.title}>BA Fahrschule</Text>
        </Animated.View>

        {/* Profile Card - Branded */}
        <Animated.View style={getAnimatedStyle(profileAnim)}>
          {isLoading && !profile ? (
            <ProfileCardSkeleton />
          ) : (
            <Pressable
              style={styles.profileCard}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/(student)/profile/personal-info");
              }}
            >
              <Avatar source={profile?.image?.url} name={fullName} size="xl" />
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{fullName || "—"}</Text>
                <Text style={styles.profileEmail}>
                  {memberSinceFormatted
                    ? t("more.memberSince", { date: memberSinceFormatted })
                    : profile?.email || "—"}
                </Text>
              </View>
            </Pressable>
          )}
        </Animated.View>

        {/* Menu Sections */}
        {menuSections.map((section, sectionIndex) => (
          <Animated.View
            key={section.title}
            style={[
              styles.menuSection,
              getAnimatedStyle(sectionAnims[sectionIndex] || fallbackAnim),
            ]}
          >
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionCard}>
              {section.items.map((item, index) => (
                <MenuCard
                  key={item.label}
                  item={item}
                  isFirst={index === 0}
                  isLast={index === section.items.length - 1}
                />
              ))}
            </View>
          </Animated.View>
        ))}

        {/* Logout Card */}
        <Animated.View style={getAnimatedStyle(logoutAnim)}>
          <Pressable
            style={styles.logoutCard}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowLogoutConfirm(true);
            }}
          >
            <IconBackground size="medium" color={colors.error} opacity={15}>
              <LogOut size={22} color={colors.error} />
            </IconBackground>
            <View style={styles.menuContent}>
              <Text style={styles.logoutLabel}>{t("auth.logout")}</Text>
              <Text style={styles.menuSubtitle}>{t("more.logout.subtitle")}</Text>
            </View>
          </Pressable>

          {/* App Version */}
          <Text style={styles.versionText}>v{appVersion}</Text>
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
          <View style={styles.logoutIcon}>
            <AlertTriangle size={32} color={colors.error} />
          </View>
          <Text style={styles.logoutTitle}>{t("auth.logout")}</Text>
          <Text style={styles.logoutMessage}>{t("auth.logoutConfirmMessage")}</Text>
          <View style={styles.logoutButtons}>
            <Button
              title={t("auth.logout")}
              color="danger"
              onPress={handleLogout}
              loading={isLoggingOut}
              fullWidth
            />
            <Button
              title={t("common.cancel")}
              variant="outline"
              onPress={() => setShowLogoutConfirm(false)}
              disabled={isLoggingOut}
              fullWidth
            />
          </View>
        </View>
      </BottomSheet>
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  scrollContent: {
    padding: 16,
    paddingBottom: 130,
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
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  profileInfo: {
    marginLeft: 16,
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  // Menu Sections
  menuSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  menuCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: colors.surface,
  },
  menuCardFirst: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  menuCardLast: {
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  menuCardWithBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  logoutLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.error,
    marginBottom: 2,
  },
  versionText: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: 16,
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
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  skeletonAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.border,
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
    backgroundColor: colors.border,
  },
  skeletonEmail: {
    width: 180,
    height: 14,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
}));
