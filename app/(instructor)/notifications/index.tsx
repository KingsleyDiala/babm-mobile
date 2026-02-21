/**
 * Instructor Notifications Screen
 * Displays notification inbox with filtering, swipe actions, and navigation
 */

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import {
  View,
  Text,
  SectionList,
  Pressable,
  RefreshControl,
  Animated,
  Easing,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { Bell, CheckCheck, ChevronLeft } from "lucide-react-native";
import { isToday, isYesterday, parseISO, format } from "date-fns";
import { de } from "date-fns/locale";

import { useTranslation } from "@/i18n";
import { useNotifications } from "@/hooks";
import { NotificationCard } from "@/components/instructor/NotificationCard";
import { SkeletonBox, SkeletonText } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import type { Notification } from "@/types/notification";

type FilterTab = "all" | "unread" | "read";

/**
 * Skeleton loading component for notifications
 */
function NotificationSkeleton() {
  const styles = useScreenStyles();

  return (
    <View style={styles.skeletonCard}>
      <SkeletonBox width={40} height={40} borderRadius={10} />
      <View style={styles.skeletonContent}>
        <SkeletonText width={180} height={15} style={{ marginBottom: 6 }} />
        <SkeletonText width={250} height={13} style={{ marginBottom: 4 }} />
        <SkeletonText width={80} height={11} />
      </View>
    </View>
  );
}

/**
 * Empty state component
 */
function EmptyState({ filterTab }: { filterTab: FilterTab }) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  const getMessage = () => {
    switch (filterTab) {
      case "unread":
        return t("instructor.notifications.noUnread");
      case "read":
        return t("instructor.notifications.noRead");
      default:
        return t("instructor.notifications.noNotifications");
    }
  };

  return (
    <Animated.View
      style={[
        styles.emptyState,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <Bell size={56} color={colors.textTertiary} style={{ marginBottom: 16 }} />
      <Text style={styles.emptyStateTitle}>{getMessage()}</Text>
      <Text style={styles.emptyStateText}>{t("instructor.notifications.noNotificationsDesc")}</Text>
    </Animated.View>
  );
}

/**
 * Section header component
 */
function SectionHeader({ title }: { title: string }) {
  const styles = useScreenStyles();

  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{title}</Text>
    </View>
  );
}

export default function NotificationsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [refreshing, setRefreshing] = useState(false);

  // Animation for tab indicator
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;

  // Fetch all notifications (no filter - we filter locally for instant tab switching)
  const {
    notifications: allNotifications,
    unreadCount,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
    markAsRead,
    markAllAsRead,
    archive,
    deleteNotification,
    formatRelativeTime,
    isMarkingAllAsRead,
  } = useNotifications({
    limit: 20,
  });

  // Filter notifications locally based on tab
  const notifications = useMemo(() => {
    if (filterTab === "unread") return allNotifications.filter((n) => !n.is_read);
    if (filterTab === "read") return allNotifications.filter((n) => n.is_read);
    return allNotifications;
  }, [allNotifications, filterTab]);

  // Group notifications by date (computed from filtered list)
  const groupedNotifications = useMemo(() => {
    const groups: Record<string, Notification[]> = {};

    notifications.forEach((notification) => {
      const date = parseISO(notification.created_at);
      let groupKey: string;

      if (isToday(date)) {
        groupKey = t("instructor.notifications.today");
      } else if (isYesterday(date)) {
        groupKey = t("instructor.notifications.yesterday");
      } else {
        groupKey = format(date, "EEEE, d. MMMM", { locale: de });
      }

      const group = groups[groupKey] ?? [];
      group.push(notification);
      groups[groupKey] = group;
    });

    return Object.entries(groups).map(([title, data]) => ({
      title,
      data,
    }));
  }, [notifications, t]);

  // Handle tab change with animation
  const handleTabChange = useCallback(
    (tab: FilterTab) => {
      if (tab === filterTab) return;

      Haptics.selectionAsync();
      setFilterTab(tab);

      const tabIndex = tab === "all" ? 0 : tab === "unread" ? 1 : 2;
      Animated.spring(tabIndicatorAnim, {
        toValue: tabIndex,
        friction: 8,
        tension: 50,
        useNativeDriver: true,
      }).start();
    },
    [filterTab, tabIndicatorAnim]
  );

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // Handle mark all as read
  const handleMarkAllAsRead = useCallback(async () => {
    if (unreadCount === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await markAllAsRead();
  }, [unreadCount, markAllAsRead]);

  // Handle load more
  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Render notification item
  const renderItem = useCallback(
    ({ item }: { item: Notification }) => (
      <NotificationCard
        notification={item}
        onMarkAsRead={markAsRead}
        onArchive={archive}
        onDelete={deleteNotification}
        formatRelativeTime={formatRelativeTime}
      />
    ),
    [markAsRead, archive, deleteNotification, formatRelativeTime]
  );

  // Render section header
  const renderSectionHeader = useCallback(
    ({ section }: { section: { title: string } }) => <SectionHeader title={section.title} />,
    []
  );

  // Render footer (loading more indicator)
  const renderFooter = useCallback(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }, [isFetchingNextPage, styles, colors]);

  // Tab indicator position - calculate based on screen width
  const { width: screenWidth } = useWindowDimensions();
  const tabContainerPadding = 16 * 2; // paddingHorizontal: 16 on tabsContainer
  const tabsPadding = 4; // padding: 4 on tabs wrapper
  const availableWidth = screenWidth - tabContainerPadding - tabsPadding * 2;
  const tabWidth = availableWidth / 3; // 3 tabs

  const indicatorTranslateX = tabIndicatorAnim.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [0, tabWidth, tabWidth * 2],
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>{t("instructor.notifications.title")}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Filter Tabs Skeleton */}
        <View style={styles.tabsContainer}>
          <SkeletonBox width={300} height={36} borderRadius={18} />
        </View>

        {/* Notification Skeletons */}
        <View style={styles.content}>
          {[1, 2, 3, 4, 5].map((i) => (
            <NotificationSkeleton key={i} />
          ))}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
          style={styles.backButton}
        >
          <ChevronLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("instructor.notifications.title")}</Text>
        {unreadCount > 0 ? (
          <Pressable
            onPress={handleMarkAllAsRead}
            style={styles.markAllButton}
            disabled={isMarkingAllAsRead}
          >
            {isMarkingAllAsRead ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <CheckCheck size={20} color={colors.primary} />
            )}
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabsContainer}>
        <View style={styles.tabs}>
          <Animated.View
            style={[
              styles.tabIndicator,
              {
                width: tabWidth,
                transform: [{ translateX: indicatorTranslateX }],
              },
            ]}
          />
          <Pressable
            style={[styles.tab, filterTab === "all" && styles.tabActive]}
            onPress={() => handleTabChange("all")}
          >
            <Text style={[styles.tabText, filterTab === "all" && styles.tabTextActive]}>
              {t("instructor.notifications.all")}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tab, filterTab === "unread" && styles.tabActive]}
            onPress={() => handleTabChange("unread")}
          >
            <Text style={[styles.tabText, filterTab === "unread" && styles.tabTextActive]}>
              {t("instructor.notifications.unread")}
              {unreadCount > 0 && <Text style={styles.tabBadge}> ({unreadCount})</Text>}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tab, filterTab === "read" && styles.tabActive]}
            onPress={() => handleTabChange("read")}
          >
            <Text style={[styles.tabText, filterTab === "read" && styles.tabTextActive]}>
              {t("instructor.notifications.read")}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Notifications List */}
      {notifications.length === 0 ? (
        <EmptyState filterTab={filterTab} />
      ) : (
        <SectionList
          sections={groupedNotifications}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter}
        />
      )}
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  markAllButton: {
    padding: 4,
  },
  headerSpacer: {
    width: 28,
  },

  // Tabs
  tabsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 4,
    position: "relative",
  },
  tabIndicator: {
    position: "absolute",
    height: 32,
    backgroundColor: colors.primary,
    borderRadius: 16,
    top: 4,
    left: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    zIndex: 1,
  },
  tabActive: {},
  tabText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  tabBadge: {
    fontWeight: "700",
  },

  // Content
  content: {
    flex: 1,
    paddingTop: 8,
  },
  listContent: {
    paddingBottom: 24,
  },

  // Section Header
  sectionHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  // Skeleton
  skeletonCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 4,
    backgroundColor: colors.surface,
    borderRadius: 12,
  },
  skeletonContent: {
    flex: 1,
    marginLeft: 12,
  },

  // Empty State
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8,
    textAlign: "center",
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },

  // Loading More
  loadingMore: {
    paddingVertical: 20,
    alignItems: "center",
  },
}));
