/**
 * About Us Screen
 * Company info, app version, legal links, and rate app
 * Features: Smooth animations, haptic feedback, dynamic company data
 */

import {
  View,
  Text,
  Pressable,
  Animated,
  Linking,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRef, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import * as StoreReview from "expo-store-review";
import Constants from "expo-constants";
import {
  Star,
  Building2,
  Phone,
  Mail,
  Globe,
  FileText,
  Shield,
  Scale,
  ChevronRight,
  StarIcon,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { BlurredHeaderScreen } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { useCompanySettings } from "@/hooks";
import { useFeedback } from "@/hooks/useFeedback";

// App configuration - reads from Expo config at runtime (auto-updated by EAS Build)
const APP_CONFIG = {
  version: Constants.expoConfig?.version || "1.0.0",
  build:
    Platform.OS === "ios"
      ? Constants.expoConfig?.ios?.buildNumber || "1"
      : Constants.expoConfig?.android?.versionCode?.toString() || "1",
  platform: Platform.OS === "ios" ? "iOS" : "Android",
};

// Fallback company info (used when API data is not available)
const FALLBACK_COMPANY_INFO = {
  name: "BA Bildungsakademie GmbH",
  address: "Hauptstraße 123, 10115 Berlin",
  phone: "+49 30 1234 5678",
  email: "info@bafahrschule.de",
  website: "www.bafahrschule.de",
};

// Fallback legal URLs (used when company settings don't have URLs configured)
const FALLBACK_LEGAL_URLS = {
  terms: "https://bafahrschule.de/terms",
  privacy: "https://bafahrschule.de/privacy",
  imprint: "https://bafahrschule.de/imprint",
};

export default function AboutUsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const router = useRouter();

  // Feedback hook
  const { showError, FeedbackModalComponent } = useFeedback();

  // Fetch company settings from database
  const { companySettings, isLoading } = useCompanySettings();

  // Merge API data with fallbacks
  const companyInfo = useMemo(() => {
    if (!companySettings) {
      return {
        ...FALLBACK_COMPANY_INFO,
        legalUrls: FALLBACK_LEGAL_URLS,
      };
    }

    // Build address from parts
    const addressParts = [
      companySettings.address,
      companySettings.postcode,
      companySettings.city,
    ].filter(Boolean);
    const fullAddress = addressParts.join(", ") || FALLBACK_COMPANY_INFO.address;

    // Format website (remove protocol if present)
    let website = companySettings.company_website || FALLBACK_COMPANY_INFO.website;
    website = website.replace(/^https?:\/\//, "");

    return {
      name: companySettings.company_name || FALLBACK_COMPANY_INFO.name,
      address: fullAddress,
      phone: companySettings.company_phone_1 || FALLBACK_COMPANY_INFO.phone,
      email: companySettings.company_email || FALLBACK_COMPANY_INFO.email,
      website,
      legalUrls: {
        terms: companySettings.terms_of_service_url || FALLBACK_LEGAL_URLS.terms,
        privacy: companySettings.privacy_policy_url || FALLBACK_LEGAL_URLS.privacy,
        imprint: companySettings.imprint_url || FALLBACK_LEGAL_URLS.imprint,
      },
    };
  }, [companySettings]);

  // Animation values
  const headerCardAnim = useRef(new Animated.Value(0)).current;
  const headerCardTranslate = useRef(new Animated.Value(20)).current;
  const companyInfoAnim = useRef(new Animated.Value(0)).current;
  const legalAnim = useRef(new Animated.Value(0)).current;
  const footerAnim = useRef(new Animated.Value(0)).current;

  // Entry animations
  useEffect(() => {
    Animated.stagger(STAGGER_DELAY, [
      Animated.parallel([
        Animated.timing(headerCardAnim, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(headerCardTranslate, {
          toValue: 0,
          duration: ANIMATION_DURATION.entrance,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(companyInfoAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(legalAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(footerAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [headerCardAnim, headerCardTranslate, companyInfoAnim, legalAnim, footerAnim]);

  // Handle phone call
  const handlePhone = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const phoneUrl = `tel:${companyInfo.phone.replace(/\s/g, "")}`;
    const canOpen = await Linking.canOpenURL(phoneUrl);
    if (canOpen) {
      await Linking.openURL(phoneUrl);
    } else {
      showError({
        title: t("errors.generic"),
        message: t("helpSupport.phoneAppNotFound"),
      });
    }
  }, [t, companyInfo.phone, showError]);

  // Handle email
  const handleEmail = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const emailUrl = `mailto:${companyInfo.email}`;
    const canOpen = await Linking.canOpenURL(emailUrl);
    if (canOpen) {
      await Linking.openURL(emailUrl);
    } else {
      showError({
        title: t("errors.generic"),
        message: t("helpSupport.emailAppNotFound"),
      });
    }
  }, [t, companyInfo.email, showError]);

  // Handle website
  const handleWebsite = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const websiteUrl = companyInfo.website.startsWith("http")
      ? companyInfo.website
      : `https://${companyInfo.website}`;
    await Linking.openURL(websiteUrl);
  }, [companyInfo.website]);

  // Handle rate app - uses native in-app review when available, falls back to store
  const handleRateApp = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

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

  // Legal items - uses dynamic URLs from company settings
  const legalItems = useMemo(
    () => [
      {
        icon: FileText,
        label: t("aboutUs.termsOfService"),
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          Linking.openURL(companyInfo.legalUrls.terms);
        },
      },
      {
        icon: Shield,
        label: t("aboutUs.privacyPolicy"),
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          Linking.openURL(companyInfo.legalUrls.privacy);
        },
      },
      {
        icon: Scale,
        label: t("aboutUs.licenses"),
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          Linking.openURL(companyInfo.legalUrls.imprint);
        },
      },
    ],
    [t, companyInfo.legalUrls]
  );

  // Current year for copyright
  const currentYear = new Date().getFullYear();

  return (
    <BlurredHeaderScreen title={t("aboutUs.title")} onBack={() => router.back()} scrollable={true}>
      {/* Header Card */}
      <Animated.View
        style={[
          styles.headerCard,
          {
            opacity: headerCardAnim,
            transform: [{ translateY: headerCardTranslate }],
          },
        ]}
      >
        {/* App Icon */}
        <View style={styles.appIconContainer}>
          <Star size={40} color={colors.warning} fill={colors.warning} />
        </View>

        {/* App Name */}
        <Text style={styles.appName}>BA Fahrschule</Text>
        <Text style={styles.appTagline}>{t("aboutUs.tagline")}</Text>

        {/* Version Info */}
        <View style={styles.versionInfo}>
          <View style={styles.versionRow}>
            <Text style={styles.versionLabel}>{t("aboutUs.version")}</Text>
            <Text style={styles.versionValue}>{APP_CONFIG.version}</Text>
          </View>
          <View style={styles.versionDivider} />
          <View style={styles.versionRow}>
            <Text style={styles.versionLabel}>{t("aboutUs.build")}</Text>
            <Text style={styles.versionValue}>{APP_CONFIG.build}</Text>
          </View>
          <View style={styles.versionDivider} />
          <View style={styles.versionRow}>
            <Text style={styles.versionLabel}>{t("aboutUs.platform")}</Text>
            <Text style={styles.versionValue}>{APP_CONFIG.platform}</Text>
          </View>
        </View>
      </Animated.View>

      {/* Company Information Section */}
      <Animated.View style={[styles.section, { opacity: companyInfoAnim }]}>
        <Text style={styles.sectionTitle}>{t("aboutUs.companyInfo")}</Text>

        <View style={styles.infoCard}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : (
            <>
              {/* Company Name & Address */}
              <Pressable style={styles.infoRow}>
                <View style={styles.infoIconContainer}>
                  <Building2 size={18} color={colors.primary} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>{companyInfo.name}</Text>
                  <Text style={styles.infoSubtitle}>{companyInfo.address}</Text>
                </View>
              </Pressable>

              {/* Phone */}
              <Pressable style={styles.infoRow} onPress={handlePhone}>
                <View style={styles.infoIconContainer}>
                  <Phone size={18} color={colors.primary} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>{t("aboutUs.phone")}</Text>
                  <Text style={styles.infoSubtitle}>{companyInfo.phone}</Text>
                </View>
              </Pressable>

              {/* Email */}
              <Pressable style={styles.infoRow} onPress={handleEmail}>
                <View style={styles.infoIconContainer}>
                  <Mail size={18} color={colors.primary} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>{t("aboutUs.email")}</Text>
                  <Text style={styles.infoSubtitle}>{companyInfo.email}</Text>
                </View>
              </Pressable>

              {/* Website */}
              <Pressable style={styles.infoRow} onPress={handleWebsite}>
                <View style={styles.infoIconContainer}>
                  <Globe size={18} color={colors.primary} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>{t("aboutUs.website")}</Text>
                  <Text style={styles.infoSubtitle}>{companyInfo.website}</Text>
                </View>
              </Pressable>
            </>
          )}
        </View>
      </Animated.View>

      {/* Legal Section */}
      <Animated.View style={[styles.section, { opacity: legalAnim }]}>
        <Text style={styles.sectionTitle}>{t("aboutUs.legal")}</Text>

        {legalItems.map((item, index) => (
          <Pressable
            key={item.label}
            style={[styles.legalCard, index < legalItems.length - 1 && { marginBottom: 8 }]}
            onPress={item.onPress}
          >
            <View style={styles.legalIconContainer}>
              <item.icon size={18} color={colors.textSecondary} />
            </View>
            <Text style={styles.legalText}>{item.label}</Text>
            <ChevronRight size={18} color={colors.textSecondary} />
          </Pressable>
        ))}
      </Animated.View>

      {/* Rate App Button */}
      <Animated.View style={[styles.section, { opacity: legalAnim }]}>
        <Pressable style={styles.rateButton} onPress={handleRateApp}>
          <StarIcon size={20} color="#FFFFFF" />
          <Text style={styles.rateButtonText}>{t("aboutUs.rateApp")}</Text>
        </Pressable>
      </Animated.View>

      {/* Footer */}
      <Animated.View style={[styles.footer, { opacity: footerAnim }]}>
        <Text style={styles.copyright}>
          © {currentYear} {companyInfo.name}
        </Text>
        <Text style={styles.allRights}>{t("aboutUs.allRightsReserved")}</Text>
      </Animated.View>

      <FeedbackModalComponent />
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  // Header Card
  headerCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 16,
    padding: 24,
    alignItems: "center" as const,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  appIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: colors.primaryNavy,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginBottom: 16,
  },
  appName: {
    fontSize: 22,
    fontWeight: "700" as const,
    color: colors.text,
    marginBottom: 4,
  },
  appTagline: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center" as const,
    marginBottom: 20,
  },
  versionInfo: {
    width: "100%" as const,
  },
  versionRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    paddingVertical: 10,
  },
  versionDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  versionLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  versionValue: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.text,
  },

  // Section
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 12,
  },

  // Info Card
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: "hidden" as const,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  loadingContainer: {
    padding: 40,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  infoRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primary + "12",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  infoContent: {
    flex: 1,
    marginLeft: 14,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: colors.text,
    marginBottom: 2,
  },
  infoSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  // Legal Card
  legalCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  legalIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.background,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  legalText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500" as const,
    color: colors.text,
    marginLeft: 12,
  },

  // Rate Button
  rateButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: colors.warning,
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
    shadowColor: colors.warning,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  rateButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },

  // Footer
  footer: {
    alignItems: "center" as const,
    marginTop: 32,
    paddingHorizontal: 16,
  },
  copyright: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  allRights: {
    fontSize: 12,
    color: colors.textSecondary,
  },
}));
