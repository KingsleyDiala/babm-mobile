/**
 * Booking Wizard Screen
 * Multi-step booking flow for students to book driving lessons
 *
 * Steps:
 * 1. Lesson Type - Select type of driving lesson
 * 2. Instructor - Select assigned instructor
 * 3. Date/Time - Pick date and time slot
 * 4. Confirm - Review and submit booking
 * 5. Success - Booking confirmation
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  RefreshControl,
  StyleSheet,
  Pressable,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useAtom, useSetAtom } from "jotai";
import { format } from "date-fns";
import * as Haptics from "expo-haptics";
import { CalendarCheck2, X } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useStyles, spacing } from "@/styles";
import { Button, EmptyState, SuccessScreen } from "@/components/ui";
import {
  LessonTypeCard,
  InstructorSelectCard,
  CalendarStrip,
  TimeSlotGrid,
  BookingProgress,
  BookingConfirmation,
} from "@/components/booking";
import {
  bookingStateAtom,
  setLessonTypeAtom,
  setInstructorAtom,
  setSlotAtom,
  setBookingDetailsAtom,
  setBookingStepAtom,
  resetBookingAtom,
  confirmSlotSelectionAtom,
  type SelectedSlot,
} from "@/store/booking.atom";
import {
  useAuth,
  useStudentInstructors,
  useAvailableSlots,
  useBookingRequest,
  useStudentProfile,
} from "@/hooks";
import { LESSON_TYPE_OPTIONS } from "@/types/booking";
import { ANIMATION_DURATION, ANIMATION_EASING } from "@/utils/animations";
import type { LessonType } from "@/types";

export default function BookingScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();

  // Selected date state (local for datetime step)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  // Booking state
  const [bookingState] = useAtom(bookingStateAtom);
  const setLessonType = useSetAtom(setLessonTypeAtom);
  const setInstructor = useSetAtom(setInstructorAtom);
  const setSlot = useSetAtom(setSlotAtom);
  const setBookingDetails = useSetAtom(setBookingDetailsAtom);
  const setStep = useSetAtom(setBookingStepAtom);
  const resetBooking = useSetAtom(resetBookingAtom);
  const confirmSlotSelection = useSetAtom(confirmSlotSelectionAtom);

  const { step, lessonType, instructor, slot, pickupLocation, notes } = bookingState;

  // Local state for selected times (before confirmation)
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);

  // Get student ID
  const studentId = user?.entityId || "";

  // Fetch instructors for step 2
  const {
    instructors,
    isLoading: instructorsLoading,
    refetch: refetchInstructors,
  } = useStudentInstructors();

  // Fetch available slots for step 3
  const {
    days: availableDays,
    isLoading: slotsLoading,
    isFetching: slotsFetching,
    settings: slotSettings,
  } = useAvailableSlots({
    instructorId: instructor?.id || "",
    enabled: step === "datetime" && !!instructor?.id,
  });

  // Get student profile for default pickup location and class ID
  const { profile: studentProfile } = useStudentProfile();

  // Get the first class ID from the student's classes (students are typically assigned to one class)
  const classId = studentProfile?.classes?.[0]?.id;

  // Booking request mutation
  const { submitBooking, isSubmitting } = useBookingRequest({
    studentId,
    classId,
  });

  // Set default pickup location from student's branch address
  useEffect(() => {
    if (studentProfile?.branch && !pickupLocation) {
      const branchAddress = [
        studentProfile.branch.address,
        studentProfile.branch.postcode,
        studentProfile.branch.city,
      ]
        .filter(Boolean)
        .join(", ");

      if (branchAddress) {
        setBookingDetails({ pickupLocation: branchAddress });
      }
    }
  }, [studentProfile, pickupLocation, setBookingDetails]);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Run entrance animation when step changes
  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(20);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.normal,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.normal,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [step, fadeAnim, slideAnim]);

  // Handlers
  const handleLessonTypeSelect = useCallback(
    (type: LessonType) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setLessonType(type);
    },
    [setLessonType]
  );

  const handleInstructorSelect = useCallback(
    (inst: (typeof instructors)[0]) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setInstructor({
        id: inst.id,
        firstName: inst.first_name,
        lastName: inst.last_name,
        profileImage: inst.image?.url,
      });
    },
    [setInstructor]
  );

  const handleDateSelect = useCallback((date: Date) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDate(date);
  }, []);

  // Toggle time slot selection (for multi-slot selection)
  const handleTimeToggle = useCallback(
    (time: string) => {
      if (!selectedDate) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      setSelectedTimes((prev) => {
        if (prev.includes(time)) {
          // Deselect: only allow if it doesn't break the consecutive chain
          const sorted = [...prev].sort();
          const index = sorted.indexOf(time);

          // Can always deselect if only one selected or if it's at the edge
          if (prev.length === 1 || index === 0 || index === sorted.length - 1) {
            return prev.filter((t) => t !== time);
          }
          // If in the middle, don't allow deselection
          return prev;
        } else {
          // Select: add to array
          return [...prev, time].sort();
        }
      });
    },
    [selectedDate]
  );

  // Update slot state whenever selectedTimes changes
  useEffect(() => {
    if (!selectedDate || selectedTimes.length === 0) {
      setSlot(null);
      return;
    }

    const dateStr = format(selectedDate, "yyyy-MM-dd");
    const durationMins = slotSettings?.slotDurationMins ?? 45;

    // Sort times to get start and end
    const sortedTimes = [...selectedTimes].sort();
    const startTime = sortedTimes[0] ?? "";
    const lastTime = sortedTimes[sortedTimes.length - 1] ?? "";

    // Calculate end time from the last slot
    const timeParts = lastTime.split(":");
    const hoursStr = timeParts[0] ?? "0";
    const minutesStr = timeParts[1] ?? "0";
    const hours = parseInt(hoursStr, 10);
    const minutes = parseInt(minutesStr, 10);
    const endDate = new Date();
    endDate.setHours(hours, minutes + durationMins, 0, 0);
    const endTime = format(endDate, "HH:mm");

    const totalDuration = selectedTimes.length * durationMins;

    const selectedSlot: SelectedSlot = {
      id: `${dateStr}-${startTime}-${endTime}`,
      date: dateStr,
      startTime,
      endTime,
      durationMins: totalDuration,
      selectedTimes: sortedTimes,
    };

    setSlot(selectedSlot);
  }, [selectedDate, selectedTimes, slotSettings, setSlot]);

  // Clear selected times when date changes
  useEffect(() => {
    setSelectedTimes([]);
  }, [selectedDate]);

  // Handle confirming slot selection and moving to next step
  const handleConfirmSlots = useCallback(() => {
    if (slot) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      confirmSlotSelection();
    }
  }, [slot, confirmSlotSelection]);

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step === "instructor") setStep("lesson-type");
    else if (step === "datetime") setStep("instructor");
    else if (step === "confirm") setStep("datetime");
  }, [step, setStep]);

  const handleConfirmBooking = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await submitBooking();
  }, [submitBooking]);

  const handleBookingComplete = useCallback(() => {
    resetBooking();
    router.push("/(student)/(tabs)/lessons");
  }, [resetBooking]);

  const handleBookAnother = useCallback(() => {
    resetBooking();
    setSelectedDate(null);
  }, [resetBooking]);

  const handleClose = useCallback(() => {
    // If in the middle of booking, confirm before closing
    if (step !== "lesson-type") {
      Alert.alert(t("student.booking.cancelTitle"), t("student.booking.cancelMessage"), [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.confirm"),
          style: "destructive",
          onPress: () => {
            resetBooking();
            router.back();
          },
        },
      ]);
    } else {
      resetBooking();
      router.back();
    }
  }, [step, resetBooking, t]);

  // Get available count for calendar
  const getAvailableCount = useCallback(
    (date: Date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      const day = availableDays.find((d) => d.date === dateStr);
      return day?.available_count || 0;
    },
    [availableDays]
  );

  // Check if date is blocked
  const isDateBlocked = useCallback(
    (date: Date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      const day = availableDays.find((d) => d.date === dateStr);
      return day?.is_blocked || false;
    },
    [availableDays]
  );

  // Get slots for selected date
  const getSlotsForDate = useCallback(() => {
    if (!selectedDate) return [];
    const dateStr = format(selectedDate, "yyyy-MM-dd");
    const day = availableDays.find((d) => d.date === dateStr);
    return day?.slots || [];
  }, [selectedDate, availableDays]);

  // Render success screen
  if (step === "success") {
    return (
      <SuccessScreen
        title={t("student.booking.success")}
        message={t("student.booking.successMessage")}
        buttonText={t("student.booking.viewLessons")}
        onButtonPress={handleBookingComplete}
        secondaryButtonText={t("student.booking.bookAnother")}
        onSecondaryButtonPress={handleBookAnother}
        icon={<CalendarCheck2 size={48} color="#FFFFFF" strokeWidth={2} />}
        iconBackgroundColor={colors.success}
      />
    );
  }

  // Check if user has no instructors assigned
  if (step === "instructor" && !instructorsLoading && instructors.length === 0) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={["top"]}
      >
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {t("student.booking.title")}
          </Text>
          <Pressable onPress={handleClose} hitSlop={8} style={styles.closeButton}>
            <X size={24} color={colors.text} strokeWidth={2} />
          </Pressable>
        </View>
        <BookingProgress currentStep={step} />
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={<CalendarCheck2 size={48} color={colors.textSecondary} />}
            title={t("student.booking.noInstructors")}
            description={t("student.booking.noInstructorsDesc")}
            asCard={false}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      {/* Header with close button */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t("student.booking.title")}
        </Text>
        <Pressable onPress={handleClose} hitSlop={8} style={styles.closeButton}>
          <X size={24} color={colors.text} strokeWidth={2} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Progress indicator */}
        <BookingProgress currentStep={step} />

        {/* Step content */}
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Step 1: Lesson Type */}
          {step === "lesson-type" && (
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.stepTitle, { color: colors.text }]}>
                {t("student.booking.selectLessonType")}
              </Text>
              <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                {t("student.booking.selectLessonTypeDesc")}
              </Text>

              <View style={styles.optionsContainer}>
                {LESSON_TYPE_OPTIONS.map((option, index) => (
                  <Animated.View
                    key={option.type}
                    style={{
                      opacity: fadeAnim,
                      transform: [
                        {
                          translateY: fadeAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [20 + index * 5, 0],
                          }),
                        },
                      ],
                    }}
                  >
                    <LessonTypeCard
                      type={option.type}
                      label={option.label}
                      description={option.description}
                      icon={option.icon}
                      isSelected={lessonType === option.type}
                      onSelect={() => handleLessonTypeSelect(option.type)}
                      style={styles.optionCard}
                    />
                  </Animated.View>
                ))}
              </View>
            </ScrollView>
          )}

          {/* Step 2: Instructor Selection */}
          {step === "instructor" && (
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={instructorsLoading}
                  onRefresh={refetchInstructors}
                  tintColor={colors.primary}
                />
              }
            >
              <Text style={[styles.stepTitle, { color: colors.text }]}>
                {t("student.booking.selectInstructor")}
              </Text>
              <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                {t("student.booking.selectInstructorDesc")}
              </Text>

              <View style={styles.optionsContainer}>
                {instructors.map((inst, index) => (
                  <Animated.View
                    key={inst.id}
                    style={{
                      opacity: fadeAnim,
                      transform: [
                        {
                          translateY: fadeAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [20 + index * 5, 0],
                          }),
                        },
                      ],
                    }}
                  >
                    <InstructorSelectCard
                      instructor={{
                        id: inst.id,
                        firstName: inst.first_name,
                        lastName: inst.last_name,
                        profileImage: inst.image?.url,
                      }}
                      isSelected={instructor?.id === inst.id}
                      onSelect={() => handleInstructorSelect(inst)}
                      style={styles.optionCard}
                    />
                  </Animated.View>
                ))}
              </View>

              {/* Back button */}
              <Button
                title={t("common.back")}
                onPress={handleBack}
                variant="ghost"
                style={styles.backButton}
              />
            </ScrollView>
          )}

          {/* Step 3: Date/Time Selection */}
          {step === "datetime" && (
            <View style={styles.datetimeContainer}>
              <Text style={[styles.stepTitle, styles.stepTitlePadded, { color: colors.text }]}>
                {t("student.booking.selectDateTime")}
              </Text>
              <Text
                style={[
                  styles.stepSubtitle,
                  styles.stepSubtitlePadded,
                  { color: colors.textSecondary },
                ]}
              >
                {t("student.booking.selectDateTimeDesc")}
              </Text>

              {/* Calendar strip */}
              <CalendarStrip
                selectedDate={selectedDate}
                onSelectDate={handleDateSelect}
                getAvailableCount={getAvailableCount}
                isDateBlocked={isDateBlocked}
              />

              {/* Time slots */}
              <ScrollView
                style={styles.timeSlotsScroll}
                contentContainerStyle={styles.timeSlotsContent}
                showsVerticalScrollIndicator={false}
              >
                {selectedDate ? (
                  <TimeSlotGrid
                    slots={getSlotsForDate()}
                    selectedTimes={selectedTimes}
                    onToggleTime={handleTimeToggle}
                    slotDurationMins={slotSettings?.slotDurationMins ?? 45}
                    isLoading={slotsLoading || slotsFetching}
                  />
                ) : (
                  <View style={styles.selectDatePrompt}>
                    <Text style={[styles.selectDateText, { color: colors.textSecondary }]}>
                      {t("student.booking.selectDateFirst")}
                    </Text>
                  </View>
                )}
              </ScrollView>

              {/* Selection summary and actions */}
              <View style={[styles.bottomActions, { backgroundColor: colors.surface }]}>
                {slot && (
                  <View style={styles.selectionSummary}>
                    <Text style={[styles.selectionLabel, { color: colors.textSecondary }]}>
                      {t("student.booking.selectedTime")}
                    </Text>
                    <Text style={[styles.selectionValue, { color: colors.text }]}>
                      {slot.startTime} - {slot.endTime} ({slot.durationMins} {t("common.minutes")})
                    </Text>
                  </View>
                )}
                <View style={styles.actionButtons}>
                  <View style={styles.actionButtonWrapper}>
                    <Button
                      title={t("common.back")}
                      onPress={handleBack}
                      variant="outline"
                      fullWidth
                    />
                  </View>
                  <View style={styles.actionButtonWrapper}>
                    <Button
                      title={t("common.next")}
                      onPress={handleConfirmSlots}
                      disabled={!slot}
                      fullWidth
                    />
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Step 4: Confirmation */}
          {step === "confirm" && lessonType && instructor && slot && (
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <BookingConfirmation
                lessonType={lessonType}
                instructor={{
                  id: instructor.id,
                  firstName: instructor.firstName,
                  lastName: instructor.lastName,
                  profileImage: instructor.profileImage,
                }}
                date={slot.date}
                startTime={slot.startTime}
                endTime={slot.endTime}
                durationMins={slot.durationMins}
                pickupLocation={pickupLocation}
                notes={notes}
                onPickupLocationChange={(value) => setBookingDetails({ pickupLocation: value })}
                onNotesChange={(value) => setBookingDetails({ notes: value })}
              />

              {/* Action buttons */}
              <View style={styles.confirmActions}>
                <Button
                  title={t("student.booking.confirmBooking")}
                  onPress={handleConfirmBooking}
                  loading={isSubmitting}
                  fullWidth
                />
                <Button
                  title={t("common.back")}
                  onPress={handleBack}
                  variant="ghost"
                  fullWidth
                  style={styles.backButtonMargin}
                />
              </View>
            </ScrollView>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  closeButton: {
    padding: spacing[2],
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[8],
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: spacing[4],
    marginBottom: spacing[2],
  },
  stepTitlePadded: {
    paddingHorizontal: spacing[4],
  },
  stepSubtitle: {
    fontSize: 14,
    marginBottom: spacing[6],
    lineHeight: 20,
  },
  stepSubtitlePadded: {
    paddingHorizontal: spacing[4],
  },
  optionsContainer: {
    gap: spacing[3],
  },
  optionCard: {
    marginBottom: 0,
  },
  backButton: {
    marginTop: spacing[4],
    alignSelf: "center",
  },
  backButtonMargin: {
    marginTop: spacing[3],
  },
  datetimeContainer: {
    flex: 1,
  },
  timeSlotsScroll: {
    flex: 1,
  },
  timeSlotsContent: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[4],
  },
  selectDatePrompt: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[8],
  },
  selectDateText: {
    fontSize: 16,
    textAlign: "center",
  },
  bottomActions: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  selectionSummary: {
    marginBottom: spacing[3],
    alignItems: "center",
  },
  selectionLabel: {
    fontSize: 12,
    marginBottom: spacing[1],
  },
  selectionValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  actionButtons: {
    flexDirection: "row",
    gap: spacing[3],
  },
  actionButtonWrapper: {
    flex: 1,
  },
  confirmActions: {
    marginTop: spacing[6],
    paddingBottom: spacing[4],
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing[4],
  },
});
