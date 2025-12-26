/**
 * Help & Support Screen
 * FAQs, contact options, and support resources
 */

import { useState, useRef, useEffect, useCallback } from "react";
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

  // FAQ data
  const faqs: FAQ[] = [
    {
      id: "1",
      question: "Wie kann ich eine Fahrstunde buchen?",
      answer:
        'Gehen Sie zum Tab "Buchung" und wählen Sie Ihren gewünschten Fahrlehrer, Datum und Uhrzeit aus. Bestätigen Sie Ihre Buchung und Sie erhalten eine Bestätigung per E-Mail.',
    },
    {
      id: "2",
      question: "Wie kann ich eine Fahrstunde stornieren?",
      answer:
        'Fahrstunden können bis zu 24 Stunden vor dem geplanten Termin kostenlos storniert werden. Gehen Sie zu "Meine Fahrstunden" und tippen Sie auf die Stunde, die Sie stornieren möchten.',
    },
    {
      id: "3",
      question: "Welche Zahlungsmethoden werden akzeptiert?",
      answer:
        'Wir akzeptieren Kreditkarten (Visa, Mastercard), SEPA-Lastschrift und Banküberweisung. Sie können Ihre bevorzugte Zahlungsmethode unter "Zahlungsmethoden" verwalten.',
    },
    {
      id: "4",
      question: "Wie kann ich meinen Fahrlehrer kontaktieren?",
      answer:
        "Sie können Ihren Fahrlehrer direkt über die App anrufen oder eine Nachricht senden. Gehen Sie zu Ihrem Profil und tippen Sie auf die Kontaktoptionen.",
    },
    {
      id: "5",
      question: "Wie lade ich meine Dokumente hoch?",
      answer:
        'Gehen Sie zu "Mehr" > "Dokumente" und tippen Sie auf das Dokument, das Sie hochladen möchten. Wählen Sie ein Foto aus Ihrer Galerie oder machen Sie ein neues Foto.',
    },
  ];

  const handleToggleFaq = useCallback((faqId: string) => {
    setExpandedFaq((prev) => (prev === faqId ? null : faqId));
  }, []);

  const handleCall = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      t("student.profile.callConfirmTitle") || "Anrufen",
      t("student.profile.callConfirmMessage") || "Möchten Sie unseren Support anrufen?",
      [
        { text: t("common.cancel") || "Abbrechen", style: "cancel" },
        {
          text: t("student.profile.callNow") || "Jetzt anrufen",
          onPress: () => {
            Linking.openURL("tel:+4930123456789").catch(() => {
              Alert.alert("Fehler", "Anruf konnte nicht gestartet werden");
            });
          },
        },
      ]
    );
  }, [t]);

  const handleEmail = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      t("student.profile.emailConfirmTitle") || "E-Mail senden",
      t("student.profile.emailConfirmMessage") ||
        "Möchten Sie eine E-Mail an unseren Support senden?",
      [
        { text: t("common.cancel") || "Abbrechen", style: "cancel" },
        {
          text: t("student.profile.emailNow") || "E-Mail öffnen",
          onPress: () => {
            Linking.openURL("mailto:support@fahrschule.de").catch(() => {
              Alert.alert("Fehler", "E-Mail konnte nicht geöffnet werden");
            });
          },
        },
      ]
    );
  }, [t]);

  const handleChat = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert("Live-Chat", "Der Live-Chat wird geöffnet...");
  }, []);

  const handlePrivacy = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert("Datenschutz", "Datenschutzerklärung wird geöffnet...");
  }, []);

  const handleTerms = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert("AGB", "Allgemeine Geschäftsbedingungen werden geöffnet...");
  }, []);

  return (
    <ScreenContainer scrollable edges={[]}>
      <ScreenHeader title={t("student.profile.help")} />

      {/* Contact Options Section */}
      <Animated.View style={[styles.section, styles.firstSection, getAnimStyle(0)]}>
        <Text style={styles.sectionTitle}>Kontaktieren Sie uns</Text>
        <Text style={styles.sectionSubtitle}>Wählen Sie Ihre bevorzugte Kontaktmethode</Text>

        <View style={styles.contactGrid}>
          <Pressable
            style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}
            onPress={handleCall}
          >
            <IconBackground size="large" color={colors.success} opacity={15}>
              <Phone size={24} color={colors.success} />
            </IconBackground>
            <Text style={styles.contactTitle}>Anrufen</Text>
            <Text style={styles.contactSubtitle}>Mo-Fr 9-18 Uhr</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}
            onPress={handleEmail}
          >
            <IconBackground size="large" color={colors.warning} opacity={15}>
              <Mail size={24} color={colors.warning} />
            </IconBackground>
            <Text style={styles.contactTitle}>E-Mail</Text>
            <Text style={styles.contactSubtitle}>24/7 erreichbar</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}
            onPress={handleChat}
          >
            <IconBackground size="large" color={colors.primary} opacity={15}>
              <MessageCircle size={24} color={colors.primary} />
            </IconBackground>
            <Text style={styles.contactTitle}>Live-Chat</Text>
            <Text style={styles.contactSubtitle}>Sofortige Hilfe</Text>
          </Pressable>
        </View>
      </Animated.View>

      {/* FAQs Section */}
      <Animated.View style={[styles.section, getAnimStyle(1)]}>
        <View style={styles.sectionHeaderRow}>
          <IconBackground size="small" color={colors.info} opacity={15}>
            <HelpCircle size={18} color={colors.info} />
          </IconBackground>
          <Text style={styles.sectionTitleInline}>Häufig gestellte Fragen</Text>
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
        <Text style={styles.sectionTitle}>Rechtliches</Text>

        <View style={styles.legalCard}>
          <Pressable
            style={({ pressed }) => [styles.legalItem, pressed && styles.pressed]}
            onPress={handlePrivacy}
          >
            <IconBackground size="small" color={colors.primary} opacity={15}>
              <Shield size={18} color={colors.primary} />
            </IconBackground>
            <View style={styles.legalContent}>
              <Text style={styles.legalTitle}>Datenschutzerklärung</Text>
              <Text style={styles.legalSubtitle}>Erfahren Sie, wie wir Ihre Daten schützen</Text>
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
              <Text style={styles.legalTitle}>AGB</Text>
              <Text style={styles.legalSubtitle}>Allgemeine Geschäftsbedingungen</Text>
            </View>
            <ExternalLink size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      </Animated.View>

      {/* App Version */}
      <Animated.View style={[styles.versionContainer, getAnimStyle(3)]}>
        <Text style={styles.versionText}>BABM Fahrschule App</Text>
        <Text style={styles.versionNumber}>Version 1.0.0</Text>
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
