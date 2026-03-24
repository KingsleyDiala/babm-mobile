/**
 * Student Lesson Offers Screen
 * Displays lesson offers from instructors that the student can accept or decline
 */

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  Animated,
  Platform,
  UIManager,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Clock,
  CheckCircle,
  XCircle,
  Calendar,
  Car,
  MapPin,
  Gift,
  Euro,
  FileText,
} from "lucide-react-native";
import { format, parseISO, differenceInHours, differenceInMinutes } from "date-fns";
import { de } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles } from "@/styles";
import {
  EmptyState,
  Skeleton,
  SkeletonText,
  SkeletonBox,
  Avatar,
  BlurredHeaderScreen,
  BottomSheet,
  Button,
} from "@/components/ui";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useStudentLessonOffers } from "@/hooks/useStudentLessonOffers";
import { getLessonTypeLabel } from "@/types/booking";
import type { LessonOffer } from "@/types/booking";

// ============================================================================
// Platform Configuration
// ============================================================================

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Skeleton card component
function OfferCardSkeleton() {
  const styles = useScreenStyles();

  return (
    <View style={styles.skeletonCard}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
        <SkeletonBox width={100} height={24} borderRadius={12} />
        <SkeletonBox width={60} height={20} borderRadius={10} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <Skeleton circle height={44} />
        <View style={{ flex: 1 }}>
          <SkeletonText width={120} height={16} style={{ marginBottom: 4 }} />
          <SkeletonText width={80} height={12} />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
        <SkeletonBox width={100} height={32} borderRadius={8} />
        <SkeletonBox width={80} height={32} borderRadius={8} />
      </View>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <SkeletonBox width="48%" height={44} borderRadius={12} />
        <SkeletonBox width="48%" height={44} borderRadius={12} />
      </View>
    </View>
  );
}

// Format time remaining until expiry
function formatTimeRemaining(
  expiresAt: string,
  t: (key: string, options?: Record<string, string | number>) => string
): string {
  const now = new Date();
  const expires = parseISO(expiresAt);
  const hoursRemaining = differenceInHours(expires, now);
  const minutesRemaining = differenceInMinutes(expires, now);

  if (minutesRemaining <= 0) {
    return t("student.offers.expired");
  }

  if (hoursRemaining < 1) {
    return t("student.offers.minutesRemaining", { count: minutesRemaining });
  }

  if (hoursRemaining < 24) {
    return t("student.offers.hoursRemaining", { count: hoursRemaining });
  }

  const daysRemaining = Math.floor(hoursRemaining / 24);
  return t("student.offers.daysRemaining", { count: daysRemaining });
}

