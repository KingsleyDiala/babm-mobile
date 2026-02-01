/**
 * About & Legal Screen
 * Shows app info, version, and links to legal documents
 */

import { useCallback, useMemo } from "react";
import { View, Text, Pressable, Linking, Platform, ActivityIndicator } from "react-native";
import * as Haptics from "expo-haptics";
import { FileText, Shield, Scale, ExternalLink, Smartphone, LucideIcon } from "lucide-react-native";
import Constants from "expo-constants";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { IconBackground, BlurredHeaderScreen } from "@/components/ui";
import { useCompanySettings } from "@/hooks";
import { router } from "expo-router";

// Constants
const DEFAULT_VERSION = "1.0.0";
const DEFAULT_BUILD = "1";
const CURRENT_YEAR = new Date().getFullYear();

// Fallback company info when API data is unavailable
const FALLBACK_COMPANY_INFO = {
  name: "BA Bildungsakademie GmbH",
  appName: "BA Fahrschule",
};

// Fallback legal document URLs (used when company settings don't have URLs configured)
const FALLBACK_LEGAL_URLS = {
  terms: "https://bafahrschule.de/terms",
  privacy: "https://bafahrschule.de/privacy",
  licenses: "https://bafahrschule.de/licenses",
} as const;

// Type for legal item configuration
interface LegalItemConfig {
  icon: LucideIcon;
  labelKey: string;
  subtitleKey: string;
  urlKey: "terms" | "privacy" | "licenses";
  colorKey: "primary" | "success" | "warning";
}

// Static legal items configuration (translation keys, not translated values)
const LEGAL_ITEMS_CONFIG: LegalItemConfig[] = [
  {
    icon: FileText,
    labelKey: "settings.termsConditions",
    subtitleKey: "settings.termsConditionsDesc",
    urlKey: "terms",
    colorKey: "primary",
  },
  {
    icon: Shield,
    labelKey: "settings.privacyPolicy",
    subtitleKey: "settings.privacyPolicyDesc",
    urlKey: "privacy",
    colorKey: "success",
  },
  {
    icon: Scale,
    labelKey: "aboutUs.licenses",
    subtitleKey: "aboutUs.allRightsReserved",
    urlKey: "licenses",
    colorKey: "warning",
  },
];

export default function AboutScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { companySettings, isLoading } = useCompanySettings();

  // Memoize company info with fallbacks for when API data is unavailable
  const companyInfo = useMemo(() => {
    if (!companySettings) {
      return {
        ...FALLBACK_COMPANY_INFO,
        legalUrls: FALLBACK_LEGAL_URLS,
      };
    }

    return {
      name: companySettings.company_name || FALLBACK_COMPANY_INFO.name,
      appName: FALLBACK_COMPANY_INFO.appName, // App name stays constant
      legalUrls: {
        terms: companySettings.terms_of_service_url || FALLBACK_LEGAL_URLS.terms,
        privacy: companySettings.privacy_policy_url || FALLBACK_LEGAL_URLS.privacy,
        licenses: companySettings.imprint_url || FALLBACK_LEGAL_URLS.licenses,
      },
    };
  }, [companySettings]);

  // Memoize app version info to avoid recalculating on every render
  const appInfo = useMemo(
    () => ({
      version: Constants.expoConfig?.version || DEFAULT_VERSION,
      buildNumber:
        Constants.expoConfig?.ios?.buildNumber ||
        Constants.expoConfig?.android?.versionCode?.toString() ||
        DEFAULT_BUILD,
      platform: Platform.OS === "ios" ? "iOS" : "Android",
    }),
    []
  );

  // Stable handler reference using useCallback
  const handlePress = useCallback((url: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(url);
  }, []);

  // Memoize legal items with translated labels, theme colors, and dynamic URLs
  const legalItems = useMemo(
    () =>
      LEGAL_ITEMS_CONFIG.map((item) => ({
        ...item,
        label: t(item.labelKey),
        subtitle: t(item.subtitleKey),
        iconColor: colors[item.colorKey],
        url: companyInfo.legalUrls[item.urlKey],
      })),
    [t, colors, companyInfo.legalUrls]
  );

  return (
    <BlurredHeaderScreen title={t("more.aboutUs.title")} onBack={() => router.back()}>
      {/* Loading indicator */}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      )}

      {/* App Info Card */}
      <View style={styles.appInfoCard}>
        <View style={styles.appIconContainer}>
          <View style={styles.appIcon}>
            <Smartphone size={32} color={colors.primary} />
          </View>
        </View>
        <Text style={styles.appName}>{companyInfo.appName}</Text>
        <Text style={styles.appTagline}>{t("aboutUs.tagline")}</Text>

        <View style={styles.versionContainer}>
          <View style={styles.versionItem}>
            <Text style={styles.versionLabel}>{t("aboutUs.version")}</Text>
            <Text style={styles.versionValue}>{appInfo.version}</Text>
          </View>
          <View style={styles.versionDivider} />
          <View style={styles.versionItem}>
            <Text style={styles.versionLabel}>{t("aboutUs.build")}</Text>
            <Text style={styles.versionValue}>{appInfo.buildNumber}</Text>
          </View>
          <View style={styles.versionDivider} />
          <View style={styles.versionItem}>
            <Text style={styles.versionLabel}>{t("aboutUs.platform")}</Text>
            <Text style={styles.versionValue}>{appInfo.platform}</Text>
          </View>
        </View>
      </View>

      {/* Legal Section */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionHeaderText}>{t("aboutUs.legal")}</Text>
      </View>

      <View style={styles.menuCard}>
        {legalItems.map((item, index) => (
          <Pressable
            key={item.label}
            style={[styles.menuItem, index !== legalItems.length - 1 && styles.menuItemBorder]}
            onPress={() => handlePress(item.url)}
          >
            <IconBackground size="medium" color={item.iconColor} opacity={15}>
              <item.icon size={22} color={item.iconColor} />
            </IconBackground>
            <View style={styles.menuContent}>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
            </View>
            <ExternalLink size={18} color={colors.textSecondary} />
          </Pressable>
        ))}
      </View>

      {/* Company Info */}
      <View style={styles.companyInfo}>
        <Text style={styles.companyName}>
          © {CURRENT_YEAR} {companyInfo.name}
        </Text>
        <Text style={styles.companyDetails}>{t("aboutUs.allRightsReserved")}</Text>
      </View>
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  loadingContainer: {
    paddingVertical: 8,
    alignItems: "center",
  },
  // App Info Card
  appInfoCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  appIconContainer: {
    marginBottom: 16,
  },
  appIcon: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  appName: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  appTagline: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 20,
  },
  versionContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  versionItem: {
    flex: 1,
    alignItems: "center",
  },
  versionLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  versionValue: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  versionDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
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
  // Menu Card
  menuCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 24,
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
  // Company Info
  companyInfo: {
    alignItems: "center",
    paddingVertical: 16,
  },
  companyName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 4,
  },
  companyDetails: {
    fontSize: 12,
    color: colors.textSecondary,
  },
}));
