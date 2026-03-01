/**
 * Student More/Profile Screen
 * Organized with clear section headers for better UX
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
  Bell,
  HelpCircle,
  ChevronRight,
  LogOut,
  AlertTriangle,
  Globe,
  Palette,
  Check,
  Star,
  Send,
  Info,
  Shield,
  Receipt,
  Navigation2,
} from "lucide-react-native";
import * as StoreReview from "expo-store-review";
import Constants from "expo-constants";

import { useAtomValue, useSetAtom } from "jotai";

import { useTranslation, type Locale } from "@/i18n";
import { setLanguageAtom, tabBarStyleAtom, type TabBarStyle } from "@/store";
import { useAuth } from "@/hooks/useAuth";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { useStudentLessonOffersCount } from "@/hooks/useStudentLessonOffers";
import { useStripeEnabled } from "@/hooks/useStripeConfig";
import { Avatar, BottomSheet, Button, IconBackground, BlurredHeaderScreen } from "@/components/ui";
import { NavStyleBottomSheet } from "@/components/settings/NavStyleBottomSheet";
import { createThemedStyles, useStyles, useThemeMode, type ThemeMode } from "@/styles";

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
    <Animated.View style={[styles.profileCard, { opacity: shimmerAnim }]}>
      <View style={styles.skeletonAvatar} />
      <View style={styles.profileInfo}>
        <View style={styles.skeletonName} />
        <View style={styles.skeletonSubtitle} />
      </View>
    </Animated.View>
  );
}

/**
 * Menu Item Skeleton - for loading state within grouped cards
 */
function MenuItemSkeleton({ isLast = false }: { isLast?: boolean }) {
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
    <Animated.View
      style={[styles.menuItem, !isLast && styles.menuItemBorder, { opacity: shimmerAnim }]}
    >
      <View style={styles.skeletonIcon} />
      <View style={styles.menuContent}>
        <View style={styles.skeletonMenuTitle} />
        <View style={styles.skeletonMenuSubtitle} />
      </View>
    </Animated.View>
  );
}

/**
 * Modern Radio Option Component
 */
