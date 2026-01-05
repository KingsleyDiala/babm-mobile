/**
 * Student Requests & Offers Screen
 * Combined screen with three tabs:
 * - My Requests: Booking requests the student made to instructors + admin/school appointment requests
 * - Offers: Lesson offers from instructors that the student can accept/decline
 * - Reschedules: Reschedule requests from instructors that need student approval
 */

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
  Alert,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  Send,
  Gift,
  RefreshCw,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  X,
  Archive,
} from "lucide-react-native";
import { format, parseISO, isSameDay, addDays, startOfDay, isPast } from "date-fns";
import { de } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { EmptyState, SkeletonBox } from "@/components/ui";
import {
  StudentRequestCard,
  OfferCard,
  RescheduleCard,
  RequestCardSkeleton,
  OfferCardSkeleton,
  RescheduleCardSkeleton,
} from "@/components/student";
import { useStudentRequests } from "@/hooks/useStudentRequests";
import { useStudentLessonOffers } from "@/hooks/useStudentLessonOffers";
import { useStudentRescheduleRequests } from "@/hooks/useStudentRescheduleRequests";
import { useStudentAdminRequests } from "@/hooks/useStudentAdminRequests";
import type { BookingRequest, LessonOffer } from "@/types/booking";
import type { RescheduleRequest, AdminRequest } from "@/api/booking.api";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const TAB_COUNT = 3;
const TAB_WIDTH = (SCREEN_WIDTH - 48) / TAB_COUNT;
const DATE_RANGE_DAYS = 14;
const STATUS_TAB_COUNT = 4;

/** German day abbreviations */
const GERMAN_DAY_ABBREVIATIONS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"] as const;

type TabType = "requests" | "offers" | "reschedules";
type StatusTabType = "pending" | "approved" | "rejected" | "expired";

interface StatusTabConfig {
  key: StatusTabType;
  icon: React.ComponentType<{ size: number; color: string }>;
  count: number;
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get German day abbreviation for a date
 */
function getDayShort(date: Date): string {
  return GERMAN_DAY_ABBREVIATIONS[date.getDay()] || "";
}

/**
 * Check if a date is today
 */
function isToday(date: Date): boolean {
  return isSameDay(date, new Date());
}

/**
 * Generate a date range array starting from today
 */
function generateDateRange(days: number): Date[] {
  const result: Date[] = [];
  const today = startOfDay(new Date());
  for (let i = 0; i < days; i++) {
    result.push(addDays(today, i));
  }
  return result;
}

// Animation configuration for tab switching
const TAB_SWITCH_ANIMATION = {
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
};

export default function RequestsOffersScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Get initial tab from deep link query params
  const { tab: initialTab } = useLocalSearchParams<{ tab?: string }>();

  // Helper to get initial tab
  const getInitialTab = (): TabType => {
    if (initialTab === "offers") return "offers";
    if (initialTab === "reschedules") return "reschedules";
    // Admin requests are now shown in the requests tab
    return "requests";
  };

  // State - initialize from query param if present
  const [activeTab, setActiveTab] = useState<TabType>(getInitialTab());
  const [activeStatusTab, setActiveStatusTab] = useState<StatusTabType>("pending");
  const [refreshing, setRefreshing] = useState(false);
  const [processingOfferId, setProcessingOfferId] = useState<string | null>(null);
  const [processingAction, setProcessingAction] = useState<"accept" | "decline" | null>(null);
  const [processingRescheduleId, setProcessingRescheduleId] = useState<string | null>(null);
  const [processingRescheduleAction, setProcessingRescheduleAction] = useState<
    "approve" | "reject" | null
  >(null);
  const [processingAdminRequestId, setProcessingAdminRequestId] = useState<string | null>(null);
  const [processingAdminAction, setProcessingAdminAction] = useState<"approve" | "reject" | null>(
    null
  );
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const dateScrollRef = useRef<ScrollView>(null);

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const tabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const statusTabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const clearButtonAnim = useRef(new Animated.Value(0)).current;

  // Data hooks
  const {
    requests,
    isLoading: isLoadingRequests,
    refetch: refetchRequests,
    cancel: cancelRequest,
  } = useStudentRequests();

  const {
    offers,
    isLoading: isLoadingOffers,
    refetch: refetchOffers,
    accept: acceptOffer,
    decline: declineOffer,
  } = useStudentLessonOffers();

  const {
    requests: rescheduleRequests,
    isLoading: isLoadingReschedules,
    refetch: refetchReschedules,
    approve: approveReschedule,
    reject: rejectReschedule,
  } = useStudentRescheduleRequests();

  const {
    requests: adminRequests,
    isLoading: isLoadingAdminRequests,
    refetch: refetchAdminRequests,
    approve: approveAdminRequest,
    reject: rejectAdminRequest,
  } = useStudentAdminRequests();

  const isLoading =
    isLoadingRequests || isLoadingOffers || isLoadingReschedules || isLoadingAdminRequests;

