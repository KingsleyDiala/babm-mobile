/**
 * NotificationCard Component
 * Displays a notification item with swipe actions for archive/delete
 */

import { useCallback, useRef } from "react";
import { View, Text, Pressable, Animated as RNAnimated } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  Calendar,
  Users,
  CreditCard,
  FileText,
  ClipboardCheck,
  Settings,
  AlertTriangle,
  CheckCircle,
  Info,
  Bell,
  Archive,
  Trash2,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react-native";

import { createThemedStyles, useStyles, type ThemeColors } from "@/styles";
import { useTranslation } from "@/i18n";
import type { Notification, NotificationType, NotificationPriority } from "@/types/notification";

// ============================================================================
// Types
// ============================================================================

/** Props for the NotificationCard component */
export interface NotificationCardProps {
  /** The notification to display */
  notification: Notification;
  /** Callback when notification should be marked as read */
  onMarkAsRead: (id: string) => void;
  /** Callback when notification should be archived */
  onArchive: (id: string) => void;
  /** Callback when notification should be deleted */
  onDelete: (id: string) => void;
  /** Function to format relative time display */
  formatRelativeTime: (notification: Notification) => string;
}

/** Icon configuration for notification types */
interface NotificationIconConfig {
  Icon: LucideIcon;
  color: string;
}

// ============================================================================
// Constants
// ============================================================================

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get icon component and color based on notification type and priority
 */
function getNotificationIcon(
  type: NotificationType,
  priority: NotificationPriority,
  colors: ThemeColors
): NotificationIconConfig {
  const isUrgent = priority === "URGENT" || priority === "HIGH";

  const typeConfig: Record<NotificationType, NotificationIconConfig> = {
    APPOINTMENT: { Icon: Calendar, color: isUrgent ? colors.error : colors.primary },
    STUDENT: { Icon: Users, color: isUrgent ? colors.error : colors.primaryNavy },
    INSTRUCTOR: { Icon: Users, color: isUrgent ? colors.error : colors.primaryNavy },
    PAYMENT: { Icon: CreditCard, color: isUrgent ? colors.error : colors.success },
    DOCUMENT: { Icon: FileText, color: isUrgent ? colors.error : colors.info },
    EXAM: { Icon: ClipboardCheck, color: isUrgent ? colors.error : colors.warning },
    COURSE: { Icon: ClipboardCheck, color: isUrgent ? colors.error : colors.warning },
    SYSTEM: { Icon: Settings, color: colors.textSecondary },
    WARNING: { Icon: AlertTriangle, color: colors.warning },
    ERROR: { Icon: AlertTriangle, color: colors.error },
    SUCCESS: { Icon: CheckCircle, color: colors.success },
    INFO: { Icon: Info, color: colors.info },
    SECURITY_ALERT: { Icon: ShieldAlert, color: colors.error },
  };

  return typeConfig[type] ?? { Icon: Bell, color: colors.textSecondary };
}

/**
 * Get priority-based border color for high priority notifications
 */
function getPriorityBorderColor(
  priority: NotificationPriority,
  colors: ThemeColors
): string | undefined {
  const priorityColors: Partial<Record<NotificationPriority, string>> = {
    URGENT: colors.error,
    HIGH: colors.warning,
  };
  return priorityColors[priority];
}

/**
 * Resolve notification text that may be a translation key
 * Backend stores keys like "security.new_location_login_title" for translatable notifications
 */
function resolveNotificationText(
  text: string,
  metadata: Record<string, unknown> | undefined,
  t: (key: string, options?: Record<string, string | number>) => string
): string {
  if (/^[a-z]+\.[a-z_]+$/i.test(text)) {
    const params: Record<string, string | number> = {};
    if (metadata) {
      for (const [key, value] of Object.entries(metadata)) {
        if (typeof value === "string" || typeof value === "number") {
          params[key] = value;
        }
      }
    }
    const translated = t(text, params);
    if (translated !== text) return translated;
  }
  return text;
}

/**
 * Navigate to the entity associated with a notification
 * @returns true if navigation was successful, false otherwise
 */
function navigateToEntity(notification: Notification): boolean {
  const { entity_type, entity_id } = notification;

  if (!entity_type || !entity_id) {
    return false;
  }

  const entityRoutes: Record<string, string> = {
    appointment: `/(instructor)/lessons/${entity_id}`,
    training_appointment: `/(instructor)/lessons/${entity_id}`,
    lesson: `/(instructor)/lessons/${entity_id}`,
    student: `/(instructor)/(tabs)/students/${entity_id}`,
    booking_request: "/(instructor)/requests-offers?tab=requests",
    student_request: "/(instructor)/requests-offers?tab=student-requests",
  };

  const route = entityRoutes[entity_type.toLowerCase()];
  if (route) {
    router.push(route as never);
    return true;
  }

  return false;
}