function RadioOption({
  label,
  sublabel,
  isSelected,
  onSelect,
  icon,
}: {
  label: string;
  sublabel?: string;
  isSelected: boolean;
  onSelect: () => void;
  icon?: React.ReactNode;
}) {
  const styles = useScreenStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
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

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={[styles.radioOption, isSelected && styles.radioOptionSelected]}
        onPress={onSelect}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <View style={styles.radioOptionContent}>
          {icon && <View style={styles.radioOptionIcon}>{icon}</View>}
          <View style={styles.radioOptionText}>
            <Text style={[styles.radioOptionLabel, isSelected && styles.radioOptionLabelSelected]}>
              {label}
            </Text>
            {sublabel && <Text style={styles.radioOptionSublabel}>{sublabel}</Text>}
          </View>
        </View>
        <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
          {isSelected && (
            <View style={styles.radioCircleInner}>
              <Check size={12} color="#FFFFFF" strokeWidth={3} />
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Language Flag Component
 */
function LanguageFlag({ locale }: { locale: Locale }) {
  const styles = useScreenStyles();

  if (locale === "en") {
    return (
      <View style={styles.flagContainer}>
        <View style={styles.flagFill}>
          {[...Array(7)].map((_, i) => (
            <View
              key={i}
              style={[styles.usStripe, { backgroundColor: i % 2 === 0 ? "#B22234" : "#FFFFFF" }]}
            />
          ))}
          <View style={styles.usCanton} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.flagContainer}>
      <View style={styles.flagFill}>
        <View style={[styles.flagStripe, { backgroundColor: "#000000" }]} />
        <View style={[styles.flagStripe, { backgroundColor: "#DD0000" }]} />
        <View style={[styles.flagStripe, { backgroundColor: "#FFCC00" }]} />
      </View>
    </View>
  );
}

/**
 * Language Selection Bottom Sheet
 */
function LanguageBottomSheet({
  visible,
  onClose,
  currentLocale,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  currentLocale: Locale;
  onSelect: (locale: Locale) => void;
}) {
  const { t } = useTranslation();

  const languages: Array<{ locale: Locale; name: string; nativeName: string }> = [
    { locale: "de", name: "German", nativeName: "Deutsch" },
    { locale: "en", name: "English", nativeName: "English" },
  ];

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t("settings.selectLanguage")}>
      <View style={{ gap: 12 }}>
        {languages.map((lang) => (
          <RadioOption
            key={lang.locale}
            label={lang.nativeName}
            sublabel={lang.locale === "de" ? "German" : "Englisch"}
            isSelected={currentLocale === lang.locale}
            onSelect={() => onSelect(lang.locale)}
            icon={<LanguageFlag locale={lang.locale} />}
          />
        ))}
      </View>
    </BottomSheet>
  );
}

/**
 * Theme Selection Bottom Sheet
 */
function ThemeBottomSheet({
  visible,
  onClose,
  currentTheme,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  currentTheme: ThemeMode;
  onSelect: (theme: ThemeMode) => void;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const themes: Array<{
    mode: ThemeMode;
    icon: React.ReactNode;
    label: string;
    description: string;
  }> = [
    {
      mode: "light",
      icon: (
        <View style={[styles.themeIconBg, { backgroundColor: colors.warning + "20" }]}>
          <View style={[styles.themeIconCircle, { backgroundColor: colors.warning }]} />
        </View>
      ),
      label: t("settings.lightMode"),
      description: t("settings.lightModeDesc"),
    },
    {
      mode: "dark",
      icon: (
        <View style={[styles.themeIconBg, { backgroundColor: colors.primary + "20" }]}>
          <View style={[styles.themeIconCircle, { backgroundColor: colors.primaryNavy }]} />
        </View>
      ),
      label: t("settings.darkMode"),
      description: t("settings.darkModeDesc"),
    },
    {
      mode: "system",
      icon: (
        <View style={[styles.themeIconBg, { backgroundColor: colors.info + "20" }]}>
          <View style={styles.themeIconSplit}>
            <View style={[styles.themeIconHalf, { backgroundColor: colors.warning }]} />
            <View style={[styles.themeIconHalf, { backgroundColor: colors.primaryNavy }]} />
          </View>
        </View>
      ),
      label: t("settings.systemMode"),
      description: t("settings.systemModeDesc"),
    },
  ];

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t("settings.selectTheme")}>
      <View style={{ gap: 12 }}>
        {themes.map((theme) => (
          <RadioOption
            key={theme.mode}
            label={theme.label}
            sublabel={theme.description}
            isSelected={currentTheme === theme.mode}
            onSelect={() => onSelect(theme.mode)}
            icon={theme.icon}
          />
        ))}
      </View>
    </BottomSheet>
  );
}

/**
 * Section Header Component
 */
function SectionHeader({ title }: { title: string }) {
  const styles = useScreenStyles();
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{title}</Text>
    </View>
  );
}

