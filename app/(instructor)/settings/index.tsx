/**
 * Instructor Settings Screen
 * Comprehensive settings with sections for account, notifications, app, and privacy
 */

import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  Animated,
  ActivityIndicator,
} from "react-native";
import { useState, useRef, useCallback } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  User,
  Shield,
  Mail,
  Bell,
  Users,
  Calendar,
  Globe,
  Palette,
  Share2,
  FileText,
  Lock,
  ChevronRight,
  Check,
  CalendarSync,
  RefreshCw,
} from "lucide-react-native";
import { formatDistanceToNow } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { useTranslation, setLocale, getCurrentLocale, type Locale } from "@/i18n";
import { ScreenHeader, IconBackground, BottomSheet } from "@/components/ui";
import { createThemedStyles, useStyles, useThemeMode, type ThemeMode } from "@/styles";
import { useCalendarSync } from "@/hooks";

export default function SettingsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const { mode: themeMode, setMode: setThemeModeContext } = useThemeMode();
  const currentLocale = getCurrentLocale();
  const dateLocale = currentLocale === "de" ? de : enUS;

  // Calendar sync hook
  const {
    isEnabled: calendarSyncEnabled,
    isSyncing,
    lastSync,
    enableSync,
    disableSync,
    syncNow,
  } = useCalendarSync();

  // Format last sync time
  const formatLastSync = (isoString: string | null): string | undefined => {
    if (!isoString) return undefined;
    try {
      return formatDistanceToNow(new Date(isoString), { addSuffix: true, locale: dateLocale });
    } catch {
      return undefined;
    }
  };

  // Notification toggles state
  const [lessonReminders, setLessonReminders] = useState(true);
  const [studentUpdates, setStudentUpdates] = useState(true);
  const [scheduleChanges, setScheduleChanges] = useState(false);

  // Bottom sheet visibility
  const [showLanguageSheet, setShowLanguageSheet] = useState(false);
  const [showThemeSheet, setShowThemeSheet] = useState(false);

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

  // Get locale display text with code
  const getLocaleDisplayText = () => {
    return locale === "de" ? "Deutsch (DE)" : "English (EN)";
  };

  // Account settings items
  const accountItems = [
    {
      icon: User,
      label: t("settings.profileInfo"),
      subtitle: t("settings.profileInfoDesc"),
      onPress: () => router.push("/(instructor)/profile"),
      iconColor: colors.primary,
    },
    {
      icon: Shield,
      label: t("settings.securityPassword"),
      subtitle: t("settings.securityPasswordDesc"),
      onPress: () => router.push("/(instructor)/settings/security"),
      iconColor: colors.warning,
    },
    {
      icon: Mail,
      label: t("settings.emailSettings"),
      subtitle: t("settings.emailSettingsDesc"),
      onPress: () => {}, // TODO: Implement email settings
      iconColor: colors.info,
    },
  ];

  // Notification settings items
  const notificationItems = [
    {
      icon: Bell,
      label: t("settings.lessonReminders"),
      subtitle: t("settings.lessonRemindersDesc"),
      value: lessonReminders,
      onValueChange: setLessonReminders,
      iconColor: colors.error,
    },
    {
      icon: Users,
      label: t("settings.studentUpdates"),
      subtitle: t("settings.studentUpdatesDesc"),
      value: studentUpdates,
      onValueChange: setStudentUpdates,
      iconColor: colors.primary,
    },
    {
      icon: Calendar,
      label: t("settings.scheduleChanges"),
      subtitle: t("settings.scheduleChangesDesc"),
      value: scheduleChanges,
      onValueChange: setScheduleChanges,
      iconColor: colors.info,
    },
  ];

  // App settings items
  const appItems = [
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
      iconColor: colors.error,
    },
  ];

  // Privacy items
  const privacyItems = [
    {
      icon: Share2,
      label: t("settings.dataSharing"),
      subtitle: t("settings.dataSharingDesc"),
      onPress: () => {}, // TODO: Implement data sharing settings
      iconColor: colors.error,
    },
    {
      icon: FileText,
      label: t("settings.termsConditions"),
      subtitle: t("settings.termsConditionsDesc"),
      onPress: () => {}, // TODO: Open terms
      iconColor: colors.textSecondary,
    },
    {
      icon: Lock,
      label: t("settings.privacyPolicy"),
      subtitle: t("settings.privacyPolicyDesc"),
      onPress: () => {}, // TODO: Open privacy policy
      iconColor: colors.primaryNavy,
    },
  ];

  const renderNavigationItem = (
    item: {
      icon: React.ElementType;
      label: string;
      subtitle?: string;
      onPress: () => void;
      iconColor: string;
    },
    isLast: boolean
  ) => (
    <View key={item.label}>
      <Pressable style={styles.menuRow} onPress={item.onPress}>
        <IconBackground size="medium" color={item.iconColor} opacity={15}>
          <item.icon size={20} color={item.iconColor} />
        </IconBackground>
        <View style={styles.menuContent}>
          <Text style={styles.menuLabel}>{item.label}</Text>
          {item.subtitle && <Text style={styles.menuSubtitle}>{item.subtitle}</Text>}
        </View>
        <ChevronRight size={20} color={colors.textSecondary} />
      </Pressable>
      {!isLast && <View style={styles.divider} />}
    </View>
  );

  const renderToggleItem = (
    item: {
      icon: React.ElementType;
      label: string;
      subtitle?: string;
      value: boolean;
      onValueChange: (val: boolean) => void;
      iconColor: string;
    },
    isLast: boolean
  ) => {
    const IconComponent = item.icon;
    return (
      <View key={item.label}>
        <View style={styles.menuRow}>
          <IconBackground size="medium" color={item.iconColor} opacity={15}>
            <IconComponent size={20} color={item.iconColor} />
          </IconBackground>
          <View style={styles.menuContent}>
            <Text style={styles.menuLabel}>{item.label}</Text>
            {item.subtitle && <Text style={styles.menuSubtitle}>{item.subtitle}</Text>}
          </View>
          <Switch
            value={item.value}
            onValueChange={item.onValueChange}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
        {!isLast && <View style={styles.divider} />}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader title={t("instructor.settings.title")} includeSafeArea={false} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Account Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("settings.accountSettings")}</Text>
          <View style={styles.card}>
            {accountItems.map((item, index) =>
              renderNavigationItem(item, index === accountItems.length - 1)
            )}
          </View>
        </View>

        {/* Notification Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("settings.notificationSettings")}</Text>
          <View style={styles.card}>
            {notificationItems.map((item, index) =>
              renderToggleItem(item, index === notificationItems.length - 1)
            )}
          </View>
        </View>

        {/* App Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("settings.appSettings")}</Text>
          <View style={styles.card}>
            {appItems.map((item, index) =>
              renderNavigationItem(item, index === appItems.length - 1)
            )}
          </View>
        </View>

        {/* Calendar Sync */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("calendar.syncTitle")}</Text>
          <View style={styles.card}>
            <View style={styles.menuRow}>
              <IconBackground size="medium" color={colors.info} opacity={15}>
                <CalendarSync size={20} color={colors.info} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{t("calendar.syncWithCalendar")}</Text>
                <Text style={styles.menuSubtitle}>
                  {calendarSyncEnabled ? t("calendar.syncEnabled") : t("calendar.syncDisabled")}
                </Text>
              </View>
              <Switch
                value={calendarSyncEnabled}
                onValueChange={(value) => {
                  if (value) {
                    void enableSync();
                  } else {
                    void disableSync();
                  }
                }}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
                disabled={isSyncing}
              />
            </View>
            {calendarSyncEnabled && (
              <>
                <View style={styles.divider} />
                <Pressable style={styles.menuRow} onPress={syncNow} disabled={isSyncing}>
                  <IconBackground size="medium" color={colors.success} opacity={15}>
                    <RefreshCw size={20} color={colors.success} />
                  </IconBackground>
                  <View style={styles.menuContent}>
                    <Text style={styles.menuLabel}>{t("calendar.syncNow")}</Text>
                    {lastSync && (
                      <Text style={styles.menuSubtitle}>
                        {t("calendar.lastSync", { date: formatLastSync(lastSync) || "" })}
                      </Text>
                    )}
                  </View>
                  {isSyncing ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <ChevronRight size={20} color={colors.textSecondary} />
                  )}
                </Pressable>
              </>
            )}
          </View>
        </View>

        {/* Privacy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("settings.privacy")}</Text>
          <View style={styles.card}>
            {privacyItems.map((item, index) =>
              renderNavigationItem(item, index === privacyItems.length - 1)
            )}
          </View>
        </View>
      </ScrollView>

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
 * Language Flag Component - Rounded flag display with full coverage
 */
function LanguageFlag({ locale }: { locale: Locale }) {
  const styles = useScreenStyles();

  if (locale === "en") {
    // American flag - stripes with blue canton
    return (
      <View style={styles.flagContainer}>
        <View style={styles.flagFill}>
          {/* Red and white stripes */}
          {[...Array(7)].map((_, i) => (
            <View
              key={i}
              style={[styles.usStripe, { backgroundColor: i % 2 === 0 ? "#B22234" : "#FFFFFF" }]}
            />
          ))}
          {/* Blue canton (top-left corner) */}
          <View style={styles.usCanton} />
        </View>
      </View>
    );
  }

  // German flag - horizontal stripes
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

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: 12,
    marginLeft: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  menuContent: {
    flex: 1,
    marginLeft: 14,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  menuSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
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
  // US Flag styles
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
}));