export function NotificationCard({
  notification,
  onMarkAsRead,
  onArchive,
  onDelete,
  formatRelativeTime,
}: NotificationCardProps) {
  const styles = useCardStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const swipeableRef = useRef<Swipeable>(null);

  const { Icon, color: iconColor } = getNotificationIcon(
    notification.type,
    notification.priority,
    colors
  );
  const priorityBorderColor = getPriorityBorderColor(notification.priority, colors);

  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Mark as read if unread
    if (!notification.is_read) {
      onMarkAsRead(notification.id);
    }

    // Try to navigate to entity
    navigateToEntity(notification);
  }, [notification, onMarkAsRead]);

  const handleArchive = useCallback(() => {
    swipeableRef.current?.close();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onArchive(notification.id);
  }, [notification.id, onArchive]);

  const handleDelete = useCallback(() => {
    swipeableRef.current?.close();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onDelete(notification.id);
  }, [notification.id, onDelete]);

  const renderRightActions = useCallback(
    (
      progress: RNAnimated.AnimatedInterpolation<number>,
      dragX: RNAnimated.AnimatedInterpolation<number>
    ) => {
      const translateArchive = dragX.interpolate({
        inputRange: [-160, -80, 0],
        outputRange: [0, 40, 80],
        extrapolate: "clamp",
      });

      const translateDelete = dragX.interpolate({
        inputRange: [-160, -80, 0],
        outputRange: [0, 0, 80],
        extrapolate: "clamp",
      });

      const opacity = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
      });

      return (
        <View style={styles.swipeActionsContainer}>
          <RNAnimated.View
            style={[styles.swipeAction, { opacity, transform: [{ translateX: translateArchive }] }]}
          >
            <Pressable
              style={[styles.swipeActionButton, styles.archiveButton]}
              onPress={handleArchive}
            >
              <Archive size={20} color="#FFFFFF" />
            </Pressable>
          </RNAnimated.View>
          <RNAnimated.View
            style={[styles.swipeAction, { opacity, transform: [{ translateX: translateDelete }] }]}
          >
            <Pressable
              style={[styles.swipeActionButton, styles.deleteButton]}
              onPress={handleDelete}
            >
              <Trash2 size={20} color="#FFFFFF" />
            </Pressable>
          </RNAnimated.View>
        </View>
      );
    },
    [handleArchive, handleDelete, styles]
  );

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      rightThreshold={40}
      overshootRight={false}
      friction={2}
    >
      <Pressable
        style={({ pressed }) => [
          styles.card,
          !notification.is_read && styles.cardUnread,
          priorityBorderColor && { borderLeftColor: priorityBorderColor, borderLeftWidth: 3 },
          pressed && styles.cardPressed,
        ]}
        onPress={handlePress}
      >
        {/* Icon */}
        <View style={[styles.iconContainer, { backgroundColor: iconColor + "15" }]}>
          <Icon size={20} color={iconColor} />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={1}>
            {resolveNotificationText(notification.title, notification.metadata, t)}
          </Text>
          <Text style={styles.message} numberOfLines={2}>
            {resolveNotificationText(notification.message, notification.metadata, t)}
          </Text>
          <Text style={styles.time}>{formatRelativeTime(notification)}</Text>
        </View>

        {/* Unread indicator */}
        {!notification.is_read && <View style={styles.unreadDot} />}
      </Pressable>
    </Swipeable>
  );
}

const useCardStyles = createThemedStyles((colors) => ({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.surface,
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    borderLeftWidth: 0,
    borderLeftColor: "transparent",
  },
  cardUnread: {
    backgroundColor: colors.primary + "08",
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  content: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  message: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 6,
  },
  time: {
    fontSize: 11,
    color: colors.textTertiary,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  swipeActionsContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  swipeAction: {
    justifyContent: "center",
    alignItems: "center",
  },
  swipeActionButton: {
    width: 70,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
    marginHorizontal: 4,
  },
  archiveButton: {
    backgroundColor: colors.textSecondary,
  },
  deleteButton: {
    backgroundColor: colors.error,
  },
}));

export default NotificationCard;
