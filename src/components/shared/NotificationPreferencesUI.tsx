/**
 * Shared Notification Preferences UI Components
 * Used by both student and instructor notification settings screens
 */

import { View, Text, Switch, Animated, Pressable } from "react-native";
import { memo, useCallback } from "react";
import * as Haptics from "expo-haptics";
import { Check } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { IconBackground, Skeleton } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import type { NotificationChannel, ChannelPreferences } from "@/api/notification-preferences.api";

// ============================================================
// Skeleton Components
// ============================================================

export function SkeletonSection({
  itemCount = 1,
  isFirst = false,
}: {
  itemCount?: number;
  isFirst?: boolean;
}) {
  const styles = useNotificationPreferencesStyles();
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

export function NotificationsSkeletonContent() {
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
// Master Toggle Item
// ============================================================

export interface MasterToggleItemProps {
  title: string;
  description: string;
  value: boolean;
  onValueChange: () => void;
  icon: React.ReactNode;
  iconColor: string;
  isLast?: boolean;
  badge?: string;
}

export const MasterToggleItem = memo(function MasterToggleItem({
  title,
  description,
  value,
  onValueChange,
  icon,
  iconColor,
  isLast,
  badge,
}: MasterToggleItemProps) {
  const styles = useNotificationPreferencesStyles();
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
          thumbColor={colors.card}
        />
      </View>
      {!isLast && <View style={styles.itemDivider} />}
    </>
  );
});

// ============================================================
// Channel Checkbox
// ============================================================

export interface ChannelCheckboxProps {
  label: string;
  checked: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export const ChannelCheckbox = memo(function ChannelCheckbox({
  label,
  checked,
  onPress,
  disabled,
}: ChannelCheckboxProps) {
  const styles = useNotificationPreferencesStyles();
  const { colors } = useStyles();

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
        {checked && <Check size={16} color={colors.card} strokeWidth={3} />}
      </View>
      <Text style={[styles.channelLabel, disabled && styles.textDisabled]}>{label}</Text>
    </Pressable>
  );
});

// ============================================================
// Notification Type Row
// ============================================================

export interface NotificationTypeRowProps {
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

export const NotificationTypeRow = memo(function NotificationTypeRow({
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
  const styles = useNotificationPreferencesStyles();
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
            label={t("notifications.channelPush")}
            checked={pushValue}
            onPress={() => handleToggle("push")}
            disabled={pushDisabled}
          />
          <ChannelCheckbox
            label={t("notifications.channelEmail")}
            checked={emailValue}
            onPress={() => handleToggle("email")}
            disabled={emailDisabled}
          />
          <ChannelCheckbox
            label={t("notifications.channelSms")}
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

// ============================================================
// Notification Section
// ============================================================

export interface NotificationSectionProps {
  title: string;
  icon: React.ReactNode;
  iconColor: string;
  children: React.ReactNode;
  animValue?: Animated.Value;
  isFirst?: boolean;
}

export const NotificationSection = memo(function NotificationSection({
  title,
  icon,
  iconColor,
  children,
  animValue,
  isFirst,
}: NotificationSectionProps) {
  const styles = useNotificationPreferencesStyles();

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
// Styles
// ============================================================

export const useNotificationPreferencesStyles = createThemedStyles((colors) => ({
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
