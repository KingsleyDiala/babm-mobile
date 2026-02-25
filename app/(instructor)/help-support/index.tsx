/**
 * Help & Support Screen
 * FAQ, contact options, and legal links for instructors
 * Features expandable FAQ items, contact cards, and legal section
 */

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  Linking,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import * as Haptics from "expo-haptics";
import {
  HelpCircle,
  Phone,
  Mail,
  ChevronDown,
  FileText,
  Shield,
  ExternalLink,
  MessageCircle,
  Bug,
} from "lucide-react-native";
import { useRouter } from "expo-router";

import { useTranslation } from "@/i18n";
import { BlurredHeaderScreen, IconBackground } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Support contact info
const SUPPORT_EMAIL = "support@bafahrschule.de";
const SUPPORT_PHONE = "+49 30 1234 5678";

// FAQ categories with their sub-keys matching the translation structure
const FAQ_CATEGORIES = [
  {
    key: "dashboardHome",
    items: ["homeScreen", "daySelection", "dashboardStats", "dataRefresh"],
  },
  {
    key: "lessonManagement",
    items: ["createLesson", "lessonTypes", "timeSlots", "editDeleteOffers", "viewLessonDetails"],
  },
  {
    key: "studentManagement",
    items: ["viewStudentList", "studentStatus", "studentProgress", "addNewStudents"],
  },
  {
    key: "schedulingAvailability",
    items: ["setWorkingHours", "differentHoursDays", "blockDays", "calendarSync"],
  },
  {
    key: "requestsOffers",
    items: [
      "incomingOutgoing",
      "approveReject",
      "statusTabs",
      "rescheduleLesson",
      "studentTransfer",
    ],
  },
  {
    key: "profileSettings",
    items: ["profileInfo", "editProfile", "vehicleManagement", "securitySettings"],
  },
] as const;

interface FAQ {
  id: string;
  question: string;
  answer: string;
}

interface FAQCategory {
  key: string;
  title: string;
  faqs: FAQ[];
}

interface FAQItemProps {
  faq: FAQ;
  isExpanded: boolean;
  onToggle: () => void;
}

function FAQItem({ faq, isExpanded, onToggle }: FAQItemProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const rotateAnim = useRef(new Animated.Value(isExpanded ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: isExpanded ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [isExpanded, rotateAnim]);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onToggle();
  };

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <Pressable style={styles.faqItem} onPress={handlePress}>
      <View style={styles.faqHeader}>
        <Text style={styles.faqQuestion}>{faq.question}</Text>
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <ChevronDown size={20} color={isExpanded ? colors.primary : colors.textSecondary} />
        </Animated.View>
      </View>
      {isExpanded && (
        <View style={styles.faqAnswerContainer}>
          <Text style={styles.faqAnswer}>{faq.answer}</Text>
        </View>
      )}
    </Pressable>
  );
}

