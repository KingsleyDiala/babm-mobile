/**
 * Notifications Settings Screen
 * Manage notification preferences with grouped toggle sections
 */

import { View, Text, Switch, Animated, Pressable, ActivityIndicator } from "react-native";
import { useState, useRef, useEffect } from "react";
import * as Haptics from "expo-haptics";
import {
  Bell,
  Calendar,
  MessageCircle,
  TrendingUp,
  Gift,
  RefreshCw,
  CalendarSync,
} from "lucide-react-native";
import { formatDistanceToNow } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { useTranslation, getCurrentLocale } from "@/i18n";
import { ScreenContainer, ScreenHeader, IconBackground } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { useCalendarSync } from "@/hooks";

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

interface NotificationItemProps {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  isLast?: boolean;
}

function NotificationItem({
  title,
  description,
  value,
  onValueChange,
  isLast,
}: NotificationItemProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();

  return (
    <>
      <View style={styles.settingItem}>
        <View style={styles.settingContent}>
          <Text style={styles.settingTitle}>{title}</Text>
          <Text style={styles.settingDescription}>{description}</Text>
        </View>
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor="#FFFFFF"
        />
      </View>
      {!isLast && <View style={styles.itemDivider} />}
    </>
  );
}

interface NotificationSectionProps {
  title: string;
  icon: React.ReactNode;
  iconColor: string;
  children: React.ReactNode;
  animValue?: Animated.Value;
  isFirst?: boolean;
}

function NotificationSection({
  title,
  icon,
  iconColor,
  children,
  animValue,
  isFirst,
}: NotificationSectionProps) {
  const styles = useScreenStyles();

  const animStyle = animValue
    ? {
        opacity: animValue,
        transform: [
          {
            translateY: animValue.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
        ],
      }
    : {};

  return (
    <Animated.View style={[styles.section, isFirst && styles.firstSection, animStyle]}>
      <View style={styles.sectionHeader}>
        <IconBackground size="small" color={iconColor} opacity={15}>
          {icon}
        </IconBackground>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.settingsCard}>{children}</View>
    </Animated.View>
  );
}

export default function NotificationsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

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

  // Animation values for staggered entry (6 sections - including calendar sync)
  const sectionAnimations = useRef<Animated.Value[]>(
    Array.from({ length: 6 }, () => new Animated.Value(0))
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

  const handleToggle = (key: keyof NotificationSettings) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <ScreenContainer scrollable edges={[]}>
      <ScreenHeader title={t("student.profile.notificationSettings")} />

      {/* Lesson Reminders Section */}
      <NotificationSection
        title={t("student.profile.lessonReminders")}
        icon={<Calendar size={18} color={colors.primary} />}
        iconColor={colors.primary}
        animValue={sectionAnimations[0]}
        isFirst
      >
        <NotificationItem
          title={t("student.profile.upcomingLessons")}
          description={t("student.profile.upcomingLessonsDesc")}
          value={settings.upcomingLessons}
          onValueChange={() => handleToggle("upcomingLessons")}
        />
        <NotificationItem
          title={t("student.profile.lessonConfirmations")}
          description={t("student.profile.lessonConfirmationsDesc")}
          value={settings.lessonConfirmations}
          onValueChange={() => handleToggle("lessonConfirmations")}
          isLast
        />
      </NotificationSection>

      {/* Schedule Updates Section */}
      <NotificationSection
        title={t("student.profile.scheduleUpdates")}
        icon={<Bell size={18} color={colors.warning} />}
        iconColor={colors.warning}
        animValue={sectionAnimations[1]}
      >
        <NotificationItem
          title={t("student.profile.scheduleChanges")}
          description={t("student.profile.scheduleChangesDesc")}
          value={settings.scheduleChanges}
          onValueChange={() => handleToggle("scheduleChanges")}
        />
        <NotificationItem
          title={t("student.profile.availabilityUpdates")}
          description={t("student.profile.availabilityUpdatesDesc")}
          value={settings.availabilityUpdates}
          onValueChange={() => handleToggle("availabilityUpdates")}
          isLast
        />
      </NotificationSection>

      {/* Messages Section */}
      <NotificationSection
        title={t("student.profile.messages")}
        icon={<MessageCircle size={18} color={colors.success} />}
        iconColor={colors.success}
        animValue={sectionAnimations[2]}
      >
        <NotificationItem
          title={t("student.profile.instructorMessages")}
          description={t("student.profile.instructorMessagesDesc")}
          value={settings.instructorMessages}
          onValueChange={() => handleToggle("instructorMessages")}
        />
        <NotificationItem
          title={t("student.profile.platformUpdates")}
          description={t("student.profile.platformUpdatesDesc")}
          value={settings.platformUpdates}
          onValueChange={() => handleToggle("platformUpdates")}
          isLast
        />
      </NotificationSection>

      {/* Progress Updates Section */}
      <NotificationSection
        title={t("student.profile.progressUpdates")}
        icon={<TrendingUp size={18} color={colors.info} />}
        iconColor={colors.info}
        animValue={sectionAnimations[3]}
      >
        <NotificationItem
          title={t("student.profile.achievedMilestones")}
          description={t("student.profile.achievedMilestonesDesc")}
          value={settings.achievedMilestones}
          onValueChange={() => handleToggle("achievedMilestones")}
        />
        <NotificationItem
          title={t("student.profile.weeklyReports")}
          description={t("student.profile.weeklyReportsDesc")}
          value={settings.weeklyReports}
          onValueChange={() => handleToggle("weeklyReports")}
          isLast
        />
      </NotificationSection>

      {/* Promotions Section */}
      <NotificationSection
        title={t("student.profile.promotions")}
        icon={<Gift size={18} color={colors.error} />}
        iconColor={colors.error}
        animValue={sectionAnimations[4]}
      >
        <NotificationItem
          title={t("student.profile.specialOffers")}
          description={t("student.profile.specialOffersDesc")}
          value={settings.specialOffers}
          onValueChange={() => handleToggle("specialOffers")}
        />
        <NotificationItem
          title={t("student.profile.newsletter")}
          description={t("student.profile.newsletterDesc")}
          value={settings.newsletter}
          onValueChange={() => handleToggle("newsletter")}
          isLast
        />
      </NotificationSection>

      {/* Calendar Sync Section */}
      <NotificationSection
        title={t("calendar.syncTitle")}
        icon={<CalendarSync size={18} color={colors.info} />}
        iconColor={colors.info}
        animValue={sectionAnimations[5]}
      >
        <View style={styles.settingItem}>
          <View style={styles.settingContent}>
            <Text style={styles.settingTitle}>{t("calendar.syncWithCalendar")}</Text>
            <Text style={styles.settingDescription}>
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
            <View style={styles.itemDivider} />
            <Pressable style={styles.settingItem} onPress={syncNow} disabled={isSyncing}>
              <View style={styles.settingContent}>
                <Text style={styles.settingTitle}>{t("calendar.syncNow")}</Text>
                {lastSync && (
                  <Text style={styles.settingDescription}>
                    {t("calendar.lastSync", { date: formatLastSync(lastSync) || "" })}
                  </Text>
                )}
              </View>
              {isSyncing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <RefreshCw size={20} color={colors.textSecondary} />
              )}
            </Pressable>
          </>
        )}
      </NotificationSection>
    </ScreenContainer>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  section: {
    marginBottom: 20,
  },
  firstSection: {
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
  },
  settingsCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden" as const,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  settingItem: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 72,
  },
  settingContent: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  itemDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 16,
  },
}));