export default function StudentMoreScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const { logout } = useAuth();
  const { profile, fullName, isLoading, refetch, isRefetching } = useStudentProfile();
  const insets = useSafeAreaInsets();
  const { mode: themeMode, setMode: setThemeModeContext } = useThemeMode();
  const setLanguage = useSetAtom(setLanguageAtom);
  const tabBarStyle = useAtomValue(tabBarStyleAtom);
  const setTabBarStyle = useSetAtom(tabBarStyleAtom);
  // Only show badge for offers (requires student action), not requests (waiting on instructor)
  const { count: offersCount } = useStudentLessonOffersCount();
  // Check if Stripe payments are enabled
  const { isEnabled: isStripeEnabled } = useStripeEnabled();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showLanguageSheet, setShowLanguageSheet] = useState(false);
  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [showNavStyleSheet, setShowNavStyleSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Animation values for entry animation
  const headerAnim = useRef(new Animated.Value(0)).current;
  const profileAnim = useRef(new Animated.Value(0)).current;
  const accountAnim = useRef(new Animated.Value(0)).current;
  const activityAnim = useRef(new Animated.Value(0)).current;
  const preferencesAnim = useRef(new Animated.Value(0)).current;
  const supportAnim = useRef(new Animated.Value(0)).current;
  const logoutAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations with bottom-to-top slide
  useEffect(() => {
    const animations = [
      headerAnim,
      profileAnim,
      accountAnim,
      activityAnim,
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
  }, [
    headerAnim,
    profileAnim,
    accountAnim,
    activityAnim,
    preferencesAnim,
    supportAnim,
    logoutAnim,
  ]);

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

  // Format member since date
  const memberSinceFormatted = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(locale === "de" ? "de-DE" : "en-US", {
        month: "short",
        year: "numeric",
      })
    : "";

  const handleLogout = useCallback(async () => {
    setShowLogoutConfirm(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      // Reset in case logout fails and component doesn't unmount
      setIsLoggingOut(false);
    }
  }, [logout]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refetch();
    setTimeout(() => setRefreshing(false), 1000);
  }, [refetch]);

  // Handle menu item press with haptic feedback
  const handleMenuPress = useCallback((onPress: () => void) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  }, []);

  // Handle language selection
  const handleLanguageSelect = useCallback(
    (selectedLocale: Locale) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setLanguage(selectedLocale);
    },
    [setLanguage]
  );

  // Handle theme selection
  const handleThemeSelect = useCallback(
    (mode: ThemeMode) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setThemeModeContext(mode);
    },
    [setThemeModeContext]
  );

  // Handle navigation style selection
  const handleNavStyleSelect = useCallback(
    (style: TabBarStyle) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTabBarStyle(style);
    },
    [setTabBarStyle]
  );

  // Handle rate app - uses native in-app review when available, falls back to store
  const handleRateApp = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Try native in-app review first (better UX, user stays in app)
    const isAvailable = await StoreReview.isAvailableAsync();
    if (isAvailable) {
      await StoreReview.requestReview();
      return;
    }

    // Fallback: Open app store directly
    // Note: Update iOS App Store ID when app is published
    const storeUrl = Platform.select({
      ios: "itms-apps://apps.apple.com/app/id6740216290?action=write-review",
      android: "market://details?id=com.bafahrschule.mobile",
    });

    if (storeUrl) {
      const canOpen = await Linking.canOpenURL(storeUrl);
      if (canOpen) {
        await Linking.openURL(storeUrl);
      } else {
        // Fallback to web URLs if native store scheme doesn't work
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

  // Get theme display text
  const getThemeDisplayText = () => {
    switch (themeMode) {
      case "light":
        return t("settings.lightModeShort");
      case "dark":
        return t("settings.darkModeShort");
      case "system":
        return t("settings.systemMode");
      default:
        return t("settings.lightModeShort");
    }
  };

  // Get locale display text
  const getLocaleDisplayText = () => {
    return locale === "de" ? "Deutsch" : "English";
  };

  // Get navigation style display text
  const getNavStyleDisplayText = () => {
    return tabBarStyle === "floating" ? t("settings.navFloating") : t("settings.navClassic");
  };

  // Get app version
  const appVersion = Constants.expoConfig?.version || "1.0.0";

  // ACCOUNT section items
  // Filter out Payment Methods when Stripe is disabled
  const accountItems = [
    {
      icon: User,
      label: t("student.profile.personalInfo"),
      subtitle: t("more.personalInfo.subtitle"),
      onPress: () => router.push("/(student)/profile/personal-info"),
      iconColor: colors.primary,
    },
    {
      icon: FileText,
      label: t("student.profile.documents"),
      subtitle: t("more.documents.subtitle"),
      onPress: () => router.push("/(student)/profile/documents"),
      iconColor: colors.warning,
    },
    {
      icon: Receipt,
      label: t("invoices.title"),
      subtitle: t("invoices.subtitle"),
      onPress: () => router.push("/(student)/profile/invoices"),
      iconColor: colors.info,
    },
    // Only show Payment Methods when Stripe is enabled
    ...(isStripeEnabled
      ? [
          {
            icon: CreditCard,
            label: t("more.paymentMethods.title"),
            subtitle: t("more.paymentMethods.subtitle"),
            onPress: () => router.push("/(student)/profile/payment-methods"),
            iconColor: colors.success,
          },
        ]
      : []),
    {
      icon: Shield,
      label: t("security.title"),
      subtitle: t("security.subtitle"),
      onPress: () => router.push("/(student)/profile/security"),
      iconColor: colors.info,
    },
  ];

  // ACTIVITY section items
  const activityItems = [
    {
      icon: Send,
      label: t("student.requestsOffers.title"),
      subtitle: t("more.requestsOffers.subtitle"),
      onPress: () => router.push("/(student)/requests-offers"),
      iconColor: colors.info,
      badge: offersCount > 0 ? offersCount : undefined,
    },
  ];

  // PREFERENCES section items
  const preferencesItems = [
    {
      icon: Bell,
      label: t("notifications.title"),
      subtitle: t("more.notifications.subtitle"),
      onPress: () => router.push("/(student)/profile/notifications"),
      iconColor: colors.error,
    },
    {
      icon: Globe,
      label: t("settings.language"),
      subtitle: getLocaleDisplayText(),
      onPress: () => setShowLanguageSheet(true),
      iconColor: colors.primary,
    },
    {
      icon: Palette,
      label: t("settings.designDisplay"),
      subtitle: getThemeDisplayText(),
      onPress: () => setShowThemeSheet(true),
      iconColor: colors.info,
    },
    {
      icon: Navigation2,
      label: t("settings.navigationStyle"),
      subtitle: getNavStyleDisplayText(),
      onPress: () => setShowNavStyleSheet(true),
      iconColor: colors.success,
    },
  ];

  // SUPPORT section items
  const supportItems = [
    {
      icon: HelpCircle,
      label: t("more.helpSupport.title"),
      subtitle: t("more.helpSupport.subtitle"),
      onPress: () => router.push("/(student)/help"),
      iconColor: colors.warning,
    },
    {
      icon: Star,
      label: t("aboutUs.rateApp"),
      subtitle: t("more.rateApp.subtitle"),
      onPress: handleRateApp,
      iconColor: colors.warning,
    },
    {
      icon: Info,
      label: t("more.aboutUs.title"),
      subtitle: t("more.aboutUs.subtitle"),
      onPress: () => router.push("/(student)/about"),
      iconColor: colors.textSecondary,
    },
  ];

  const isInitialLoading = isLoading && !profile;

  // Render menu item helper
  const renderMenuItem = (
    item: {
      icon: typeof User;
      label: string;
      subtitle: string;
      onPress: () => void;
      iconColor: string;
      badge?: number;
    },
    isLast = false
  ) => (
    <Pressable
      key={item.label}
      style={[styles.menuItem, !isLast && styles.menuItemBorder]}
      onPress={() => handleMenuPress(item.onPress)}
    >
      <View style={styles.iconWrapper}>
        <IconBackground size="medium" color={item.iconColor} opacity={15}>
          <item.icon size={22} color={item.iconColor} />
        </IconBackground>
        {item.badge !== undefined && item.badge > 0 && (
          <View style={styles.menuBadge}>
            <Text style={styles.menuBadgeText}>{item.badge > 99 ? "99+" : item.badge}</Text>
          </View>
        )}
      </View>
      <View style={styles.menuContent}>
        <Text style={styles.menuLabel}>{item.label}</Text>
        <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
      </View>
      <ChevronRight size={20} color={colors.textSecondary} />
    </Pressable>
  );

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
          <Text style={styles.title}>{t("student.profile.title")}</Text>
        </Animated.View>

        {/* Profile Card */}
        <Animated.View style={getAnimatedStyle(profileAnim)}>
          {isInitialLoading ? (
            <ProfileCardSkeleton />
          ) : (
            <Pressable
              style={styles.profileCard}
              onPress={() => handleMenuPress(() => router.push("/(student)/profile/personal-info"))}
            >
              <Avatar source={profile?.image?.url} name={fullName} size="xl" />
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{fullName || "—"}</Text>
                {memberSinceFormatted && (
                  <Text style={styles.memberSince}>
                    {t("more.memberSince", { date: memberSinceFormatted })}
                  </Text>
                )}
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>
          )}
        </Animated.View>

        {/* ACCOUNT Section */}
        <Animated.View style={[styles.menuSection, getAnimatedStyle(accountAnim)]}>
          <SectionHeader title={t("more.sections.account")} />
          <View style={styles.menuCard}>
            {isInitialLoading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <MenuItemSkeleton key={index} isLast={index === 2} />
                ))
              : accountItems.map((item, index) =>
                  renderMenuItem(item, index === accountItems.length - 1)
                )}
          </View>
        </Animated.View>

        {/* ACTIVITY Section */}
        <Animated.View style={[styles.menuSection, getAnimatedStyle(activityAnim)]}>
          <SectionHeader title={t("more.sections.activity")} />
          <View style={styles.menuCard}>
            {activityItems.map((item, index) =>
              renderMenuItem(item, index === activityItems.length - 1)
            )}
          </View>
        </Animated.View>

        {/* PREFERENCES Section */}
        <Animated.View style={[styles.menuSection, getAnimatedStyle(preferencesAnim)]}>
          <SectionHeader title={t("more.sections.preferences")} />
          <View style={styles.menuCard}>
            {preferencesItems.map((item, index) =>
              renderMenuItem(item, index === preferencesItems.length - 1)
            )}
          </View>
        </Animated.View>

        {/* SUPPORT Section */}
        <Animated.View style={[styles.menuSection, getAnimatedStyle(supportAnim)]}>
          <SectionHeader title={t("more.sections.support")} />
          <View style={styles.menuCard}>
            {supportItems.map((item, index) =>
              renderMenuItem(item, index === supportItems.length - 1)
            )}
          </View>
        </Animated.View>

        {/* Logout Button */}
        <Animated.View style={[styles.logoutSection, getAnimatedStyle(logoutAnim)]}>
          <Pressable
            style={styles.logoutButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowLogoutConfirm(true);
            }}
          >
            <LogOut size={20} color={colors.error} />
            <Text style={styles.logoutButtonText}>{t("auth.logout")}</Text>
          </Pressable>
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

      {/* Language Selection Bottom Sheet */}
      <LanguageBottomSheet
        visible={showLanguageSheet}
        onClose={() => setShowLanguageSheet(false)}
        currentLocale={locale}
        onSelect={handleLanguageSelect}
      />

      {/* Theme Selection Bottom Sheet */}
      <ThemeBottomSheet
        visible={showThemeSheet}
        onClose={() => setShowThemeSheet(false)}
        currentTheme={themeMode}
        onSelect={handleThemeSelect}
      />

      {/* Navigation Style Selection Bottom Sheet */}
      <NavStyleBottomSheet
        visible={showNavStyleSheet}
        onClose={() => setShowNavStyleSheet(false)}
        currentStyle={tabBarStyle}
        onSelect={handleNavStyleSelect}
      />
    </BlurredHeaderScreen>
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
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.text,
  },
  // Section Header
  sectionHeader: {
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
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
    fontSize: 20,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  memberSince: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  // Menu Section
  menuSection: {
    marginBottom: 20,
  },
  menuCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
  // Icon Wrapper for badge positioning
  iconWrapper: {
    position: "relative" as const,
  },
  menuBadge: {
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
  menuBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700" as const,
  },
  // Logout Section
  logoutSection: {
    marginTop: 8,
    marginBottom: 16,
    alignItems: "center",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.error,
    backgroundColor: colors.card,
    width: "100%",
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.error,
  },
  versionText: {
    fontSize: 12,
    color: colors.textSecondary,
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
  // Radio Option Styles
  radioOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 16,
    borderWidth: 2,
    borderColor: "transparent",
  },
  radioOptionSelected: {
    backgroundColor: colors.primary + "08",
    borderColor: colors.primary,
  },
  radioOptionContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  radioOptionIcon: {
    marginRight: 14,
  },
  radioOptionText: {
    flex: 1,
  },
  radioOptionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  radioOptionLabelSelected: {
    color: colors.primary,
  },
  radioOptionSublabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  radioCircleSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  radioCircleInner: {
    alignItems: "center",
    justifyContent: "center",
  },
  // Language Flag Styles
  flagContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  flagFill: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  flagStripe: {
    flex: 1,
    width: "100%",
  },
  usStripe: {
    flex: 1,
    width: "100%",
  },
  usCanton: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "45%",
    height: "57%",
    backgroundColor: "#3C3B6E",
  },
  // Theme Icon Styles
  themeIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  themeIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  themeIconSplit: {
    width: 24,
    height: 24,
    borderRadius: 12,
    flexDirection: "row",
    overflow: "hidden",
  },
  themeIconHalf: {
    flex: 1,
  },
  // Navigation Style Icons
  navStyleClassicIcon: {
    width: 28,
    height: 20,
    justifyContent: "flex-end",
  },
  navStyleBar: {
    height: 4,
    borderRadius: 2,
    width: "100%",
  },
  navStyleFloatingIcon: {
    width: 28,
    height: 20,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  navStylePill: {
    height: 6,
    width: 20,
    borderRadius: 3,
  },
  // Skeletons
  skeletonAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.border,
  },
  skeletonName: {
    width: 140,
    height: 20,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginBottom: 8,
  },
  skeletonSubtitle: {
    width: 120,
    height: 14,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  skeletonIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  skeletonMenuTitle: {
    width: 140,
    height: 16,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginBottom: 6,
  },
  skeletonMenuSubtitle: {
    width: 180,
    height: 13,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
}));