export default function HelpSupportScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const router = useRouter();

  // Feedback hooks
  const { showError, showInfo, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);

  // Animation values for staggered entry
  const sectionAnimations = useRef<Animated.Value[]>(
    Array.from({ length: 4 }, () => new Animated.Value(0))
  ).current;

  // Run staggered animations on mount
  useEffect(() => {
    const animations = sectionAnimations.map((anim, index) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        delay: STAGGER_DELAY * index,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      })
    );

    Animated.parallel(animations).start();
  }, [sectionAnimations]);

  const getAnimStyle = (index: number) => {
    const anim = sectionAnimations[index];
    if (!anim) return {};
    return {
      opacity: anim,
      transform: [
        {
          translateY: anim.interpolate({
            inputRange: [0, 1],
            outputRange: [20, 0],
          }),
        },
      ],
    };
  };

  // Generate localized FAQ data organized by category
  const faqCategories: FAQCategory[] = useMemo(() => {
    let globalIndex = 0;
    return FAQ_CATEGORIES.map((category) => ({
      key: category.key,
      title: t(`helpSupport.faq.categories.${category.key}`),
      faqs: category.items.map((itemKey) => ({
        id: String(++globalIndex),
        question: t(`helpSupport.faq.${category.key}.${itemKey}.question`),
        answer: t(`helpSupport.faq.${category.key}.${itemKey}.answer`),
      })),
    }));
  }, [t]);

  const handleToggleFaq = useCallback((faqId: string) => {
    setExpandedFaq((prev) => (prev === faqId ? null : faqId));
  }, []);

  // Handle email support
  const handleEmailSupport = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const confirmed = await confirm({
      type: "info",
      title: t("helpSupport.openEmail"),
      message: t("helpSupport.openEmailConfirm", { email: SUPPORT_EMAIL }),
      confirmText: t("common.open"),
      cancelText: t("common.cancel"),
    });

    if (confirmed) {
      const url = `mailto:${SUPPORT_EMAIL}`;
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        showError({
          title: t("common.error"),
          message: t("helpSupport.emailAppNotFound"),
        });
      }
    }
  }, [t, confirm, showError]);

  // Handle phone support
  const handlePhoneSupport = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const confirmed = await confirm({
      type: "info",
      title: t("helpSupport.callSupport"),
      message: t("helpSupport.callSupportConfirm", { phone: SUPPORT_PHONE }),
      confirmText: t("helpSupport.call"),
      cancelText: t("common.cancel"),
    });

    if (confirmed) {
      const url = `tel:${SUPPORT_PHONE.replace(/\s/g, "")}`;
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        showError({
          title: t("common.error"),
          message: t("helpSupport.phoneAppNotFound"),
        });
      }
    }
  }, [t, confirm, showError]);

  // Handle live chat
  const handleChat = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    showInfo({
      title: t("helpSupport.liveChat"),
      message: t("helpSupport.chatComingSoon"),
    });
  }, [t, showInfo]);

  // Handle report issue
  const handleReportIssue = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(instructor)/help-support/report-issue");
  }, [router]);

  // Handle privacy policy
  const handlePrivacy = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    showInfo({
      title: t("helpSupport.legal.privacyPolicy"),
      message: t("helpSupport.legal.privacyOpening"),
    });
  }, [t, showInfo]);

  // Handle terms of service
  const handleTerms = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    showInfo({
      title: t("helpSupport.legal.termsOfService"),
      message: t("helpSupport.legal.termsOpening"),
    });
  }, [t, showInfo]);

  return (
    <BlurredHeaderScreen
      title={t("helpSupport.title")}
      onBack={() => router.back()}
      scrollable={true}
    >
      {/* Contact Options Section */}
      <Animated.View style={[styles.section, styles.firstSection, getAnimStyle(0)]}>
        <Text style={styles.sectionTitle}>{t("helpSupport.contactTitle")}</Text>
        <Text style={styles.sectionSubtitle}>{t("helpSupport.contactSubtitle")}</Text>

        <View style={styles.contactGrid}>
          <Pressable
            style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}
            onPress={handlePhoneSupport}
          >
            <IconBackground size="large" color={colors.success} opacity={15}>
              <Phone size={24} color={colors.success} />
            </IconBackground>
            <Text style={styles.contactTitle}>{t("helpSupport.call")}</Text>
            <Text style={styles.contactSubtitle}>{t("helpSupport.businessHours")}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}
            onPress={handleEmailSupport}
          >
            <IconBackground size="large" color={colors.warning} opacity={15}>
              <Mail size={24} color={colors.warning} />
            </IconBackground>
            <Text style={styles.contactTitle}>{t("helpSupport.email")}</Text>
            <Text style={styles.contactSubtitle}>{t("helpSupport.available247")}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}
            onPress={handleChat}
          >
            <IconBackground size="large" color={colors.primary} opacity={15}>
              <MessageCircle size={24} color={colors.primary} />
            </IconBackground>
            <Text style={styles.contactTitle}>{t("helpSupport.liveChat")}</Text>
            <Text style={styles.contactSubtitle}>{t("helpSupport.comingSoon")}</Text>
          </Pressable>
        </View>

        {/* Report Issue Card */}
        <Pressable
          style={({ pressed }) => [styles.reportIssueCard, pressed && styles.pressed]}
          onPress={handleReportIssue}
        >
          <IconBackground size="large" color={colors.error} opacity={15}>
            <Bug size={24} color={colors.error} />
          </IconBackground>
          <View style={styles.reportIssueContent}>
            <Text style={styles.reportIssueTitle}>{t("issueReport.helpCard.title")}</Text>
            <Text style={styles.reportIssueSubtitle}>{t("issueReport.helpCard.description")}</Text>
          </View>
          <ExternalLink size={18} color={colors.textSecondary} />
        </Pressable>
      </Animated.View>

      {/* FAQs Section */}
      <Animated.View style={[styles.section, getAnimStyle(1)]}>
        <View style={styles.sectionHeaderRow}>
          <IconBackground size="small" color={colors.info} opacity={15}>
            <HelpCircle size={18} color={colors.info} />
          </IconBackground>
          <Text style={styles.sectionTitleInline}>{t("helpSupport.faqTitle")}</Text>
        </View>

        {faqCategories.map((category) => (
          <View key={category.key} style={styles.faqCategoryContainer}>
            <Text style={styles.faqCategoryTitle}>{category.title}</Text>
            <View style={styles.faqCard}>
              {category.faqs.map((faq, index) => (
                <View key={faq.id}>
                  <FAQItem
                    faq={faq}
                    isExpanded={expandedFaq === faq.id}
                    onToggle={() => handleToggleFaq(faq.id)}
                  />
                  {index < category.faqs.length - 1 && <View style={styles.faqDivider} />}
                </View>
              ))}
            </View>
          </View>
        ))}
      </Animated.View>

      {/* Legal Section */}
      <Animated.View style={[styles.section, getAnimStyle(2)]}>
        <Text style={styles.sectionTitle}>{t("helpSupport.legal.title")}</Text>

        <View style={styles.legalCard}>
          <Pressable
            style={({ pressed }) => [styles.legalItem, pressed && styles.pressed]}
            onPress={handlePrivacy}
          >
            <IconBackground size="small" color={colors.primary} opacity={15}>
              <Shield size={18} color={colors.primary} />
            </IconBackground>
            <View style={styles.legalContent}>
              <Text style={styles.legalTitle}>{t("helpSupport.legal.privacyPolicy")}</Text>
              <Text style={styles.legalSubtitle}>{t("helpSupport.legal.privacyDesc")}</Text>
            </View>
            <ExternalLink size={18} color={colors.textSecondary} />
          </Pressable>

          <View style={styles.legalDivider} />

          <Pressable
            style={({ pressed }) => [styles.legalItem, pressed && styles.pressed]}
            onPress={handleTerms}
          >
            <IconBackground size="small" color={colors.warning} opacity={15}>
              <FileText size={18} color={colors.warning} />
            </IconBackground>
            <View style={styles.legalContent}>
              <Text style={styles.legalTitle}>{t("helpSupport.legal.termsOfService")}</Text>
              <Text style={styles.legalSubtitle}>{t("helpSupport.legal.termsDesc")}</Text>
            </View>
            <ExternalLink size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      </Animated.View>

      {/* App Version */}
      <Animated.View style={[styles.versionContainer, getAnimStyle(3)]}>
        <Text style={styles.versionText}>{t("helpSupport.appName")}</Text>
        <Text style={styles.versionNumber}>{t("helpSupport.version", { version: "1.0.0" })}</Text>
      </Animated.View>

      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  section: {
    marginBottom: 24,
  },
  firstSection: {
    marginTop: 8,
  },
  sectionHeaderRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 8,
  },
  sectionTitleInline: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  // Contact Grid
  contactGrid: {
    flexDirection: "row" as const,
    gap: 12,
  },
  contactCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    alignItems: "center" as const,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  contactTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.text,
    marginTop: 12,
  },
  contactSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: "center" as const,
  },
  // Report Issue Card
  reportIssueCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  reportIssueContent: {
    flex: 1,
    marginLeft: 12,
  },
  reportIssueTitle: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: colors.text,
  },
  reportIssueSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // FAQ Section
  faqCategoryContainer: {
    marginBottom: 16,
  },
  faqCategoryTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.textSecondary,
    marginBottom: 8,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  faqCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden" as const,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  faqItem: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  faqHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
  },
  faqQuestion: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: colors.text,
    flex: 1,
    marginRight: 12,
  },
  faqAnswerContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  faqAnswer: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  faqDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 16,
  },
  // Legal Section
  legalCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden" as const,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  legalItem: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  legalContent: {
    flex: 1,
    marginLeft: 12,
  },
  legalTitle: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: colors.text,
  },
  legalSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  legalDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 56,
  },
  // Version
  versionContainer: {
    alignItems: "center" as const,
    paddingVertical: 24,
  },
  versionText: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: colors.textSecondary,
  },
  versionNumber: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
}));
