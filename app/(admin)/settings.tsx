/**
 * Admin Settings Screen
 * Simple settings screen for language and theme preferences
 * Uses BlurredHeaderScreen for iOS-style frosted glass header
 */

import { View, Text, Pressable, Animated } from "react-native";
import { useState, useRef, useCallback } from "react";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { Globe, Palette, Check } from "lucide-react-native";

import { useSetAtom } from "jotai";

import { useTranslation, type Locale } from "@/i18n";
import { setLanguageAtom } from "@/store";
import { BottomSheet, IconBackground, BlurredHeaderScreen } from "@/components/ui";
import { createThemedStyles, useStyles, useThemeMode, type ThemeMode } from "@/styles";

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

export default function AdminSettingsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const { mode: themeMode, setMode: setThemeModeContext } = useThemeMode();
  const setLanguage = useSetAtom(setLanguageAtom);

  const [showLanguageSheet, setShowLanguageSheet] = useState(false);
  const [showThemeSheet, setShowThemeSheet] = useState(false);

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

  return (
    <>
      <BlurredHeaderScreen title={t("admin.profile.appSettings")} onBack={() => router.back()}>
        {/* Settings Section */}
        <View style={styles.menuCard}>
          {/* Language */}
          <Pressable
            style={[styles.menuItem, styles.menuItemBorder]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowLanguageSheet(true);
            }}
          >
            <IconBackground size="medium" color={colors.primary} opacity={15}>
              <Globe size={22} color={colors.primary} />
            </IconBackground>
            <View style={styles.menuContent}>
              <Text style={styles.menuLabel}>{t("settings.language")}</Text>
              <Text style={styles.menuSubtitle}>{getLocaleDisplayText()}</Text>
            </View>
          </Pressable>

          {/* Theme */}
          <Pressable
            style={styles.menuItem}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowThemeSheet(true);
            }}
          >
            <IconBackground size="medium" color={colors.info} opacity={15}>
              <Palette size={22} color={colors.info} />
            </IconBackground>
            <View style={styles.menuContent}>
              <Text style={styles.menuLabel}>{t("settings.designDisplay")}</Text>
              <Text style={styles.menuSubtitle}>{getThemeDisplayText()}</Text>
            </View>
          </Pressable>
        </View>
      </BlurredHeaderScreen>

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
    </>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  // Menu Card
  menuCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden" as const,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  menuItem: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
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
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  // Radio Option Styles
  radioOption: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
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
    flexDirection: "row" as const,
    alignItems: "center" as const,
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
    fontWeight: "600" as const,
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
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: colors.surface,
  },
  radioCircleSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  radioCircleInner: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  // Language Flag Styles
  flagContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden" as const,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  flagFill: {
    flex: 1,
    width: "100%" as const,
    height: "100%" as const,
  },
  flagStripe: {
    flex: 1,
    width: "100%" as const,
  },
  usStripe: {
    flex: 1,
    width: "100%" as const,
  },
  usCanton: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    width: "45%" as const,
    height: "57%" as const,
    backgroundColor: "#3C3B6E",
  },
  // Theme Icon Styles
  themeIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center" as const,
    justifyContent: "center" as const,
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
    flexDirection: "row" as const,
    overflow: "hidden" as const,
  },
  themeIconHalf: {
    flex: 1,
  },
}));
