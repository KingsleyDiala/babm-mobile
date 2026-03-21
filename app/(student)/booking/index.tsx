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

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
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
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useAtom, useSetAtom } from "jotai";
import { format } from "date-fns";
import * as Haptics from "expo-haptics";
import {
  CalendarCheck2,
  X,
  AlertTriangle,
  Euro,
  GraduationCap,
  Check,
  FileText,
  Receipt,
  Ban,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useStyles, spacing } from "@/styles";
import { Button, EmptyState, SkeletonLayouts, Skeleton } from "@/components/ui";
import { useConfirmation } from "@/hooks/useConfirmation";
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
  setProductAtom,
  clearProductAtom,
  setInstructorAtom,
  setSlotAtom,
  setBookingDetailsAtom,
  setBookingStepAtom,
  resetBookingAtom,
  confirmSlotSelectionAtom,
  type SelectedSlot,
  type BookingStep,
} from "@/store/booking.atom";
import {
  useAuth,
  useStudentInstructors,
  useAvailableSlots,
  useBookingRequest,
  useStudentProfile,
  usePriceCalculation,
  useInstructorAvailabilityCounts,
  useAvailableLessonTypes,
  useStudentBookingEligibility,
} from "@/hooks";
import { type BlockReason, type AvailableLessonTypeFromApi } from "@/types/booking";
import { ANIMATION_DURATION, ANIMATION_EASING } from "@/utils/animations";

// ============================================================================
// Constants
// ============================================================================

/**
 * Category to icon mapping for lesson type cards
 */
const CATEGORY_ICON_MAP: Readonly<Record<string, string>> = {
  PRACTICE: "car",
  SPECIAL_TRIP: "route",
  THEORY: "book-open",
  EXAM: "clipboard-check",
  FEE: "receipt",
  MATERIAL: "package",
  OTHER: "circle",
} as const;

const DEFAULT_ICON = "circle";

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get icon name based on price list entry category
 */
const getCategoryIcon = (category: string): string => {
  return CATEGORY_ICON_MAP[category] ?? DEFAULT_ICON;
};

// ============================================================================
// Types
// ============================================================================

interface ClassOption {
  id: string;
  name: string;
  description?: string;
}

// ============================================================================
// Sub-Components
// ============================================================================

interface BookingHeaderProps {
  title: string;
  onClose: () => void;
  colors: { background: string; text: string };
}

/**
 * Header component for the booking wizard
 * Uses useSafeAreaInsets directly for reliable safe area handling in fullScreenModal context
 */
function BookingHeader({ title, onClose, colors }: BookingHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing[3] }]}>
      <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
      <Pressable onPress={onClose} hitSlop={8} style={styles.closeButton}>
        <X size={24} color={colors.text} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

interface ClassCardProps {
  classOption: ClassOption;
  isSelected: boolean;
  onSelect: () => void;
  colors: {
    surface: string;
    primary: string;
    border: string;
    text: string;
    textSecondary: string;
  };
}

/**
 * Card component for class selection
 */
