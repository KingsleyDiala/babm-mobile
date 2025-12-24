/**
 * Notifications Settings Screen
 * Manage notification preferences with grouped toggle sections
 */

import { View, Text, ScrollView, Switch, Animated } from "react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { useStaggeredAnimation } from "@/hooks/useStaggeredAnimation";

interface NotificationSettings {
  upcomingLessons: boolean;
  lessonConfirmations: boolean;
  scheduleChanges: boolean;
  availabilityUpdates: boolean;
  instructorMessages: boolean;
  platformUpdates: boolean;
  achievedMilestones: boolean;
  weeklyReports: boolean;
  specialOffers: boolean;
  newsletter: boolean;
}

interface NotificationSettingItemProps {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  animatedValue?: Animated.Value;
}

function NotificationSettingItem({
  title,
  description,
  value,
  onValueChange,
  animatedValue,
}: NotificationSettingItemProps) {
  const { colors } = useStyles();

  const animatedStyle = animatedValue
    ? {
        opacity: animatedValue,
        transform: [
          {
            translateY: animatedValue.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
        ],
      }
    : {};

  return (
    <Animated.View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingVertical: 12,
          minHeight: 76,
          backgroundColor: colors.card,
        },
        animatedStyle,
      ]}
    >
      <View style={{ flex: 1, marginRight: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: "600", color: colors.text, marginBottom: 2 }}>
          {title}
        </Text>
        <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 18 }}>
          {description}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#FFFFFF"
      />
    </Animated.View>
  );
}

interface NotificationSectionProps {
  title: string;
  children: React.ReactNode;
  animatedValue?: Animated.Value;
}

function NotificationSection({ title, children, animatedValue }: NotificationSectionProps) {
  const { colors } = useStyles();

  const animatedStyle = animatedValue
    ? {
        opacity: animatedValue,
        transform: [
          {
            translateY: animatedValue.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
        ],
      }
    : {};

  return (
    <Animated.View style={[{ marginBottom: 20 }, animatedStyle]}>
      <View
        style={{
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderTopLeftRadius: 8,
          borderTopRightRadius: 8,
          backgroundColor: colors.surface,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            textTransform: "uppercase",
            fontWeight: "600",
            color: colors.textSecondary,
          }}
        >
          {title}
        </Text>
      </View>
      <View style={{ gap: 1 }}>{children}</View>
    </Animated.View>
  );
}

export default function NotificationsScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Initialize notification settings with default values
  const [settings, setSettings] = useState<NotificationSettings>({
    upcomingLessons: true,
    lessonConfirmations: true,
    scheduleChanges: true,
    availabilityUpdates: false,
    instructorMessages: true,
    platformUpdates: true,
    achievedMilestones: true,
    weeklyReports: false,
    specialOffers: false,
    newsletter: false,
  });

  // Staggered entrance animations for sections
  const { animations } = useStaggeredAnimation({ count: 5 });

  const handleToggle = (key: keyof NotificationSettings) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Lesson Reminders Section */}
        <NotificationSection
          title={t("student.profile.lessonReminders")}
          animatedValue={animations[0]}
        >
          <NotificationSettingItem
            title={t("student.profile.upcomingLessons")}
            description={t("student.profile.upcomingLessonsDesc")}
            value={settings.upcomingLessons}
            onValueChange={() => handleToggle("upcomingLessons")}
          />
          <NotificationSettingItem
            title={t("student.profile.lessonConfirmations")}
            description={t("student.profile.lessonConfirmationsDesc")}
            value={settings.lessonConfirmations}
            onValueChange={() => handleToggle("lessonConfirmations")}
          />
        </NotificationSection>

        {/* Schedule Updates Section */}
        <NotificationSection
          title={t("student.profile.scheduleUpdates")}
          animatedValue={animations[1]}
        >
          <NotificationSettingItem
            title={t("student.profile.scheduleChanges")}
            description={t("student.profile.scheduleChangesDesc")}
            value={settings.scheduleChanges}
            onValueChange={() => handleToggle("scheduleChanges")}
          />
          <NotificationSettingItem
            title={t("student.profile.availabilityUpdates")}
            description={t("student.profile.availabilityUpdatesDesc")}
            value={settings.availabilityUpdates}
            onValueChange={() => handleToggle("availabilityUpdates")}
          />
        </NotificationSection>

        {/* Messages Section */}
        <NotificationSection title={t("student.profile.messages")} animatedValue={animations[2]}>
          <NotificationSettingItem
            title={t("student.profile.instructorMessages")}
            description={t("student.profile.instructorMessagesDesc")}
            value={settings.instructorMessages}
            onValueChange={() => handleToggle("instructorMessages")}
          />
          <NotificationSettingItem
            title={t("student.profile.platformUpdates")}
            description={t("student.profile.platformUpdatesDesc")}
            value={settings.platformUpdates}
            onValueChange={() => handleToggle("platformUpdates")}
          />
        </NotificationSection>

        {/* Progress Updates Section */}
        <NotificationSection
          title={t("student.profile.progressUpdates")}
          animatedValue={animations[3]}
        >
          <NotificationSettingItem
            title={t("student.profile.achievedMilestones")}
            description={t("student.profile.achievedMilestonesDesc")}
            value={settings.achievedMilestones}
            onValueChange={() => handleToggle("achievedMilestones")}
          />
          <NotificationSettingItem
            title={t("student.profile.weeklyReports")}
            description={t("student.profile.weeklyReportsDesc")}
            value={settings.weeklyReports}
            onValueChange={() => handleToggle("weeklyReports")}
          />
        </NotificationSection>

        {/* Promotions Section */}
        <NotificationSection title={t("student.profile.promotions")} animatedValue={animations[4]}>
          <NotificationSettingItem
            title={t("student.profile.specialOffers")}
            description={t("student.profile.specialOffersDesc")}
            value={settings.specialOffers}
            onValueChange={() => handleToggle("specialOffers")}
          />
          <NotificationSettingItem
            title={t("student.profile.newsletter")}
            description={t("student.profile.newsletterDesc")}
            value={settings.newsletter}
            onValueChange={() => handleToggle("newsletter")}
          />
        </NotificationSection>
      </ScrollView>
    </SafeAreaView>
  );
}
