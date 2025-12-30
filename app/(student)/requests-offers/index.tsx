/**
 * Student Requests & Offers Screen
 * Combined screen with three tabs:
 * - My Requests: Booking requests the student made to instructors
 * - Offers: Lesson offers from instructors that the student can accept/decline
 * - Reschedules: Reschedule requests from instructors that need student approval
 */

import { useState, useCallback, useRef, useEffect } from "react";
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
import { ArrowLeft, CalendarX, Send, Gift, RefreshCw } from "lucide-react-native";
import { format, parseISO } from "date-fns";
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
import type { BookingRequest, LessonOffer } from "@/types/booking";
import type { RescheduleRequest } from "@/api/booking.api";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const TAB_COUNT = 3;
const TAB_WIDTH = (SCREEN_WIDTH - 48) / TAB_COUNT;

type TabType = "requests" | "offers" | "reschedules";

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
    return "requests";
  };

  // State - initialize from query param if present
  const [activeTab, setActiveTab] = useState<TabType>(getInitialTab());
  const [refreshing, setRefreshing] = useState(false);
  const [processingOfferId, setProcessingOfferId] = useState<string | null>(null);
  const [processingAction, setProcessingAction] = useState<"accept" | "decline" | null>(null);
  const [processingRescheduleId, setProcessingRescheduleId] = useState<string | null>(null);
  const [processingRescheduleAction, setProcessingRescheduleAction] = useState<
    "approve" | "reject" | null
  >(null);

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const tabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;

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

  const isLoading = isLoadingRequests || isLoadingOffers || isLoadingReschedules;
  const totalCount = requests.length + offers.length + rescheduleRequests.length;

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

  // Handlers
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Promise.all([refetchRequests(), refetchOffers(), refetchReschedules()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchRequests, refetchOffers, refetchReschedules]);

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
      }
    },
    [activeTab]
  );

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
          {totalCount > 0 && (
            <View style={styles.totalBadge}>
              <Text style={styles.totalBadgeText}>{totalCount}</Text>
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
            count={requests.length}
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
            <RequestsContent
              requests={requests}
              contentAnim={contentAnim}
              onCancel={handleCancelRequest}
              onBookNow={handleBookNow}
            />
          ) : activeTab === "offers" ? (
            <OffersContent
              offers={offers}
              contentAnim={contentAnim}
              processingOfferId={processingOfferId}
              processingAction={processingAction}
              onAccept={handleAcceptOffer}
              onDecline={handleDeclineOffer}
            />
          ) : (
            <ReschedulesContent
              requests={rescheduleRequests}
              contentAnim={contentAnim}
              processingId={processingRescheduleId}
              processingAction={processingRescheduleAction}
              onApprove={handleApproveReschedule}
              onReject={handleRejectReschedule}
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
}

function RequestsContent({ requests, contentAnim, onCancel, onBookNow }: RequestsContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  if (requests.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon={<CalendarX size={48} color={colors.textSecondary} />}
          title={t("student.requestsOffers.requestsEmpty")}
          description={t("student.requests.noRequestsDesc")}
          asCard={false}
        />
        <Pressable
          style={({ pressed }) => [styles.bookButton, pressed && styles.buttonPressed]}
          onPress={onBookNow}
        >
          <Send size={18} color="#FFFFFF" />
          <Text style={styles.bookButtonText}>{t("student.requests.bookNow")}</Text>
        </Pressable>
      </View>
    );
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
}

function OffersContent({
  offers,
  contentAnim,
  processingOfferId,
  processingAction,
  onAccept,
  onDecline,
}: OffersContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  if (offers.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon={<Gift size={48} color={colors.textSecondary} />}
          title={t("student.requestsOffers.offersEmpty")}
          description={t("student.offers.noOffersDesc")}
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
}

function ReschedulesContent({
  requests,
  contentAnim,
  processingId,
  processingAction,
  onApprove,
  onReject,
}: ReschedulesContentProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  if (requests.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon={<RefreshCw size={48} color={colors.textSecondary} />}
          title={t("student.requestsOffers.reschedulesEmpty")}
          description={t("student.reschedule.noReschedulesDesc")}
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
