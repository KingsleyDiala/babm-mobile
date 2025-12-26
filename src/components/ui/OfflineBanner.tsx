/**
 * Offline Banner Component
 * Displays a banner when the device is offline with pending sync info
 */

import { View, Text, StyleSheet, Pressable } from "react-native";
import Animated, { useAnimatedStyle, withSpring, withTiming } from "react-native-reanimated";
import { WifiOff, CloudOff, RefreshCw } from "lucide-react-native";
import { useNetworkStatus, usePendingMutationsCount } from "@/hooks/useNetworkStatus";
import { useTranslation } from "@/i18n";
import { useStyles } from "@/styles";
import { syncPendingMutations } from "@/services/offline";

interface OfflineBannerProps {
  /** Whether to show the banner at the top or bottom */
  position?: "top" | "bottom";
}

export function OfflineBanner({ position = "top" }: OfflineBannerProps) {
  const { isOnline } = useNetworkStatus();
  const pendingCount = usePendingMutationsCount();
  const { t } = useTranslation();
  const { colors } = useStyles();

  const animatedStyle = useAnimatedStyle(() => {
    const translateY = position === "top" ? -60 : 60;
    return {
      transform: [{ translateY: withSpring(isOnline ? translateY : 0) }],
      opacity: withTiming(isOnline ? 0 : 1, { duration: 200 }),
    };
  });

  // Don't render if online
  if (isOnline) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        position === "bottom" && styles.containerBottom,
        { backgroundColor: colors.warning },
        animatedStyle,
      ]}
    >
      <WifiOff size={16} color="#FFFFFF" />
      <Text style={styles.text}>{t("offline.youAreOffline")}</Text>

      {pendingCount > 0 && (
        <View style={styles.badge}>
          <CloudOff size={12} color="#FFFFFF" />
          <Text style={styles.badgeText}>{pendingCount}</Text>
        </View>
      )}
    </Animated.View>
  );
}

/**
 * Compact offline indicator for cards/list items
 */
interface OfflineIndicatorProps {
  /** Whether this item has unsaved changes */
  hasPendingChanges?: boolean;
  /** Size variant */
  size?: "sm" | "md";
}

export function OfflineIndicator({ hasPendingChanges, size = "sm" }: OfflineIndicatorProps) {
  const { colors } = useStyles();
  const { isOnline } = useNetworkStatus();

  // Only show if offline or has pending changes
  if (isOnline && !hasPendingChanges) {
    return null;
  }

  const iconSize = size === "sm" ? 12 : 16;
  const containerStyle = size === "sm" ? styles.indicatorSm : styles.indicatorMd;

  return (
    <View
      style={[
        containerStyle,
        {
          backgroundColor: hasPendingChanges ? colors.warning + "30" : colors.textSecondary + "30",
        },
      ]}
    >
      {hasPendingChanges ? (
        <CloudOff size={iconSize} color={colors.warning} />
      ) : (
        <WifiOff size={iconSize} color={colors.textSecondary} />
      )}
      {hasPendingChanges && (
        <View style={[styles.pendingDot, { backgroundColor: colors.warning }]} />
      )}
    </View>
  );
}

/**
 * Sync status indicator with retry button
 */
interface SyncStatusIndicatorProps {
  onRetry?: () => void;
}

export function SyncStatusIndicator({ onRetry }: SyncStatusIndicatorProps) {
  const { isOnline } = useNetworkStatus();
  const pendingCount = usePendingMutationsCount();
  const { t } = useTranslation();
  const { colors } = useStyles();

  if (pendingCount === 0) {
    return null;
  }

  const handleRetry = async () => {
    if (isOnline) {
      await syncPendingMutations();
      onRetry?.();
    }
  };

  return (
    <View style={[styles.syncStatus, { backgroundColor: colors.surface }]}>
      <View style={styles.syncInfo}>
        <CloudOff size={16} color={colors.warning} />
        <Text style={[styles.syncText, { color: colors.text }]}>
          {t("offline.pendingChanges", { count: pendingCount })}
        </Text>
      </View>

      {isOnline && (
        <Pressable
          onPress={handleRetry}
          style={[styles.retryButton, { backgroundColor: colors.primary }]}
        >
          <RefreshCw size={14} color="#FFFFFF" />
          <Text style={styles.retryText}>{t("offline.syncNow")}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 8,
  },
  containerBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  text: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.2)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    gap: 4,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  indicatorSm: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
  },
  indicatorMd: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 6,
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  syncStatus: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  syncInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  syncText: {
    fontSize: 13,
    fontWeight: "500",
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 6,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
});