  // Total count shows only pending (unresolved) items
  const pendingCount = useMemo(() => {
    const pendingRequests = requests.filter(
      (r) => r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const pendingAdminRequests = adminRequests.filter(
      (r) => r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const pendingOffers = offers.filter(
      (o) => o.status === "PENDING" && (!o.expires_at || !isPast(parseISO(o.expires_at)))
    ).length;
    const pendingReschedules = rescheduleRequests.filter(
      (r) => r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    return pendingRequests + pendingAdminRequests + pendingOffers + pendingReschedules;
  }, [requests, adminRequests, offers, rescheduleRequests]);

  // Generate date range for filter
  const dateRange = useMemo(() => generateDateRange(DATE_RANGE_DAYS), []);

  // Get requests count for a specific date
  const getRequestCountForDate = useCallback(
    (date: Date): number => {
      return requests.filter((request) => isSameDay(parseISO(request.requested_start), date))
        .length;
    },
    [requests]
  );

  // Get admin requests count for a specific date
  const getAdminCountForDate = useCallback(
    (date: Date): number => {
      return adminRequests.filter((request) => isSameDay(parseISO(request.requested_start), date))
        .length;
    },
    [adminRequests]
  );

  // Get offers count for a specific date
  const getOfferCountForDate = useCallback(
    (date: Date): number => {
      return offers.filter((offer) => isSameDay(parseISO(offer.requested_start), date)).length;
    },
    [offers]
  );

  // Get reschedule requests count for a specific date
  const getRescheduleCountForDate = useCallback(
    (date: Date): number => {
      return rescheduleRequests.filter((request) =>
        isSameDay(parseISO(request.requested_start), date)
      ).length;
    },
    [rescheduleRequests]
  );

  // Unified count function based on active tab
  const getItemCountForDate = useCallback(
    (date: Date): number => {
      if (activeTab === "requests") {
        // Include both student requests and admin/school requests
        return getRequestCountForDate(date) + getAdminCountForDate(date);
      }
      if (activeTab === "offers") return getOfferCountForDate(date);
      if (activeTab === "reschedules") return getRescheduleCountForDate(date);
      return 0;
    },
    [
      activeTab,
      getRequestCountForDate,
      getAdminCountForDate,
      getOfferCountForDate,
      getRescheduleCountForDate,
    ]
  );

  // Calculate counts for each status (for status tabs badges)
  const requestCounts = useMemo(() => {
    const pending = requests.filter(
      (r) => r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const approved = requests.filter((r) => r.status === "APPROVED").length;
    const rejected = requests.filter((r) => r.status === "REJECTED").length;
    const expired = requests.filter(
      (r) => r.status === "PENDING" && r.expires_at && isPast(parseISO(r.expires_at))
    ).length;
    return { pending, approved, rejected, expired };
  }, [requests]);

  const adminCounts = useMemo(() => {
    const pending = adminRequests.filter(
      (r) => r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const approved = adminRequests.filter((r) => r.status === "APPROVED").length;
    const rejected = adminRequests.filter((r) => r.status === "REJECTED").length;
    const expired = adminRequests.filter(
      (r) => r.status === "PENDING" && r.expires_at && isPast(parseISO(r.expires_at))
    ).length;
    return { pending, approved, rejected, expired };
  }, [adminRequests]);

  const offerCounts = useMemo(() => {
    const pending = offers.filter(
      (o) => o.status === "PENDING" && (!o.expires_at || !isPast(parseISO(o.expires_at)))
    ).length;
    const approved = offers.filter((o) => o.status === "APPROVED").length;
    const rejected = offers.filter((o) => o.status === "REJECTED").length;
    const expired = offers.filter(
      (o) => o.status === "PENDING" && o.expires_at && isPast(parseISO(o.expires_at))
    ).length;
    return { pending, approved, rejected, expired };
  }, [offers]);

  const rescheduleCounts = useMemo(() => {
    const pending = rescheduleRequests.filter(
      (r) => r.status === "PENDING" && (!r.expires_at || !isPast(parseISO(r.expires_at)))
    ).length;
    const approved = rescheduleRequests.filter((r) => r.status === "APPROVED").length;
    const rejected = rescheduleRequests.filter((r) => r.status === "REJECTED").length;
    const expired = rescheduleRequests.filter(
      (r) => r.status === "PENDING" && r.expires_at && isPast(parseISO(r.expires_at))
    ).length;
    return { pending, approved, rejected, expired };
  }, [rescheduleRequests]);

  // Status tabs configuration based on active main tab
  const statusTabs = useMemo((): StatusTabConfig[] => {
    if (activeTab === "requests") {
      return [
        { key: "pending", icon: Clock, count: requestCounts.pending + adminCounts.pending },
        {
          key: "approved",
          icon: CheckCircle,
          count: requestCounts.approved + adminCounts.approved,
        },
        { key: "rejected", icon: XCircle, count: requestCounts.rejected + adminCounts.rejected },
        { key: "expired", icon: Archive, count: requestCounts.expired + adminCounts.expired },
      ];
    }
    if (activeTab === "offers") {
      return [
        { key: "pending", icon: Clock, count: offerCounts.pending },
        { key: "approved", icon: CheckCircle, count: offerCounts.approved },
        { key: "rejected", icon: XCircle, count: offerCounts.rejected },
        { key: "expired", icon: Archive, count: offerCounts.expired },
      ];
    }
    return [
      { key: "pending", icon: Clock, count: rescheduleCounts.pending },
      { key: "approved", icon: CheckCircle, count: rescheduleCounts.approved },
      { key: "rejected", icon: XCircle, count: rescheduleCounts.rejected },
      { key: "expired", icon: Archive, count: rescheduleCounts.expired },
    ];
  }, [activeTab, requestCounts, adminCounts, offerCounts, rescheduleCounts]);

  // Status tab width calculation
  const statusTabContainerWidth = SCREEN_WIDTH - 32;
  const statusTabWrapperPadding = 4;
  const statusTabWidth = (statusTabContainerWidth - statusTabWrapperPadding * 2) / STATUS_TAB_COUNT;

  const statusIndicatorTranslateX = useMemo(
    () =>
      statusTabIndicatorAnim.interpolate({
        inputRange: [0, 1, 2, 3],
        outputRange: [0, statusTabWidth, statusTabWidth * 2, statusTabWidth * 3],
      }),
    [statusTabIndicatorAnim, statusTabWidth]
  );

  // Filter data by selected date AND status
  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const isExpired = Boolean(request.expires_at && isPast(parseISO(request.expires_at)));

      // Check status match
      let statusMatch = false;
      switch (activeStatusTab) {
        case "pending":
          statusMatch = request.status === "PENDING" && !isExpired;
          break;
        case "approved":
          statusMatch = request.status === "APPROVED";
          break;
        case "rejected":
          statusMatch = request.status === "REJECTED";
          break;
        case "expired":
          statusMatch = request.status === "PENDING" && isExpired;
          break;
      }

      if (!statusMatch) return false;

      // Apply date filter if selected
      if (selectedDate) {
        return isSameDay(parseISO(request.requested_start), selectedDate);
      }

      return true;
    });
  }, [requests, activeStatusTab, selectedDate]);

  const filteredAdminRequests = useMemo(() => {
    return adminRequests.filter((request) => {
      const isExpired = Boolean(request.expires_at && isPast(parseISO(request.expires_at)));

      // Check status match
      let statusMatch = false;
      switch (activeStatusTab) {
        case "pending":
          statusMatch = request.status === "PENDING" && !isExpired;
          break;
        case "approved":
          statusMatch = request.status === "APPROVED";
          break;
        case "rejected":
          statusMatch = request.status === "REJECTED";
          break;
        case "expired":
          statusMatch = request.status === "PENDING" && isExpired;
          break;
      }

      if (!statusMatch) return false;

      // Apply date filter if selected
      if (selectedDate) {
        return isSameDay(parseISO(request.requested_start), selectedDate);
      }

      return true;
    });
  }, [adminRequests, activeStatusTab, selectedDate]);

  const filteredOffers = useMemo(() => {
    return offers.filter((offer) => {
      const isExpired = Boolean(offer.expires_at && isPast(parseISO(offer.expires_at)));

      // Check status match
      let statusMatch = false;
      switch (activeStatusTab) {
        case "pending":
          statusMatch = offer.status === "PENDING" && !isExpired;
          break;
        case "approved":
          statusMatch = offer.status === "APPROVED";
          break;
        case "rejected":
          statusMatch = offer.status === "REJECTED";
          break;
        case "expired":
          statusMatch = offer.status === "PENDING" && isExpired;
          break;
      }

      if (!statusMatch) return false;

      // Apply date filter if selected
      if (selectedDate) {
        return isSameDay(parseISO(offer.requested_start), selectedDate);
      }

      return true;
    });
  }, [offers, activeStatusTab, selectedDate]);

  const filteredReschedules = useMemo(() => {
    return rescheduleRequests.filter((request) => {
      const isExpired = Boolean(request.expires_at && isPast(parseISO(request.expires_at)));

      // Check status match
      let statusMatch = false;
      switch (activeStatusTab) {
        case "pending":
          statusMatch = request.status === "PENDING" && !isExpired;
          break;
        case "approved":
          statusMatch = request.status === "APPROVED";
          break;
        case "rejected":
          statusMatch = request.status === "REJECTED";
          break;
        case "expired":
          statusMatch = request.status === "PENDING" && isExpired;
          break;
      }

      if (!statusMatch) return false;

      // Apply date filter if selected
      if (selectedDate) {
        return isSameDay(parseISO(request.requested_start), selectedDate);
      }

      return true;
    });
  }, [rescheduleRequests, activeStatusTab, selectedDate]);

  // Memoized clear button animated styles
  const clearButtonAnimatedStyles = useMemo(
    () => ({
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
    }),
    [clearButtonAnim]
  );

  const selectedDateBannerStyles = useMemo(
    () => ({
      opacity: clearButtonAnim,
      transform: [
        {
          translateY: clearButtonAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [-10, 0],
          }),
        },
      ],
    }),
    [clearButtonAnim]
  );

  // Handle deep link tab parameter changes (when screen is already mounted)
  useEffect(() => {
    const newTab = getInitialTab();
    if (newTab !== activeTab) {
      LayoutAnimation.configureNext(TAB_SWITCH_ANIMATION);
      setActiveTab(newTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  // Entrance animations
  useEffect(() => {
    const animations = [headerAnim, tabsAnim, contentAnim];
    Animated.parallel(
      animations.map((anim, index) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          delay: index * 80,
          useNativeDriver: true,
        })
      )
    ).start();
  }, [headerAnim, tabsAnim, contentAnim]);

  // Tab indicator animation (0, 1, or 2 for three tabs)
  useEffect(() => {
    const tabIndex = activeTab === "requests" ? 0 : activeTab === "offers" ? 1 : 2;
    Animated.spring(tabIndicatorAnim, {
      toValue: tabIndex,
      tension: 300,
      friction: 30,
      useNativeDriver: true,
    }).start();
  }, [activeTab, tabIndicatorAnim]);

  // Status tab indicator animation
  useEffect(() => {
    const tabIndex = ["pending", "approved", "rejected", "expired"].indexOf(activeStatusTab);
    Animated.spring(statusTabIndicatorAnim, {
      toValue: tabIndex,
      tension: 300,
      friction: 30,
      useNativeDriver: true,
    }).start();
  }, [activeStatusTab, statusTabIndicatorAnim]);

  // Animate clear button in/out
  useEffect(() => {
    Animated.spring(clearButtonAnim, {
      toValue: selectedDate ? 1 : 0,
      tension: 300,
      friction: 20,
      useNativeDriver: true,
    }).start();
  }, [selectedDate, clearButtonAnim]);

  // Handlers
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Promise.all([
        refetchRequests(),
        refetchOffers(),
        refetchReschedules(),
        refetchAdminRequests(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchRequests, refetchOffers, refetchReschedules, refetchAdminRequests]);

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, []);

  const handleTabPress = useCallback(
    (tab: TabType) => {
      if (tab !== activeTab) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        LayoutAnimation.configureNext(TAB_SWITCH_ANIMATION);
        setActiveTab(tab);
        setActiveStatusTab("pending"); // Reset status filter when switching tabs
        setSelectedDate(null); // Clear date filter when switching tabs
      }
    },
    [activeTab]
  );

  const handleStatusTabPress = useCallback((tab: StatusTabType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveStatusTab(tab);
  }, []);

  const handleDateSelect = useCallback(
    (date: Date) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      LayoutAnimation.configureNext(TAB_SWITCH_ANIMATION);
      if (selectedDate && isSameDay(selectedDate, date)) {
        setSelectedDate(null);
      } else {
        setSelectedDate(date);
      }
    },
    [selectedDate]
  );

  const clearDateFilter = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(TAB_SWITCH_ANIMATION);
    setSelectedDate(null);
  }, []);

  const handleCancelRequest = useCallback(
    async (request: BookingRequest) => {
      Alert.alert(
        t("student.requests.cancelConfirmTitle"),
        t("student.requests.cancelConfirmMessage"),
        [
          { text: t("common.no"), style: "cancel" },
          {
            text: t("common.yes"),
            style: "destructive",
            onPress: async () => {
              try {
                await cancelRequest(request.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              }
            },
          },
        ]
      );
    },
    [cancelRequest, t]
  );

  const handleAcceptOffer = useCallback(
    async (offer: LessonOffer) => {
      Alert.alert(
        t("student.offers.acceptConfirmTitle"),
        t("student.offers.acceptConfirmMessage", {
          date: format(parseISO(offer.requested_start), "EEEE, d. MMMM", { locale: de }),
          time: format(parseISO(offer.requested_start), "HH:mm"),
        }),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("student.offers.accept"),
            onPress: async () => {
              setProcessingOfferId(offer.id);
              setProcessingAction("accept");
              try {
                await acceptOffer(offer.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert(t("common.success"), t("student.offers.acceptSuccessMessage"));
              } catch (err) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Alert.alert(
                  t("common.error"),
                  err instanceof Error ? err.message : t("common.error")
                );
              } finally {
                setProcessingOfferId(null);
                setProcessingAction(null);
              }
            },
          },
        ]
      );
    },
    [acceptOffer, t]
  );

  const handleDeclineOffer = useCallback(
    async (offer: LessonOffer) => {
      Alert.alert(
        t("student.offers.declineConfirmTitle"),
        t("student.offers.declineConfirmMessage"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("student.offers.decline"),
            style: "destructive",
            onPress: async () => {
              setProcessingOfferId(offer.id);
              setProcessingAction("decline");
              try {
                await declineOffer(offer.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch (err) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Alert.alert(
                  t("common.error"),
                  err instanceof Error ? err.message : t("common.error")
                );
              } finally {
                setProcessingOfferId(null);
                setProcessingAction(null);
              }
            },
          },
        ]
      );
    },
    [declineOffer, t]
  );

  const handleApproveReschedule = useCallback(
    async (request: RescheduleRequest) => {
      Alert.alert(
        t("student.reschedule.approveConfirmTitle"),
        t("student.reschedule.approveConfirmMessage", {
          date: format(parseISO(request.requested_start), "EEEE, d. MMMM", { locale: de }),
          time: format(parseISO(request.requested_start), "HH:mm"),
        }),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("student.reschedule.approve"),
            onPress: async () => {
              setProcessingRescheduleId(request.id);
              setProcessingRescheduleAction("approve");
              try {
                await approveReschedule(request.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert(t("common.success"), t("student.reschedule.approveSuccessMessage"));
              } catch (err) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Alert.alert(
                  t("common.error"),
                  err instanceof Error ? err.message : t("common.error")
                );
              } finally {
                setProcessingRescheduleId(null);
                setProcessingRescheduleAction(null);
              }
            },
          },
        ]
      );
    },
    [approveReschedule, t]
  );

  const handleRejectReschedule = useCallback(
    async (request: RescheduleRequest) => {
      Alert.alert(
        t("student.reschedule.rejectConfirmTitle"),
        t("student.reschedule.rejectConfirmMessage"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("student.reschedule.reject"),
            style: "destructive",
            onPress: async () => {
              setProcessingRescheduleId(request.id);
              setProcessingRescheduleAction("reject");
              try {
                await rejectReschedule(request.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch (err) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Alert.alert(
                  t("common.error"),
                  err instanceof Error ? err.message : t("common.error")
                );
              } finally {
                setProcessingRescheduleId(null);
                setProcessingRescheduleAction(null);
              }
            },
          },
        ]
      );
    },
    [rejectReschedule, t]
  );

  const handleApproveAdminRequest = useCallback(
    async (request: AdminRequest) => {
      Alert.alert(
        t("student.adminRequests.approveConfirmTitle"),
        t("student.adminRequests.approveConfirmMessage", {
          date: format(parseISO(request.requested_start), "EEEE, d. MMMM", { locale: de }),
          time: format(parseISO(request.requested_start), "HH:mm"),
        }),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("student.adminRequests.approve"),
            onPress: async () => {
              setProcessingAdminRequestId(request.id);
              setProcessingAdminAction("approve");
              try {
                await approveAdminRequest(request.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert(t("common.success"), t("student.adminRequests.approveSuccessMessage"));
              } catch (err) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Alert.alert(
                  t("common.error"),
                  err instanceof Error ? err.message : t("common.error")
                );
              } finally {
                setProcessingAdminRequestId(null);
                setProcessingAdminAction(null);
              }
            },
          },
        ]
      );
    },
    [approveAdminRequest, t]
  );

  const handleRejectAdminRequest = useCallback(
    async (request: AdminRequest) => {
      Alert.alert(
        t("student.adminRequests.rejectConfirmTitle"),
        t("student.adminRequests.rejectConfirmMessage"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("student.adminRequests.reject"),
            style: "destructive",
            onPress: async () => {
              setProcessingAdminRequestId(request.id);
              setProcessingAdminAction("reject");
              try {
                await rejectAdminRequest(request.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch (err) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Alert.alert(
                  t("common.error"),
                  err instanceof Error ? err.message : t("common.error")
                );
              } finally {
                setProcessingAdminRequestId(null);
                setProcessingAdminAction(null);
              }
            },
          },
        ]
      );
    },
    [rejectAdminRequest, t]
  );

  const handleBookNow = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/booking" as never);
  }, []);

  // Loading state
  if (isLoading && !refreshing) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBack}>
            <ArrowLeft size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>{t("student.requestsOffers.title")}</Text>
          <View style={styles.headerRight} />
        </View>
        <View style={styles.tabsContainerSkeleton}>
          <SkeletonBox width={TAB_WIDTH} height={44} borderRadius={12} />
          <SkeletonBox width={TAB_WIDTH} height={44} borderRadius={12} />
          <SkeletonBox width={TAB_WIDTH} height={44} borderRadius={12} />
        </View>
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
      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerAnim }]}>
        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
          onPress={handleBack}
        >
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("student.requestsOffers.title")}</Text>
        <View style={styles.headerRight}>
          {pendingCount > 0 && (
            <View style={styles.totalBadge}>
              <Text style={styles.totalBadgeText}>{pendingCount}</Text>
            </View>
          )}
        </View>
      </Animated.View>

      {/* Tabs */}
      <Animated.View style={[styles.tabsContainer, { opacity: tabsAnim }]}>
        <View style={styles.tabsBackground}>
          <Animated.View
            style={[
              styles.tabIndicator,
              {
                width: TAB_WIDTH,
                transform: [
                  {
                    translateX: tabIndicatorAnim.interpolate({
                      inputRange: [0, 1, 2],
                      outputRange: [0, TAB_WIDTH, TAB_WIDTH * 2],
                    }),
                  },
                ],
              },
            ]}
          />
          <TabButton
            tab="requests"
            activeTab={activeTab}
            count={requests.length + adminRequests.length}
            icon={Send}
            label={t("student.requestsOffers.tabs.requests")}
            onPress={() => handleTabPress("requests")}
          />
          <TabButton
            tab="offers"
            activeTab={activeTab}
            count={offers.length}
            icon={Gift}
            label={t("student.requestsOffers.tabs.offers")}
            onPress={() => handleTabPress("offers")}
          />
          <TabButton
            tab="reschedules"
            activeTab={activeTab}
            count={rescheduleRequests.length}
            icon={RefreshCw}
            label={t("student.requestsOffers.tabs.reschedules")}
            onPress={() => handleTabPress("reschedules")}
          />
        </View>
      </Animated.View>

      {/* Date Filter */}
      <Animated.View style={[styles.dateFilterSection, { opacity: headerAnim }]}>
        <View style={styles.dateFilterHeader}>
          <View style={styles.dateFilterLabelRow}>
            <Calendar size={16} color={colors.textSecondary} />
            <Text style={styles.dateFilterLabel}>{t("student.requestsOffers.filterByDate")}</Text>
          </View>
          <Animated.View
            style={clearButtonAnimatedStyles}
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
            const itemCount = getItemCountForDate(date);
            const hasItems = itemCount > 0;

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
                {hasItems && (
                  <View
                    style={[styles.dateRequestDot, isSelected && styles.dateRequestDotSelected]}
                  />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
        <Animated.View
          style={[styles.selectedDateBanner, selectedDateBannerStyles]}
          pointerEvents={selectedDate ? "auto" : "none"}
        >
          {selectedDate && (
            <>
              <Text style={styles.selectedDateText}>
                {format(selectedDate, "EEEE, d. MMMM", { locale: de })}
              </Text>
              <Text style={styles.selectedDateCount}>
                {activeTab === "requests" && (
                  <>
                    {filteredRequests.length + filteredAdminRequests.length}{" "}
                    {filteredRequests.length + filteredAdminRequests.length === 1
                      ? t("student.requestsOffers.item")
                      : t("student.requestsOffers.items")}
                  </>
                )}
                {activeTab === "offers" && (
                  <>
                    {filteredOffers.length}{" "}
                    {filteredOffers.length === 1
                      ? t("student.requestsOffers.item")
                      : t("student.requestsOffers.items")}
                  </>
                )}
                {activeTab === "reschedules" && (
                  <>
                    {filteredReschedules.length}{" "}
                    {filteredReschedules.length === 1
                      ? t("student.requestsOffers.item")
                      : t("student.requestsOffers.items")}
                  </>
                )}
              </Text>
            </>
          )}
        </Animated.View>
      </Animated.View>

      {/* Status Tabs (Pending | Approved | Rejected | Expired) */}
      <Animated.View style={[styles.statusTabsContainer, { opacity: tabsAnim }]}>
        <View style={styles.statusTabsWrapper}>
          <Animated.View
            style={[
              styles.statusTabIndicator,
              {
                width: statusTabWidth,
                transform: [{ translateX: statusIndicatorTranslateX }],
              },
            ]}
          />
          {statusTabs.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeStatusTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[styles.statusTab, { width: statusTabWidth }]}
                onPress={() => handleStatusTabPress(tab.key)}
              >
                <TabIcon size={20} color={isActive ? colors.primary : colors.textSecondary} />
                {tab.count > 0 && (
                  <View
                    style={[
                      styles.statusTabBadge,
                      { backgroundColor: isActive ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    <Text style={styles.statusTabBadgeText}>
                      {tab.count > 99 ? "99+" : tab.count}
                    </Text>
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
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {refreshing ? (
            <RefreshingSkeleton tab={activeTab} />
          ) : activeTab === "requests" ? (
            <>
              {/* Show both student requests and admin/school requests */}
              <RequestsContent
                requests={filteredRequests}
                contentAnim={contentAnim}
                onCancel={handleCancelRequest}
                onBookNow={handleBookNow}
                hasAdminRequests={filteredAdminRequests.length > 0}
                activeStatusTab={activeStatusTab}
              />
              <AdminContent
                requests={filteredAdminRequests}
                contentAnim={contentAnim}
                processingId={processingAdminRequestId}
                processingAction={processingAdminAction}
                onApprove={handleApproveAdminRequest}
                onReject={handleRejectAdminRequest}
                hasStudentRequests={filteredRequests.length > 0}
              />
            </>
          ) : activeTab === "offers" ? (
            <OffersContent
              offers={filteredOffers}
              contentAnim={contentAnim}
              processingOfferId={processingOfferId}
              processingAction={processingAction}
              onAccept={handleAcceptOffer}
              onDecline={handleDeclineOffer}
              activeStatusTab={activeStatusTab}
            />
          ) : (
            <ReschedulesContent
              requests={filteredReschedules}
              contentAnim={contentAnim}
              processingId={processingRescheduleId}
              processingAction={processingRescheduleAction}
              onApprove={handleApproveReschedule}
              onReject={handleRejectReschedule}
              activeStatusTab={activeStatusTab}
            />
          )}
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

// Sub-components for better organization
interface TabButtonProps {
  tab: TabType;
  activeTab: TabType;
  count: number;
  icon: React.ComponentType<{ size: number; color: string }>;
  label: string;
  onPress: () => void;
}

function TabButton({ tab, activeTab, count, icon: Icon, label, onPress }: TabButtonProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const isActive = tab === activeTab;

  return (
    <Pressable style={[styles.tab, { width: TAB_WIDTH }]} onPress={onPress}>
      <Icon size={16} color={isActive ? "#FFFFFF" : colors.textSecondary} />
      <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{label}</Text>
      {count > 0 && (
        <View style={[styles.tabBadge, isActive && styles.tabBadgeActive]}>
          <Text style={[styles.tabBadgeText, isActive && styles.tabBadgeTextActive]}>{count}</Text>
        </View>
      )}
    </Pressable>
  );
}

function RefreshingSkeleton({ tab }: { tab: TabType }) {
  const Skeleton =
    tab === "requests"
      ? RequestCardSkeleton
      : tab === "offers"
        ? OfferCardSkeleton
        : RescheduleCardSkeleton;
  return (
    <>
      <Skeleton />
      <Skeleton />
    </>
  );
}

interface RequestsContentProps {
  requests: BookingRequest[];
  contentAnim: Animated.Value;
  onCancel: (request: BookingRequest) => void;
  onBookNow: () => void;
  /** If true, skip empty state (used when admin requests will be shown separately) */
  hasAdminRequests?: boolean;
  /** Active status filter tab */
  activeStatusTab: StatusTabType;
}

function RequestsContent({
  requests,
  contentAnim,
  onCancel,
  onBookNow,
  hasAdminRequests = false,
  activeStatusTab,
}: RequestsContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Get status-specific empty state content
  const getEmptyStateContent = () => {
    switch (activeStatusTab) {
      case "pending":
        return {
          icon: <Clock size={48} color={colors.textSecondary} />,
          title: t("student.requestsOffers.requestsEmpty"),
          description: t("student.requests.noRequestsDesc"),
          showBookButton: true,
        };
      case "approved":
        return {
          icon: <CheckCircle size={48} color={colors.success} />,
          title: t("student.requestsOffers.noApprovedRequests"),
          description: t("student.requestsOffers.noApprovedRequestsDesc"),
          showBookButton: false,
        };
      case "rejected":
        return {
          icon: <XCircle size={48} color={colors.textSecondary} />,
          title: t("student.requestsOffers.noRejectedRequests"),
          description: t("student.requestsOffers.noRejectedRequestsDesc"),
          showBookButton: false,
        };
      case "expired":
        return {
          icon: <Archive size={48} color={colors.textSecondary} />,
          title: t("student.requestsOffers.noExpiredRequests"),
          description: t("student.requestsOffers.noExpiredRequestsDesc"),
          showBookButton: false,
        };
    }
  };

  // Show empty state only if no student requests AND no admin requests
  if (requests.length === 0 && !hasAdminRequests) {
    const emptyContent = getEmptyStateContent();
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon={emptyContent.icon}
          title={emptyContent.title}
          description={emptyContent.description}
          asCard={false}
        />
        {emptyContent.showBookButton && (
          <Pressable
            style={({ pressed }) => [styles.bookButton, pressed && styles.buttonPressed]}
            onPress={onBookNow}
          >
            <Send size={18} color="#FFFFFF" />
            <Text style={styles.bookButtonText}>{t("student.requests.bookNow")}</Text>
          </Pressable>
        )}
      </View>
    );
  }

  // If no student requests but has admin requests, just return null (admin content will show)
  if (requests.length === 0) {
    return null;
  }

  return (
    <>
      {requests.map((request, index) => (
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
          <StudentRequestCard
            request={request}
            onCancel={request.status === "PENDING" ? () => onCancel(request) : undefined}
          />
        </Animated.View>
      ))}
    </>
  );
}

interface OffersContentProps {
  offers: LessonOffer[];
  contentAnim: Animated.Value;
  processingOfferId: string | null;
  processingAction: "accept" | "decline" | null;
  onAccept: (offer: LessonOffer) => void;
  onDecline: (offer: LessonOffer) => void;
  /** Active status filter tab */
  activeStatusTab: StatusTabType;
}

function OffersContent({
  offers,
  contentAnim,
  processingOfferId,
  processingAction,
  onAccept,
  onDecline,
  activeStatusTab,
}: OffersContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Get status-specific empty state content
  const getEmptyStateContent = () => {
    switch (activeStatusTab) {
      case "pending":
        return {
          icon: <Gift size={48} color={colors.textSecondary} />,
          title: t("student.requestsOffers.offersEmpty"),
          description: t("student.offers.noOffersDesc"),
        };
      case "approved":
        return {
          icon: <CheckCircle size={48} color={colors.success} />,
          title: t("student.requestsOffers.noApprovedOffers"),
          description: t("student.requestsOffers.noApprovedOffersDesc"),
        };
      case "rejected":
        return {
          icon: <XCircle size={48} color={colors.textSecondary} />,
          title: t("student.requestsOffers.noRejectedOffers"),
          description: t("student.requestsOffers.noRejectedOffersDesc"),
        };
      case "expired":
        return {
          icon: <Archive size={48} color={colors.textSecondary} />,
          title: t("student.requestsOffers.noExpiredOffers"),
          description: t("student.requestsOffers.noExpiredOffersDesc"),
        };
    }
  };

  if (offers.length === 0) {
    const emptyContent = getEmptyStateContent();
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon={emptyContent.icon}
          title={emptyContent.title}
          description={emptyContent.description}
          asCard={false}
        />
      </View>
    );
  }

  return (
    <>
      <View style={styles.infoBanner}>
        <Gift size={18} color={colors.primary} />
        <Text style={styles.infoBannerText}>{t("student.offers.infoBanner")}</Text>
      </View>
      {offers.map((offer, index) => (
        <Animated.View
          key={offer.id}
          style={{
            opacity: contentAnim,
            transform: [
              {
                translateY: contentAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20 + index * 10, 0],
                }),
              },
            ],
          }}
        >
          <OfferCard
            offer={offer}
            onAccept={() => onAccept(offer)}
            onDecline={() => onDecline(offer)}
            isAccepting={processingOfferId === offer.id && processingAction === "accept"}
            isDeclining={processingOfferId === offer.id && processingAction === "decline"}
          />
        </Animated.View>
      ))}
    </>
  );
}

interface ReschedulesContentProps {
  requests: RescheduleRequest[];
  contentAnim: Animated.Value;
  processingId: string | null;
  processingAction: "approve" | "reject" | null;
  onApprove: (request: RescheduleRequest) => void;
  onReject: (request: RescheduleRequest) => void;
  /** Active status filter tab */
  activeStatusTab: StatusTabType;
}

function ReschedulesContent({
  requests,
  contentAnim,
  processingId,
  processingAction,
  onApprove,
  onReject,
  activeStatusTab,
}: ReschedulesContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Get status-specific empty state content
  const getEmptyStateContent = () => {
    switch (activeStatusTab) {
      case "pending":
        return {
          icon: <RefreshCw size={48} color={colors.textSecondary} />,
          title: t("student.requestsOffers.reschedulesEmpty"),
          description: t("student.reschedule.noReschedulesDesc"),
        };
      case "approved":
        return {
          icon: <CheckCircle size={48} color={colors.success} />,
          title: t("student.requestsOffers.noApprovedReschedules"),
          description: t("student.requestsOffers.noApprovedReschedulesDesc"),
        };
      case "rejected":
        return {
          icon: <XCircle size={48} color={colors.textSecondary} />,
          title: t("student.requestsOffers.noRejectedReschedules"),
          description: t("student.requestsOffers.noRejectedReschedulesDesc"),
        };
      case "expired":
        return {
          icon: <Archive size={48} color={colors.textSecondary} />,
          title: t("student.requestsOffers.noExpiredReschedules"),
          description: t("student.requestsOffers.noExpiredReschedulesDesc"),
        };
    }
  };

  if (requests.length === 0) {
    const emptyContent = getEmptyStateContent();
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon={emptyContent.icon}
          title={emptyContent.title}
          description={emptyContent.description}
          asCard={false}
        />
      </View>
    );
  }

  return (
    <>
      <View style={styles.infoBanner}>
        <RefreshCw size={18} color={colors.warning} />
        <Text style={[styles.infoBannerText, { color: colors.warning }]}>
          {t("student.reschedule.infoBanner")}
        </Text>
      </View>
      {requests.map((request, index) => (
        <Animated.View
          key={request.id}
          style={{
            opacity: contentAnim,
            transform: [
              {
                translateY: contentAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20 + index * 10, 0],
                }),
              },
            ],
          }}
        >
          <RescheduleCard
            request={request}
            onApprove={() => onApprove(request)}
            onReject={() => onReject(request)}
            isApproving={processingId === request.id && processingAction === "approve"}
            isRejecting={processingId === request.id && processingAction === "reject"}
          />
        </Animated.View>
      ))}
    </>
  );
}

