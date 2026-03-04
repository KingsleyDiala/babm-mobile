/**
 * Instructor Availability Screen
 * Modern, clean weekly availability management with smooth animations
 */

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  ChevronRight,
  Clock,
  Check,
  AlertCircle,
  Calendar,
  Sun,
  Moon,
  CalendarDays,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useAvailability, useMobileRestrictions, type AvailabilityByDay } from "@/hooks";
import { useFeedback } from "@/hooks/useFeedback";
import { BottomSheet, Button, BlurredHeaderScreen, ToggleSwitch } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { Day } from "@/types/instructor";

// Time options for picker (30-minute intervals from 06:00 to 22:00)
const TIME_OPTIONS = Array.from({ length: 33 }, (_, i) => {
  const totalMinutes = 6 * 60 + i * 30;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
});

/**
 * Animated Day Card Component
 * Modern card design with staggered entry animation
 */
function DayCard({
  dayData,
  onPress,
  isUpdating,
  index,
}: {
  dayData: AvailabilityByDay;
  onPress: () => void;
  isUpdating: boolean;
  index: number;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Animation values
  const slideAnim = useRef(new Animated.Value(50)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const { day, availability } = dayData;
  const hasAvailability = availability && availability.is_available;
  const timeRange =
    hasAvailability && availability
      ? `${availability.from_time} - ${availability.till_time}`
      : t("instructor.availability.notSet");

  // Determine if it's a weekend
  const isWeekend = day === Day.SATURDAY || day === Day.SUNDAY;

  // Staggered entry animation
  useEffect(() => {
    const delay = index * 60;
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, slideAnim, fadeAnim]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      tension: 150,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={[
        {
          transform: [{ translateX: slideAnim }, { scale: scaleAnim }],
          opacity: fadeAnim,
        },
      ]}
    >
      <Pressable
        style={styles.dayCard}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isUpdating}
      >
        {/* Left side - Day info */}
        <View style={styles.dayCardLeft}>
          <View style={styles.dayIconContainer}>
            {isWeekend ? (
              <Moon size={18} color={colors.primary} />
            ) : (
              <Sun size={18} color={colors.primary} />
            )}
          </View>
          <View style={styles.dayCardInfo}>
            <Text style={styles.dayCardName}>{t(`instructor.availability.days.${day}`)}</Text>
            <View style={styles.timeContainer}>
              <View
                style={[
                  styles.statusDot,
                  hasAvailability ? styles.statusDotActive : styles.statusDotInactive,
                ]}
              />
              <Text style={[styles.dayCardTime, !hasAvailability && styles.dayCardTimeInactive]}>
                {timeRange}
              </Text>
            </View>
          </View>
        </View>

        {/* Right side - Chevron or loading */}
        <View style={styles.dayCardRight}>
          {isUpdating ? (
            <View style={styles.loadingIndicator}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : (
            <View style={styles.chevronContainer}>
              <ChevronRight size={20} color={colors.textSecondary} />
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Modern Time Picker with smooth scroll
 */
// Height of each time option (paddingVertical * 2 + content + marginBottom)
const TIME_OPTION_HEIGHT = 44;
// Scroll container height from styles
const SCROLL_CONTAINER_HEIGHT = 280;

function TimePicker({
  value,
  onChange,
  label,
  icon,
  initialValue,
}: {
  value: string;
  onChange: (time: string) => void;
  label: string;
  icon: React.ReactNode;
  initialValue: string;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const scrollRef = useRef<ScrollView>(null);

  // Scroll to initial value on mount (only once when sheet opens)
  useEffect(() => {
    const selectedIndex = TIME_OPTIONS.indexOf(initialValue);
    if (selectedIndex < 0) return;

    // Small delay to ensure ScrollView is rendered
    const timer = setTimeout(() => {
      // Calculate offset to center the selected item
      const centerOffset = (SCROLL_CONTAINER_HEIGHT - TIME_OPTION_HEIGHT) / 2;
      const scrollPosition = Math.max(0, selectedIndex * TIME_OPTION_HEIGHT - centerOffset);

      scrollRef.current?.scrollTo({ y: scrollPosition, animated: false });
    }, 100);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only run on mount, initialValue is stable

  return (
    <View style={styles.timePickerContainer}>
      <View style={styles.timePickerHeader}>
        {icon}
        <Text style={styles.timePickerLabel}>{label}</Text>
      </View>
      <ScrollView
        ref={scrollRef}
        style={styles.timePickerScroll}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        contentContainerStyle={styles.timePickerContent}
      >
        {TIME_OPTIONS.map((time) => {
          const isSelected = time === value;
          return (
            <TimeOption
              key={time}
              time={time}
              isSelected={isSelected}
              onSelect={() => onChange(time)}
              activeColor={colors.primary}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

/**
 * Animated Time Option
 */
function TimeOption({
  time,
  isSelected,
  onSelect,
  activeColor,
}: {
  time: string;
  isSelected: boolean;
  onSelect: () => void;
  activeColor: string;
}) {
  const styles = useScreenStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={[styles.timeOption, isSelected && { backgroundColor: `${activeColor}15` }]}
        onPress={onSelect}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <Text
          style={[styles.timeOptionText, isSelected && { color: activeColor, fontWeight: "600" }]}
        >
          {time}
        </Text>
        {isSelected && <Check size={16} color={activeColor} />}
      </Pressable>
    </Animated.View>
  );
}

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * Edit Bottom Sheet with smooth animations
 */
function EditBottomSheet({
  visible,
  onClose,
  dayData,
  onSave,
  isSaving,
}: {
  visible: boolean;
  onClose: () => void;
  dayData: AvailabilityByDay | null;
  onSave: (fromTime: string, tillTime: string, isAvailable: boolean) => void;
  isSaving: boolean;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const [fromTime, setFromTime] = useState(dayData?.availability?.from_time || "08:00");
  const [tillTime, setTillTime] = useState(dayData?.availability?.till_time || "17:00");
  const [isAvailable, setIsAvailable] = useState(dayData?.availability?.is_available ?? true);

  // Animation for time pickers height
  const timePickersHeight = useRef(new Animated.Value(isAvailable ? 1 : 0)).current;

  // Reset state when sheet opens with new day
  useMemo(() => {
    if (dayData) {
      setFromTime(dayData.availability?.from_time || "08:00");
      setTillTime(dayData.availability?.till_time || "17:00");
      setIsAvailable(dayData.availability?.is_available ?? true);
    }
  }, [dayData]);

  // Animate time pickers when toggle changes
  const handleToggleChange = useCallback(
    (value: boolean) => {
      // Haptic feedback on toggle
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Smooth layout animation
      LayoutAnimation.configureNext({
        duration: 300,
        update: {
          type: LayoutAnimation.Types.easeInEaseOut,
        },
      });

      setIsAvailable(value);

      Animated.timing(timePickersHeight, {
        toValue: value ? 1 : 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    },
    [timePickersHeight]
  );

  const isValidTimeRange = useMemo(() => {
    if (!isAvailable) return true;
    return fromTime < tillTime;
  }, [fromTime, tillTime, isAvailable]);

  const handleSave = () => {
    if (!isValidTimeRange) return;
    onSave(fromTime, tillTime, isAvailable);
  };

  if (!dayData) return null;

  const dayName = t(`instructor.availability.days.${dayData.day}`);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t("instructor.availability.editDay", { day: dayName })}
      footer={
        <Button
          title={t("instructor.availability.saveChanges")}
          onPress={handleSave}
          loading={isSaving}
          disabled={!isValidTimeRange || !dayData.availability?.id}
          fullWidth
        />
      }
    >
      {/* No availability ID warning */}
      {!dayData.availability?.id && (
        <View style={styles.warningBanner}>
          <AlertCircle size={18} color={colors.warning} />
          <Text style={styles.warningText}>{t("instructor.availability.notSet")}</Text>
        </View>
      )}

      {/* Available Toggle */}
      <View style={styles.toggleCard}>
        <View style={styles.toggleInfo}>
          <View style={styles.toggleIconContainer}>
            <Clock size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.toggleLabel}>{t("instructor.availability.available")}</Text>
            <Text style={styles.toggleSubtext}>
              {isAvailable
                ? t("instructor.availability.acceptingBookings")
                : t("instructor.availability.notAvailable")}
            </Text>
          </View>
        </View>
        <ToggleSwitch
          value={isAvailable}
          onValueChange={handleToggleChange}
          disabled={!dayData.availability?.id}
        />
      </View>

      {/* Time Pickers - Animated container */}
      {dayData.availability?.id && (
        <Animated.View
          style={{
            opacity: timePickersHeight,
            maxHeight: timePickersHeight.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 400],
            }),
            overflow: "hidden",
          }}
        >
          {isAvailable && (
            <View style={styles.timePickersRow}>
              <TimePicker
                value={fromTime}
                onChange={setFromTime}
                label={t("instructor.availability.fromTime")}
                icon={<Sun size={14} color={colors.success} />}
                initialValue={dayData?.availability?.from_time || "08:00"}
              />
              <View style={styles.timePickerDivider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>{t("instructor.availability.timeTo")}</Text>
                <View style={styles.dividerLine} />
              </View>
              <TimePicker
                value={tillTime}
                onChange={setTillTime}
                label={t("instructor.availability.tillTime")}
                icon={<Moon size={14} color={colors.warning} />}
                initialValue={dayData?.availability?.till_time || "17:00"}
              />
            </View>
          )}
        </Animated.View>
      )}

      {/* Validation Error */}
      {!isValidTimeRange && isAvailable && (
        <View style={styles.errorBanner}>
          <AlertCircle size={16} color={colors.error} />
          <Text style={styles.errorText}>{t("instructor.availability.endTimeError")}</Text>
        </View>
      )}
    </BottomSheet>
  );
}

/**
 * Loading Skeleton with shimmer
 * Mirrors the exact layout of StatsHeader + DayCard list + OverridesLinkCard
 */
function LoadingSkeleton() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const shimmerAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  return (
    <View>
      {/* Stats Header skeleton */}
      <Animated.View style={[styles.statsHeader, { opacity: shimmerAnim }]}>
        <View style={[styles.statsIconContainer, { backgroundColor: colors.border }]} />
        <View style={styles.statsInfo}>
          <View style={[styles.skeletonText, { width: 130, backgroundColor: colors.border }]} />
          <View
            style={[
              styles.skeletonText,
              { width: 100, marginTop: 8, backgroundColor: colors.border },
            ]}
          />
        </View>
      </Animated.View>

      {/* Day cards skeleton */}
      <View style={styles.daysContainer}>
        {[...Array(7)].map((_, i) => (
          <Animated.View key={i} style={[styles.skeletonCard, { opacity: shimmerAnim }]}>
            <View style={styles.skeletonLeft}>
              <View style={[styles.skeletonIcon, { backgroundColor: colors.border }]} />
              <View>
                <View
                  style={[styles.skeletonText, { width: 80, backgroundColor: colors.border }]}
                />
                <View style={styles.skeletonTimeRow}>
                  <View style={[styles.skeletonDot, { backgroundColor: colors.border }]} />
                  <View
                    style={[styles.skeletonText, { width: 100, backgroundColor: colors.border }]}
                  />
                </View>
              </View>
            </View>
            <View style={[styles.skeletonChevron, { backgroundColor: colors.border }]} />
          </Animated.View>
        ))}
      </View>

      {/* Overrides link card skeleton */}
      <Animated.View style={[styles.skeletonOverridesCard, { opacity: shimmerAnim }]}>
        <View style={styles.skeletonLeft}>
          <View style={[styles.skeletonOverridesIcon, { backgroundColor: colors.border }]} />
          <View>
            <View style={[styles.skeletonText, { width: 150, backgroundColor: colors.border }]} />
            <View
              style={[
                styles.skeletonText,
                { width: 180, marginTop: 8, backgroundColor: colors.border },
              ]}
            />
          </View>
        </View>
        <View style={[styles.skeletonChevron, { backgroundColor: colors.border }]} />
      </Animated.View>
    </View>
  );
}

/**
 * Stats Header with fade-in animation
 */
function StatsHeader({ availableDays }: { availableDays: number }) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  return (
    <Animated.View
      style={[
        styles.statsHeader,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.statsIconContainer}>
        <Calendar size={24} color={colors.primary} />
      </View>
      <View style={styles.statsInfo}>
        <Text style={styles.statsTitle}>{t("instructor.availability.weeklyPattern")}</Text>
        <Text style={styles.statsSubtitle}>
          {t("instructor.availability.daysAvailable", { count: availableDays })}
        </Text>
      </View>
    </Animated.View>
  );
}

/**
 * Success Checkmark Animation Component
 */
function SuccessAnimation({ visible }: { visible: boolean }) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Reset and animate
      scaleAnim.setValue(0);
      opacityAnim.setValue(0);

      Animated.sequence([
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 4,
            tension: 100,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(1500),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, scaleAnim, opacityAnim]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.successOverlay,
        {
          opacity: opacityAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <View style={styles.successContainer}>
        <View style={styles.successCircle}>
          <Check size={32} color={colors.success} strokeWidth={3} />
        </View>
        <Text style={styles.successText}>{t("instructor.availability.updateSuccess")}</Text>
      </View>
    </Animated.View>
  );
}

/**
 * Main Availability Screen
 */
export default function AvailabilityScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const router = useRouter();

  const { showInfo, FeedbackModalComponent } = useFeedback();

  const {
    availabilityByDay,
    isLoading,
    isRefetching,
    error,
    refetch,
    updateDayAvailability,
    isUpdating,
    updateError,
  } = useAvailability();

  // Mobile restrictions
  const { canEditAvailability } = useMobileRestrictions();

  const [selectedDay, setSelectedDay] = useState<AvailabilityByDay | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [savingDay, setSavingDay] = useState<Day | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleDayPress = useCallback(
    (dayData: AvailabilityByDay) => {
      if (!canEditAvailability) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showInfo({
          title: t("restrictions.featureUnavailable"),
          message: t("restrictions.contactAdmin"),
        });
        return;
      }
      // Haptic feedback on press
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedDay(dayData);
      setModalVisible(true);
    },
    [canEditAvailability, showInfo, t]
  );

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setSelectedDay(null);
  }, []);

  const handleSave = useCallback(
    async (fromTime: string, tillTime: string, isAvailable: boolean) => {
      if (!selectedDay?.availability?.id) return;

      setSavingDay(selectedDay.day);
      try {
        await updateDayAvailability(selectedDay.availability.id, {
          from_time: fromTime,
          till_time: tillTime,
          is_available: isAvailable,
        });

        // Success haptic feedback
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Show success animation
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 2000);

        handleCloseModal();
      } catch {
        // Error haptic feedback
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } finally {
        setSavingDay(null);
      }
    },
    [selectedDay, updateDayAvailability, handleCloseModal]
  );

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Calculate stats
  const availableDays = availabilityByDay.filter((d) => d.availability?.is_available).length;

  // Loading state (initial load)
  if (isLoading) {
    return (
      <BlurredHeaderScreen
        title={t("instructor.availability.title")}
        onBack={() => router.back()}
        scrollable={false}
      >
        <LoadingSkeleton />
      </BlurredHeaderScreen>
    );
  }

  // Error state
  if (error) {
    return (
      <BlurredHeaderScreen
        title={t("instructor.availability.title")}
        onBack={() => router.back()}
        scrollable={false}
      >
        <View style={styles.errorContainer}>
          <View style={styles.errorIconContainer}>
            <AlertCircle size={32} color={colors.error} />
          </View>
          <Text style={styles.errorTitle}>{t("common.error")}</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <Button title={t("common.retry")} onPress={handleRefresh} />
        </View>
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen
      title={t("instructor.availability.title")}
      onBack={() => router.back()}
      refreshing={isRefetching}
      onRefresh={handleRefresh}
    >
      {/* Show skeletons during refetch instead of spinner */}
      {isRefetching ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* Restriction Warning */}
          {!canEditAvailability && (
            <View style={styles.updateErrorBanner}>
              <AlertCircle size={16} color={colors.warning ?? colors.error} />
              <Text style={styles.updateErrorText}>{t("restrictions.featureUnavailable")}</Text>
            </View>
          )}

          {/* Stats Header */}
          <StatsHeader availableDays={availableDays} />

          {/* Days List */}
          <View style={styles.daysContainer}>
            {availabilityByDay.map((dayData, index) => (
              <DayCard
                key={dayData.day}
                dayData={dayData}
                onPress={() => handleDayPress(dayData)}
                isUpdating={savingDay === dayData.day}
                index={index}
              />
            ))}
          </View>

          {/* Update Error */}
          {updateError && (
            <View style={styles.updateErrorBanner}>
              <AlertCircle size={16} color={colors.error} />
              <Text style={styles.updateErrorText}>{updateError}</Text>
            </View>
          )}

          {/* Daily Overrides Link Card */}
          <OverridesLinkCard router={router} />
        </>
      )}

      {/* Success Animation Overlay */}
      <SuccessAnimation visible={showSuccess} />

      {/* Edit Bottom Sheet */}
      <EditBottomSheet
        visible={modalVisible}
        onClose={handleCloseModal}
        dayData={selectedDay}
        onSave={handleSave}
        isSaving={isUpdating}
      />

      {/* Feedback Modal */}
      <FeedbackModalComponent />
    </BlurredHeaderScreen>
  );
}

/**
 * Animated Overrides Link Card with entrance animation
 */
function OverridesLinkCard({ router }: { router: ReturnType<typeof useRouter> }) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Entrance animation values
  const slideAnim = useRef(new Animated.Value(30)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Trigger entrance animation on mount
  useEffect(() => {
    // Delay slightly to let day cards animate first
    const delay = 7 * 60 + 100; // After all 7 day cards
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideAnim, fadeAnim]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      tension: 150,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={{
        transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
        opacity: fadeAnim,
      }}
    >
      <Pressable
        style={styles.overridesCard}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push("/(instructor)/availability/overrides");
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <View style={styles.overridesCardLeft}>
          <View style={styles.overridesIconContainer}>
            <CalendarDays size={22} color={colors.primary} />
          </View>
          <View style={styles.overridesCardInfo}>
            <Text style={styles.overridesCardTitle}>
              {t("instructor.availability.overrides.viewOverrides")}
            </Text>
            <Text style={styles.overridesCardSubtitle}>
              {t("instructor.availability.overrides.subtitle")}
            </Text>
          </View>
        </View>
        <ChevronRight size={20} color={colors.textSecondary} />
      </Pressable>
    </Animated.View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  // Stats Header
  statsHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  statsIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: `${colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  statsInfo: {
    flex: 1,
  },
  statsTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  statsSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },

  // Days Container
  daysContainer: {
    gap: 10,
  },

  // Day Card
  dayCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    paddingTop: 18,
    paddingBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  dayCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  dayIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: `${colors.primary}10`,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  dayCardInfo: {
    flex: 1,
  },
  dayCardName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  timeContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },
  statusDotActive: {
    backgroundColor: colors.success,
  },
  statusDotInactive: {
    backgroundColor: colors.border,
  },
  dayCardTime: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "500",
  },
  dayCardTimeInactive: {
    color: colors.textSecondary,
    fontWeight: "400",
  },
  dayCardRight: {
    marginLeft: 12,
  },
  chevronContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingIndicator: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },

  // Bottom Sheet
  sheetFooter: {
    flexDirection: "column",
    gap: 12,
  },
  toggleCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  toggleInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  toggleIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: `${colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  toggleSubtext: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Time Pickers
  timePickersRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  timePickerContainer: {
    flex: 1,
  },
  timePickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  timePickerLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  timePickerScroll: {
    maxHeight: 280,
    backgroundColor: colors.background,
    borderRadius: 12,
  },
  timePickerContent: {
    padding: 4,
  },
  timePickerDivider: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingTop: 32,
  },
  dividerLine: {
    width: 1,
    height: 20,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginVertical: 4,
  },
  timeOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginBottom: 2,
  },
  timeOptionText: {
    fontSize: 15,
    color: colors.text,
  },

  // Banners
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: `${colors.warning}12`,
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: `${colors.warning}30`,
  },
  warningText: {
    fontSize: 14,
    color: colors.warning,
    flex: 1,
    fontWeight: "500",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: `${colors.error}12`,
    padding: 14,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  errorText: {
    fontSize: 14,
    color: colors.error,
    flex: 1,
    fontWeight: "500",
  },
  updateErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: `${colors.error}12`,
    padding: 14,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  updateErrorText: {
    fontSize: 14,
    color: colors.error,
    flex: 1,
    fontWeight: "500",
  },

  // Error State
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  errorIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: `${colors.error}15`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },

  // Skeleton
  skeletonCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    paddingTop: 18,
    paddingBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  skeletonLeft: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
  },
  skeletonIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    marginRight: 12,
  },
  skeletonText: {
    height: 14,
    borderRadius: 7,
  },
  skeletonTimeRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    marginTop: 8,
  },
  skeletonDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },
  skeletonChevron: {
    width: 32,
    height: 32,
    borderRadius: 8,
    marginLeft: 12,
  },
  skeletonOverridesCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginTop: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  skeletonOverridesIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    marginRight: 14,
  },

  // Success Animation
  successOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    zIndex: 1000,
  },
  successContainer: {
    alignItems: "center",
    backgroundColor: colors.card,
    paddingHorizontal: 32,
    paddingTop: 24,
    paddingBottom: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  successCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${colors.success}15`,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  successText: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.text,
    textAlign: "center",
    maxWidth: 200,
  },

  // Daily Overrides Link Card
  overridesCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginTop: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
    borderWidth: 1,
    borderColor: `${colors.primary}20`,
  },
  overridesCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  overridesCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  overridesIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: `${colors.primary}12`,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  overridesCardInfo: {
    flex: 1,
  },
  overridesCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 3,
  },
  overridesCardSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
}));
