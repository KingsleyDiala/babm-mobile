/**
 * Notifications Settings Screen
 * Manage notification preferences with multi-channel support (push, email, SMS)
 *
 * Backend-supported channels:
 * - Push notifications (via Expo)
 * - Email notifications (via SendGrid)
 * - SMS notifications (UI only - Twilio not yet integrated)
 *
 * Notification types per channel:
 * - upcomingLessons (24h lesson reminders)
 * - lessonConfirmations (booking approved/rejected)
 * - scheduleChanges (cancellations/reschedules)
 * - platformUpdates (system announcements)
 */

import { View, Text, Switch, Animated, Pressable, ActivityIndicator } from "react-native";
import { useRef, useEffect, memo, useCallback } from "react";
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
  Check,
} from "lucide-react-native";
import { formatDistanceToNow } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { useTranslation, getCurrentLocale } from "@/i18n";
import { router } from "expo-router";
import { BlurredHeaderScreen, IconBackground, Skeleton } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { useCalendarSync, useNotificationPreferences } from "@/hooks";
import { getErrorMessage } from "@/api";
import type { NotificationChannel, ChannelPreferences } from "@/api/notification-preferences.api";
import { useFeedback } from "@/hooks/useFeedback";

// ============================================================
// Skeleton Components
// ============================================================

