/**
 * Student Requests Screen
 * Displays booking requests with status filters, animations, and swipe gestures
 * Creative design with smooth transitions and intuitive navigation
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  ArrowLeft,
  Clock,
  CheckCircle,
  XCircle,
  Archive,
  CalendarX,
  Send,
  Calendar,
  X,
} from "lucide-react-native";
import { format, parseISO, isSameDay, addDays, startOfDay } from "date-fns";
import { de } from "date-fns/locale";
import * as Haptics from "expo-haptics";
import Toast from "react-native-toast-message";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import { EmptyState, Skeleton, SkeletonText, SkeletonBox } from "@/components/ui";
import { StudentRequestCard } from "@/components/student";
import { useStudentRequests } from "@/hooks/useStudentRequests";
import type { BookingRequest } from "@/types/booking";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type TabType = "all" | "pending" | "approved" | "rejected" | "expired";

// Skeleton card component
function RequestCardSkeleton() {
  const styles = useScreenStyles();

  return (
    <View style={styles.skeletonCard}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
        <SkeletonBox width={80} height={20} borderRadius={10} />
        <SkeletonBox width={50} height={20} borderRadius={10} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <SkeletonBox width={80} height={24} borderRadius={12} />
        <SkeletonText width={50} height={14} />
      </View>
      <SkeletonText width="80%" height={14} style={{ marginBottom: 8 }} />
      <SkeletonText width="60%" height={14} style={{ marginBottom: 12 }} />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: "#eee",
        }}
      >
        <Skeleton circle height={32} />
        <View style={{ marginLeft: 12 }}>
          <SkeletonText width={60} height={10} style={{ marginBottom: 4 }} />
          <SkeletonText width={100} height={14} />
        </View>
      </View>
    </View>
  );
}

// Stats pill component
function StatsPill({
  icon: Icon,
  count,
  label,
  color,
  isActive,
  onPress,
}: {
  icon: typeof Clock;
  count: number;
  label: string;
  color: string;
  isActive: boolean;
  onPress: () => void;
}) {
  const { colors } = useStyles();
  const styles = useScreenStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
      <Animated.View
        style={[
          styles.statsPill,
          {
            backgroundColor: isActive ? color + "20" : colors.surface,
            borderColor: isActive ? color : colors.border,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Icon size={16} color={isActive ? color : colors.textSecondary} />
        <Text style={[styles.statsPillCount, { color: isActive ? color : colors.text }]}>
          {count}
        </Text>
        <Text style={[styles.statsPillLabel, { color: isActive ? color : colors.textSecondary }]}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export default function StudentRequestsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const dateScrollRef = useRef<ScrollView>(null);

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const filtersAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const clearButtonAnim = useRef(new Animated.Value(0)).current;

  // Fetch requests
  const {
    requests,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    expiredRequests,
    cancelledRequests,
    isLoading,
    refetch,
    cancel,
  } = useStudentRequests();

  // Animate clear button in/out
  useEffect(() => {
    Animated.spring(clearButtonAnim, {
      toValue: selectedDate ? 1 : 0,
      tension: 300,
      friction: 20,
      useNativeDriver: true,
    }).start();
  }, [selectedDate, clearButtonAnim]);

  // Run entrance animations
  useEffect(() => {
    const animations = [headerAnim, statsAnim, filtersAnim, contentAnim];
    const createFadeIn = (anim: Animated.Value, delay: number) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      });

    Animated.parallel(animations.map((anim, index) => createFadeIn(anim, index * 80))).start();
  }, [headerAnim, statsAnim, filtersAnim, contentAnim]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleTabPress = (tab: TabType) => {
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
    setActiveTab(tab);
  };

  const handleCancelRequest = async (request: BookingRequest) => {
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
              await cancel(request.id);
              Toast.show({
                type: "success",
                text1: t("student.requests.requestCancelled"),
                position: "bottom",
              });
            } catch {
              Toast.show({
                type: "error",
                text1: t("student.requests.cancelFailed"),
                position: "bottom",
              });
            }
          },
        },
      ]
    );
  };

  // Generate date range (next 14 days)
  const dateRange = useMemo(() => {
    const days: Date[] = [];
    const today = startOfDay(new Date());
    for (let i = 0; i < 14; i++) {
      days.push(addDays(today, i));
    }
    return days;
  }, []);

  // Get day short name
  const getDayShort = (date: Date): string => {
    const days = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
    return days[date.getDay()] || "";
  };

  const isToday = (date: Date): boolean => isSameDay(date, new Date());

  // Get base requests for current tab
  const getBaseRequests = useCallback((): BookingRequest[] => {
    switch (activeTab) {
      case "pending":
        return pendingRequests;
      case "approved":
        return approvedRequests;
      case "rejected":
        return rejectedRequests;
      case "expired":
        return [...expiredRequests, ...cancelledRequests];
      case "all":
      default:
        return requests;
    }
  }, [
    activeTab,
    requests,
    pendingRequests,
    approvedRequests,
    rejectedRequests,
    expiredRequests,
    cancelledRequests,
  ]);

  // Filter by date
  const currentRequests = useMemo(() => {
    const baseRequests = getBaseRequests();
    if (!selectedDate) return baseRequests;

    return baseRequests.filter((request) => {
      const requestDate = parseISO(request.requested_start);
      return isSameDay(requestDate, selectedDate);
    });
  }, [getBaseRequests, selectedDate]);

  // Get pending requests count for date dots
  const getRequestCountForDate = useCallback(
    (date: Date): number => {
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
      setSelectedDate(null);
    } else {
      setSelectedDate(date);
    }
  };

  // Clear date filter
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

  // Stats configuration
  const stats = [
    {
      key: "pending" as TabType,
      icon: Clock,
      count: pendingRequests.length,
      label: t("student.requests.pending"),
      color: colors.warning,
    },
    {
      key: "approved" as TabType,
      icon: CheckCircle,
      count: approvedRequests.length,
      label: t("student.requests.approved"),
      color: colors.success,
    },
    {
      key: "rejected" as TabType,
      icon: XCircle,
      count: rejectedRequests.length,
      label: t("student.requests.rejected"),
      color: colors.error,
    },
    {
      key: "expired" as TabType,
      icon: Archive,
      count: expiredRequests.length + cancelledRequests.length,
      label: t("student.requests.expired"),
      color: colors.textSecondary,
    },
  ];

  // Loading skeleton
  if (isLoading && !refreshing) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBack}>
            <ArrowLeft size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>{t("student.requests.title")}</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Stats Skeleton */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsContainer}>
          <View style={styles.statsContent}>
            {[1, 2, 3, 4].map((i) => (
              <SkeletonBox key={i} width={90} height={70} borderRadius={16} />
            ))}
          </View>
        </ScrollView>

        {/* Content Skeleton */}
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
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.7 }]}
          onPress={handleBack}
        >
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("student.requests.title")}</Text>
        <View style={styles.headerRight}>
          {requests.length > 0 && (
            <View style={styles.totalBadge}>
              <Text style={styles.totalBadgeText}>{requests.length}</Text>
            </View>
          )}
        </View>
      </Animated.View>

      {/* Stats Pills */}
      <Animated.View style={{ opacity: statsAnim }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsContent}
          style={styles.statsContainer}
        >
          <StatsPill
            icon={Send}
            count={requests.length}
            label={t("common.all")}
            color={colors.primary}
            isActive={activeTab === "all"}
            onPress={() => handleTabPress("all")}
          />
          {stats.map((stat) => (
            <StatsPill
              key={stat.key}
              icon={stat.icon}
              count={stat.count}
              label={stat.label}
              color={stat.color}
              isActive={activeTab === stat.key}
              onPress={() => handleTabPress(stat.key)}
            />
          ))}
        </ScrollView>
      </Animated.View>

      {/* Date Filter */}
      <Animated.View style={[styles.dateFilterSection, { opacity: filtersAnim }]}>
        <View style={styles.dateFilterHeader}>
          <View style={styles.dateFilterLabelRow}>
            <Calendar size={16} color={colors.textSecondary} />
            <Text style={styles.dateFilterLabel}>{t("student.requests.filterByDate")}</Text>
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
                  ? t("student.requests.request")
                  : t("student.requests.requestsPlural")}
              </Text>
            </>
          )}
        </Animated.View>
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
            <>
              <RequestCardSkeleton />
              <RequestCardSkeleton />
              <RequestCardSkeleton />
            </>
          ) : currentRequests.length === 0 ? (
            <View style={styles.emptyContainer}>
              <EmptyState
                icon={<CalendarX size={48} color={colors.textSecondary} />}
                title={t("student.requests.noRequests")}
                description={t("student.requests.noRequestsDesc")}
                asCard={false}
              />
              <Pressable
                style={({ pressed }) => [styles.bookButton, pressed && { opacity: 0.9 }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push("/booking" as never);
                }}
              >
                <Send size={18} color="#FFFFFF" />
                <Text style={styles.bookButtonText}>{t("student.requests.bookNow")}</Text>
              </Pressable>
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
                <StudentRequestCard
                  request={request}
                  onCancel={
                    request.status === "PENDING" ? () => handleCancelRequest(request) : undefined
                  }
                />
              </Animated.View>
            ))
          )}
        </ScrollView>
      </Animated.View>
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

  // Stats Pills
  statsContainer: {
    marginBottom: 12,
  },
  statsContent: {
    paddingHorizontal: 16,
    gap: 10,
    flexDirection: "row",
  },
  statsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  statsPillCount: {
    fontSize: 18,
    fontWeight: "700",
  },
  statsPillLabel: {
    fontSize: 12,
    fontWeight: "500",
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

  // Content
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
  skeletonCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
}));
