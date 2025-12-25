/**
 * Help & Support Screen
 * FAQ, contact options, and guides for instructors
 */

import { View, Text, ScrollView, Pressable, Linking, Alert } from "react-native";
import { useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Calendar,
  Users,
  FileText,
  Mail,
  Phone,
  AlertCircle,
  BookOpen,
  PlayCircle,
  ChevronRight,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { ScreenHeader, IconBackground } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";

// Support contact info
const SUPPORT_EMAIL = "support@bafahrschule.de";
const SUPPORT_PHONE = "+49 30 1234 5678";

export default function HelpSupportScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Handle email support
  const handleEmailSupport = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    Alert.alert(
      t("helpSupport.openEmail"),
      t("helpSupport.openEmailConfirm", { email: SUPPORT_EMAIL }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.open"),
          onPress: async () => {
            const url = `mailto:${SUPPORT_EMAIL}`;
            const canOpen = await Linking.canOpenURL(url);
            if (canOpen) {
              await Linking.openURL(url);
            } else {
              Alert.alert(t("common.error"), t("helpSupport.emailAppNotFound"));
            }
          },
        },
      ]
    );
  }, [t]);

  // Handle phone support
  const handlePhoneSupport = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    Alert.alert(
      t("helpSupport.callSupport"),
      t("helpSupport.callSupportConfirm", { phone: SUPPORT_PHONE }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("helpSupport.call"),
          onPress: async () => {
            const url = `tel:${SUPPORT_PHONE.replace(/\s/g, "")}`;
            const canOpen = await Linking.canOpenURL(url);
            if (canOpen) {
              await Linking.openURL(url);
            } else {
              Alert.alert(t("common.error"), t("helpSupport.phoneAppNotFound"));
            }
          },
        },
      ]
    );
  }, [t]);

  // FAQ items
  const faqItems = [
    {
      icon: Calendar,
      label: t("helpSupport.faq.planLessons"),
      subtitle: t("helpSupport.faq.planLessonsDesc"),
      iconColor: colors.primary,
      onPress: () => {}, // TODO: Navigate to FAQ detail
    },
    {
      icon: Users,
      label: t("helpSupport.faq.manageStudents"),
      subtitle: t("helpSupport.faq.manageStudentsDesc"),
      iconColor: colors.error,
      onPress: () => {},
    },
    {
      icon: FileText,
      label: t("helpSupport.faq.lessonTypes"),
      subtitle: t("helpSupport.faq.lessonTypesDesc"),
      iconColor: colors.info,
      onPress: () => {},
    },
  ];

  // Contact items
  const contactItems = [
    {
      icon: Mail,
      label: t("helpSupport.contact.emailSupport"),
      subtitle: SUPPORT_EMAIL,
      iconColor: colors.primary,
      onPress: handleEmailSupport,
    },
    {
      icon: Phone,
      label: t("helpSupport.contact.phoneSupport"),
      subtitle: SUPPORT_PHONE,
      iconColor: colors.success,
      onPress: handlePhoneSupport,
    },
  ];

  // Feedback items
  const feedbackItems = [
    {
      icon: AlertCircle,
      label: t("helpSupport.feedback.reportProblem"),
      subtitle: t("helpSupport.feedback.reportProblemDesc"),
      iconColor: colors.error,
      onPress: () => {}, // TODO: Navigate to report problem
    },
  ];

  // Guide items
  const guideItems = [
    {
      icon: BookOpen,
      label: t("helpSupport.guides.quickStart"),
      subtitle: t("helpSupport.guides.quickStartDesc"),
      iconColor: colors.info,
      onPress: () => {}, // TODO: Navigate to quick start guide
    },
    {
      icon: PlayCircle,
      label: t("helpSupport.guides.videoTutorials"),
      subtitle: t("helpSupport.guides.videoTutorialsDesc"),
      iconColor: colors.error,
      onPress: () => {}, // TODO: Navigate to video tutorials
    },
  ];

  const renderMenuItem = (
    item: {
      icon: React.ElementType;
      label: string;
      subtitle: string;
      iconColor: string;
      onPress: () => void;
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
          <Text style={styles.menuSubtitle} numberOfLines={2}>
            {item.subtitle}
          </Text>
        </View>
        <ChevronRight size={20} color={colors.textSecondary} />
      </Pressable>
      {!isLast && <View style={styles.divider} />}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader title={t("helpSupport.title")} includeSafeArea={false} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* FAQ Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("helpSupport.faqTitle")}</Text>
          <View style={styles.card}>
            {faqItems.map((item, index) => renderMenuItem(item, index === faqItems.length - 1))}
          </View>
        </View>

        {/* Contact Support Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("helpSupport.contactTitle")}</Text>
          <View style={styles.card}>
            {contactItems.map((item, index) =>
              renderMenuItem(item, index === contactItems.length - 1)
            )}
          </View>
        </View>

        {/* Feedback & Problems Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("helpSupport.feedbackTitle")}</Text>
          <View style={styles.card}>
            {feedbackItems.map((item, index) =>
              renderMenuItem(item, index === feedbackItems.length - 1)
            )}
          </View>
        </View>

        {/* Guides Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("helpSupport.guidesTitle")}</Text>
          <View style={styles.card}>
            {guideItems.map((item, index) => renderMenuItem(item, index === guideItems.length - 1))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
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
    marginRight: 8,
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
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
}));