function SkeletonSection({
  itemCount = 1,
  isFirst = false,
}: {
  itemCount?: number;
  isFirst?: boolean;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();

  return (
    <View style={[styles.section, isFirst && styles.firstSection]}>
      <View style={styles.sectionHeader}>
        <Skeleton width={32} height={32} borderRadius={8} />
        <Skeleton width={120} height={18} borderRadius={4} />
      </View>
      <View style={styles.settingsCard}>
        {Array.from({ length: itemCount }).map((_, index) => (
          <View key={index}>
            <View style={styles.settingItem}>
              <View style={styles.settingContent}>
                <Skeleton width={140} height={16} borderRadius={4} style={{ marginBottom: 6 }} />
                <Skeleton width={200} height={13} borderRadius={4} />
              </View>
              <Skeleton width={51} height={31} borderRadius={16} />
            </View>
            {index < itemCount - 1 && (
              <View style={[styles.itemDivider, { backgroundColor: colors.border }]} />
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

function NotificationsSkeletonContent() {
  return (
    <>
      <SkeletonSection itemCount={3} isFirst />
      <SkeletonSection itemCount={3} />
      <SkeletonSection itemCount={1} />
      <SkeletonSection itemCount={1} />
    </>
  );
}

// ============================================================
// Components
// ============================================================

interface MasterToggleItemProps {
  title: string;
  description: string;
  value: boolean;
  onValueChange: () => void;
  icon: React.ReactNode;
  iconColor: string;
  isLast?: boolean;
  badge?: string;
}

const MasterToggleItem = memo(function MasterToggleItem({
  title,
  description,
  value,
  onValueChange,
  icon,
  iconColor,
  isLast,
  badge,
}: MasterToggleItemProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();

  return (
    <>
      <View style={styles.settingItem}>
        <View style={styles.toggleItemLeft}>
          <IconBackground size="small" color={iconColor} opacity={15}>
            {icon}
          </IconBackground>
          <View style={styles.toggleItemContent}>
            <View style={styles.titleRow}>
              <Text style={styles.settingTitle}>{title}</Text>
              {badge && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badge}</Text>
                </View>
              )}
            </View>
            <Text style={styles.settingDescription}>{description}</Text>
          </View>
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
});

interface ChannelCheckboxProps {
  label: string;
  checked: boolean;
  onPress: () => void;
  disabled?: boolean;
}

const ChannelCheckbox = memo(function ChannelCheckbox({
  label,
  checked,
  onPress,
  disabled,
}: ChannelCheckboxProps) {
  const styles = useScreenStyles();

  return (
    <Pressable
      style={[styles.channelCheckbox, disabled && styles.channelCheckboxDisabled]}
      onPress={onPress}
      disabled={disabled}
    >
      <View
        style={[
          styles.checkbox,
          checked && styles.checkboxChecked,
          disabled && styles.checkboxDisabled,
        ]}
      >
        {checked && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
      </View>
      <Text style={[styles.channelLabel, disabled && styles.textDisabled]}>{label}</Text>
    </Pressable>
  );
});

interface NotificationTypeRowProps {
  title: string;
  description: string;
  notificationType: keyof ChannelPreferences;
  pushValue: boolean;
  emailValue: boolean;
  smsValue: boolean;
  onToggle: (channel: NotificationChannel, value: boolean) => void;
  pushDisabled?: boolean;
  emailDisabled?: boolean;
  smsDisabled?: boolean;
  isLast?: boolean;
}

const NotificationTypeRow = memo(function NotificationTypeRow({
  title,
  description,
  notificationType: _notificationType,
  pushValue,
  emailValue,
  smsValue,
  onToggle,
  pushDisabled,
  emailDisabled,
  smsDisabled,
  isLast,
}: NotificationTypeRowProps) {
  const styles = useScreenStyles();
  const { t } = useTranslation();

  const handleToggle = useCallback(
    (channel: NotificationChannel) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const currentValue =
        channel === "push" ? pushValue : channel === "email" ? emailValue : smsValue;
      onToggle(channel, !currentValue);
    },
    [pushValue, emailValue, smsValue, onToggle]
  );

  return (
    <>
      <View style={styles.notificationTypeRow}>
        <View style={styles.notificationTypeContent}>
          <Text style={styles.settingTitle}>{title}</Text>
          <Text style={styles.settingDescription}>{description}</Text>
        </View>
        <View style={styles.channelCheckboxes}>
          <ChannelCheckbox
            label={t("student.profile.channelPush")}
            checked={pushValue}
            onPress={() => handleToggle("push")}
            disabled={pushDisabled}
          />
          <ChannelCheckbox
            label={t("student.profile.channelEmail")}
            checked={emailValue}
            onPress={() => handleToggle("email")}
            disabled={emailDisabled}
          />
          <ChannelCheckbox
            label={t("student.profile.channelSms")}
            checked={smsValue}
            onPress={() => handleToggle("sms")}
            disabled={smsDisabled}
          />
        </View>
      </View>
      {!isLast && <View style={styles.itemDivider} />}
    </>
  );
});

interface NotificationSectionProps {
  title: string;
  icon: React.ReactNode;
  iconColor: string;
  children: React.ReactNode;
  animValue?: Animated.Value;
  isFirst?: boolean;
}

const NotificationSection = memo(function NotificationSection({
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
});

// ============================================================
// Main Screen
// ============================================================

export default function NotificationsScreen() {
  const styles = useScreenStyles();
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

  // Animation values for staggered entry (5 sections)
  const sectionAnimations = useRef<Animated.Value[]>(
    Array.from({ length: 5 }, () => new Animated.Value(0))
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
      <BlurredHeaderScreen
        title={t("student.profile.notificationSettings")}
        onBack={() => router.back()}
      >
        <NotificationsSkeletonContent />
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen
      title={t("student.profile.notificationSettings")}
      onBack={() => router.back()}
    >
      {/* Master Channel Toggles Section */}
      <NotificationSection
        title={t("student.profile.notificationChannels")}
        icon={<Bell size={18} color={colors.primary} />}
        iconColor={colors.primary}
        animValue={sectionAnimations[0]}
        isFirst
      >
        <MasterToggleItem
          title={t("student.profile.pushNotifications")}
          description={t("student.profile.enablePushNotificationsDesc")}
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
          title={t("student.profile.emailNotifications")}
          description={t("student.profile.enableEmailNotificationsDesc")}
          value={preferences.emailEnabled}
          onValueChange={() => handleMasterToggle("email")}
          icon={
            <Mail size={16} color={preferences.emailEnabled ? colors.info : colors.textSecondary} />
          }
          iconColor={preferences.emailEnabled ? colors.info : colors.textSecondary}
        />
        <MasterToggleItem
          title={t("student.profile.smsNotifications")}
          description={t("student.profile.enableSmsNotificationsDesc")}
          value={preferences.smsEnabled}
          onValueChange={() => handleMasterToggle("sms")}
          icon={
            <MessageSquare
              size={16}
              color={preferences.smsEnabled ? colors.success : colors.textSecondary}
            />
          }
          iconColor={preferences.smsEnabled ? colors.success : colors.textSecondary}
          badge={t("student.profile.smsComingSoon")}
          isLast
        />
      </NotificationSection>

      {/* Lesson Reminders Section */}
      <NotificationSection
        title={t("student.profile.lessonReminders")}
        icon={<Calendar size={18} color={colors.primary} />}
        iconColor={colors.primary}
        animValue={sectionAnimations[1]}
      >
        <NotificationTypeRow
          title={t("student.profile.upcomingLessons")}
          description={t("student.profile.upcomingLessonsDesc")}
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
          title={t("student.profile.lessonConfirmations")}
          description={t("student.profile.lessonConfirmationsDesc")}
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
          title={t("student.profile.scheduleChanges")}
          description={t("student.profile.scheduleChangesDesc")}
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
        title={t("student.profile.platformSection")}
        icon={<Megaphone size={18} color={colors.info} />}
        iconColor={colors.info}
        animValue={sectionAnimations[2]}
      >
        <NotificationTypeRow
          title={t("student.profile.platformUpdates")}
          description={t("student.profile.platformUpdatesDesc")}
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
    </BlurredHeaderScreen>
  );
}

// ============================================================
// Styles
// ============================================================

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
  textDisabled: {
    color: colors.textTertiary,
  },
  itemDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 16,
  },
  // Master toggle item styles
  toggleItemLeft: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    flex: 1,
    gap: 12,
  },
  toggleItemContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    marginBottom: 4,
  },
  badge: {
    backgroundColor: colors.warning + "20",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "600" as const,
    color: colors.warning,
  },
  // Notification type row styles
  notificationTypeRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 72,
  },
  notificationTypeContent: {
    marginBottom: 12,
  },
  channelCheckboxes: {
    flexDirection: "row" as const,
    gap: 16,
  },
  channelCheckbox: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    paddingVertical: 4,
  },
  channelCheckboxDisabled: {
    opacity: 0.5,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: colors.background,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxDisabled: {
    backgroundColor: colors.border,
    borderColor: colors.border,
  },
  channelLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: "500" as const,
  },
}));
