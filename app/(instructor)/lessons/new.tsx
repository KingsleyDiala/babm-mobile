/**
 * New Lesson Screen
 * Form for instructors to schedule a new driving lesson (offer to student)
 * Student must accept the offer before it becomes an appointment
 */

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Animated,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  ChevronDown,
  Calendar,
  Clock,
  Car,
  MapPin,
  User,
  AlertCircle,
  GraduationCap,
  Building2,
  BookOpen,
  BarChart3,
  History,
  Search,
} from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";
import {
  format,
  startOfMonth,
  endOfMonth,
  addMonths,
  parseISO,
  formatDistanceToNow,
} from "date-fns";
import { de as deLocale } from "date-fns/locale";

import { useTranslation } from "@/i18n";
import {
  Avatar,
  BottomSheet,
  Button,
  Skeleton,
  SuccessScreen,
  BlurredHeaderScreen,
} from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { Send } from "lucide-react-native";
import { ANIMATION_DURATION, ANIMATION_EASING } from "@/utils/animations";
import {
  useInstructorStudents,
  useInstructorProfile,
  useInstructorLessons,
  useCreateLessonOffer,
  useAvailableLessonTypesForStudent,
  useStudentEligibilityForInstructor,
  useStudentClassesProgress,
  useMobileRestrictions,
} from "@/hooks";
import { useAdkProgress } from "@/hooks/useAdkProgress";
import type {
  AvailableSlot,
  AvailableLessonTypeFromApi,
  SelectedProduct,
  BlockReason,
} from "@/types/booking";
import { bookingApi, getStudentBookingEligibility } from "@/api/booking.api";
import { getErrorMessage } from "@/api/client";
import { checkStudentEligibility, getPrimaryEligibilityReason } from "@/utils/student-eligibility";
import { LessonDatePicker } from "@/components/booking/LessonDatePicker";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";

// Icons for lesson types
import { Route, ClipboardCheck } from "lucide-react-native";

// ============================================================================
// Constants (defined outside component to prevent recreation on every render)
// ============================================================================

// Time slots for lesson scheduling (30-minute intervals from 07:00 to 21:00)
const TIME_SLOTS: readonly string[] = Array.from({ length: 29 }, (_, i) => {
  const totalMinutes = 7 * 60 + i * 30; // Start at 07:00
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
});

// Helper to get hour from time string
const getHourFromTimeString = (time: string): number => {
  return parseInt(time.split(":")[0] ?? "0", 10);
};

// Group time slots by time of day for better visualization
const TIME_PERIODS: readonly { key: string; labelKey: string; slots: string[] }[] = [
  {
    key: "morning",
    labelKey: "morning",
    slots: TIME_SLOTS.filter((t) => getHourFromTimeString(t) < 12),
  },
  {
    key: "afternoon",
    labelKey: "afternoon",
    slots: TIME_SLOTS.filter((t) => {
      const h = getHourFromTimeString(t);
      return h >= 12 && h < 17;
    }),
  },
  {
    key: "evening",
    labelKey: "evening",
    slots: TIME_SLOTS.filter((t) => getHourFromTimeString(t) >= 17),
  },
];

// Duration options in minutes (common lesson durations)
interface DurationOption {
  value: number;
  label: string;
  units: number;
}

const DURATION_OPTIONS: readonly DurationOption[] = [
  { value: 45, label: "45 min", units: 1 },
  { value: 90, label: "90 min", units: 2 },
  { value: 135, label: "135 min", units: 3 },
] as const;

// Standard training unit duration in German driving schools (45 minutes)
const TRAINING_UNIT_DURATION_MINS = 45;

// ============================================================================
// Utility Functions (defined outside component for reusability)
// ============================================================================

/**
 * Calculate end time from start time and duration
 * @param startTime - Start time in HH:MM format
 * @param durationMinutes - Duration in minutes
 * @returns End time in HH:MM format
 */
const calculateEndTime = (startTime: string, durationMinutes: number): string => {
  const [hours, minutes] = startTime.split(":").map(Number);
  const totalMinutes = (hours ?? 0) * 60 + (minutes ?? 0) + durationMinutes;
  const endHours = Math.floor(totalMinutes / 60) % 24;
  const endMins = totalMinutes % 60;
  return `${endHours.toString().padStart(2, "0")}:${endMins.toString().padStart(2, "0")}`;
};

/**
 * Get icon component for lesson category from price list
 */
const getCategoryIcon = (category: string, color: string, size = 18): React.ReactElement => {
  switch (category) {
    case "SPECIAL_TRIP":
      return <Route size={size} color={color} />;
    case "EXAM_PREP":
      return <ClipboardCheck size={size} color={color} />;
    case "PRACTICE":
    default:
      return <Car size={size} color={color} />;
  }
};

/**
 * Filter lesson types to only include practice types (exclude theory - managed by admin)
 */
const filterPracticeLessonTypes = (
  types: AvailableLessonTypeFromApi[]
): AvailableLessonTypeFromApi[] => types.filter((t) => t.category !== "THEORY");

// ============================================================================
// Type Definitions
// ============================================================================

/** Class type for selection */
interface ClassOption {
  id: string;
  name: string;
  description?: string;
  category?: string;
}

/** Extended student type with eligibility fields (may be present at runtime from API) */
interface StudentForLocalCheck {
  deleted_at?: string | null;
  archived_at?: string | null;
  booking_restricted?: boolean;
  restriction_reason?: string | null;
  price_list_id?: string | null;
  price_list?: { id: string } | null;
  balance?: number;
  credit_limit?: number | null;
}

/** Student type from hook */
interface StudentOption {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  image?: { url: string } | null;
  class_id?: string;
  classes?: ClassOption[];
  branch_id?: string;
  /** Branch with ID and address for default pickup location */
  branch?: {
    id?: string;
    name?: string;
    address?: string;
    city?: string;
    postcode?: string;
  } | null;
}

/** Branch type from instructor profile */
interface BranchOption {
  id: string;
  name: string;
  address?: string;
  city?: string;
  postcode?: string;
}

/** Vehicle type from instructor profile */
interface VehicleOption {
  id: string;
  name: string;
  brand?: string;
  model?: string;
  license_plate?: string;
  transmission?: string;
  status?: string;
}

/** Slot unavailability reason for visual feedback */
type SlotUnavailableReason =
  | "available"
  | "outside_availability"
  | "past"
  | "booked"
  | "pending"
  | "blocked"
  | "day_blocked";

// ============================================================================
// Student Row Component (reusable across recent/all student sections)
// ============================================================================

interface StudentRowProps {
  student: {
    id: string;
    first_name: string;
    last_name: string;
    email?: string;
    image?: { url: string } | null;
  };
  onPress: () => void;
  isSelected: boolean;
  isChecking: boolean;
  isDisabled: boolean;
  colors: { primary: string };
}

