/**
 * Instructor Requests Screen
 * Shows pending booking requests from students
 * Allows instructors to approve/reject requests
 * Features: Animated cards, skeleton loading, localized texts
 */

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  Animated,
  Dimensions,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Bell, Clock, CheckCircle, XCircle, Archive, Calendar, X } from "lucide-react-native";
import { format, parseISO, isSameDay, addDays, startOfDay } from "date-fns";
import { de } from "date-fns/locale";
import * as Haptics from "expo-haptics";
import Toast from "react-native-toast-message";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { EmptyState, Skeleton, SkeletonText, SkeletonBox } from "@/components/ui";
import { RequestCard, ApprovalModal } from "@/components/instructor";
import { useInstructorRequests } from "@/hooks/useInstructorRequests";
import type { InstructorBookingRequest, ApproveBookingRequestInput } from "@/types/booking";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type TabType = "pending" | "approved" | "rejected" | "expired";

// Skeleton card component
function RequestCardSkeleton() {
  const styles = useScreenStyles();

  return (
    <View style={styles.skeletonCard}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 16 }}>
        <SkeletonBox width={60} height={24} borderRadius={12} />
        <SkeletonBox width={80} height={24} borderRadius={12} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
        <Skeleton circle height={48} />
        <View style={{ marginLeft: 12 }}>
          <SkeletonText width={120} height={16} style={{ marginBottom: 4 }} />
          <SkeletonText width={80} height={14} />
        </View>
      </View>
      <SkeletonText width="70%" height={14} style={{ marginBottom: 8 }} />
      <SkeletonText width="50%" height={14} style={{ marginBottom: 16 }} />
      <View style={{ flexDirection: "row", gap: 12 }}>
        <SkeletonBox width="48%" height={44} borderRadius={12} />
        <SkeletonBox width="48%" height={44} borderRadius={12} />
      </View>
    </View>
  );
}

