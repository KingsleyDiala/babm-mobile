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
} from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";
import type { Notification, NotificationType, NotificationPriority } from "@/types/notification";

interface NotificationCardProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
  formatRelativeTime: (notification: Notification) => string;
}

/**
 * Get icon component based on notification type
 */
function getNotificationIcon(
  type: NotificationType,
  priority: NotificationPriority,
  colors: ReturnType<typeof useStyles>["colors"]
): { Icon: typeof Calendar; color: string } {
  const isUrgent = priority === "URGENT" || priority === "HIGH";

  switch (type) {
    case "APPOINTMENT":
      return { Icon: Calendar, color: isUrgent ? colors.error : colors.primary };
    case "STUDENT":
    case "INSTRUCTOR":
      return { Icon: Users, color: isUrgent ? colors.error : colors.primaryNavy };
    case "PAYMENT":
      return { Icon: CreditCard, color: isUrgent ? colors.error : colors.success };
    case "DOCUMENT":
      return { Icon: FileText, color: isUrgent ? colors.error : colors.info };
    case "EXAM":
    case "COURSE":
      return { Icon: ClipboardCheck, color: isUrgent ? colors.error : colors.warning };
    case "SYSTEM":
      return { Icon: Settings, color: colors.textSecondary };
    case "WARNING":
      return { Icon: AlertTriangle, color: colors.warning };
    case "ERROR":
      return { Icon: AlertTriangle, color: colors.error };
    case "SUCCESS":
      return { Icon: CheckCircle, color: colors.success };
    case "INFO":
      return { Icon: Info, color: colors.info };
    default:
      return { Icon: Bell, color: colors.textSecondary };
  }
}

/**
 * Get priority border color
 */
function getPriorityBorderColor(
  priority: NotificationPriority,
  colors: ReturnType<typeof useStyles>["colors"]
): string | undefined {
  switch (priority) {
    case "URGENT":
      return colors.error;
    case "HIGH":
      return colors.warning;
    default:
      return undefined;
  }
}

/**
 * Navigate based on entity type
 */
function navigateToEntity(notification: Notification) {
  const { entity_type, entity_id } = notification;

  if (!entity_type || !entity_id) {
    return false;
  }

  switch (entity_type.toLowerCase()) {
    case "appointment":
    case "training_appointment":
    case "lesson":
      router.push(`/(instructor)/lessons/${entity_id}`);
      return true;
    case "student":
      router.push(`/(instructor)/(tabs)/students/${entity_id}`);
      return true;
    case "booking_request":
      router.push("/(instructor)/requests");
      return true;
    default:
      return false;
  }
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
            {notification.title}
          </Text>
          <Text style={styles.message} numberOfLines={2}>
            {notification.message}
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