function StudentRow({
  student,
  onPress,
  isSelected,
  isChecking,
  isDisabled,
  colors,
}: StudentRowProps) {
  const styles = useScreenStyles();
  return (
    <Pressable
      key={student.id}
      style={[
        styles.sheetOption,
        isSelected && styles.sheetOptionActive,
        isChecking && styles.sheetOptionChecking,
        isDisabled && styles.sheetOptionDisabled,
      ]}
      onPress={onPress}
      disabled={isDisabled || isChecking}
    >
      <Avatar
        source={student.image?.url || null}
        name={`${student.first_name} ${student.last_name}`}
        size="md"
      />
      <View style={styles.sheetOptionInfo}>
        <Text style={[styles.sheetOptionTitle, isDisabled && styles.sheetOptionTitleDisabled]}>
          {student.first_name} {student.last_name}
        </Text>
        <Text
          style={[styles.sheetOptionSubtitle, isDisabled && styles.sheetOptionSubtitleDisabled]}
        >
          {student.email}
        </Text>
      </View>
      {isChecking ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : isSelected ? (
        <View style={styles.checkmark}>
          <Text style={styles.checkmarkText}>✓</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function NewLessonScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Feedback hooks
  const { showError, hide: hideFeedback, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Mobile restrictions
  const { lessonManagementMode } = useMobileRestrictions();
  const isReadOnly = lessonManagementMode === "READ_ONLY";

  // Get URL params (studentId may be passed from student detail screen)
  const { studentId: preselectedStudentId } = useLocalSearchParams<{ studentId?: string }>();

  // Data hooks
  const { students, isLoading: studentsLoading } = useInstructorStudents({ status: "active" });
  const { profile: instructorProfile, isLoading: profileLoading } = useInstructorProfile();
  const { createOffer, isPending: isCreating } = useCreateLessonOffer();

  // Success state for showing success screen
  const [showSuccess, setShowSuccess] = useState(false);
  const [successStudentName, setSuccessStudentName] = useState("");

  // Student search state (declared early — used by useMemo below)
  const [studentSearchQuery, setStudentSearchQuery] = useState("");

  // Form state - student selection first (needed for lesson types)
  const [selectedStudent, setSelectedStudent] = useState<StudentOption | null>(null);
  const [selectedClass, setSelectedClass] = useState<ClassOption | null>(null);

  // Check if student has multiple classes (requires class selection)
  const studentHasMultipleClasses = (selectedStudent?.classes?.length ?? 0) > 1;
  const effectiveClassId = selectedClass?.id || selectedStudent?.class_id;

  // Training progress for selected student (shown in info card)
  const { classBreakdowns: trainingBreakdowns, isLoading: trainingProgressLoading } =
    useStudentClassesProgress({
      studentId: selectedStudent?.id || "",
      enabled: !!selectedStudent?.id,
    });

  // ADK progress for selected student + class
  const { progress: adkProgress, isLoading: adkLoading } = useAdkProgress({
    studentId: selectedStudent?.id || "",
    classId: effectiveClassId || "",
    enabled: !!selectedStudent?.id && !!effectiveClassId,
  });

  // All lessons (unfiltered) — used to derive recently booked students
  const { pastLessons: allPastLessons, getLessonTypeLabel: getLessonLabel } = useInstructorLessons(
    {}
  );

  // Recently booked student IDs (most recent first, deduplicated)
  const recentStudentIds = useMemo(() => {
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const lesson of allPastLessons) {
      if (!seen.has(lesson.student_id)) {
        seen.add(lesson.student_id);
        ids.push(lesson.student_id);
      }
      if (ids.length >= 5) break;
    }
    return ids;
  }, [allPastLessons]);

  // Filtered + sectioned student list for the selection sheet
  const { recentStudents, otherStudents } = useMemo(() => {
    const query = studentSearchQuery.toLowerCase().trim();
    const filtered = query
      ? students.filter(
          (s) =>
            s.first_name.toLowerCase().includes(query) ||
            s.last_name.toLowerCase().includes(query) ||
            (s.email && s.email.toLowerCase().includes(query))
        )
      : students;

    const recentSet = new Set(recentStudentIds);
    const recent: typeof students = [];
    const other: typeof students = [];

    for (const s of filtered) {
      if (recentSet.has(s.id)) {
        recent.push(s);
      } else {
        other.push(s);
      }
    }

    // Sort recent by their order in recentStudentIds
    recent.sort((a, b) => recentStudentIds.indexOf(a.id) - recentStudentIds.indexOf(b.id));

    return { recentStudents: recent, otherStudents: other };
  }, [students, studentSearchQuery, recentStudentIds]);

  // Get training breakdown for the effective class
  const activeTrainingBreakdown = useMemo(() => {
    if (!effectiveClassId || trainingBreakdowns.length === 0) return null;
    return (
      trainingBreakdowns.find((b) => b.classId === effectiveClassId) ||
      trainingBreakdowns[0] ||
      null
    );
  }, [effectiveClassId, trainingBreakdowns]);

  // Last lesson info for selected student
  const lastLesson = useMemo(() => {
    if (!allPastLessons.length || !selectedStudent?.id) return null;
    const filtered = allPastLessons.filter((l) => l.student_id === selectedStudent.id);
    return filtered[0] || null;
  }, [allPastLessons, selectedStudent?.id]);

  // Check student booking eligibility (document signing status + admin restrictions)
  const {
    canBook: studentCanBook,
    cannotBookReason: studentCannotBookReason,
    documentsSigned: studentDocumentsSigned,
    isLoading: eligibilityLoading,
  } = useStudentEligibilityForInstructor({
    studentId: selectedStudent?.id,
  });

  // Animation for eligibility warning banner
  const warningBannerAnim = useRef(new Animated.Value(0)).current;
  const showWarningBanner = selectedStudent && !eligibilityLoading && !studentCanBook;

  useEffect(() => {
    if (showWarningBanner) {
      // Animate in with spring
      Animated.spring(warningBannerAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }).start();
    } else {
      // Reset immediately when hidden
      warningBannerAnim.setValue(0);
    }
  }, [showWarningBanner, warningBannerAnim]);

  // Fetch available lesson types for selected student and class
  const {
    lessonTypes: availableLessonTypes,
    isLoading: lessonTypesLoading,
    toSelectedProduct,
  } = useAvailableLessonTypesForStudent({
    studentId: selectedStudent?.id,
    classId: effectiveClassId,
    enabled: !!selectedStudent?.id && !!effectiveClassId,
  });

  // Filter to only practice lesson types (theory is managed by admin via TrainingCourse)
  const practiceLessonTypes = useMemo(
    () => filterPracticeLessonTypes(availableLessonTypes),
    [availableLessonTypes]
  );

  // Extract vehicles from instructor profile
  const vehicles: VehicleOption[] = useMemo(() => {
    return (instructorProfile?.vehicles || []).map((v) => ({
      id: v.id,
      name: v.name,
      brand: v.brand,
      model: v.model,
      license_plate: v.license_plate,
      transmission: v.transmission,
      status: v.status,
    }));
  }, [instructorProfile?.vehicles]);

  // Extract branches from instructor profile
  const branches: BranchOption[] = useMemo(() => {
    return (instructorProfile?.branches || []).map((b) => ({
      id: b.id,
      name: b.name,
      address: b.address,
      city: b.city,
      postcode: b.postcode,
    }));
  }, [instructorProfile?.branches]);

  // Form state continued
  const [selectedProduct, setSelectedProduct] = useState<SelectedProduct | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => {
    // Default to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  });
  const [startTime, setStartTime] = useState("10:00");
  const [selectedDuration, setSelectedDuration] = useState(90); // Default 90 minutes (2 units)
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleOption | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<BranchOption | null>(null);
  const [pickupLocation, setPickupLocation] = useState("");
  const [notes, setNotes] = useState("");

  // Track displayed month for calendar view
  const [displayedMonth, setDisplayedMonth] = useState(() => new Date());

  // Fetch instructor availability for the entire displayed month range (for calendar view)
  const monthStart = format(startOfMonth(displayedMonth), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(addMonths(displayedMonth, 1)), "yyyy-MM-dd"); // Include next month for smooth navigation
  const { data: monthAvailabilityData, isLoading: monthAvailabilityLoading } = useQuery({
    queryKey: ["instructor-month-availability", instructorProfile?.id, monthStart, monthEnd],
    queryFn: async () => {
      if (!instructorProfile?.id) return null;
      const response = await bookingApi.getAvailableSlots(
        instructorProfile.id,
        monthStart,
        monthEnd
      );
      // Build a map of date -> day data for quick lookup
      const dayMap: Record<
        string,
        {
          slots: AvailableSlot[];
          isBlocked: boolean;
          blockReason?: BlockReason;
          availableSlotCount: number;
        }
      > = {};
      for (const day of response.data) {
        const availableCount = day.slots?.filter((s) => s.available).length || 0;
        dayMap[day.date] = {
          slots: day.slots || [],
          isBlocked: day.is_blocked || false,
          blockReason: day.block_reason as BlockReason | undefined,
          availableSlotCount: availableCount,
        };
      }
      return {
        dayMap,
        slotDurationMins: response.settings?.slot_duration_mins || 45,
        minNoticeHours: response.settings?.min_notice_hours || 0,
      };
    },
    enabled: !!instructorProfile?.id,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Fetch instructor availability for selected date (for time slot selection)
  const formattedDate = format(selectedDate, "yyyy-MM-dd");
  const { data: availabilityData, isLoading: availabilityLoading } = useQuery({
    queryKey: ["instructor-availability", instructorProfile?.id, formattedDate],
    queryFn: async () => {
      if (!instructorProfile?.id) return null;
      const response = await bookingApi.getAvailableSlots(
        instructorProfile.id,
        formattedDate,
        formattedDate
      );
      // Find the day data for selected date
      const dayData = response.data.find((d) => d.date === formattedDate);
      return {
        slots: dayData?.slots || [],
        isBlocked: dayData?.is_blocked || false,
        blockReason: dayData?.block_reason,
        slotDurationMins: response.settings?.slot_duration_mins || 45,
        minNoticeHours: response.settings?.min_notice_hours || 0,
      };
    },
    enabled: !!instructorProfile?.id,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Get availability info for a date (used by LessonDatePicker)
  const getAvailabilityInfo = useCallback(
    (date: Date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      const dayData = monthAvailabilityData?.dayMap[dateStr];

      if (!dayData) {
        return {
          isBlocked: false,
          blockReason: undefined,
          availableSlotCount: 0,
          hasData: false,
        };
      }

      return {
        isBlocked: dayData.isBlocked,
        blockReason: dayData.blockReason,
        availableSlotCount: dayData.availableSlotCount,
        hasData: true,
      };
    },
    [monthAvailabilityData]
  );

  // Build a record of available slots for quick lookup
  const availableSlotsMap = useMemo(() => {
    const record: Record<string, AvailableSlot> = {};
    if (availabilityData?.slots) {
      availabilityData.slots.forEach((slot) => {
        record[slot.time] = slot;
      });
    }
    return record;
  }, [availabilityData?.slots]);

  // Check if a slot is in the past or within minimum notice window
  const isSlotInPastOrTooSoon = useCallback(
    (time: string): boolean => {
      const now = new Date();
      const minNoticeHours = availabilityData?.minNoticeHours || 0;

      // Build the slot datetime
      const [hours, minutes] = time.split(":").map(Number);
      const slotDateTime = new Date(selectedDate);
      slotDateTime.setHours(hours ?? 0, minutes ?? 0, 0, 0);

      // Check if slot is in the past
      if (slotDateTime <= now) return true;

      // Check minimum notice hours (if configured)
      if (minNoticeHours > 0) {
        const minNoticeTime = new Date(now.getTime() + minNoticeHours * 60 * 60 * 1000);
        if (slotDateTime < minNoticeTime) return true;
      }

      return false;
    },
    [selectedDate, availabilityData?.minNoticeHours]
  );

  // Get the reason why a slot is unavailable (for visual feedback)
  const getSlotUnavailableReason = useCallback(
    (time: string): SlotUnavailableReason => {
      // Check if day is blocked
      if (availabilityData?.isBlocked) return "day_blocked";

      // Check if slot is in the past or too soon
      if (isSlotInPastOrTooSoon(time)) return "past";

      // Check slot-specific status from API
      const slot = availableSlotsMap[time];
      if (!slot) return "outside_availability"; // No slot data = outside configured schedule

      if (!slot.available) {
        if (slot.reason === "booked") return "booked";
        if (slot.reason === "pending_request") return "pending";
        // "blocked" from API means outside availability (lunch break, early finish, etc.)
        // Instructor can override this — mark as outside_availability instead of hard block
        if (slot.reason === "blocked") return "outside_availability";
        return "outside_availability";
      }

      return "available";
    },
    [availabilityData?.isBlocked, isSlotInPastOrTooSoon, availableSlotsMap]
  );

  // Check if a time slot has a hard conflict (booked, pending, or past — NOT just outside availability)
  const isTimeSlotHardBlocked = useCallback(
    (time: string): boolean => {
      if (availabilityData?.isBlocked) return true;
      if (isSlotInPastOrTooSoon(time)) return true;
      const slot = availableSlotsMap[time];
      if (!slot) return false; // No slot = outside availability, not a hard block
      if (!slot.available) {
        // Only "booked" and "pending_request" are hard blocks
        return slot.reason === "booked" || slot.reason === "pending_request";
      }
      return false;
    },
    [availabilityData?.isBlocked, availableSlotsMap, isSlotInPastOrTooSoon]
  );

  // Check if a time slot is selectable (blocks only hard conflicts — booked, pending, past)
  // Outside-availability slots ARE selectable (instructor can override their own schedule)
  const isTimeSlotAvailable = useCallback(
    (time: string, durationMins: number): boolean => {
      if (availabilityData?.isBlocked) return false;
      if (isSlotInPastOrTooSoon(time)) return false;

      const slotDuration = availabilityData?.slotDurationMins || 45;
      const slotsNeeded = Math.ceil(durationMins / slotDuration);

      const [hours, minutes] = time.split(":").map(Number);
      let currentMinutes = (hours ?? 0) * 60 + (minutes ?? 0);

      for (let i = 0; i < slotsNeeded; i++) {
        const slotTime = `${Math.floor(currentMinutes / 60)
          .toString()
          .padStart(2, "0")}:${(currentMinutes % 60).toString().padStart(2, "0")}`;

        if (isTimeSlotHardBlocked(slotTime)) return false;

        currentMinutes += slotDuration;
      }

      return true;
    },
    [
      availabilityData?.isBlocked,
      availabilityData?.slotDurationMins,
      isSlotInPastOrTooSoon,
      isTimeSlotHardBlocked,
    ]
  );

  // Check if the selected time is outside the instructor's configured availability
  const isOutsideAvailability = useCallback(
    (time: string, durationMins: number): boolean => {
      if (Object.keys(availableSlotsMap).length === 0) return false;

      const slotDuration = availabilityData?.slotDurationMins || 45;
      const slotsNeeded = Math.ceil(durationMins / slotDuration);

      const [hours, minutes] = time.split(":").map(Number);
      let currentMinutes = (hours ?? 0) * 60 + (minutes ?? 0);

      for (let i = 0; i < slotsNeeded; i++) {
        const slotTime = `${Math.floor(currentMinutes / 60)
          .toString()
          .padStart(2, "0")}:${(currentMinutes % 60).toString().padStart(2, "0")}`;
        const slot = availableSlotsMap[slotTime];

        // No slot data or blocked = outside configured availability
        if (!slot || (!slot.available && slot.reason === "blocked")) {
          return true;
        }

        currentMinutes += slotDuration;
      }

      return false;
    },
    [availableSlotsMap, availabilityData?.slotDurationMins]
  );

  // Find first available time slot within configured availability (for auto-select default)
  // Excludes outside-availability slots — those should only be selected intentionally
  const findFirstAvailableSlot = useCallback(
    (durationMins: number): string | null => {
      for (const time of TIME_SLOTS) {
        if (isTimeSlotAvailable(time, durationMins) && !isOutsideAvailability(time, durationMins)) {
          return time;
        }
      }
      return null;
    },
    [isTimeSlotAvailable, isOutsideAvailability]
  );

  // Auto-select first available time slot when availability data changes
  useEffect(() => {
    if (!availabilityLoading && availabilityData) {
      const firstAvailable = findFirstAvailableSlot(selectedDuration);
      if (firstAvailable) {
        setStartTime(firstAvailable);
      }
      // If no available slots, startTime stays as is (will show as unavailable)
    }
  }, [availabilityData, availabilityLoading, selectedDuration, findFirstAvailableSlot]);

  // Check if there are any available slots for the selected date
  const hasAvailableSlots = useMemo(() => {
    if (availabilityData?.isBlocked) return false;
    if (Object.keys(availableSlotsMap).length === 0) return true; // Assume available if no data yet
    return TIME_SLOTS.some((time) => isTimeSlotAvailable(time, selectedDuration));
  }, [availabilityData?.isBlocked, availableSlotsMap, selectedDuration, isTimeSlotAvailable]);

  // Calculate price locally from selected product's price per unit
  // This is more reliable than API call since we already have the price list data
  const { calculatedPrice, priceLoading } = useMemo(() => {
    if (!selectedProduct) {
      return { calculatedPrice: 0, priceLoading: false };
    }

    // Get price per unit from the selected product
    const pricePerUnit = selectedProduct.pricePerUnit || 0;

    // Calculate number of training units
    const trainingUnits = Math.ceil(selectedDuration / TRAINING_UNIT_DURATION_MINS);

    // Calculate total price
    const totalPrice = pricePerUnit * trainingUnits;

    return { calculatedPrice: totalPrice, priceLoading: false };
  }, [selectedProduct, selectedDuration]);

  // Build pickup location string from a branch
  const buildBranchAddress = useCallback(
    (branch: { address?: string; postcode?: string; city?: string } | null | undefined): string => {
      if (!branch) return "";
      // Trim trailing commas/spaces from each part (some DB entries have trailing commas)
      const parts = [branch.address, branch.postcode, branch.city]
        .map((p) => p?.replace(/[,\s]+$/, ""))
        .filter(Boolean);
      return parts.join(", ");
    },
    []
  );

  // Find the instructor branch matching the student's branch, or fall back to first branch
  const getDefaultBranchForStudent = useCallback(
    (student: StudentOption): BranchOption | null => {
      if (branches.length === 0) return null;
      // Match by student's branch_id or branch.id
      const studentBranchId = student.branch_id || student.branch?.id;
      if (studentBranchId) {
        const matched = branches.find((b) => b.id === studentBranchId);
        if (matched) return matched;
      }
      // Fall back to first branch
      return branches[0] ?? null;
    },
    [branches]
  );

  // Set student when data loads - prioritize preselected student from URL params
  useEffect(() => {
    if (students.length === 0 || selectedStudent) return;

    // Find student to select: preselected from URL param OR first in list
    const studentToSelect = preselectedStudentId
      ? students.find((s) => s.id === preselectedStudentId)
      : students[0];

    if (!studentToSelect) return;

    const classes = studentToSelect.classes || [];
    const studentOption: StudentOption = {
      id: studentToSelect.id,
      first_name: studentToSelect.first_name,
      last_name: studentToSelect.last_name,
      email: studentToSelect.email || "",
      image: studentToSelect.image,
      class_id: studentToSelect.class_id,
      classes: classes,
      branch_id: studentToSelect.branch_id,
      branch: studentToSelect.branch,
    };
    setSelectedStudent(studentOption);
    // Auto-select class if student has only one
    const firstClass = classes[0];
    if (classes.length === 1 && firstClass) {
      setSelectedClass(firstClass);
    }
    // Auto-select branch matching student's branch, then set pickup location
    const defaultBranch = getDefaultBranchForStudent(studentOption);
    if (defaultBranch) {
      setSelectedBranch(defaultBranch);
      const branchAddress = buildBranchAddress(defaultBranch);
      if (branchAddress && !pickupLocation) {
        setPickupLocation(branchAddress);
      }
    } else {
      // No matching branch — fall back to student's branch address
      const fallbackAddress = buildBranchAddress(studentOption.branch);
      if (fallbackAddress && !pickupLocation) {
        setPickupLocation(fallbackAddress);
      }
    }
  }, [
    students,
    selectedStudent,
    preselectedStudentId,
    getDefaultBranchForStudent,
    buildBranchAddress,
    pickupLocation,
    branches,
  ]);

  useEffect(() => {
    const firstVehicle = vehicles[0];
    if (vehicles.length > 0 && !selectedVehicle && firstVehicle) {
      setSelectedVehicle(firstVehicle);
    }
  }, [vehicles, selectedVehicle]);

  // Auto-select first lesson type when lesson types load
  useEffect(() => {
    // Skip if still loading
    if (lessonTypesLoading) return;

    // Always select first available type when we have types and no product selected
    // OR when the current product is not in the available types
    const firstType = practiceLessonTypes[0];
    if (practiceLessonTypes.length > 0 && firstType) {
      const currentProductInList =
        selectedProduct && practiceLessonTypes.some((t) => t.id === selectedProduct.id);
      if (!selectedProduct || !currentProductInList) {
        setSelectedProduct(toSelectedProduct(firstType));
      }
    } else {
      // No types available, clear selection
      setSelectedProduct(null);
    }
  }, [lessonTypesLoading, practiceLessonTypes, selectedProduct, toSelectedProduct]);

  // Student eligibility check state
  const [checkingStudentId, setCheckingStudentId] = useState<string | null>(null);

  // Sheet states
  const [showStudentSheet, setShowStudentSheet] = useState(false);
  const [showClassSheet, setShowClassSheet] = useState(false);
  const [showLessonTypeSheet, setShowLessonTypeSheet] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimeSheet, setShowTimeSheet] = useState(false);
  const [showVehicleSheet, setShowVehicleSheet] = useState(false);
  const [showBranchSheet, setShowBranchSheet] = useState(false);

  // Refs
  const scrollViewRef = useRef<ScrollView>(null);
  const notesInputRef = useRef<TextInput>(null);
  const pickupInputRef = useRef<View>(null);
  const notesContainerRef = useRef<View>(null);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Entry animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  // Format date for display - memoized with stable options object
  const dateFormatOptions = useMemo<Intl.DateTimeFormatOptions>(
    () => ({
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    []
  );

  const formatDate = useCallback(
    (date: Date): string => {
      return date.toLocaleDateString("de-DE", dateFormatOptions);
    },
    [dateFormatOptions]
  );

  // Handle cancel
  const handleCancel = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, []);

  // Handle student selection with eligibility check
  const handleStudentSelect = useCallback(
    async (student: (typeof students)[0]) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Start loading
      setCheckingStudentId(student.id);

      try {
        // Build student option for both local check and final selection
        const classes = student.classes || [];
        const studentOption: StudentOption = {
          id: student.id,
          first_name: student.first_name,
          last_name: student.last_name,
          email: student.email || "",
          image: student.image,
          class_id: student.class_id,
          classes: classes,
          branch_id: student.branch_id,
          branch: student.branch,
        };

        // 1. Local eligibility check (fast, no API call)
        // Some fields may not be available from instructor students endpoint
        // Cast to any to access fields that exist at runtime but not in type
        const studentData = student as StudentForLocalCheck;
        const localResult = checkStudentEligibility({
          id: student.id,
          deleted_at: studentData.deleted_at,
          archived_at: studentData.archived_at,
          booking_restricted: studentData.booking_restricted,
          restriction_reason: studentData.restriction_reason,
          classes: classes,
          class_id: student.class_id,
          price_list_id: studentData.price_list_id,
          price_list: studentData.price_list,
          balance: studentData.balance,
          credit_limit: studentData.credit_limit,
        });

        if (!localResult.canSelect) {
          // Close the bottom sheet first to prevent UI state conflicts
          setShowStudentSheet(false);
          // Clear loading state
          setCheckingStudentId(null);
          // Show error after sheet closes
          const reason = getPrimaryEligibilityReason(localResult, t);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          const errorData = {
            title: t("instructor.lessons.eligibility.title"),
            message: reason || t("instructor.lessons.eligibility.cannotBook"),
          };
          // Reset modal state then show error
          setTimeout(() => {
            hideFeedback(); // Force modal to close/reset
            setTimeout(() => {
              showError(errorData);
            }, 150);
          }, 300);
          return;
        }

        // 2. API eligibility check (documents, server-side restrictions)
        const eligibilityResult = await getStudentBookingEligibility(student.id);

        if (!eligibilityResult.can_book) {
          // Close the bottom sheet first to prevent UI state conflicts
          setShowStudentSheet(false);
          // Clear loading state
          setCheckingStudentId(null);
          // Show error after sheet closes
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          const errorData = {
            title: t("instructor.lessons.eligibility.title"),
            message:
              eligibilityResult.cannot_book_reason ||
              t("instructor.lessons.eligibility.cannotBook"),
          };
          // Reset modal state then show error
          setTimeout(() => {
            hideFeedback(); // Force modal to close/reset
            setTimeout(() => {
              showError(errorData);
            }, 150);
          }, 300);
          return;
        }

        // All checks passed - select the student
        setSelectedStudent(studentOption);

        // Reset class selection when student changes
        // Auto-select if single class, otherwise clear
        const singleClass = classes[0];
        if (classes.length === 1 && singleClass) {
          setSelectedClass(singleClass);
        } else {
          setSelectedClass(null);
        }

        // Reset lesson type selection when student changes
        setSelectedProduct(null);

        // Auto-select branch matching student's branch, then set pickup location
        const defaultBranch = getDefaultBranchForStudent(studentOption);
        if (defaultBranch) {
          setSelectedBranch(defaultBranch);
          const branchAddress = buildBranchAddress(defaultBranch);
          if (branchAddress) {
            setPickupLocation(branchAddress);
          }
        } else {
          setSelectedBranch(null);
          const fallbackAddress = buildBranchAddress(studentOption.branch);
          if (fallbackAddress) {
            setPickupLocation(fallbackAddress);
          }
        }

        // Close the sheet
        setShowStudentSheet(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        // Close the bottom sheet first to prevent UI state conflicts
        setShowStudentSheet(false);
        // Show error after sheet closes
        const errorMessage = getErrorMessage(error);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        // Reset modal state then show error
        setTimeout(() => {
          hideFeedback(); // Force modal to close/reset
          setTimeout(() => {
            showError({
              title: t("common.error"),
              message: errorMessage,
            });
          }, 150);
        }, 300);
      } finally {
        // Always clear loading state
        setCheckingStudentId(null);
      }
    },
    [t, getDefaultBranchForStudent, buildBranchAddress, showError, hideFeedback]
  );

  // Handle text input focus - scroll the input to the top of the visible area
  const scrollToInput = useCallback((inputRef: React.RefObject<View | null>) => {
    // Slight delay to allow keyboard to open first
    setTimeout(() => {
      if (inputRef.current && scrollViewRef.current) {
        // Measure the input position relative to the scroll view
        inputRef.current.measureLayout(
          scrollViewRef.current as unknown as React.ElementRef<typeof View>,
          (_x, y) => {
            // Scroll so the input is near the top (with some padding)
            scrollViewRef.current?.scrollTo({ y: y - 20, animated: true });
          },
          () => {
            // Fallback: scroll to end if measurement fails
            scrollViewRef.current?.scrollToEnd({ animated: true });
          }
        );
      }
    }, 150);
  }, []);

  // Handlers for specific inputs
  const handlePickupFocus = useCallback(() => {
    scrollToInput(pickupInputRef);
  }, [scrollToInput]);

  const handleNotesFocus = useCallback(() => {
    scrollToInput(notesContainerRef);
  }, [scrollToInput]);

  // Calculate datetime from date and time string
  const getDateTimeFromTimeString = useCallback(
    (timeStr: string): Date => {
      const [hours, minutes] = timeStr.split(":").map(Number);
      const dateTime = new Date(selectedDate);
      dateTime.setHours(hours ?? 0, minutes ?? 0, 0, 0);
      return dateTime;
    },
    [selectedDate]
  );

  // Calculate end time from start time and duration - memoized
  const endTime = useMemo(
    () => calculateEndTime(startTime, selectedDuration),
    [startTime, selectedDuration]
  );

  // Handle submit
  const handleSubmit = useCallback(async () => {
    if (!selectedStudent) {
      showError({
        title: t("common.error"),
        message: t("instructor.lessons.newLesson.selectStudentError"),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (!effectiveClassId) {
      showError({
        title: t("common.error"),
        message: t("instructor.lessons.newLesson.noClassError"),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    // Vehicle is required for practice lessons
    if (!selectedVehicle) {
      showError({
        title: t("common.error"),
        message: t("instructor.lessons.newLesson.selectVehicleError"),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    // Require selected product
    if (!selectedProduct) {
      showError({
        title: t("common.error"),
        message: t("instructor.lessons.newLesson.selectLessonTypeError"),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    // Check if selected time is outside configured availability
    if (isOutsideAvailability(startTime, selectedDuration)) {
      const confirmed = await confirm({
        type: "warning",
        title: t("instructor.lessons.newLesson.outsideAvailabilityTitle"),
        message: t("instructor.lessons.newLesson.outsideAvailabilityMessage"),
        confirmText: t("instructor.lessons.newLesson.outsideAvailabilityConfirm"),
        cancelText: t("common.cancel"),
      });
      if (!confirmed) return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const requestedStart = getDateTimeFromTimeString(startTime);
      const requestedEnd = getDateTimeFromTimeString(endTime);

      await createOffer({
        student_id: selectedStudent.id,
        class_id: effectiveClassId,
        product_id: selectedProduct.id,
        requested_start: requestedStart.toISOString(),
        requested_end: requestedEnd.toISOString(),
        price: calculatedPrice,
        pickup_location: pickupLocation || undefined,
        notes: notes || undefined,
        vehicle_id: selectedVehicle.id,
      });

      // Show success screen
      setSuccessStudentName(`${selectedStudent.first_name} ${selectedStudent.last_name}`);
      setShowSuccess(true);
    } catch (err) {
      const errorMessage = getErrorMessage(err);
      showError({
        title: t("common.error"),
        message: errorMessage,
      });
    }
  }, [
    selectedStudent,
    effectiveClassId,
    selectedVehicle,
    selectedProduct,
    startTime,
    endTime,
    pickupLocation,
    notes,
    calculatedPrice,
    createOffer,
    getDateTimeFromTimeString,
    isOutsideAvailability,
    selectedDuration,
    confirm,
    t,
    showError,
  ]);

  // Check if form is valid - memoized for performance
  const isFormValid = useMemo(() => {
    // Required: student with a class selected
    if (!selectedStudent || !effectiveClassId) return false;
    // Required: student must be eligible to book (documents signed, not restricted)
    if (!studentCanBook) return false;
    // Required: lesson type selected
    if (!selectedProduct) return false;
    // Required: time slot selected
    if (!startTime || !endTime || selectedDuration <= 0) return false;
    // Required: vehicle selected
    if (!selectedVehicle) return false;

    return true;
  }, [
    selectedStudent,
    effectiveClassId,
    studentCanBook,
    selectedVehicle,
    selectedProduct,
    startTime,
    endTime,
    selectedDuration,
  ]);

  // Initial loading state - only for blocking loads (students and profile)
  // Lesson types loading shouldn't block the form if a product is already selected
  const isInitialLoading = studentsLoading || profileLoading;

  // Block lesson creation when in read-only mode
  if (isReadOnly) {
    return (
      <BlurredHeaderScreen
        title={t("instructor.lessons.newLesson.title")}
        onBack={() => router.back()}
        scrollable={false}
        contentPadding={0}
      >
        <View style={styles.readOnlyContainer}>
          <AlertCircle size={48} color={colors.warning} />
          <Text style={styles.readOnlyTitle}>{t("restrictions.readOnlyMode")}</Text>
          <Text style={styles.readOnlyMessage}>{t("restrictions.contactAdmin")}</Text>
        </View>
      </BlurredHeaderScreen>
    );
  }

  // Show success screen after offer is created
  if (showSuccess) {
    return (
      <SuccessScreen
        title={t("instructor.lessons.newLesson.successTitle")}
        message={t("instructor.lessons.newLesson.successMessage", {
          studentName: successStudentName,
        })}
        buttonText={t("instructor.lessons.newLesson.successButton")}
        onButtonPress={() => router.back()}
        secondaryButtonText={t("instructor.lessons.newLesson.createAnother")}
        onSecondaryButtonPress={() => {
          setShowSuccess(false);
          setSelectedStudent(null);
          setSelectedClass(null);
          setSelectedProduct(null);
          setSelectedVehicle(null);
          setSelectedBranch(null);
          setPickupLocation("");
          setNotes("");
        }}
        icon={<Send size={40} color="#FFFFFF" />}
      />
    );
  }

  return (
    <>
      <BlurredHeaderScreen
        title={t("instructor.lessons.newLesson.title")}
        onBack={handleCancel}
        contentPadding={0}
        extraBottomPadding={120}
      >
        <Animated.View
          style={[
            styles.formContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Student Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t("instructor.lessons.newLesson.student")}</Text>
            <Pressable
              style={styles.selectorCard}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowStudentSheet(true);
              }}
              disabled={studentsLoading}
            >
              {studentsLoading ? (
                <View style={styles.selectorContent}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.selectorPlaceholder}>{t("common.loading")}</Text>
                </View>
              ) : selectedStudent ? (
                <View style={styles.selectorContent}>
                  <Avatar
                    source={selectedStudent.image?.url || null}
                    name={`${selectedStudent.first_name} ${selectedStudent.last_name}`}
                    size="md"
                  />
                  <View style={styles.selectorInfo}>
                    <Text style={styles.selectorTitle}>
                      {selectedStudent.first_name} {selectedStudent.last_name}
                    </Text>
                    <Text style={styles.selectorSubtitle}>{selectedStudent.email}</Text>
                  </View>
                  <ChevronDown size={20} color={colors.textSecondary} />
                </View>
              ) : (
                <View style={styles.selectorContent}>
                  <View
                    style={[styles.placeholderIcon, { backgroundColor: colors.primary + "15" }]}
                  >
                    <User size={20} color={colors.primary} />
                  </View>
                  <Text style={styles.selectorPlaceholder}>
                    {students.length === 0
                      ? t("instructor.lessons.newLesson.noStudents")
                      : t("instructor.lessons.newLesson.selectStudent")}
                  </Text>
                  <ChevronDown size={20} color={colors.textSecondary} />
                </View>
              )}
            </Pressable>

            {/* Student eligibility warning */}
            {showWarningBanner && (
              <Animated.View
                style={[
                  styles.warningBanner,
                  { backgroundColor: colors.error + "15", borderColor: colors.error + "30" },
                  {
                    opacity: warningBannerAnim,
                    transform: [
                      {
                        translateY: warningBannerAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-10, 0],
                        }),
                      },
                      {
                        scale: warningBannerAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.95, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <AlertCircle size={18} color={colors.error} />
                <View style={styles.warningTextContainer}>
                  <Text style={[styles.warningTitle, { color: colors.error }]}>
                    {!studentDocumentsSigned
                      ? t("instructor.lessons.newLesson.documentsRequired")
                      : t("instructor.lessons.newLesson.studentRestricted")}
                  </Text>
                  <Text style={[styles.warningDescription, { color: colors.textSecondary }]}>
                    {studentCannotBookReason || t("instructor.lessons.newLesson.cannotCreateOffer")}
                  </Text>
                </View>
              </Animated.View>
            )}
          </View>

          {/* Class Selector - Only show if student has multiple classes */}
          {studentHasMultipleClasses && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{t("instructor.lessons.newLesson.class")}</Text>
              <Pressable
                style={[styles.selectorCard, !selectedClass && styles.selectorCardWarning]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowClassSheet(true);
                }}
              >
                {selectedClass ? (
                  <View style={styles.selectorContent}>
                    <View
                      style={[styles.placeholderIcon, { backgroundColor: colors.primary + "15" }]}
                    >
                      <GraduationCap size={20} color={colors.primary} />
                    </View>
                    <View style={styles.selectorInfo}>
                      <Text style={styles.selectorTitle}>{selectedClass.name}</Text>
                      {selectedClass.description && (
                        <Text style={styles.selectorSubtitle}>{selectedClass.description}</Text>
                      )}
                    </View>
                    <ChevronDown size={20} color={colors.textSecondary} />
                  </View>
                ) : (
                  <View style={styles.selectorContent}>
                    <View
                      style={[styles.placeholderIcon, { backgroundColor: colors.warning + "15" }]}
                    >
                      <AlertCircle size={20} color={colors.warning} />
                    </View>
                    <Text style={[styles.selectorPlaceholder, { color: colors.warning }]}>
                      {t("instructor.lessons.newLesson.selectClass")}
                    </Text>
                    <ChevronDown size={20} color={colors.textSecondary} />
                  </View>
                )}
              </Pressable>
              <Text style={styles.helperText}>
                {t("instructor.lessons.newLesson.multipleClassesHint")}
              </Text>
            </View>
          )}

          {/* Student Training Info Card */}
          {selectedStudent && effectiveClassId && (
            <View style={styles.section}>
              <View style={styles.trainingInfoCard}>
                {/* Class info row */}
                <View style={styles.trainingInfoHeader}>
                  <GraduationCap size={16} color={colors.primary} />
                  <Text style={styles.trainingInfoHeaderText}>
                    {selectedStudent.classes && selectedStudent.classes.length > 1
                      ? `${selectedClass?.name || t("instructor.lessons.newLesson.selectClass")} (${selectedStudent.classes.length} ${t("instructor.lessons.newLesson.trainingInfo.classes")})`
                      : selectedStudent.classes?.[0]?.name || effectiveClassId}
                  </Text>
                </View>

                {trainingProgressLoading || adkLoading ? (
                  /* Loading skeleton */
                  <>
                    <View style={styles.trainingInfoRow}>
                      <Skeleton width={14} height={14} borderRadius={4} />
                      <Skeleton width={90} height={13} borderRadius={4} />
                      <View style={{ flex: 1 }} />
                      <Skeleton width={50} height={13} borderRadius={4} />
                    </View>
                    <View style={styles.trainingInfoRow}>
                      <Skeleton width={14} height={14} borderRadius={4} />
                      <Skeleton width={75} height={13} borderRadius={4} />
                      <View style={{ flex: 1 }} />
                      <Skeleton width={40} height={13} borderRadius={4} />
                    </View>
                    <View style={styles.trainingInfoRow}>
                      <Skeleton width={14} height={14} borderRadius={4} />
                      <Skeleton width={110} height={13} borderRadius={4} />
                      <View style={{ flex: 1 }} />
                      <Skeleton width={35} height={13} borderRadius={4} />
                    </View>
                  </>
                ) : (
                  <>
                    {/* Training progress */}
                    {activeTrainingBreakdown && (
                      <View style={styles.trainingInfoRow}>
                        <BarChart3 size={14} color={colors.textSecondary} />
                        <Text style={styles.trainingInfoLabel}>
                          {t("instructor.lessons.newLesson.trainingInfo.hours")}
                        </Text>
                        <Text style={styles.trainingInfoValue}>
                          {activeTrainingBreakdown.totalCompleted}/
                          {activeTrainingBreakdown.totalMandatory}h
                        </Text>
                        <View style={styles.trainingProgressBarContainer}>
                          <View
                            style={[
                              styles.trainingProgressBar,
                              {
                                width: `${Math.min(activeTrainingBreakdown.overallProgress, 100)}%`,
                                backgroundColor:
                                  activeTrainingBreakdown.overallProgress >= 100
                                    ? colors.success
                                    : colors.primary,
                              },
                            ]}
                          />
                        </View>
                        <Text style={styles.trainingInfoPercent}>
                          {activeTrainingBreakdown.overallProgress}%
                        </Text>
                      </View>
                    )}

                    {/* Special drives breakdown (if available) */}
                    {activeTrainingBreakdown?.entries
                      .filter(
                        (e) =>
                          (e.type === "HIGHWAY" || e.type === "RURAL" || e.type === "NIGHT") &&
                          e.mandatoryHours > 0
                      )
                      .map((entry) => (
                        <View key={entry.type} style={styles.trainingInfoRow}>
                          <Car size={14} color={colors.textTertiary} />
                          <Text style={styles.trainingInfoLabel}>{entry.typeName}</Text>
                          <Text
                            style={[
                              styles.trainingInfoValue,
                              entry.isComplete && { color: colors.success },
                            ]}
                          >
                            {entry.completedHours}/{entry.mandatoryHours}h
                          </Text>
                        </View>
                      ))}

                    {/* ADK progress */}
                    {adkProgress && (
                      <View style={styles.trainingInfoRow}>
                        <BookOpen size={14} color={colors.textSecondary} />
                        <Text style={styles.trainingInfoLabel}>
                          {t("instructor.lessons.newLesson.trainingInfo.adk")}
                        </Text>
                        <Text style={styles.trainingInfoValue}>
                          {adkProgress.totalTopicsPracticed}/{adkProgress.totalTopics}
                        </Text>
                      </View>
                    )}

                    {/* Last lesson */}
                    {lastLesson && (
                      <View
                        style={[
                          styles.trainingInfoRow,
                          {
                            borderTopWidth: 1,
                            borderTopColor: colors.border,
                            paddingTop: 8,
                            marginTop: 4,
                          },
                        ]}
                      >
                        <History size={14} color={colors.textSecondary} />
                        <Text style={styles.trainingInfoLabel}>
                          {t("instructor.lessons.newLesson.trainingInfo.lastLesson")}
                        </Text>
                        <Text style={styles.trainingInfoValue}>
                          {getLessonLabel(lastLesson.type)} ·{" "}
                          {formatDistanceToNow(parseISO(lastLesson.start), {
                            addSuffix: true,
                            locale: deLocale,
                          })}
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </View>
            </View>
          )}

          {/* Lesson Type Picker */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t("instructor.lessons.newLesson.lessonType")}</Text>
            {lessonTypesLoading ? (
              <View style={styles.selectorCard}>
                <View style={styles.selectorContent}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.selectorPlaceholder}>{t("common.loading")}</Text>
                </View>
              </View>
            ) : practiceLessonTypes.length === 0 ? (
              <View style={styles.selectorCard}>
                <View style={styles.selectorContent}>
                  <AlertCircle size={20} color={colors.warning} />
                  <Text style={styles.selectorPlaceholder}>
                    {selectedStudent
                      ? t("instructor.lessons.newLesson.noLessonTypes")
                      : t("instructor.lessons.newLesson.selectStudentFirst")}
                  </Text>
                </View>
              </View>
            ) : (
              <Pressable
                style={styles.selectorCard}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowLessonTypeSheet(true);
                }}
              >
                <View style={styles.selectorContent}>
                  <View style={[styles.iconContainer, { backgroundColor: colors.primary + "15" }]}>
                    {getCategoryIcon(selectedProduct?.category || "PRACTICE", colors.primary)}
                  </View>
                  <View style={styles.selectorInfo}>
                    <Text style={styles.selectorTitle}>
                      {selectedProduct?.name || t("instructor.lessons.newLesson.selectLessonType")}
                    </Text>
                    {selectedProduct && (
                      <Text style={styles.selectorSubtitle}>
                        {selectedProduct.pricePerUnit.toFixed(2)} € / Einheit
                      </Text>
                    )}
                  </View>
                  <ChevronDown size={20} color={colors.textSecondary} />
                </View>
              </Pressable>
            )}
          </View>

          {/* Date Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t("instructor.lessons.newLesson.date")}</Text>
            <Pressable
              style={styles.selectorCard}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowDatePicker(true);
              }}
            >
              <View style={styles.selectorContent}>
                <View style={[styles.iconContainer, { backgroundColor: colors.primary + "15" }]}>
                  <Calendar size={18} color={colors.primary} />
                </View>
                <Text style={styles.selectorValue}>{formatDate(selectedDate)}</Text>
                <ChevronDown size={20} color={colors.textSecondary} />
              </View>
            </Pressable>
          </View>

          {/* Time Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              {t("instructor.lessons.newLesson.startTime")} &{" "}
              {t("instructor.lessons.newLesson.duration")}
            </Text>
            <Pressable
              style={styles.selectorCard}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowTimeSheet(true);
              }}
            >
              <View style={styles.selectorContent}>
                <View style={[styles.iconContainer, { backgroundColor: colors.info + "15" }]}>
                  <Clock size={18} color={colors.info} />
                </View>
                <View style={styles.selectorInfo}>
                  <Text style={styles.selectorTitle}>
                    {startTime} - {endTime}
                  </Text>
                  <Text style={styles.selectorSubtitle}>
                    {selectedDuration} {t("common.minutes")}
                  </Text>
                </View>
                <ChevronDown size={20} color={colors.textSecondary} />
              </View>
            </Pressable>
          </View>

          {/* Duration and Price Summary */}
          {selectedDuration > 0 && (
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  {t("instructor.lessons.newLesson.duration")}
                </Text>
                <Text style={styles.summaryValue}>
                  {selectedDuration} {t("common.minutes")}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryRowLast]}>
                <Text style={styles.summaryLabel}>
                  {t("instructor.lessons.newLesson.estimatedPrice")}
                </Text>
                {priceLoading ? (
                  <Skeleton width={70} height={18} borderRadius={4} />
                ) : (
                  <Text style={[styles.summaryValue, styles.summaryPrice]}>
                    {calculatedPrice.toFixed(2)} €
                  </Text>
                )}
              </View>
            </View>
          )}

          {/* Vehicle Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t("instructor.lessons.newLesson.vehicle")}</Text>
            <Pressable
              style={styles.selectorCard}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowVehicleSheet(true);
              }}
              disabled={profileLoading}
            >
              {profileLoading ? (
                <View style={styles.selectorContent}>
                  <ActivityIndicator size="small" color={colors.success} />
                  <Text style={styles.selectorPlaceholder}>{t("common.loading")}</Text>
                </View>
              ) : (
                <View style={styles.selectorContent}>
                  <View style={[styles.iconContainer, { backgroundColor: colors.success + "15" }]}>
                    <Car size={18} color={colors.success} />
                  </View>
                  <Text style={styles.selectorValue}>
                    {selectedVehicle
                      ? `${selectedVehicle.brand || ""} ${selectedVehicle.model || selectedVehicle.name}`.trim() +
                        (selectedVehicle.transmission ? ` (${selectedVehicle.transmission})` : "")
                      : vehicles.length === 0
                        ? t("instructor.lessons.newLesson.noVehicles")
                        : t("instructor.lessons.newLesson.selectVehicle")}
                  </Text>
                  <ChevronDown size={20} color={colors.textSecondary} />
                </View>
              )}
            </Pressable>

            {/* Vehicle Status Warning */}
            {selectedVehicle && selectedVehicle.status && selectedVehicle.status !== "ACTIVE" && (
              <View style={styles.vehicleWarningBanner}>
                <AlertCircle size={18} color={colors.warning} strokeWidth={2} />
                <Text style={styles.vehicleWarningText}>
                  {selectedVehicle.status === "IN_MAINTENANCE"
                    ? t("instructor.vehicles.vehicleInMaintenance")
                    : selectedVehicle.status === "ARCHIVED"
                      ? t("instructor.vehicles.vehicleArchived")
                      : t("instructor.vehicles.vehicleNotAvailable")}
                </Text>
              </View>
            )}
          </View>

          {/* Branch Selector - shown when instructor has multiple branches */}
          {branches.length > 1 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{t("instructor.lessons.newLesson.branch")}</Text>
              <Pressable
                style={styles.selectorCard}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowBranchSheet(true);
                }}
              >
                <View style={styles.selectorContent}>
                  <View style={[styles.iconContainer, { backgroundColor: colors.primary + "15" }]}>
                    <Building2 size={18} color={colors.primary} />
                  </View>
                  <Text style={styles.selectorValue}>
                    {selectedBranch
                      ? selectedBranch.name
                      : t("instructor.lessons.newLesson.selectBranch")}
                  </Text>
                  <ChevronDown size={20} color={colors.textSecondary} />
                </View>
              </Pressable>
            </View>
          )}

          {/* Pickup Location */}
          <View style={styles.section} ref={pickupInputRef}>
            <Text style={styles.sectionLabel}>
              {t("instructor.lessons.newLesson.pickupLocation")}
            </Text>
            <View style={styles.locationCard}>
              <View style={styles.locationContent}>
                <View style={[styles.iconContainer, { backgroundColor: colors.error + "15" }]}>
                  <MapPin size={18} color={colors.error} />
                </View>
                <TextInput
                  style={styles.locationInput}
                  placeholder={t("instructor.lessons.newLesson.pickupLocationPlaceholder")}
                  placeholderTextColor={colors.textSecondary}
                  value={pickupLocation}
                  onChangeText={setPickupLocation}
                  onFocus={handlePickupFocus}
                />
              </View>
              <Pressable
                style={styles.mapButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  // TODO: Open map picker
                }}
              >
                <Text style={styles.mapButtonText}>
                  {t("instructor.lessons.newLesson.showMap")}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Instructor Notes */}
          <View style={styles.section} ref={notesContainerRef}>
            <View style={styles.notesHeader}>
              <Text style={styles.sectionLabel}>
                {t("instructor.lessons.newLesson.instructorNotes")}
              </Text>
              <Text style={styles.optionalLabel}>
                ({t("instructor.lessons.newLesson.instructorNotesOptional")})
              </Text>
            </View>
            <View style={styles.notesCard}>
              <TextInput
                ref={notesInputRef}
                style={styles.notesInput}
                placeholder={t("instructor.lessons.newLesson.notesPlaceholder")}
                placeholderTextColor={colors.textSecondary}
                value={notes}
                onChangeText={setNotes}
                onFocus={handleNotesFocus}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                autoCorrect={true}
                autoCapitalize="sentences"
              />
            </View>
          </View>
        </Animated.View>
      </BlurredHeaderScreen>

      {/* Submit Button */}
      <View style={styles.footer}>
        <Button
          title={t("instructor.lessons.newLesson.submitButton")}
          onPress={handleSubmit}
          loading={isCreating}
          disabled={!isFormValid || isCreating || isInitialLoading}
          leftIcon={<Calendar size={20} color="#FFFFFF" />}
        />
      </View>

      {/* Student Selection Sheet */}
      <BottomSheet
        visible={showStudentSheet}
        onClose={() => {
          setShowStudentSheet(false);
          setStudentSearchQuery("");
        }}
        title={t("instructor.lessons.newLesson.selectStudent")}
        scrollEnabled={false}
      >
        {/* Search Bar — fixed at top, same padding as sheet content */}
        <View style={styles.studentSearchContainer}>
          <Search size={20} color={colors.textSecondary} />
          <TextInput
            style={styles.studentSearchInput}
            placeholder={t("instructor.lessons.newLesson.searchStudents")}
            placeholderTextColor={colors.textTertiary}
            value={studentSearchQuery}
            onChangeText={setStudentSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* Scrollable student list */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          nestedScrollEnabled
        >
          <View style={styles.sheetContent}>
            {students.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>
                  {t("instructor.lessons.newLesson.noStudentsAvailable")}
                </Text>
              </View>
            ) : recentStudents.length === 0 && otherStudents.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>
                  {t("instructor.lessons.newLesson.noSearchResults")}
                </Text>
              </View>
            ) : (
              <>
                {/* Recently Booked Section */}
                {recentStudents.length > 0 && !studentSearchQuery && (
                  <>
                    <Text style={styles.studentSectionHeader}>
                      {t("instructor.lessons.newLesson.recentlyBooked")}
                    </Text>
                    {recentStudents.map((student) => (
                      <StudentRow
                        key={student.id}
                        student={student}
                        onPress={() => handleStudentSelect(student)}
                        isSelected={selectedStudent?.id === student.id}
                        isChecking={checkingStudentId === student.id}
                        isDisabled={checkingStudentId !== null && checkingStudentId !== student.id}
                        colors={colors}
                      />
                    ))}
                  </>
                )}

                {/* All Students Section */}
                {otherStudents.length > 0 && (
                  <>
                    {recentStudents.length > 0 && !studentSearchQuery && (
                      <Text style={styles.studentSectionHeader}>
                        {t("instructor.lessons.newLesson.allStudents")}
                      </Text>
                    )}
                    {(studentSearchQuery
                      ? [...recentStudents, ...otherStudents]
                      : otherStudents
                    ).map((student) => (
                      <StudentRow
                        key={student.id}
                        student={student}
                        onPress={() => handleStudentSelect(student)}
                        isSelected={selectedStudent?.id === student.id}
                        isChecking={checkingStudentId === student.id}
                        isDisabled={checkingStudentId !== null && checkingStudentId !== student.id}
                        colors={colors}
                      />
                    ))}
                  </>
                )}
              </>
            )}
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Class Selection Sheet */}
      <BottomSheet
        visible={showClassSheet}
        onClose={() => setShowClassSheet(false)}
        title={t("instructor.lessons.newLesson.selectClass")}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.sheetContent}>
            {(selectedStudent?.classes || []).map((classOption) => (
              <Pressable
                key={classOption.id}
                style={[
                  styles.sheetOption,
                  selectedClass?.id === classOption.id && styles.sheetOptionActive,
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedClass(classOption);
                  // Reset lesson type selection when class changes
                  setSelectedProduct(null);
                  setShowClassSheet(false);
                }}
              >
                <View style={[styles.placeholderIcon, { backgroundColor: colors.primary + "15" }]}>
                  <GraduationCap size={20} color={colors.primary} />
                </View>
                <View style={styles.sheetOptionInfo}>
                  <Text style={styles.sheetOptionTitle}>{classOption.name}</Text>
                  {classOption.description && (
                    <Text style={styles.sheetOptionSubtitle}>{classOption.description}</Text>
                  )}
                </View>
                {selectedClass?.id === classOption.id && (
                  <View style={styles.checkmark}>
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Lesson Type Selection Sheet */}
      <BottomSheet
        visible={showLessonTypeSheet}
        onClose={() => setShowLessonTypeSheet(false)}
        title={t("instructor.lessons.newLesson.selectLessonType")}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.sheetContent}>
            {practiceLessonTypes.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>
                  {t("instructor.lessons.newLesson.noLessonTypesAvailable")}
                </Text>
              </View>
            ) : (
              practiceLessonTypes.map((lessonType) => {
                const isSelected = selectedProduct?.id === lessonType.id;
                return (
                  <Pressable
                    key={lessonType.id}
                    style={[styles.sheetOption, isSelected && styles.sheetOptionActive]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedProduct(toSelectedProduct(lessonType));
                      setShowLessonTypeSheet(false);
                    }}
                  >
                    <View
                      style={[styles.lessonTypeIcon, { backgroundColor: colors.primary + "15" }]}
                    >
                      {getCategoryIcon(
                        lessonType.category,
                        isSelected ? colors.primary : colors.textSecondary,
                        20
                      )}
                    </View>
                    <View style={styles.sheetOptionInfo}>
                      <Text
                        style={[styles.sheetOptionTitle, isSelected && { color: colors.primary }]}
                      >
                        {lessonType.name}
                      </Text>
                      <Text style={styles.sheetOptionSubtitle}>
                        {lessonType.price_per_unit.toFixed(2)} € / Einheit
                      </Text>
                    </View>
                    {isSelected && (
                      <View style={styles.checkmark}>
                        <Text style={styles.checkmarkText}>✓</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })
            )}
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Vehicle Selection Sheet */}
      <BottomSheet
        visible={showVehicleSheet}
        onClose={() => setShowVehicleSheet(false)}
        title={t("instructor.lessons.newLesson.selectVehicle")}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.sheetContent}>
            {vehicles.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>
                  {t("instructor.lessons.newLesson.noVehiclesAvailable")}
                </Text>
              </View>
            ) : (
              vehicles.map((vehicle) => {
                const isVehicleActive = !vehicle.status || vehicle.status === "ACTIVE";
                const vehicleIconColor = isVehicleActive ? colors.success : colors.warning;
                return (
                  <Pressable
                    key={vehicle.id}
                    style={[
                      styles.sheetOption,
                      selectedVehicle?.id === vehicle.id && styles.sheetOptionActive,
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedVehicle(vehicle);
                      setShowVehicleSheet(false);
                    }}
                  >
                    <View
                      style={[styles.vehicleIcon, { backgroundColor: vehicleIconColor + "15" }]}
                    >
                      <Car size={20} color={vehicleIconColor} />
                    </View>
                    <View style={styles.sheetOptionInfo}>
                      <Text style={styles.sheetOptionTitle}>
                        {vehicle.brand && vehicle.model
                          ? `${vehicle.brand} ${vehicle.model}`
                          : vehicle.name}
                      </Text>
                      <Text style={styles.sheetOptionSubtitle}>
                        {[vehicle.license_plate, vehicle.transmission].filter(Boolean).join(" • ")}
                      </Text>
                      {!isVehicleActive && (
                        <Text
                          style={[
                            styles.sheetOptionSubtitle,
                            { color: colors.warning, fontWeight: "600", marginTop: 2 },
                          ]}
                        >
                          {vehicle.status === "IN_MAINTENANCE"
                            ? t("instructor.vehicles.vehicleInMaintenance")
                            : t("instructor.vehicles.vehicleArchived")}
                        </Text>
                      )}
                    </View>
                    {selectedVehicle?.id === vehicle.id && (
                      <View style={styles.checkmark}>
                        <Text style={styles.checkmarkText}>✓</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })
            )}
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Branch Selection Sheet */}
      <BottomSheet
        visible={showBranchSheet}
        onClose={() => setShowBranchSheet(false)}
        title={t("instructor.lessons.newLesson.selectBranch")}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.sheetContent}>
            {branches.map((branch) => (
              <Pressable
                key={branch.id}
                style={[
                  styles.sheetOption,
                  selectedBranch?.id === branch.id && styles.sheetOptionActive,
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedBranch(branch);
                  // Update pickup location with selected branch address
                  const branchAddress = buildBranchAddress(branch);
                  if (branchAddress) {
                    setPickupLocation(branchAddress);
                  }
                  setShowBranchSheet(false);
                }}
              >
                <View style={[styles.vehicleIcon, { backgroundColor: colors.primary + "15" }]}>
                  <Building2 size={20} color={colors.primary} />
                </View>
                <View style={styles.sheetOptionInfo}>
                  <Text style={styles.sheetOptionTitle}>{branch.name}</Text>
                  <Text style={styles.sheetOptionSubtitle}>
                    {[branch.address, branch.postcode, branch.city].filter(Boolean).join(", ")}
                  </Text>
                </View>
                {selectedBranch?.id === branch.id && (
                  <View style={styles.checkmark}>
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Time Selection Sheet - Combined start time and duration */}
      <BottomSheet
        visible={showTimeSheet}
        onClose={() => setShowTimeSheet(false)}
        title={t("instructor.lessons.newLesson.startTime")}
      >
        <ScrollView style={styles.timeSheetScroll} showsVerticalScrollIndicator={false}>
          {/* Duration Selection */}
          <View style={styles.durationSection}>
            <Text style={styles.durationSectionLabel}>
              {t("instructor.lessons.newLesson.duration")}
            </Text>
            <View style={styles.durationOptions}>
              {DURATION_OPTIONS.map((option) => (
                <Pressable
                  key={option.value}
                  style={[
                    styles.durationOption,
                    selectedDuration === option.value && styles.durationOptionActive,
                    {
                      backgroundColor:
                        selectedDuration === option.value ? colors.primary : colors.surface,
                    },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedDuration(option.value);
                  }}
                >
                  <Text
                    style={[
                      styles.durationOptionText,
                      selectedDuration === option.value && styles.durationOptionTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                  <Text
                    style={[
                      styles.durationUnitText,
                      selectedDuration === option.value && styles.durationOptionTextActive,
                    ]}
                  >
                    ({option.units} {option.units === 1 ? "Einheit" : "Einheiten"})
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Loading indicator for availability */}
          {availabilityLoading && (
            <View style={styles.availabilityLoadingContainer}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.availabilityLoadingText}>
                {t("instructor.lessons.newLesson.loadingAvailability")}
              </Text>
            </View>
          )}

          {/* No available slots message */}
          {!availabilityLoading && !hasAvailableSlots && (
            <View style={styles.noSlotsContainer}>
              <AlertCircle size={24} color={colors.error} />
              <Text style={styles.noSlotsText}>
                {t("instructor.lessons.newLesson.noAvailableSlots")}
              </Text>
            </View>
          )}

          {/* Time periods with slots */}
          {TIME_PERIODS.map((period) => (
            <View key={period.key} style={styles.timePeriodSection}>
              <Text style={styles.timePeriodLabel}>
                {period.key === "morning"
                  ? "Vormittag"
                  : period.key === "afternoon"
                    ? "Nachmittag"
                    : "Abend"}
              </Text>
              <View style={styles.timePickerContent}>
                {period.slots.map((time) => {
                  const isSelected = startTime === time;
                  const isAvailable = isTimeSlotAvailable(time, selectedDuration);
                  const unavailableReason = getSlotUnavailableReason(time);
                  const calculatedEnd = calculateEndTime(time, selectedDuration);
                  const isBooked = unavailableReason === "booked";
                  const isPending = unavailableReason === "pending";
                  const isPast = unavailableReason === "past";
                  const isOutside = unavailableReason === "outside_availability";
                  return (
                    <Pressable
                      key={time}
                      style={[
                        styles.timeSlotCard,
                        isSelected && styles.timeSlotCardActive,
                        !isAvailable && styles.timeSlotCardUnavailable,
                        isOutside &&
                          isAvailable &&
                          !isSelected && {
                            backgroundColor: "transparent",
                            borderWidth: 1.5,
                            borderStyle: "dashed" as const,
                            borderColor: colors.textTertiary,
                            opacity: 0.75,
                          },
                        !(isOutside && isAvailable && !isSelected) && {
                          backgroundColor: isSelected
                            ? colors.primary
                            : isBooked
                              ? colors.error + "15"
                              : isPending
                                ? colors.warning + "15"
                                : !isAvailable
                                  ? colors.disabled
                                  : colors.surface,
                        },
                      ]}
                      onPress={() => {
                        if (!isAvailable) return;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setStartTime(time);
                        setShowTimeSheet(false);
                      }}
                      disabled={!isAvailable}
                    >
                      <View style={styles.timeSlotHeader}>
                        <Text
                          style={[
                            styles.timeSlotTime,
                            isSelected && styles.timeSlotTextActive,
                            !isAvailable && styles.timeSlotTextUnavailable,
                            isOutside &&
                              !isSelected &&
                              isAvailable && { color: colors.textSecondary },
                          ]}
                        >
                          {time}
                        </Text>
                        {isBooked && (
                          <View style={[styles.slotStatusBadge, { backgroundColor: colors.error }]}>
                            <Text style={styles.slotStatusText}>
                              {t("instructor.lessons.newLesson.slotBooked")}
                            </Text>
                          </View>
                        )}
                        {isPending && (
                          <View
                            style={[styles.slotStatusBadge, { backgroundColor: colors.warning }]}
                          >
                            <Text style={styles.slotStatusText}>
                              {t("instructor.lessons.newLesson.slotPending")}
                            </Text>
                          </View>
                        )}
                        {isPast && (
                          <View
                            style={[
                              styles.slotStatusBadge,
                              { backgroundColor: colors.textTertiary },
                            ]}
                          >
                            <Text style={styles.slotStatusText}>
                              {t("instructor.lessons.newLesson.slotPast")}
                            </Text>
                          </View>
                        )}
                        {isOutside && isAvailable && !isSelected && (
                          <View
                            style={[
                              styles.slotStatusBadge,
                              { backgroundColor: colors.textTertiary + "40" },
                            ]}
                          >
                            <Text style={[styles.slotStatusText, { color: colors.textSecondary }]}>
                              {t("instructor.lessons.newLesson.slotOutside")}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.timeSlotEnd,
                          isSelected && styles.timeSlotEndActive,
                          !isAvailable && styles.timeSlotTextUnavailable,
                          isOutside && !isSelected && isAvailable && { color: colors.textTertiary },
                        ]}
                      >
                        - {calculatedEnd}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      </BottomSheet>

      {/* Custom Date Picker Modal */}
      <BottomSheet
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        title={t("instructor.lessons.newLesson.date")}
      >
        <LessonDatePicker
          selectedDate={selectedDate}
          onSelectDate={(date) => {
            setSelectedDate(date);
            setDisplayedMonth(date);
          }}
          getAvailabilityInfo={getAvailabilityInfo}
          minDate={new Date()}
          maxDaysAhead={90}
          isLoading={monthAvailabilityLoading}
          onMonthChange={(year, month) => {
            // Update displayed month to trigger availability query for new month
            setDisplayedMonth(new Date(year, month, 1));
          }}
        />
        <Button
          title={t("common.done")}
          onPress={() => setShowDatePicker(false)}
          style={styles.datePickerButton}
        />
      </BottomSheet>

      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  readOnlyContainer: {
    flex: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    paddingHorizontal: 32,
    gap: 12,
  },
  readOnlyTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    textAlign: "center" as const,
    marginTop: 8,
  },
  readOnlyMessage: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center" as const,
  },
  keyboardView: {
    flex: 1,
  },
  // Scroll & Content
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  formContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },

  // Section
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: 8,
  },

  // Selector Cards
  selectorCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  selectorCardWarning: {
    borderWidth: 1,
    borderColor: colors.warning,
  },
  // Training info card
  trainingInfoCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  trainingInfoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  trainingInfoHeaderText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  trainingInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  trainingInfoLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
  },
  trainingInfoValue: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  trainingInfoPercent: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
    width: 36,
    textAlign: "right",
  },
  trainingProgressBarContainer: {
    width: 60,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: "hidden",
  },
  trainingProgressBar: {
    height: "100%",
    borderRadius: 3,
  },

  warningBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 12,
    gap: 10,
  },
  warningTextContainer: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  warningDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  vehicleWarningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.warning + "15",
    borderWidth: 1,
    borderColor: colors.warning + "30",
  },
  vehicleWarningText: {
    flex: 1,
    fontSize: 13,
    color: colors.warning,
    fontWeight: "500",
    lineHeight: 18,
  },
  selectorContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  selectorInfo: {
    flex: 1,
  },
  selectorTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  selectorSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  selectorValue: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  selectorPlaceholder: {
    flex: 1,
    fontSize: 15,
    color: colors.textSecondary,
  },
  helperText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 8,
  },
  placeholderIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  // Summary Card
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  summaryRowLast: {
    borderBottomWidth: 0,
  },
  summaryLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  summaryPrice: {
    fontSize: 16,
    color: colors.success,
  },

  // Location
  locationCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  locationContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  locationInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  mapButton: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 12,
    alignItems: "center",
  },
  mapButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },

  // Notes
  notesHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 8,
  },
  optionalLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  notesCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  notesInput: {
    fontSize: 15,
    color: colors.text,
    minHeight: 80,
  },

  // Footer
  footer: {
    position: "absolute" as const,
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 34,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  // Student Search
  studentSearchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 8,
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  studentSearchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    padding: 0,
  },
  studentSectionHeader: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textTertiary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 4,
    marginTop: 8,
    marginBottom: 4,
  },

  // Sheet Content
  sheetScroll: {
    maxHeight: 400,
  },
  sheetContent: {
    gap: 8,
    paddingBottom: 16,
  },
  emptyState: {
    paddingVertical: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyStateText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
  },
  sheetOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    backgroundColor: colors.background,
    borderRadius: 12,
  },
  sheetOptionActive: {
    backgroundColor: colors.primary + "10",
  },
  sheetOptionChecking: {
    opacity: 0.7,
  },
  sheetOptionDisabled: {
    opacity: 0.4,
  },
  sheetOptionInfo: {
    flex: 1,
  },
  sheetOptionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  sheetOptionTitleDisabled: {
    color: colors.textTertiary,
  },
  sheetOptionSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sheetOptionSubtitleDisabled: {
    color: colors.textTertiary,
  },
  vehicleIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  lessonTypeIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  checkmarkText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  // Time Picker Sheet
  timeSheetScroll: {
    maxHeight: 500,
  },
  durationSection: {
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  durationSectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 12,
  },
  durationOptions: {
    flexDirection: "row",
    gap: 10,
  },
  durationOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  durationOptionActive: {
    borderColor: colors.primary,
  },
  durationOptionText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  durationUnitText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  durationOptionTextActive: {
    color: "#FFFFFF",
  },
  timePeriodSection: {
    marginBottom: 16,
  },
  timePeriodLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 10,
  },
  timePickerContent: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingBottom: 8,
  },
  timeSlotCard: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    minWidth: 80,
  },
  timeSlotCardActive: {
    backgroundColor: colors.primary,
  },
  timeSlotTime: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  timeSlotEnd: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  timeSlotTextActive: {
    color: "#FFFFFF",
  },
  timeSlotEndActive: {
    color: "rgba(255,255,255,0.7)",
  },
  timeSlotCardUnavailable: {
    opacity: 0.5,
  },
  timeSlotTextUnavailable: {
    color: colors.textTertiary,
  },
  timeSlotHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  slotStatusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  slotStatusText: {
    fontSize: 9,
    fontWeight: "600",
    color: "#FFFFFF",
    textTransform: "uppercase",
  },

  // Availability Loading
  availabilityLoadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    marginBottom: 8,
  },
  availabilityLoadingText: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  // No Available Slots
  noSlotsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    backgroundColor: colors.error + "10",
    borderRadius: 12,
  },
  noSlotsText: {
    fontSize: 14,
    color: colors.error,
    fontWeight: "500",
  },

  // Date Picker
  datePicker: {
    height: 200,
  },
  datePickerButton: {
    marginTop: 16,
  },
}));