export default function RequestsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const [activeTab, setActiveTab] = useState<TabType>("pending");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<InstructorBookingRequest | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const dateScrollRef = useRef<ScrollView>(null);

  // Animation values
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;
  const tabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const clearButtonAnim = useRef(new Animated.Value(0)).current;

  // Animate clear button in/out
  useEffect(() => {
    Animated.spring(clearButtonAnim, {
      toValue: selectedDate ? 1 : 0,
      tension: 300,
      friction: 20,
      useNativeDriver: true,
    }).start();
  }, [selectedDate, clearButtonAnim]);

  // Fetch requests
  const {
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    expiredRequests,
    pendingCount,
    isLoading,
    refetch,
    approve,
    reject,
    isApproving,
    isRejecting,
  } = useInstructorRequests();

  // Run entrance animations
  useEffect(() => {
    const animations = [headerAnim, tabsAnim, contentAnim];
    const createFadeIn = (anim: Animated.Value, delay: number) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      });

    Animated.parallel(animations.map((anim, index) => createFadeIn(anim, index * 80))).start();
  }, [headerAnim, tabsAnim, contentAnim]);

  // Animate tab indicator
  useEffect(() => {
    const tabIndex = ["pending", "approved", "rejected", "expired"].indexOf(activeTab);
    Animated.spring(tabIndicatorAnim, {
      toValue: tabIndex,
      tension: 300,
      friction: 30,
      useNativeDriver: true,
    }).start();
  }, [activeTab, tabIndicatorAnim]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const handleTabPress = (tab: TabType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveTab(tab);
  };

  const handleRequestPress = (request: InstructorBookingRequest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedRequest(request);
    setShowApprovalModal(true);
  };

  const handleApprove = async (data: ApproveBookingRequestInput) => {
    if (!selectedRequest) return;
    try {
      await approve({ requestId: selectedRequest.id, data });
      setShowApprovalModal(false);
      setSelectedRequest(null);
      Toast.show({
        type: "success",
        text1: t("instructor.requests.requestApproved"),
        position: "bottom",
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : t("errors.generic");
      Toast.show({
        type: "error",
        text1: t("instructor.requests.approvalFailed"),
        text2: errorMessage,
        position: "bottom",
      });
    }
  };

  const handleReject = async (reason: string) => {
    if (!selectedRequest) return;
    try {
      await reject({ requestId: selectedRequest.id, reason });
      setShowApprovalModal(false);
      setSelectedRequest(null);
      Toast.show({
        type: "success",
        text1: t("instructor.requests.requestRejected"),
        position: "bottom",
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : t("errors.generic");
      Toast.show({
        type: "error",
        text1: t("instructor.requests.rejectionFailed"),
        text2: errorMessage,
        position: "bottom",
      });
    }
  };

  // Generate date range for filter (next 14 days based on typical booking window)
  const dateRange = useMemo(() => {
    const days: Date[] = [];
    const today = startOfDay(new Date());
    for (let i = 0; i < 14; i++) {
      days.push(addDays(today, i));
    }
    return days;
  }, []);

  // Get day short name in German
  const getDayShort = (date: Date): string => {
    const days = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
    return days[date.getDay()] || "";
  };

  // Check if date is today
  const isToday = (date: Date): boolean => {
    return isSameDay(date, new Date());
  };

  // Filter requests by selected date
  const currentRequests = useMemo(() => {
    // Get base requests based on active tab
    let baseRequests: typeof pendingRequests;
    switch (activeTab) {
      case "pending":
        baseRequests = pendingRequests;
        break;
      case "approved":
        baseRequests = approvedRequests;
        break;
      case "rejected":
        baseRequests = rejectedRequests;
        break;
      case "expired":
        baseRequests = expiredRequests;
        break;
      default:
        baseRequests = [];
    }

    if (!selectedDate) return baseRequests;

    return baseRequests.filter((request) => {
      const requestDate = parseISO(request.requested_start);
      return isSameDay(requestDate, selectedDate);
    });
  }, [
    activeTab,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    expiredRequests,
    selectedDate,
  ]);

  // Get PENDING requests count per date for dots (consistent across all tabs)
  const getRequestCountForDate = useCallback(
    (date: Date): number => {
      // Always show pending requests count regardless of active tab
      return pendingRequests.filter((request) => {
        const requestDate = parseISO(request.requested_start);
        return isSameDay(requestDate, date);
      }).length;
    },
    [pendingRequests]
  );

  // Handle date selection with animation
  const handleDateSelect = (date: Date) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Configure layout animation for smooth card transitions
    LayoutAnimation.configureNext({
      duration: 300,
      create: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
      update: { type: LayoutAnimation.Types.easeInEaseOut },
      delete: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
    });
    if (selectedDate && isSameDay(selectedDate, date)) {
      // Deselect if same date clicked
      setSelectedDate(null);
    } else {
      setSelectedDate(date);
    }
  };

  // Clear date filter with animation
  const clearDateFilter = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext({
      duration: 300,
      create: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
      update: { type: LayoutAnimation.Types.easeInEaseOut },
      delete: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
    });
    setSelectedDate(null);
  };

  // Get total count
  const totalCount =
    pendingRequests.length +
    approvedRequests.length +
    rejectedRequests.length +
    expiredRequests.length;

  // Tab configuration with localized labels
  const tabs: { key: TabType; labelKey: string; icon: typeof Clock; count: number }[] = [
    {
      key: "pending",
      labelKey: "instructor.requests.tabs.pending",
      icon: Clock,
      count: pendingRequests.length,
    },
    {
      key: "approved",
      labelKey: "instructor.requests.tabs.approved",
      icon: CheckCircle,
      count: approvedRequests.length,
    },
    {
      key: "rejected",
      labelKey: "instructor.requests.tabs.rejected",
      icon: XCircle,
      count: rejectedRequests.length,
    },
    {
      key: "expired",
      labelKey: "instructor.requests.tabs.expired",
      icon: Archive,
      count: expiredRequests.length,
    },
  ];

  // Tab width calculation
  const tabContainerWidth = SCREEN_WIDTH - 32;
  const tabWrapperPadding = 4;
  const tabWidth = (tabContainerWidth - tabWrapperPadding * 2) / 4;

  const indicatorTranslateX = tabIndicatorAnim.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: [0, tabWidth, tabWidth * 2, tabWidth * 3],
  });

  // Loading skeleton (initial load only)
  if (isLoading && !refreshing) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t("instructor.requests.title")}</Text>
          <View style={styles.headerRight}>
            <SkeletonBox width={50} height={20} borderRadius={10} />
          </View>
        </View>

        {/* Stats skeleton */}
        <View style={styles.statsRow}>
          <SkeletonText width={100} height={14} />
        </View>

        {/* Tabs skeleton */}
        <View style={styles.tabsContainer}>
          <SkeletonBox width="100%" height={44} borderRadius={12} />
        </View>

        {/* Content skeleton */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <RequestCardSkeleton />
          <RequestCardSkeleton />
          <RequestCardSkeleton />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header with stats */}
      <Animated.View style={[styles.header, { opacity: headerAnim }]}>
        <Text style={styles.headerTitle}>{t("instructor.requests.title")}</Text>
        <View style={styles.headerRight}>
          {pendingCount > 0 && (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingBadgeText}>
                {pendingCount} {t("instructor.requests.open")}
              </Text>
            </View>
          )}
        </View>
      </Animated.View>

      {/* Stats row */}
      <Animated.View style={[styles.statsRow, { opacity: headerAnim }]}>
        <Text style={styles.statsText}>
          {t("instructor.requests.totalRequests", { count: totalCount })}
        </Text>
      </Animated.View>

      {/* Date Filter Slider */}
      <Animated.View style={[styles.dateFilterSection, { opacity: headerAnim }]}>
        <View style={styles.dateFilterHeader}>
          <View style={styles.dateFilterLabelRow}>
            <Calendar size={16} color={colors.textSecondary} />
            <Text style={styles.dateFilterLabel}>{t("instructor.requests.filterByDate")}</Text>
          </View>
          <Animated.View
            style={{
              opacity: clearButtonAnim,
              transform: [
                {
                  scale: clearButtonAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                },
                {
                  translateX: clearButtonAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
            }}
            pointerEvents={selectedDate ? "auto" : "none"}
          >
            <Pressable style={styles.clearDateButton} onPress={clearDateFilter}>
              <X size={14} color={colors.textSecondary} />
              <Text style={styles.clearDateText}>{t("common.all")}</Text>
            </Pressable>
          </Animated.View>
        </View>
        <ScrollView
          ref={dateScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateSliderContent}
        >
          {dateRange.map((date, index) => {
            const isSelected = selectedDate ? isSameDay(selectedDate, date) : false;
            const isTodayDate = isToday(date);
            const requestCount = getRequestCountForDate(date);
            const hasRequests = requestCount > 0;

            return (
              <Pressable
                key={index}
                style={[
                  styles.dateItem,
                  isSelected && styles.dateItemSelected,
                  isTodayDate && !isSelected && styles.dateItemToday,
                ]}
                onPress={() => handleDateSelect(date)}
              >
                <Text
                  style={[
                    styles.dateDayName,
                    isSelected && styles.dateTextSelected,
                    isTodayDate && !isSelected && styles.dateTodayText,
                  ]}
                >
                  {isTodayDate ? t("common.today") : getDayShort(date)}
                </Text>
                <Text
                  style={[
                    styles.dateNumber,
                    isSelected && styles.dateTextSelected,
                    isTodayDate && !isSelected && styles.dateTodayText,
                  ]}
                >
                  {date.getDate()}
                </Text>
                {hasRequests && (
                  <View
                    style={[styles.dateRequestDot, isSelected && styles.dateRequestDotSelected]}
                  />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
        <Animated.View
          style={[
            styles.selectedDateBanner,
            {
              opacity: clearButtonAnim,
              transform: [
                {
                  translateY: clearButtonAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-10, 0],
                  }),
                },
              ],
            },
          ]}
          pointerEvents={selectedDate ? "auto" : "none"}
        >
          {selectedDate && (
            <>
              <Text style={styles.selectedDateText}>
                {format(selectedDate, "EEEE, d. MMMM", { locale: de })}
              </Text>
              <Text style={styles.selectedDateCount}>
                {currentRequests.length}{" "}
                {currentRequests.length === 1
                  ? t("instructor.requests.request")
                  : t("instructor.requests.requestsPlural")}
              </Text>
            </>
          )}
        </Animated.View>
      </Animated.View>

      {/* Tabs */}
      <Animated.View style={[styles.tabsContainer, { opacity: tabsAnim }]}>
        <View style={styles.tabsWrapper}>
          {/* Animated indicator */}
          <Animated.View
            style={[
              styles.tabIndicator,
              {
                width: tabWidth,
                transform: [{ translateX: indicatorTranslateX }],
              },
            ]}
          />

          {tabs.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[styles.tab, { width: tabWidth }]}
                onPress={() => handleTabPress(tab.key)}
              >
                <TabIcon size={20} color={isActive ? colors.primary : colors.textSecondary} />
                {tab.count > 0 && (
                  <View
                    style={[
                      styles.tabBadge,
                      { backgroundColor: isActive ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    <Text style={styles.tabBadgeText}>{tab.count > 99 ? "99+" : tab.count}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      {/* Content */}
      <Animated.View style={[styles.contentContainer, { opacity: contentAnim }]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="transparent" />
          }
        >
          {refreshing ? (
            // Skeleton loading on pull-to-refresh
            <>
              <RequestCardSkeleton />
              <RequestCardSkeleton />
              <RequestCardSkeleton />
            </>
          ) : currentRequests.length === 0 ? (
            <View style={styles.emptyContainer}>
              <EmptyState
                icon={<Bell size={48} color={colors.textSecondary} />}
                title={t("instructor.requests.noRequests")}
                description={t(`instructor.requests.emptyStates.${activeTab}`)}
                asCard={false}
              />
            </View>
          ) : (
            currentRequests.map((request, index) => (
              <Animated.View
                key={request.id}
                style={{
                  opacity: contentAnim,
                  transform: [
                    {
                      translateY: contentAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20 + index * 5, 0],
                      }),
                    },
                  ],
                }}
              >
                <RequestCard request={request} onPress={() => handleRequestPress(request)} />
              </Animated.View>
            ))
          )}
        </ScrollView>
      </Animated.View>

      {/* Approval Modal */}
      <ApprovalModal
        visible={showApprovalModal}
        request={selectedRequest}
        vehicles={[]} // TODO: Fetch instructor's vehicles
        isLoading={isApproving || isRejecting}
        onClose={() => {
          setShowApprovalModal(false);
          setSelectedRequest(null);
        }}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.text,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pendingBadge: {
    backgroundColor: colors.error,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pendingBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  statsRow: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  statsText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  tabsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  tabsWrapper: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 4,
    position: "relative",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  tabIndicator: {
    position: "absolute",
    top: 4,
    left: 4,
    bottom: 4,
    backgroundColor: colors.background,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 4,
    zIndex: 1,
  },
  tabBadge: {
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  tabBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  contentContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 80,
  },
  skeletonCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },

  // Date Filter Styles
  dateFilterSection: {
    marginBottom: 12,
  },
  dateFilterHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  dateFilterLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateFilterLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  clearDateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  clearDateText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  dateSliderContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  dateItem: {
    width: 52,
    height: 72,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateItemSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dateItemToday: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  dateDayName: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
    textTransform: "uppercase",
  },
  dateNumber: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  dateTextSelected: {
    color: "#FFFFFF",
  },
  dateTodayText: {
    color: colors.primary,
  },
  dateRequestDot: {
    minWidth: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.warning,
    marginTop: 4,
  },
  dateRequestDotSelected: {
    backgroundColor: "rgba(255, 255, 255, 0.9)",
  },
  selectedDateBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.primary + "12",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary + "25",
  },
  selectedDateText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  selectedDateCount: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
  },
}));
