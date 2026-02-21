/**
 * SessionCard Component
 * Displays an active session with device info and revoke action
 *
 * Features:
 * - Device icon based on device type (phone, tablet, desktop)
 * - Device name, browser, OS info
 * - Location with icon
 * - "Current" badge or "End" button for other sessions
 * - Last active timestamp
 * - Animated press feedback
 */

import { useRef } from "react";
import { View, Text, Pressable, Animated, ActivityIndicator } from "react-native";
import { Smartphone, Monitor, Tablet, MapPin, Clock, Globe } from "lucide-react-native";
import { formatDistanceToNow } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import type { ActiveSession } from "@/api";

// =============================================================================
// Types
// =============================================================================

interface SessionCardProps {
  /** The session data */
  session: ActiveSession;
  /** Callback when user wants to revoke/end the session */
  onRevoke?: () => void;
  /** Whether this session is currently being revoked */
  isRevoking?: boolean;
}

// =============================================================================
// Helpers
// =============================================================================

/**
 * Get the appropriate device icon based on device type
 */
function getDeviceIcon(device: string) {
  const lowerDevice = device.toLowerCase();

  if (
    lowerDevice.includes("iphone") ||
    lowerDevice.includes("android") ||
    lowerDevice.includes("phone") ||
    lowerDevice.includes("mobile")
  ) {
    return Smartphone;
  }

  if (
    lowerDevice.includes("ipad") ||
    lowerDevice.includes("tablet") ||
    lowerDevice.includes("surface")
  ) {
    return Tablet;
  }

  // Default to desktop/monitor
  return Monitor;
}

/**
 * Format the last active date relative to now
 */
function formatLastActive(dateString: string, locale: string): string {
  try {
    const date = new Date(dateString);
    return formatDistanceToNow(date, {
      addSuffix: true,
      locale: locale === "de" ? de : enUS,
    });
  } catch {
    return dateString;
  }
}

// =============================================================================
// Component
// =============================================================================

export function SessionCard({ session, onRevoke, isRevoking = false }: SessionCardProps) {
  const styles = useSessionCardStyles();
  const { colors, iconSizes } = useStyles();
  const { t, locale } = useTranslation();

  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (!session.is_current && onRevoke) {
      Animated.spring(scaleAnim, {
        toValue: 0.98,
        useNativeDriver: true,
      }).start();
    }
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const DeviceIcon = getDeviceIcon(session.device);
  const deviceName = session.device || t("security.sessions.unknownDevice");
  const browserOS =
    [session.browser, session.os].filter(Boolean).join(" • ") ||
    t("security.sessions.unknownBrowser");
  const location = session.location || t("security.sessions.unknownLocation");
  const lastActive = formatLastActive(session.last_active_at, locale);

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
      {/* Device Icon */}
      <View style={[styles.iconContainer, session.is_current && styles.iconContainerCurrent]}>
        <DeviceIcon
          size={iconSizes.lg}
          color={session.is_current ? colors.primary : colors.textSecondary}
          strokeWidth={1.5}
        />
      </View>

      {/* Session Info */}
      <View style={styles.infoContainer}>
        {/* Device Name + Current Badge */}
        <View style={styles.headerRow}>
          <Text style={styles.deviceName} numberOfLines={1}>
            {deviceName}
          </Text>
          {session.is_current && (
            <View style={styles.currentBadge}>
              <Text style={styles.currentBadgeText}>{t("security.sessions.current")}</Text>
            </View>
          )}
        </View>

        {/* Browser and OS */}
        <View style={styles.detailRow}>
          <Globe size={14} color={colors.textSecondary} strokeWidth={1.5} />
          <Text style={styles.detailText} numberOfLines={1}>
            {browserOS}
          </Text>
        </View>

        {/* Location */}
        <View style={styles.detailRow}>
          <MapPin size={14} color={colors.textSecondary} strokeWidth={1.5} />
          <Text style={styles.detailText} numberOfLines={1}>
            {location}
          </Text>
        </View>

        {/* Last Active */}
        <View style={styles.detailRow}>
          <Clock size={14} color={colors.textSecondary} strokeWidth={1.5} />
          <Text style={styles.detailText}>{lastActive}</Text>
        </View>
      </View>

      {/* Revoke Button (only for non-current sessions) */}
      {!session.is_current && onRevoke && (
        <Pressable
          style={({ pressed }) => [styles.revokeButton, pressed && styles.revokeButtonPressed]}
          onPress={onRevoke}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={isRevoking}
        >
          {isRevoking ? (
            <ActivityIndicator size="small" color={colors.error} />
          ) : (
            <Text style={styles.revokeButtonText}>{t("security.sessions.revoke")}</Text>
          )}
        </Pressable>
      )}
    </Animated.View>
  );
}

// =============================================================================
// Styles
// =============================================================================

const useSessionCardStyles = createThemedStyles((colors, isDark) => ({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.2 : 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  iconContainerCurrent: {
    backgroundColor: `${colors.primary}15`,
  },
  infoContainer: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    flexWrap: "wrap",
    gap: 8,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  currentBadge: {
    backgroundColor: `${colors.primary}15`,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  currentBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    gap: 6,
  },
  detailText: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
  },
  revokeButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: `${colors.error}15`,
    marginLeft: 8,
    alignSelf: "center",
  },
  revokeButtonPressed: {
    opacity: 0.7,
  },
  revokeButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.error,
  },
}));

export default SessionCard;