// Offer card component
function OfferCard({
  offer,
  onAccept,
  onDecline,
  onPress,
  isAccepting,
  isDeclining,
}: {
  offer: LessonOffer;
  onAccept: () => void;
  onDecline: () => void;
  onPress: () => void;
  isAccepting: boolean;
  isDeclining: boolean;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const lessonDate = parseISO(offer.requested_start);
  const lessonEndDate = parseISO(offer.requested_end);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const isExpiringSoon = differenceInHours(parseISO(offer.expires_at), new Date()) < 2;
  const isProcessing = isAccepting || isDeclining;

  return (
    <Animated.View style={[styles.offerCard, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={styles.lessonTypeBadge}>
            <Text style={styles.lessonTypeText}>{getLessonTypeLabel(offer.lesson_type)}</Text>
          </View>
          <View style={[styles.expiryBadge, isExpiringSoon && styles.expiryBadgeUrgent]}>
            <Clock size={12} color={isExpiringSoon ? colors.error : colors.textSecondary} />
            <Text style={[styles.expiryText, isExpiringSoon && styles.expiryTextUrgent]}>
              {formatTimeRemaining(offer.expires_at, t)}
            </Text>
          </View>
        </View>

        {/* Instructor Info */}
        <View style={styles.instructorRow}>
          <Avatar
            source={null}
            name={`${offer.instructor.first_name} ${offer.instructor.last_name}`}
            size="md"
          />
          <View style={styles.instructorInfo}>
            <Text style={styles.instructorName}>
              {offer.instructor.first_name} {offer.instructor.last_name}
            </Text>
            <Text style={styles.instructorLabel}>{t("student.offers.yourInstructor")}</Text>
          </View>
        </View>

        {/* Lesson Details */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailItem}>
            <View style={[styles.detailIcon, { backgroundColor: colors.primary + "15" }]}>
              <Calendar size={14} color={colors.primary} />
            </View>
            <Text style={styles.detailText}>
              {format(lessonDate, "EEEE, d. MMMM", { locale: de })}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <View style={[styles.detailIcon, { backgroundColor: colors.info + "15" }]}>
              <Clock size={14} color={colors.info} />
            </View>
            <Text style={styles.detailText}>
              {format(lessonDate, "HH:mm")} - {format(lessonEndDate, "HH:mm")} {t("common.oclock")}
            </Text>
          </View>
          {offer.vehicle && (
            <View style={styles.detailItem}>
              <View style={[styles.detailIcon, { backgroundColor: colors.success + "15" }]}>
                <Car size={14} color={colors.success} />
              </View>
              <Text style={styles.detailText}>{offer.vehicle.name}</Text>
            </View>
          )}
          {offer.pickup_location && (
            <View style={styles.detailItem}>
              <View style={[styles.detailIcon, { backgroundColor: colors.error + "15" }]}>
                <MapPin size={14} color={colors.error} />
              </View>
              <Text style={styles.detailText} numberOfLines={1}>
                {offer.pickup_location}
              </Text>
            </View>
          )}
        </View>

        {/* Price */}
        {offer.price !== null && offer.price !== undefined && (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>{t("student.offers.price")}</Text>
            <Text style={styles.priceValue}>{Number(offer.price).toFixed(2)} EUR</Text>
          </View>
        )}

        {/* Notes */}
        {offer.notes && (
          <View style={styles.notesContainer}>
            <Text style={styles.notesLabel}>{t("student.offers.instructorNotes")}</Text>
            <Text style={styles.notesText}>{offer.notes}</Text>
          </View>
        )}
      </Pressable>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <Pressable
          style={[styles.declineButton, isProcessing && styles.buttonDisabled]}
          onPress={onDecline}
          disabled={isProcessing}
        >
          <XCircle size={18} color={colors.error} />
          <Text style={styles.declineButtonText}>
            {isDeclining ? t("common.loading") : t("student.offers.decline")}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.acceptButton, isProcessing && styles.buttonDisabled]}
          onPress={onAccept}
          disabled={isProcessing}
        >
          <CheckCircle size={18} color={colors.textInverse} />
          <Text style={styles.acceptButtonText}>
            {isAccepting ? t("common.loading") : t("student.offers.accept")}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

export default function StudentOffersScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const router = useRouter();

  const [refreshing, setRefreshing] = useState(false);
  const [processingOfferId, setProcessingOfferId] = useState<string | null>(null);
  const [processingAction, setProcessingAction] = useState<"accept" | "decline" | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<LessonOffer | null>(null);

  // Animation value for content entrance
  const contentAnim = useRef(new Animated.Value(0)).current;

  // Feedback and confirmation hooks
  const { showSuccess, showError, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Fetch offers
  const {
    offers,
    isLoading,
    refetch,
    accept: acceptOffer,
    decline: declineOffer,
  } = useStudentLessonOffers();

  // Run entrance animation for content
  useEffect(() => {
    Animated.timing(contentAnim, {
      toValue: 1,
      duration: 400,
      delay: 100,
      useNativeDriver: true,
    }).start();
  }, [contentAnim]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const handleAcceptOffer = useCallback(
    async (offer: LessonOffer) => {
      const confirmed = await confirm({
        type: "info",
        title: t("student.offers.acceptConfirmTitle"),
        message: t("student.offers.acceptConfirmMessage", {
          date: format(parseISO(offer.requested_start), "EEEE, d. MMMM", { locale: de }),
          time: format(parseISO(offer.requested_start), "HH:mm"),
        }),
        confirmText: t("student.offers.accept"),
        cancelText: t("common.cancel"),
      });

      if (!confirmed) return;

      setProcessingOfferId(offer.id);
      setProcessingAction("accept");
      try {
        await acceptOffer(offer.id);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showSuccess({
          title: t("common.success"),
          message: t("student.offers.acceptSuccessMessage"),
        });
      } catch (err) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const errorMessage = err instanceof Error ? err.message : t("common.error");
        showError({
          title: t("common.error"),
          message: errorMessage,
        });
      } finally {
        setProcessingOfferId(null);
        setProcessingAction(null);
      }
    },
    [acceptOffer, t, confirm, showSuccess, showError]
  );

  const handleDeclineOffer = useCallback(
    async (offer: LessonOffer) => {
      const confirmed = await confirm({
        type: "danger",
        title: t("student.offers.declineConfirmTitle"),
        message: t("student.offers.declineConfirmMessage"),
        confirmText: t("student.offers.decline"),
        cancelText: t("common.cancel"),
      });

      if (!confirmed) return;

      setProcessingOfferId(offer.id);
      setProcessingAction("decline");
      try {
        await declineOffer(offer.id);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (err) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const errorMessage = err instanceof Error ? err.message : t("common.error");
        showError({
          title: t("common.error"),
          message: errorMessage,
        });
      } finally {
        setProcessingOfferId(null);
        setProcessingAction(null);
      }
    },
    [declineOffer, t, confirm, showError]
  );

  // Filter only pending offers
  const pendingOffers = useMemo(
    () => offers.filter((offer) => offer.status === "PENDING"),
    [offers]
  );

  // Compute selected offer expiry once to avoid repeated inline calculations
  const selectedOfferExpiringSoon = useMemo(() => {
    if (!selectedOffer) return false;
    return differenceInHours(parseISO(selectedOffer.expires_at), new Date()) < 2;
  }, [selectedOffer]);

  // Right element: pending count badge
  const rightElement =
    pendingOffers.length > 0 ? (
      <View style={styles.totalBadge}>
        <Text style={styles.totalBadgeText}>{pendingOffers.length}</Text>
      </View>
    ) : undefined;

  // Loading skeleton
  if (isLoading && !refreshing) {
    return (
      <BlurredHeaderScreen
        title={t("student.offers.title")}
        onBack={() => router.back()}
        scrollable={false}
        contentPadding={0}
      >
        {/* Content Skeleton */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <OfferCardSkeleton />
          <OfferCardSkeleton />
        </ScrollView>
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen
      title={t("student.offers.title")}
      onBack={() => router.back()}
      scrollable={false}
      contentPadding={0}
      rightElement={rightElement}
    >
      {/* Info Banner */}
      {pendingOffers.length > 0 && (
        <Animated.View style={[styles.infoBanner, { opacity: contentAnim }]}>
          <Gift size={18} color={colors.primary} />
          <Text style={styles.infoBannerText}>{t("student.offers.infoBanner")}</Text>
        </Animated.View>
      )}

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
              <OfferCardSkeleton />
              <OfferCardSkeleton />
            </>
          ) : pendingOffers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <EmptyState
                icon={<Gift size={48} color={colors.textSecondary} />}
                title={t("student.offers.noOffers")}
                description={t("student.offers.noOffersDesc")}
                asCard={false}
              />
            </View>
          ) : (
            pendingOffers.map((offer, index) => (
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
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedOffer(offer);
                  }}
                  onAccept={() => handleAcceptOffer(offer)}
                  onDecline={() => handleDeclineOffer(offer)}
                  isAccepting={processingOfferId === offer.id && processingAction === "accept"}
                  isDeclining={processingOfferId === offer.id && processingAction === "decline"}
                />
              </Animated.View>
            ))
          )}
        </ScrollView>
      </Animated.View>

      {/* Offer Detail Sheet */}
      <BottomSheet
        visible={!!selectedOffer}
        onClose={() => setSelectedOffer(null)}
        title={selectedOffer ? getLessonTypeLabel(selectedOffer.lesson_type) : ""}
        footer={
          selectedOffer ? (
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Button
                  title={
                    processingOfferId === selectedOffer.id && processingAction === "decline"
                      ? t("common.loading")
                      : t("student.offers.decline")
                  }
                  variant="outline"
                  color="danger"
                  onPress={() => {
                    const offer = selectedOffer;
                    setSelectedOffer(null);
                    setTimeout(() => handleDeclineOffer(offer), 350);
                  }}
                  disabled={processingOfferId === selectedOffer.id}
                  fullWidth
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title={
                    processingOfferId === selectedOffer.id && processingAction === "accept"
                      ? t("common.loading")
                      : t("student.offers.accept")
                  }
                  color="success"
                  onPress={() => {
                    const offer = selectedOffer;
                    setSelectedOffer(null);
                    setTimeout(() => handleAcceptOffer(offer), 350);
                  }}
                  disabled={processingOfferId === selectedOffer.id}
                  fullWidth
                />
              </View>
            </View>
          ) : undefined
        }
      >
        {selectedOffer && (
          <View style={{ gap: 16 }}>
            {/* Instructor */}
            <View style={styles.sheetRow}>
              <Avatar
                source={selectedOffer.instructor.image?.url || null}
                name={`${selectedOffer.instructor.first_name} ${selectedOffer.instructor.last_name}`}
                size="lg"
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.sheetInstructorName}>
                  {selectedOffer.instructor.first_name} {selectedOffer.instructor.last_name}
                </Text>
                <Text style={styles.sheetLabel}>{t("student.offers.yourInstructor")}</Text>
              </View>
            </View>

            {/* Details */}
            <View style={[styles.sheetCard, { backgroundColor: colors.surface }]}>
              {/* Date */}
              <View style={styles.sheetDetailRow}>
                <View style={[styles.sheetDetailIcon, { backgroundColor: colors.primary + "15" }]}>
                  <Calendar size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetDetailLabel}>{t("common.date")}</Text>
                  <Text style={styles.sheetDetailValue}>
                    {format(parseISO(selectedOffer.requested_start), "EEEE, d. MMMM yyyy", {
                      locale: de,
                    })}
                  </Text>
                </View>
              </View>

              {/* Time */}
              <View style={styles.sheetDetailRow}>
                <View style={[styles.sheetDetailIcon, { backgroundColor: colors.info + "15" }]}>
                  <Clock size={16} color={colors.info} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetDetailLabel}>{t("common.time")}</Text>
                  <Text style={styles.sheetDetailValue}>
                    {format(parseISO(selectedOffer.requested_start), "HH:mm")} –{" "}
                    {format(parseISO(selectedOffer.requested_end), "HH:mm")} {t("common.oclock")} (
                    {differenceInMinutes(
                      parseISO(selectedOffer.requested_end),
                      parseISO(selectedOffer.requested_start)
                    )}{" "}
                    {t("common.minutes")})
                  </Text>
                </View>
              </View>

              {/* Vehicle */}
              {selectedOffer.vehicle && (
                <View style={styles.sheetDetailRow}>
                  <View
                    style={[styles.sheetDetailIcon, { backgroundColor: colors.success + "15" }]}
                  >
                    <Car size={16} color={colors.success} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetDetailLabel}>{t("student.lessons.vehicle")}</Text>
                    <Text style={styles.sheetDetailValue}>{selectedOffer.vehicle.name}</Text>
                  </View>
                </View>
              )}

              {/* Pickup location */}
              {selectedOffer.pickup_location && (
                <View style={styles.sheetDetailRow}>
                  <View style={[styles.sheetDetailIcon, { backgroundColor: colors.error + "15" }]}>
                    <MapPin size={16} color={colors.error} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetDetailLabel}>
                      {t("student.lessons.pickupLocation")}
                    </Text>

                    <Text style={styles.sheetDetailValue}>{selectedOffer.pickup_location}</Text>
                  </View>
                </View>
              )}

              {/* Class */}
              {selectedOffer.class && (
                <View style={styles.sheetDetailRow}>
                  <View
                    style={[styles.sheetDetailIcon, { backgroundColor: colors.warning + "15" }]}
                  >
                    <FileText size={16} color={colors.warning} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetDetailLabel}>{t("lessonDetail.class")}</Text>
                    <Text style={styles.sheetDetailValue}>{selectedOffer.class.name}</Text>
                  </View>
                </View>
              )}

              {/* Price */}
              {selectedOffer.price !== null && selectedOffer.price !== undefined && (
                <View style={styles.sheetDetailRow}>
                  <View
                    style={[styles.sheetDetailIcon, { backgroundColor: colors.success + "15" }]}
                  >
                    <Euro size={16} color={colors.success} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetDetailLabel}>{t("student.offers.price")}</Text>
                    <Text
                      style={[
                        styles.sheetDetailValue,
                        { fontWeight: "700", color: colors.success },
                      ]}
                    >
                      {new Intl.NumberFormat("de-DE", {
                        style: "currency",
                        currency: "EUR",
                      }).format(Number(selectedOffer.price))}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Notes */}
            {selectedOffer.notes && (
              <View style={[styles.sheetCard, { backgroundColor: colors.surface }]}>
                <Text style={styles.sheetNotesLabel}>{t("student.offers.instructorNotes")}</Text>
                <Text style={styles.sheetNotesText}>{selectedOffer.notes}</Text>
              </View>
            )}

            {/* Expiry */}
            <View
              style={[
                styles.sheetExpiryRow,
                {
                  backgroundColor: selectedOfferExpiringSoon ? colors.error + "12" : colors.surface,
                },
              ]}
            >
              <Clock
                size={14}
                color={selectedOfferExpiringSoon ? colors.error : colors.textSecondary}
              />
              <Text
                style={[
                  styles.sheetExpiryText,
                  selectedOfferExpiringSoon && { color: colors.error },
                ]}
              >
                {formatTimeRemaining(selectedOffer.expires_at, t)}
              </Text>
            </View>
          </View>
        )}
      </BottomSheet>

      {/* Modals */}
      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  totalBadge: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 28,
    alignItems: "center",
  },
  totalBadgeText: {
    color: colors.textInverse,
    fontSize: 12,
    fontWeight: "700",
  },

  // Info Banner
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 12,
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
    paddingTop: 80,
  },

  // Offer Card
  offerCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  lessonTypeBadge: {
    backgroundColor: colors.primary + "15",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  lessonTypeText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },
  expiryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  expiryBadgeUrgent: {
    backgroundColor: colors.error + "15",
  },
  expiryText: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  expiryTextUrgent: {
    color: colors.error,
  },

  // Instructor
  instructorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  instructorInfo: {
    flex: 1,
  },
  instructorName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  instructorLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Details
  detailsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "48%",
  },
  detailIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  detailText: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
  },

  // Price
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderRadius: 10,
    marginBottom: 14,
  },
  priceLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },

  // Notes
  notesContainer: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  notesText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },

  // Action Buttons
  actionButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  declineButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: colors.error + "12",
    borderWidth: 1,
    borderColor: colors.error + "30",
  },
  declineButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.error,
  },
  acceptButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: colors.success,
  },
  acceptButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textInverse,
  },
  buttonDisabled: {
    opacity: 0.6,
  },

  // Skeleton
  skeletonCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  // Sheet styles
  sheetRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
  },
  sheetInstructorName: {
    fontSize: 17,
    fontWeight: "600" as const,
    color: colors.text,
  },
  sheetLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sheetCard: {
    borderRadius: 12,
    padding: 14,
    gap: 14,
  },
  sheetDetailRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
  },
  sheetDetailIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  sheetDetailLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  sheetDetailValue: {
    fontSize: 15,
    color: colors.text,
    fontWeight: "500" as const,
    marginTop: 1,
  },
  sheetNotesLabel: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: colors.textSecondary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  sheetNotesText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  sheetExpiryRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  sheetExpiryText: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: colors.textSecondary,
  },
}));
