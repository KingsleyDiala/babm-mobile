/**
 * Help & Support Screen
 * FAQs, contact options, and support resources
 * Fully localized with translation keys
 */

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  Linking,
  Alert,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import * as Haptics from "expo-haptics";
import {
  HelpCircle,
  MessageCircle,
  Phone,
  Mail,
  ChevronDown,
  FileText,
  Shield,
  ExternalLink,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { ScreenContainer, ScreenHeader, IconBackground } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface FAQ {
  id: string;
  question: string;
  answer: string;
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

// FAQ keys for translation
const FAQ_KEYS = [
  "bookLesson",
  "cancelLesson",
  "rescheduleLesson",
  "paymentMethods",
  "invoices",
  "contactInstructor",
  "changeInstructor",
  "uploadDocuments",
  "theoryLessons",
  "trackProgress",
  "examPreparation",
  "licenseClasses",
  "notifications",
  "missedLesson",
  "technicalIssues",
] as const;

export default function HelpScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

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

  // Generate localized FAQ data from translation keys
  const faqs: FAQ[] = useMemo(
    () =>
      FAQ_KEYS.map((key, index) => ({
        id: String(index + 1),
        question: t(`student.help.faq.${key}.question`),
        answer: t(`student.help.faq.${key}.answer`),
      })),
    [t]
  );

  const handleToggleFaq = useCallback((faqId: string) => {
    setExpandedFaq((prev) => (prev === faqId ? null : faqId));
  }, []);

  const handleCall = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(t("student.profile.callConfirmTitle"), t("student.profile.callConfirmMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("student.profile.callNow"),
        onPress: () => {
          Linking.openURL("tel:+4930123456789").catch(() => {
            Alert.alert(t("common.error"), t("student.help.callError"));
          });
        },
      },
    ]);
  }, [t]);

  const handleEmail = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(t("student.profile.emailConfirmTitle"), t("student.profile.emailConfirmMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("student.profile.emailNow"),
        onPress: () => {
          Linking.openURL("mailto:support@fahrschule.de").catch(() => {
            Alert.alert(t("common.error"), t("student.help.emailError"));
          });
        },
      },
    ]);
  }, [t]);

  const handleChat = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(t("student.help.liveChat"), t("student.help.chatOpening"));
  }, [t]);

  const handlePrivacy = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(t("student.help.privacyPolicy"), t("student.help.privacyOpening"));
  }, [t]);

  const handleTerms = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(t("student.help.terms"), t("student.help.termsOpening"));
  }, [t]);

  return (
    <ScreenContainer scrollable edges={[]}>
      <ScreenHeader title={t("student.profile.help")} />

      {/* Contact Options Section */}
      <Animated.View style={[styles.section, styles.firstSection, getAnimStyle(0)]}>
        <Text style={styles.sectionTitle}>{t("student.help.contactUs")}</Text>
        <Text style={styles.sectionSubtitle}>{t("student.help.chooseContactMethod")}</Text>

        <View style={styles.contactGrid}>
          <Pressable
            style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}
            onPress={handleCall}
          >
            <IconBackground size="large" color={colors.success} opacity={15}>
              <Phone size={24} color={colors.success} />
            </IconBackground>
            <Text style={styles.contactTitle}>{t("student.help.call")}</Text>
            <Text style={styles.contactSubtitle}>{t("student.help.businessHours")}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}
            onPress={handleEmail}
          >
            <IconBackground size="large" color={colors.warning} opacity={15}>
              <Mail size={24} color={colors.warning} />
            </IconBackground>
            <Text style={styles.contactTitle}>{t("student.help.email")}</Text>
            <Text style={styles.contactSubtitle}>{t("student.help.available247")}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}
            onPress={handleChat}
          >
            <IconBackground size="large" color={colors.primary} opacity={15}>
              <MessageCircle size={24} color={colors.primary} />
            </IconBackground>
            <Text style={styles.contactTitle}>{t("student.help.liveChat")}</Text>
            <Text style={styles.contactSubtitle}>{t("student.help.instantHelp")}</Text>
          </Pressable>
        </View>
      </Animated.View>

      {/* FAQs Section */}
      <Animated.View style={[styles.section, getAnimStyle(1)]}>
        <View style={styles.sectionHeaderRow}>
          <IconBackground size="small" color={colors.info} opacity={15}>
            <HelpCircle size={18} color={colors.info} />
          </IconBackground>
          <Text style={styles.sectionTitleInline}>{t("student.help.faqTitle")}</Text>
        </View>

        <View style={styles.faqCard}>
          {faqs.map((faq, index) => (
            <View key={faq.id}>
              <FAQItem
                faq={faq}
                isExpanded={expandedFaq === faq.id}
                onToggle={() => handleToggleFaq(faq.id)}
              />
              {index < faqs.length - 1 && <View style={styles.faqDivider} />}
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Legal Section */}
      <Animated.View style={[styles.section, getAnimStyle(2)]}>
        <Text style={styles.sectionTitle}>{t("student.help.legal")}</Text>

        <View style={styles.legalCard}>
          <Pressable
            style={({ pressed }) => [styles.legalItem, pressed && styles.pressed]}
            onPress={handlePrivacy}
          >
            <IconBackground size="small" color={colors.primary} opacity={15}>
              <Shield size={18} color={colors.primary} />
            </IconBackground>
            <View style={styles.legalContent}>
              <Text style={styles.legalTitle}>{t("student.help.privacyPolicy")}</Text>
              <Text style={styles.legalSubtitle}>{t("student.help.privacyDesc")}</Text>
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
              <Text style={styles.legalTitle}>{t("student.help.terms")}</Text>
              <Text style={styles.legalSubtitle}>{t("student.help.termsDesc")}</Text>
            </View>
            <ExternalLink size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      </Animated.View>

      {/* App Version */}
      <Animated.View style={[styles.versionContainer, getAnimStyle(3)]}>
        <Text style={styles.versionText}>{t("student.help.appName")}</Text>
        <Text style={styles.versionNumber}>{t("student.help.version", { version: "1.0.0" })}</Text>
      </Animated.View>
    </ScreenContainer>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  section: {
    marginBottom: 24,
  },
  firstSection: {
    marginTop: 38,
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
  // FAQ Section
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
    paddingVertical: 20,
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