function ClassCard({ classOption, isSelected, onSelect, colors }: ClassCardProps) {
  const cardStyle: StyleProp<ViewStyle> = [
    styles.classCard,
    {
      backgroundColor: colors.surface,
      borderColor: isSelected ? colors.primary : colors.border,
      borderWidth: isSelected ? 2 : 1,
    },
  ];

  return (
    <Pressable style={cardStyle} onPress={onSelect}>
      <View style={[styles.classIconContainer, { backgroundColor: colors.primary + "15" }]}>
        <GraduationCap size={24} color={colors.primary} />
      </View>
      <View style={styles.classInfo}>
        <Text style={[styles.className, { color: colors.text }]}>{classOption.name}</Text>
        {classOption.description && (
          <Text
            style={[styles.classDescription, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {classOption.description}
          </Text>
        )}
      </View>
      {isSelected && (
        <View style={[styles.classCheckmark, { backgroundColor: colors.primary }]}>
          <Check size={14} color="#FFFFFF" strokeWidth={3} />
        </View>
      )}
    </Pressable>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function BookingScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();

  // Confirmation hook
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Selected date state (local for datetime step)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  // Booking state
  const [bookingState] = useAtom(bookingStateAtom);
  const setProduct = useSetAtom(setProductAtom);
  const clearProduct = useSetAtom(clearProductAtom);
  const setInstructor = useSetAtom(setInstructorAtom);
  const setSlot = useSetAtom(setSlotAtom);
  const setBookingDetails = useSetAtom(setBookingDetailsAtom);
  const setStep = useSetAtom(setBookingStepAtom);
  const resetBooking = useSetAtom(resetBookingAtom);
  const confirmSlotSelection = useSetAtom(confirmSlotSelectionAtom);

  const { step, product, lessonType, instructor, slot, pickupLocation, notes } = bookingState;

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

  // Fetch availability counts for all instructors (for step 2 cards)
  const instructorIds = instructors.map((i) => i.id);
  const { getCount: getAvailabilityCount } = useInstructorAvailabilityCounts({
    instructorIds,
    daysAhead: 7,
    enabled: step === "instructor" && instructorIds.length > 0,
  });

  // Fetch available slots for step 3
  const {
    days: availableDays,
    isLoading: slotsLoading,
    isFetching: slotsFetching,
    error: slotsError,
    refetch: refetchSlots,
    settings: slotSettings,
    getBlockReason: getBlockReasonForDateStr,
    getLessonTypeRestriction: getLessonTypeRestrictionForDateStr,
    isLessonTypeAllowed: checkLessonTypeAllowed,
  } = useAvailableSlots({
    instructorId: instructor?.id || "",
    enabled: step === "datetime" && !!instructor?.id,
  });

  // Get student profile for default pickup location and class ID
  const { profile: studentProfile, classCount, isLoading: profileLoading } = useStudentProfile();

  // Check booking eligibility (document signing status + admin restrictions)
  const {
    canBook,
    cannotBookReason,
    blockingReasonType,
    isLoading: eligibilityLoading,
  } = useStudentBookingEligibility();

  // Animation for eligibility blocking state
  const eligibilityBlockAnim = useRef(new Animated.Value(0)).current;
  const showEligibilityBlock = !eligibilityLoading && !canBook;

  useEffect(() => {
    if (showEligibilityBlock) {
      // Animate in with spring for a smooth entrance
      Animated.spring(eligibilityBlockAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }).start();
    } else {
      eligibilityBlockAnim.setValue(0);
    }
  }, [showEligibilityBlock, eligibilityBlockAnim]);

  // Class selection state (for students with multiple classes)
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);

  // Check if student has multiple classes
  const hasMultipleClasses = classCount > 1;
  const studentClasses = studentProfile?.classes || [];

  // Get effective class ID - use selected if multiple classes, otherwise first class
  // Convert null to undefined for API compatibility
  const classId = hasMultipleClasses
    ? (selectedClassId ?? undefined)
    : studentProfile?.classes?.[0]?.id;

  // Fetch available lesson types from student's price list
  const {
    lessonTypes: availableLessonTypes,
    isLoading: lessonTypesLoading,
    toSelectedProduct,
  } = useAvailableLessonTypes({
    classId,
    enabled: step === "lesson-type",
  });

  // Booking request mutation
  const {
    submitBooking,
    isSubmitting,
    FeedbackModalComponent: BookingFeedbackModal,
  } = useBookingRequest({
    studentId,
    classId,
  });

  // Price calculation (enabled during datetime and confirm steps for real-time preview)
  // Uses product.id (product_id) for direct price lookup
  const {
    totalPrice,
    cancellationPolicy,
    isFetching: priceFetching,
    error: priceError,
  } = usePriceCalculation({
    productId: product?.id,
    lessonType, // Fallback for backwards compatibility
    durationMinutes: slot?.durationMins ?? 0,
    classId,
    enabled: (step === "datetime" || step === "confirm") && (!!product || !!lessonType) && !!slot,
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

  // Store calculated price in booking state so submitBooking() uses the correct value
  useEffect(() => {
    if (totalPrice !== null) {
      setBookingDetails({ price: totalPrice });
    }
  }, [totalPrice, setBookingDetails]);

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
  const handleClassSelect = useCallback(
    (classId: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedClassId(classId);
      // Reset product selection when class changes (lesson types may differ)
      clearProduct();
    },
    [clearProduct]
  );

  const handleLessonTypeSelect = useCallback(
    (lessonTypeFromApi: AvailableLessonTypeFromApi) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      // Convert API response to SelectedProduct and set it
      const selectedProduct = toSelectedProduct(lessonTypeFromApi);
      setProduct(selectedProduct);
    },
    [setProduct, toSelectedProduct]
  );

  const handleInstructorSelect = useCallback(
    async (inst: (typeof instructors)[0]) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Branch mismatch warning
      const studentBranch = studentProfile?.branch;
      const instructorBranch = inst.branch;

      if (studentBranch && instructorBranch && studentBranch.id !== instructorBranch.id) {
        const confirmed = await confirm({
          type: "warning",
          title: t("common.branchWarnings.title"),
          message: t("common.branchWarnings.crossBranchBooking", {
            instructorBranch: instructorBranch.name,
            studentBranch: studentBranch.name,
          }),
          confirmText: t("common.branchWarnings.proceedAnyway"),
          cancelText: t("common.cancel"),
        });

        if (!confirmed) return;
      }

      setInstructor({
        id: inst.id,
        firstName: inst.first_name,
        lastName: inst.last_name,
        profileImage: inst.image?.url,
      });
    },
    [setInstructor, studentProfile, confirm, t]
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
  const slotDurationMins = slotSettings?.slotDurationMins ?? 45;
  useEffect(() => {
    if (!selectedDate || selectedTimes.length === 0) {
      setSlot(null);
      return;
    }

    const dateStr = format(selectedDate, "yyyy-MM-dd");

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
    endDate.setHours(hours, minutes + slotDurationMins, 0, 0);
    const endTime = format(endDate, "HH:mm");

    const totalDuration = selectedTimes.length * slotDurationMins;

    const selectedSlot: SelectedSlot = {
      id: `${dateStr}-${startTime}-${endTime}`,
      date: dateStr,
      startTime,
      endTime,
      durationMins: totalDuration,
      selectedTimes: sortedTimes,
    };

    setSlot(selectedSlot);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, selectedTimes, slotDurationMins]);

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

  // Handle navigating to a completed step via progress indicator
  const handleStepPress = useCallback(
    (targetStep: BookingStep) => {
      // Only allow navigation to completed steps (steps before current)
      const stepOrder: BookingStep[] = ["lesson-type", "instructor", "datetime", "confirm"];
      const currentIndex = stepOrder.indexOf(step);
      const targetIndex = stepOrder.indexOf(targetStep);

      if (targetIndex < currentIndex) {
        setStep(targetStep);
      }
    },
    [step, setStep]
  );

  const handleConfirmBooking = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const createdRequest = await submitBooking();
    if (createdRequest) {
      resetBooking();
      router.replace({
        pathname: "/(student)/requests-offers",
        params: { tab: "outgoing", newRequestId: createdRequest.id },
      });
    }
  }, [submitBooking, resetBooking]);

  const handleClose = useCallback(async () => {
    // If in the middle of booking, confirm before closing
    if (step !== "lesson-type") {
      const confirmed = await confirm({
        type: "warning",
        title: t("student.booking.cancelTitle"),
        message: t("student.booking.cancelMessage"),
        confirmText: t("common.confirm"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        resetBooking();
        router.back();
      }
    } else {
      resetBooking();
      router.back();
    }
  }, [step, resetBooking, t, confirm]);

  // Get available count for calendar - count actual available slots
  const getAvailableCount = useCallback(
    (date: Date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      const day = availableDays.find((d) => d.date === dateStr);
      if (!day) return 0;
      // Count slots that are actually available (not booked/blocked)
      const availableSlots = day.slots?.filter((s) => s.available) || [];
      return availableSlots.length > 0 ? availableSlots.length : day.available_count || 0;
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

  // Check if we have availability data for a date
  const hasDataForDate = useCallback(
    (date: Date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      return availableDays.some((d) => d.date === dateStr);
    },
    [availableDays]
  );

  // Get block reason for a date (wrapper that takes Date instead of string)
  const getBlockReason = useCallback(
    (date: Date): { reason?: BlockReason; text?: string } | null => {
      const dateStr = format(date, "yyyy-MM-dd");
      return getBlockReasonForDateStr(dateStr);
    },
    [getBlockReasonForDateStr]
  );

  // Get lesson type restriction for a date (wrapper that takes Date instead of string)
  const getLessonTypeRestriction = useCallback(
    (date: Date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      return getLessonTypeRestrictionForDateStr(dateStr);
    },
    [getLessonTypeRestrictionForDateStr]
  );

  // Check if selected lesson type is allowed on selected date
  const selectedLessonTypeAllowed = useMemo(() => {
    if (!selectedDate || !lessonType) return true;
    const dateStr = format(selectedDate, "yyyy-MM-dd");
    return checkLessonTypeAllowed(dateStr, lessonType);
  }, [selectedDate, lessonType, checkLessonTypeAllowed]);

  // Get slots for selected date (filtered by minimum notice hours)
  const getSlotsForDate = useCallback(() => {
    if (!selectedDate) return [];
    const dateStr = format(selectedDate, "yyyy-MM-dd");
    const day = availableDays.find((d) => d.date === dateStr);
    const slots = day?.slots || [];

    // Filter out slots that don't meet minimum notice hours requirement
    const minNoticeHours = slotSettings?.minNoticeHours ?? 0;
    if (minNoticeHours <= 0) return slots;

    const now = new Date();
    const minNoticeTime = new Date(now.getTime() + minNoticeHours * 60 * 60 * 1000);

    return slots.map((slot) => {
      // Parse slot time and combine with selected date
      const [hoursStr, minsStr] = slot.time.split(":");
      const slotDate = new Date(selectedDate);
      slotDate.setHours(parseInt(hoursStr ?? "0", 10), parseInt(minsStr ?? "0", 10), 0, 0);

      // If slot is before the minimum notice time, mark as unavailable
      if (slotDate < minNoticeTime) {
        return {
          ...slot,
          available: false,
          reason: "blocked" as const,
        };
      }
      return slot;
    });
  }, [selectedDate, availableDays, slotSettings?.minNoticeHours]);

  // Show blocking state if student cannot book (documents not signed or booking restricted)
  if (showEligibilityBlock) {
    // Navigation handlers for different blocking reasons
    const handleGoToDocuments = () => {
      resetBooking();
      router.replace("/(student)/profile/documents");
    };

    const handleGoToInvoices = () => {
      resetBooking();
      router.replace("/(student)/profile/invoices");
    };

    const handleContactSchool = () => {
      resetBooking();
      router.replace("/(student)/help");
    };

    // Get appropriate content based on blocking reason type
    const getBlockingContent = () => {
      switch (blockingReasonType) {
        case "documents":
          return {
            icon: <FileText size={48} color={colors.warning} />,
            title: t("student.booking.documentsRequired"),
            description: cannotBookReason || t("student.booking.signDocumentsFirst"),
            buttonTitle: t("student.booking.goToDocuments"),
            onPress: handleGoToDocuments,
            showButton: true,
          };
        case "invoices":
          return {
            icon: <Receipt size={48} color={colors.error} />,
            title: t("student.booking.invoicesOverdue"),
            description: cannotBookReason || t("student.booking.invoicesOverdueDescription"),
            buttonTitle: t("student.booking.goToInvoices"),
            onPress: handleGoToInvoices,
            showButton: true,
          };
        case "no_class":
          return {
            icon: <GraduationCap size={48} color={colors.warning} />,
            title: t("student.booking.noClassAssigned"),
            description: cannotBookReason || t("student.booking.noClassAssignedDescription"),
            buttonTitle: t("student.booking.contactSchool"),
            onPress: handleContactSchool,
            showButton: true,
          };
        case "admin_restriction":
          return {
            icon: <Ban size={48} color={colors.error} />,
            title: t("student.booking.adminRestriction"),
            description: cannotBookReason || t("student.booking.adminRestrictionDescription"),
            buttonTitle: t("student.booking.contactSchool"),
            onPress: handleContactSchool,
            showButton: true,
          };
        default:
          // Fallback for unknown reasons
          return {
            icon: <AlertTriangle size={48} color={colors.warning} />,
            title: t("student.booking.cannotBook"),
            description: cannotBookReason || t("student.booking.adminRestrictionDescription"),
            buttonTitle: t("student.booking.contactSchool"),
            onPress: handleContactSchool,
            showButton: true,
          };
      }
    };

    const blockingContent = getBlockingContent();

    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <BookingHeader title={t("student.booking.title")} onClose={handleClose} colors={colors} />
        <Animated.View
          style={[
            styles.emptyContainer,
            {
              opacity: eligibilityBlockAnim,
              transform: [
                {
                  translateY: eligibilityBlockAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
                {
                  scale: eligibilityBlockAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.95, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <EmptyState
            icon={blockingContent.icon}
            title={blockingContent.title}
            description={blockingContent.description}
            asCard={false}
          />
          {blockingContent.showButton && (
            <Button
              title={blockingContent.buttonTitle}
              onPress={blockingContent.onPress}
              style={{ marginTop: spacing[4] }}
            />
          )}
        </Animated.View>
      </View>
    );
  }

  // Show loading while checking eligibility
  if (eligibilityLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <BookingHeader title={t("student.booking.title")} onClose={handleClose} colors={colors} />
        <View style={styles.emptyContainer}>
          <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
            {t("student.booking.checkingEligibility")}
          </Text>
        </View>
      </View>
    );
  }

  // Check if user has no instructors assigned
  if (step === "instructor" && !instructorsLoading && instructors.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <BookingHeader title={t("student.booking.title")} onClose={handleClose} colors={colors} />
        <BookingProgress currentStep={step} onStepPress={handleStepPress} />
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={<CalendarCheck2 size={48} color={colors.textSecondary} />}
            title={t("student.booking.noInstructors")}
            description={t("student.booking.noInstructorsDesc")}
            asCard={false}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BookingHeader title={t("student.booking.title")} onClose={handleClose} colors={colors} />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Progress indicator */}
        <BookingProgress currentStep={step} onStepPress={handleStepPress} />

        {/* Booking restriction warning */}
        {studentProfile?.booking_restricted && (
          <View style={[styles.restrictionBanner, { backgroundColor: `${colors.warning}15` }]}>
            <AlertTriangle size={20} color={colors.warning} />
            <View style={styles.restrictionTextContainer}>
              <Text style={[styles.restrictionTitle, { color: colors.warning }]}>
                {t("student.booking.bookingRestricted")}
              </Text>
              {studentProfile.restriction_reason && (
                <Text style={[styles.restrictionReason, { color: colors.textSecondary }]}>
                  {studentProfile.restriction_reason}
                </Text>
              )}
            </View>
          </View>
        )}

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
              {/* Loading state while profile loads */}
              {profileLoading ? (
                <>
                  <Text style={[styles.stepTitle, { color: colors.text }]}>
                    {t("student.booking.selectLessonType")}
                  </Text>
                  <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                    {t("student.booking.selectLessonTypeDesc")}
                  </Text>
                  <View style={styles.optionsContainer}>
                    {[1, 2, 3, 4].map((i) => (
                      <Skeleton
                        key={i}
                        width="100%"
                        height={80}
                        borderRadius={12}
                        style={{ marginBottom: 12 }}
                      />
                    ))}
                  </View>
                </>
              ) : (
                <>
                  {/* Class Selection - Only show if student has multiple classes */}
                  {hasMultipleClasses && (
                    <>
                      <Text style={[styles.stepTitle, { color: colors.text }]}>
                        {t("student.booking.selectClass")}
                      </Text>
                      <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                        {t("student.booking.selectClassDesc")}
                      </Text>
                      <View style={styles.classOptionsContainer}>
                        {studentClasses.map((classOption) => (
                          <ClassCard
                            key={classOption.id}
                            classOption={classOption}
                            isSelected={selectedClassId === classOption.id}
                            onSelect={() => handleClassSelect(classOption.id)}
                            colors={colors}
                          />
                        ))}
                      </View>

                      {/* Divider after class selection */}
                      {selectedClassId && (
                        <View style={[styles.sectionDivider, { borderColor: colors.border }]} />
                      )}
                    </>
                  )}

                  {/* Lesson Type Selection - Show after class is selected (or immediately if single class) */}
                  {(!hasMultipleClasses || selectedClassId) && (
                    <>
                      <Text style={[styles.stepTitle, { color: colors.text }]}>
                        {t("student.booking.selectLessonType")}
                      </Text>
                      <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                        {t("student.booking.selectLessonTypeDesc")}
                      </Text>

                      {lessonTypesLoading ? (
                        <View style={styles.optionsContainer}>
                          {[1, 2, 3, 4].map((i) => (
                            <Skeleton
                              key={i}
                              width="100%"
                              height={80}
                              borderRadius={12}
                              style={{ marginBottom: 12 }}
                            />
                          ))}
                        </View>
                      ) : availableLessonTypes.length === 0 ? (
                        <EmptyState
                          icon={<AlertTriangle size={32} color={colors.warning} />}
                          title={t("student.booking.noLessonTypes")}
                          description={t("student.booking.noLessonTypesDesc")}
                        />
                      ) : (
                        <View style={styles.optionsContainer}>
                          {availableLessonTypes.map((lessonTypeOption, index) => (
                            <Animated.View
                              key={lessonTypeOption.id}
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
                                type={lessonTypeOption.category}
                                label={lessonTypeOption.name}
                                description={`${lessonTypeOption.price_per_unit.toFixed(2)} € / Einheit`}
                                icon={getCategoryIcon(lessonTypeOption.category)}
                                isSelected={product?.id === lessonTypeOption.id}
                                onSelect={() => handleLessonTypeSelect(lessonTypeOption)}
                                style={styles.optionCard}
                              />
                            </Animated.View>
                          ))}
                        </View>
                      )}
                    </>
                  )}
                </>
              )}
            </ScrollView>
          )}

          {/* Step 2: Instructor Selection */}
          {step === "instructor" && (
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={instructorsLoading && instructors.length > 0}
                  onRefresh={refetchInstructors}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                />
              }
            >
              <Text style={[styles.stepTitle, { color: colors.text }]}>
                {t("student.booking.selectInstructor")}
              </Text>
              <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                {t("student.booking.selectInstructorDesc")}
              </Text>

              {instructorsLoading && instructors.length === 0 ? (
                <SkeletonLayouts.InstructorList count={2} />
              ) : (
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
                          availableSlotsCount: getAvailabilityCount(inst.id),
                        }}
                        isSelected={instructor?.id === inst.id}
                        onSelect={() => handleInstructorSelect(inst)}
                        style={styles.optionCard}
                      />
                    </Animated.View>
                  ))}
                </View>
              )}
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

              {/* Slots loading error state */}
              {slotsError && !slotsLoading && (
                <View
                  style={[
                    styles.slotsErrorContainer,
                    { backgroundColor: `${colors.error}10`, borderColor: `${colors.error}30` },
                  ]}
                >
                  <AlertTriangle size={18} color={colors.error} strokeWidth={2} />
                  <View style={styles.slotsErrorContent}>
                    <Text style={[styles.slotsErrorText, { color: colors.error }]}>
                      {t("student.booking.slotsLoadError")}
                    </Text>
                    {__DEV__ && (
                      <Text style={[styles.slotsErrorText, { color: colors.error, fontSize: 11 }]}>
                        {(slotsError as Error)?.message ?? String(slotsError)}
                      </Text>
                    )}
                  </View>
                  <Pressable
                    onPress={() => refetchSlots()}
                    style={[styles.retryButton, { borderColor: colors.error }]}
                  >
                    <Text style={[styles.retryButtonText, { color: colors.error }]}>
                      {t("common.retry")}
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* Calendar strip */}
              <CalendarStrip
                selectedDate={selectedDate}
                onSelectDate={handleDateSelect}
                days={slotSettings?.bookingWindowDays ?? 14}
                getAvailableCount={getAvailableCount}
                isDateBlocked={isDateBlocked}
                getBlockReason={getBlockReason}
                getLessonTypeRestriction={getLessonTypeRestriction}
                hasDataForDate={hasDataForDate}
                isLoading={slotsLoading}
              />

              {/* Lesson type restriction warning */}
              {selectedDate && !selectedLessonTypeAllowed && (
                <View
                  style={[
                    styles.restrictionWarning,
                    { backgroundColor: `${colors.warning}15`, borderColor: `${colors.warning}40` },
                  ]}
                >
                  <AlertTriangle size={18} color={colors.warning} strokeWidth={2} />
                  <View style={styles.restrictionWarningContent}>
                    <Text style={[styles.restrictionWarningTitle, { color: colors.warning }]}>
                      {t("student.booking.lessonTypeRestricted")}
                    </Text>
                    <Text style={[styles.restrictionWarningText, { color: colors.textSecondary }]}>
                      {getLessonTypeRestriction(selectedDate)?.type === "VEHICLE_UNAVAILABLE"
                        ? t("student.booking.vehicleUnavailableWarning")
                        : t("student.booking.theoryOnlyWarning")}
                    </Text>
                  </View>
                </View>
              )}

              {/* Time slots */}
              <ScrollView
                style={styles.timeSlotsScroll}
                contentContainerStyle={styles.timeSlotsContent}
                showsVerticalScrollIndicator={false}
              >
                {selectedDate ? (
                  selectedLessonTypeAllowed ? (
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
                        {t("student.booking.chooseDifferentDate")}
                      </Text>
                    </View>
                  )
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
                    <View style={styles.summaryRow}>
                      <View style={styles.summaryItem}>
                        <Text style={[styles.selectionLabel, { color: colors.textSecondary }]}>
                          {t("student.booking.selectedTime")}
                        </Text>
                        <Text style={[styles.selectionValue, { color: colors.text }]}>
                          {slot.startTime} - {slot.endTime}
                        </Text>
                        <Text style={[styles.durationText, { color: colors.textSecondary }]}>
                          {slot.durationMins} {t("common.minutes")}
                        </Text>
                      </View>
                      <View style={styles.priceDivider} />
                      <View style={styles.summaryItem}>
                        <Text style={[styles.selectionLabel, { color: colors.textSecondary }]}>
                          {t("student.booking.estimatedPrice")}
                        </Text>
                        {priceFetching ? (
                          <Skeleton width={70} height={22} borderRadius={4} />
                        ) : totalPrice !== null ? (
                          <View style={styles.priceContainer}>
                            <Euro size={16} color={colors.success} strokeWidth={2.5} />
                            <Text style={[styles.priceValue, { color: colors.success }]}>
                              {totalPrice.toFixed(2)}
                            </Text>
                          </View>
                        ) : priceError ? (
                          <Text style={[styles.priceUnavailable, { color: colors.textTertiary }]}>
                            {t("student.booking.priceUnavailable")}
                          </Text>
                        ) : (
                          <Text style={[styles.priceValue, { color: colors.textTertiary }]}>
                            --
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>
                )}
                <Button
                  title={t("common.next")}
                  onPress={handleConfirmSlots}
                  disabled={!slot}
                  fullWidth
                />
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
                price={totalPrice ?? undefined}
                autoApprove={slotSettings?.autoApprove}
                cancellationPolicy={cancellationPolicy ?? undefined}
              />

              {/* Action buttons */}
              <View style={styles.confirmActions}>
                <Button
                  title={t("student.booking.confirmBooking")}
                  onPress={handleConfirmBooking}
                  loading={isSubmitting}
                  fullWidth
                />
              </View>
            </ScrollView>
          )}
        </Animated.View>
      </KeyboardAvoidingView>

      {/* Modals */}
      <ConfirmationModalComponent />
      <BookingFeedbackModal />
    </View>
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
    paddingBottom: spacing[3],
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
  restrictionBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[3],
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
    padding: spacing[3],
    borderRadius: 12,
  },
  restrictionTextContainer: {
    flex: 1,
  },
  restrictionTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: spacing[1],
  },
  restrictionReason: {
    fontSize: 13,
    lineHeight: 18,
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
  // Class selection styles
  classOptionsContainer: {
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  classCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[4],
    borderRadius: 12,
    gap: spacing[3],
  },
  classIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  classInfo: {
    flex: 1,
  },
  className: {
    fontSize: 16,
    fontWeight: "600",
  },
  classDescription: {
    fontSize: 13,
    marginTop: 2,
  },
  classCheckmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionDivider: {
    borderTopWidth: 1,
    marginVertical: spacing[4],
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
  slotsErrorContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[3],
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
    borderRadius: 12,
    borderWidth: 1,
    gap: spacing[2],
  },
  slotsErrorContent: {
    flex: 1,
  },
  slotsErrorText: {
    fontSize: 13,
    fontWeight: "500",
  },
  retryButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: 8,
    borderWidth: 1,
  },
  retryButtonText: {
    fontSize: 13,
    fontWeight: "600",
  },
  restrictionWarning: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: spacing[3],
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
    borderRadius: 12,
    borderWidth: 1,
    gap: spacing[3],
  },
  restrictionWarningContent: {
    flex: 1,
  },
  restrictionWarningTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  restrictionWarningText: {
    fontSize: 13,
    lineHeight: 18,
  },
  bottomActions: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  selectionSummary: {
    marginBottom: spacing[3],
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
  },
  priceDivider: {
    width: 1,
    height: 40,
    backgroundColor: "rgba(0,0,0,0.1)",
    marginHorizontal: spacing[3],
  },
  selectionLabel: {
    fontSize: 11,
    marginBottom: spacing[1],
    textTransform: "uppercase",
    fontWeight: "500",
  },
  selectionValue: {
    fontSize: 17,
    fontWeight: "700",
  },
  durationText: {
    fontSize: 12,
    marginTop: 2,
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  priceUnavailable: {
    fontSize: 12,
    fontStyle: "italic",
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
