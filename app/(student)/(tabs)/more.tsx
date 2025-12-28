/**
 * Student More/Profile Screen
 * Matches the mockup design with profile card and menu sections
 */

import { View, Text, Pressable, Animated, ScrollView, RefreshControl } from "react-native";
import { useState, useEffect, useRef, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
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
  Calendar,
  Globe,
  Palette,
  Check,
  Star,
  Send,
} from "lucide-react-native";
import * as StoreReview from "expo-store-review";

import { useTranslation, setLocale, type Locale } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { useStudentRequests } from "@/hooks/useStudentRequests";
import { useStudentLessonOffersCount } from "@/hooks/useStudentLessonOffers";
import { Avatar, BottomSheet, Button, IconBackground } from "@/components/ui";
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
 * Menu Card Skeleton
 */
function MenuCardSkeleton() {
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
    <Animated.View style={[styles.menuCard, { opacity: shimmerAnim }]}>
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

export default function StudentMoreScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const { logout } = useAuth();
  const { profile, fullName, isLoading, refetch, isRefetching } = useStudentProfile();
  const { mode: themeMode, setMode: setThemeModeContext } = useThemeMode();
  const { pendingCount: requestsPendingCount } = useStudentRequests();
  const { count: offersCount } = useStudentLessonOffersCount();
  const totalRequestsOffersCount = requestsPendingCount + offersCount;

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showLanguageSheet, setShowLanguageSheet] = useState(false);
  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Animation values for entry animation
  const headerAnim = useRef(new Animated.Value(0)).current;
  const profileAnim = useRef(new Animated.Value(0)).current;
  const menuAnim = useRef(new Animated.Value(0)).current;
  const settingsAnim = useRef(new Animated.Value(0)).current;
  const appSettingsAnim = useRef(new Animated.Value(0)).current;
  const rateAppAnim = useRef(new Animated.Value(0)).current;
  const logoutAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations with bottom-to-top slide
  useEffect(() => {
    const animations = [
      headerAnim,
      profileAnim,
      menuAnim,
      settingsAnim,
      appSettingsAnim,
      rateAppAnim,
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

    Animated.parallel(animations.map((anim, index) => createSlideIn(anim, index * 60))).start();
  }, [headerAnim, profileAnim, menuAnim, settingsAnim, appSettingsAnim, rateAppAnim, logoutAnim]);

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

  // Calculate member since date
  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("de-DE", {
        month: "short",
        year: "numeric",
      })
    : "";

  const handleLogout = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setShowLogoutConfirm(false);
    await logout();
  };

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
  const handleLanguageSelect = useCallback((selectedLocale: Locale) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLocale(selectedLocale);
  }, []);

  // Handle theme selection
  const handleThemeSelect = useCallback(
    (mode: ThemeMode) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setThemeModeContext(mode);
    },
    [setThemeModeContext]
  );

  // Handle rate app
  const handleRateApp = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const isAvailable = await StoreReview.isAvailableAsync();
    if (isAvailable) {
      await StoreReview.requestReview();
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

  // Menu items matching the mockup
  const menuItems = [
    {
      icon: User,
      label: t("student.profile.personalInfo"),
      subtitle: "Name, E-Mail, Telefon, Adresse",
      onPress: () => router.push("/(student)/profile/personal-info"),
      iconColor: colors.primary,
    },
    {
      icon: Send,
      label: t("student.requestsOffers.title"),
      subtitle: t("student.requestsOffers.subtitle"),
      onPress: () => router.push("/(student)/requests-offers"),
      iconColor: colors.info,
      badge: totalRequestsOffersCount > 0 ? totalRequestsOffersCount : undefined,
    },
    {
      icon: FileText,
      label: t("student.profile.documents"),
      subtitle: "Führerscheinantrag, Genehmigungen",
      onPress: () => router.push("/(student)/profile/documents"),
      iconColor: colors.warning,
    },
    {
      icon: CreditCard,
      label: "Zahlungsmethoden",
      subtitle: "Karten und Abrechnung verwalten",
      onPress: () => router.push("/(student)/profile/payment-methods"),
      iconColor: colors.success,
    },
  ];

  const settingsItems = [
    {
      icon: Bell,
      label: t("student.profile.notificationSettings"),
      subtitle: "Warnungen und Erinnerungen verwalten",
      onPress: () => router.push("/(student)/profile/notifications"),
      iconColor: colors.error,
    },
    {
      icon: HelpCircle,
      label: t("student.profile.help"),
      subtitle: "FAQs und Kontakt",
      onPress: () => router.push("/(student)/help"),
      iconColor: colors.warning,
    },
  ];

  // App settings (language & theme)
  const appSettingsItems = [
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
  ];

  const isInitialLoading = isLoading && !profile;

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
                {memberSince && (
                  <View style={styles.memberSinceRow}>
                    <Calendar size={14} color={colors.textSecondary} />
                    <Text style={styles.memberSince}>Mitglied seit {memberSince}</Text>
                  </View>
                )}
              </View>
            </Pressable>
          )}
        </Animated.View>

        {/* Menu Items */}
        <Animated.View style={[styles.menuSection, getAnimatedStyle(menuAnim)]}>
          {isInitialLoading
            ? Array.from({ length: 3 }).map((_, index) => <MenuCardSkeleton key={index} />)
            : menuItems.map((item) => (
                <Pressable
                  key={item.label}
                  style={styles.menuCard}
                  onPress={() => handleMenuPress(item.onPress)}
                >
                  <View style={styles.iconWrapper}>
                    <IconBackground size="medium" color={item.iconColor} opacity={15}>
                      <item.icon size={22} color={item.iconColor} />
                    </IconBackground>
                    {item.badge !== undefined && item.badge > 0 && (
                      <View style={styles.menuBadge}>
                        <Text style={styles.menuBadgeText}>
                          {item.badge > 99 ? "99+" : item.badge}
                        </Text>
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

        {/* Settings Section */}
        <Animated.View style={[styles.menuSection, getAnimatedStyle(settingsAnim)]}>
          {isInitialLoading
            ? Array.from({ length: 2 }).map((_, index) => <MenuCardSkeleton key={index} />)
            : settingsItems.map((item) => (
                <Pressable
                  key={item.label}
                  style={styles.menuCard}
                  onPress={() => handleMenuPress(item.onPress)}
                >
                  <IconBackground size="medium" color={item.iconColor} opacity={15}>
                    <item.icon size={22} color={item.iconColor} />
                  </IconBackground>
                  <View style={styles.menuContent}>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                  </View>
                  <ChevronRight size={20} color={colors.textSecondary} />
                </Pressable>
              ))}
        </Animated.View>

        {/* App Settings Section (Language & Theme) */}
        <Animated.View style={[styles.menuSection, getAnimatedStyle(appSettingsAnim)]}>
          {appSettingsItems.map((item) => (
            <Pressable
              key={item.label}
              style={styles.menuCard}
              onPress={() => handleMenuPress(item.onPress)}
            >
              <IconBackground size="medium" color={item.iconColor} opacity={15}>
                <item.icon size={22} color={item.iconColor} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>
          ))}
        </Animated.View>

        {/* Rate App Card */}
        <Animated.View style={getAnimatedStyle(rateAppAnim)}>
          <Pressable style={styles.rateAppCard} onPress={handleRateApp}>
            <IconBackground size="medium" color={colors.warning} opacity={15}>
              <Star size={22} color={colors.warning} />
            </IconBackground>
            <View style={styles.menuContent}>
              <Text style={styles.menuLabel}>{t("aboutUs.rateApp")}</Text>
              <Text style={styles.menuSubtitle}>{t("more.rateApp.subtitle")}</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        </Animated.View>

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
              <Text style={styles.menuSubtitle}>Von Ihrem Konto abmelden</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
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
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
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
    marginBottom: 4,
  },
  memberSinceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  memberSince: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  // Menu Section
  menuSection: {
    gap: 12,
    marginBottom: 24,
  },
  menuCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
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
  // Rate App Card
  rateAppCard: {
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
  // Logout Card
  logoutCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 24,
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