// Admin content interface
interface AdminContentProps {
  requests: AdminRequest[];
  contentAnim: Animated.Value;
  processingId: string | null;
  processingAction: "approve" | "reject" | null;
  onApprove: (request: AdminRequest) => void;
  onReject: (request: AdminRequest) => void;
  /** If true, skip empty state (used when student requests are shown in same tab) */
  hasStudentRequests?: boolean;
}

function AdminContent({
  requests,
  contentAnim,
  processingId,
  processingAction,
  onApprove,
  onReject,
  hasStudentRequests: _hasStudentRequests = false,
}: AdminContentProps) {
  const styles = useScreenStyles();
  const cardStyles = useAdminCardStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Don't show empty state if admin requests are empty but student requests exist
  // The RequestsContent component handles the overall empty state
  if (requests.length === 0) {
    return null;
  }

  // Helper to get approval status display
  const getApprovalStatus = (request: AdminRequest) => {
    const statuses = [];
    if (request.requires_instructor_approval) {
      statuses.push({
        label: t("student.adminRequests.instructorApproval"),
        approved: !!request.instructor_approved_at,
      });
    }
    if (request.requires_student_approval) {
      statuses.push({
        label: t("student.adminRequests.yourApproval"),
        approved: !!request.student_approved_at,
      });
    }
    return statuses;
  };

  return (
    <>
      <View style={styles.infoBanner}>
        <ShieldCheck size={18} color={colors.info} />
        <Text style={[styles.infoBannerText, { color: colors.info }]}>
          {t("student.adminRequests.infoBanner")}
        </Text>
      </View>
      {requests.map((request, index) => (
        <Animated.View
          key={request.id}
          style={{
            opacity: contentAnim,
            transform: [
              {
                translateY: contentAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20 + index * 10, 0],
                }),
              },
            ],
          }}
        >
          <View style={cardStyles.card}>
            {/* Header */}
            <View style={cardStyles.cardHeader}>
              <View style={cardStyles.adminBadge}>
                <ShieldCheck size={14} color={colors.info} />
                <Text style={cardStyles.adminBadgeText}>
                  {t("student.adminRequests.adminCreated")}
                </Text>
              </View>
              <View style={cardStyles.statusBadge}>
                <Clock size={12} color={colors.warning} />
                <Text style={cardStyles.statusText}>{t("student.adminRequests.pending")}</Text>
              </View>
            </View>

            {/* Lesson info */}
            <View style={cardStyles.cardBody}>
              <View style={cardStyles.infoRow}>
                <Calendar size={16} color={colors.textSecondary} />
                <Text style={cardStyles.infoText}>
                  {format(parseISO(request.requested_start), "EEEE, d. MMMM yyyy", { locale: de })}
                </Text>
              </View>
              <View style={cardStyles.infoRow}>
                <Clock size={16} color={colors.textSecondary} />
                <Text style={cardStyles.infoText}>
                  {format(parseISO(request.requested_start), "HH:mm")} -{" "}
                  {format(parseISO(request.requested_end), "HH:mm")}
                </Text>
              </View>
              {request.lesson_type && (
                <Text style={cardStyles.lessonType}>{request.lesson_type}</Text>
              )}
              {request.notes && <Text style={cardStyles.notes}>{request.notes}</Text>}

              {/* Price */}
              {request.price !== null && request.price !== undefined && (
                <View style={cardStyles.priceRow}>
                  <Text style={cardStyles.priceLabel}>{t("student.adminRequests.price")}</Text>
                  <Text style={cardStyles.priceValue}>{Number(request.price).toFixed(2)} €</Text>
                </View>
              )}
            </View>

            {/* Approval status */}
            <View style={cardStyles.approvalSection}>
              {getApprovalStatus(request).map((status, idx) => (
                <View key={idx} style={cardStyles.approvalRow}>
                  {status.approved ? (
                    <CheckCircle size={16} color={colors.success} />
                  ) : (
                    <Clock size={16} color={colors.warning} />
                  )}
                  <Text
                    style={[
                      cardStyles.approvalText,
                      status.approved && cardStyles.approvalTextDone,
                    ]}
                  >
                    {status.label}
                  </Text>
                </View>
              ))}
            </View>

            {/* Actions - only show if student hasn't approved yet */}
            {!request.student_approved_at && (
              <View style={cardStyles.cardActions}>
                <Pressable
                  style={({ pressed }) => [
                    cardStyles.rejectButton,
                    pressed && styles.buttonPressed,
                    processingId === request.id &&
                      processingAction === "reject" &&
                      cardStyles.buttonDisabled,
                  ]}
                  onPress={() => onReject(request)}
                  disabled={processingId === request.id}
                >
                  <XCircle size={18} color={colors.error} />
                  <Text style={cardStyles.rejectButtonText}>
                    {processingId === request.id && processingAction === "reject"
                      ? t("common.loading")
                      : t("student.adminRequests.reject")}
                  </Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    cardStyles.approveButton,
                    pressed && styles.buttonPressed,
                    processingId === request.id &&
                      processingAction === "approve" &&
                      cardStyles.buttonDisabled,
                  ]}
                  onPress={() => onApprove(request)}
                  disabled={processingId === request.id}
                >
                  <CheckCircle size={18} color="#FFFFFF" />
                  <Text style={cardStyles.approveButtonText}>
                    {processingId === request.id && processingAction === "approve"
                      ? t("common.loading")
                      : t("student.adminRequests.approve")}
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Show waiting message if student approved but waiting for instructor */}
            {request.student_approved_at &&
              !request.instructor_approved_at &&
              request.requires_instructor_approval && (
                <View style={cardStyles.waitingBanner}>
                  <Clock size={16} color={colors.info} />
                  <Text style={cardStyles.waitingText}>
                    {t("student.adminRequests.waitingForInstructor")}
                  </Text>
                </View>
              )}
          </View>
        </Animated.View>
      ))}
    </>
  );
}

const useAdminCardStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  adminBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.info + "15",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  adminBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.info,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.warning + "15",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.warning,
  },
  cardBody: {
    gap: 8,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "500",
  },
  lessonType: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  notes: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: "italic",
    marginTop: 4,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  priceLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.primary,
  },
  approvalSection: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    gap: 8,
    marginBottom: 12,
  },
  approvalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  approvalText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  approvalTextDone: {
    color: colors.success,
  },
  cardActions: {
    flexDirection: "row",
    gap: 12,
  },
  rejectButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.error + "15",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.error + "30",
  },
  rejectButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.error,
  },
  approveButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.success,
    paddingVertical: 12,
    borderRadius: 12,
  },
  approveButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  waitingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.info + "15",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  waitingText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.info,
  },
}));

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  headerRight: {
    width: 40,
    alignItems: "flex-end",
  },
  totalBadge: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 28,
    alignItems: "center",
  },
  totalBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  tabsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  tabsContainerSkeleton: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  tabsBackground: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 4,
  },
  tabIndicator: {
    position: "absolute",
    top: 4,
    left: 4,
    height: 44,
    backgroundColor: colors.primary,
    borderRadius: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    zIndex: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  tabBadge: {
    backgroundColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: "center",
  },
  tabBadgeActive: {
    backgroundColor: "rgba(255, 255, 255, 0.25)",
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  tabBadgeTextActive: {
    color: "#FFFFFF",
  },

  // Date Filter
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

  // Status Tabs (Pending | Approved | Rejected | Expired)
  statusTabsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  statusTabsWrapper: {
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
  statusTabIndicator: {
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
  statusTab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 4,
    zIndex: 1,
  },
  statusTabBadge: {
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  statusTabBadgeText: {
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
    paddingTop: 60,
  },
  bookButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 24,
  },
  bookButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.primary + "12",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary + "25",
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    color: colors.primary,
    lineHeight: 18,
  },
}));
