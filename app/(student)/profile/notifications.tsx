/**
 * Student Notifications Settings Screen
 * Manage notification preferences with multi-channel support (push, email, SMS)
 * Also includes calendar sync settings
 */

import { View, Text, Switch, Animated, Pressable, ActivityIndicator } from "react-native";
import { useRef, useEffect, useCallback } from "react";
import * as Haptics from "expo-haptics";
import {
  Bell,
  Mail,
  MessageSquare,
  Calendar,
  BellOff,
  RefreshCw,
  CalendarSync,
  Megaphone,
} from "lucide-react-native";
import { formatDistanceToNow } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { useTranslation, getCurrentLocale } from "@/i18n";
import { router } from "expo-router";
import { BlurredHeaderScreen } from "@/components/ui";
import { useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { useCalendarSync, useNotificationPreferences } from "@/hooks";
import { getErrorMessage } from "@/api";
import type { NotificationChannel, ChannelPreferences } from "@/api/notification-preferences.api";
import { useFeedback } from "@/hooks/useFeedback";
import {
  NotificationsSkeletonContent,
  MasterToggleItem,
  NotificationTypeRow,
  NotificationSection,
  useNotificationPreferencesStyles,
} from "@/components/shared";

export default function NotificationsScreen() {
  const styles = useNotificationPreferencesStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  // Notification preferences hook (backend-persisted with local storage)
  const { preferences, isLoading, hasData, updateChannelPreference, toggleMasterChannel } =
    useNotificationPreferences();

  // Calendar sync hook (separate system)
  const {
    isEnabled: calendarSyncEnabled,
    isSyncing,
    lastSync,
    enableSync,
    disableSync,
    syncNow,
    CalendarSyncModals,
  } = useCalendarSync();

  // Format last sync time
  const formatLastSync = useCallback(
    (isoString: string | null): string | undefined => {
      if (!isoString) return undefined;
      try {
        return formatDistanceToNow(new Date(isoString), { addSuffix: true, locale: dateLocale });
      } catch {
        return undefined;
      }
    },
    [dateLocale]
  );

  // Animation values for staggered entry (4 sections: channels, reminders, platform, calendar)
  const sectionAnimations = useRef<Animated.Value[]>(
    Array.from({ length: 4 }, () => new Animated.Value(0))
  ).current;

  // Track if animation has run
  const animationRan = useRef(false);

  // Feedback hook for error modals
  const { showError, FeedbackModalComponent } = useFeedback();

  // Store t, preferences and showError in refs for stable callbacks
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;
  const tRef = useRef(t);
  tRef.current = t;
  const showErrorRef = useRef(showError);
  showErrorRef.current = showError;

  // Run staggered animations only once when we have data
  useEffect(() => {
    if (hasData && !animationRan.current) {
      animationRan.current = true;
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
    }
  }, [hasData, sectionAnimations]);

  // Handle master channel toggle with haptic feedback
  const handleMasterToggle = useCallback(
    async (channel: NotificationChannel) => {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        await toggleMasterChannel(channel);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const errorMessage = getErrorMessage(error);
        showErrorRef.current({
          title: tRef.current("common.error"),
          message: errorMessage,
        });
      }
    },
    [toggleMasterChannel]
  );

  // Handle channel preference toggle with haptic feedback
  const handleChannelToggle = useCallback(
    async (
      notificationType: keyof ChannelPreferences,
      channel: NotificationChannel,
      value: boolean
    ) => {
      try {
        await updateChannelPreference(channel, notificationType, value);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const errorMessage = getErrorMessage(error);
        showErrorRef.current({
          title: tRef.current("common.error"),
          message: errorMessage,
        });
      }
    },
    [updateChannelPreference]
  );

  // Check if channels are disabled
  const pushDisabled = !preferences.pushEnabled;
  const emailDisabled = !preferences.emailEnabled;
  const smsDisabled = !preferences.smsEnabled;

  // Show skeleton loading state when no data is available
  if (isLoading || !hasData) {
    return (
      <BlurredHeaderScreen title={t("notifications.title")} onBack={() => router.back()}>
        <NotificationsSkeletonContent />
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen title={t("notifications.title")} onBack={() => router.back()}>
      {/* Master Channel Toggles Section */}
      <NotificationSection
        title={t("notifications.notificationChannels")}
        icon={<Bell size={18} color={colors.primary} />}
        iconColor={colors.primary}
        animValue={sectionAnimations[0]}
        isFirst
      >
        <MasterToggleItem
          title={t("notifications.pushNotifications")}
          description={t("notifications.enablePushNotificationsDesc")}
          value={preferences.pushEnabled}
          onValueChange={() => handleMasterToggle("push")}
          icon={
            preferences.pushEnabled ? (
              <Bell size={16} color={colors.primary} />
            ) : (
              <BellOff size={16} color={colors.textSecondary} />
            )
          }
          iconColor={preferences.pushEnabled ? colors.primary : colors.textSecondary}
        />
        <MasterToggleItem
          title={t("notifications.emailNotifications")}
          description={t("notifications.enableEmailNotificationsDesc")}
          value={preferences.emailEnabled}
          onValueChange={() => handleMasterToggle("email")}
          icon={
            <Mail size={16} color={preferences.emailEnabled ? colors.info : colors.textSecondary} />
          }
          iconColor={preferences.emailEnabled ? colors.info : colors.textSecondary}
        />
        <MasterToggleItem
          title={t("notifications.smsNotifications")}
          description={t("notifications.enableSmsNotificationsDesc")}
          value={preferences.smsEnabled}
          onValueChange={() => handleMasterToggle("sms")}
          icon={
            <MessageSquare
              size={16}
              color={preferences.smsEnabled ? colors.success : colors.textSecondary}
            />
          }
          iconColor={preferences.smsEnabled ? colors.success : colors.textSecondary}
          badge={t("notifications.smsComingSoon")}
          isLast
        />
      </NotificationSection>

      {/* Lesson Reminders Section */}
      <NotificationSection
        title={t("notifications.lessonReminders")}
        icon={<Calendar size={18} color={colors.primary} />}
        iconColor={colors.primary}
        animValue={sectionAnimations[1]}
      >
        <NotificationTypeRow
          title={t("notifications.upcomingLessons")}
          description={t("notifications.upcomingLessonsDesc")}
          notificationType="upcomingLessons"
          pushValue={preferences.push.upcomingLessons}
          emailValue={preferences.email.upcomingLessons}
          smsValue={preferences.sms.upcomingLessons}
          onToggle={(channel, value) => handleChannelToggle("upcomingLessons", channel, value)}
          pushDisabled={pushDisabled}
          emailDisabled={emailDisabled}
          smsDisabled={smsDisabled}
        />
        <NotificationTypeRow
          title={t("notifications.lessonConfirmations")}
          description={t("notifications.lessonConfirmationsDesc")}
          notificationType="lessonConfirmations"
          pushValue={preferences.push.lessonConfirmations}
          emailValue={preferences.email.lessonConfirmations}
          smsValue={preferences.sms.lessonConfirmations}
          onToggle={(channel, value) => handleChannelToggle("lessonConfirmations", channel, value)}
          pushDisabled={pushDisabled}
          emailDisabled={emailDisabled}
          smsDisabled={smsDisabled}
        />
        <NotificationTypeRow
          title={t("notifications.scheduleChanges")}
          description={t("notifications.scheduleChangesDesc")}
          notificationType="scheduleChanges"
          pushValue={preferences.push.scheduleChanges}
          emailValue={preferences.email.scheduleChanges}
          smsValue={preferences.sms.scheduleChanges}
          onToggle={(channel, value) => handleChannelToggle("scheduleChanges", channel, value)}
          pushDisabled={pushDisabled}
          emailDisabled={emailDisabled}
          smsDisabled={smsDisabled}
          isLast
        />
      </NotificationSection>

      {/* Platform Updates Section */}
      <NotificationSection
        title={t("notifications.platformSection")}
        icon={<Megaphone size={18} color={colors.info} />}
        iconColor={colors.info}
        animValue={sectionAnimations[2]}
      >
        <NotificationTypeRow
          title={t("notifications.platformUpdates")}
          description={t("notifications.platformUpdatesDesc")}
          notificationType="platformUpdates"
          pushValue={preferences.push.platformUpdates}
          emailValue={preferences.email.platformUpdates}
          smsValue={preferences.sms.platformUpdates}
          onToggle={(channel, value) => handleChannelToggle("platformUpdates", channel, value)}
          pushDisabled={pushDisabled}
          emailDisabled={emailDisabled}
          smsDisabled={smsDisabled}
          isLast
        />
      </NotificationSection>

      {/* Calendar Sync Section (separate from notifications) */}
      <NotificationSection
        title={t("calendar.syncTitle")}
        icon={<CalendarSync size={18} color={colors.info} />}
        iconColor={colors.info}
        animValue={sectionAnimations[3]}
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
      <FeedbackModalComponent />
      <CalendarSyncModals />
    </BlurredHeaderScreen>
  );
}
