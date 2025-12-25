/**
 * New Lesson Screen
 * Form for instructors to schedule a new driving lesson
 * Matches the design from the reference screenshot
 */

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Animated,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  ChevronLeft,
  ChevronDown,
  Calendar,
  Clock,
  Car,
  MapPin,
  User,
  BookOpen,
  Disc,
} from "lucide-react-native";
import DateTimePicker from "@react-native-community/datetimepicker";

import { useTranslation } from "@/i18n";
import { Avatar, BottomSheet, Button } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, ANIMATION_EASING } from "@/utils/animations";

// Mock students data - replace with actual API data
const MOCK_STUDENTS = [
  {
    id: "1",
    name: "Sarah Miller",
    image: null,
    permitNumber: "#83920",
  },
  {
    id: "2",
    name: "Michael Schmidt",
    image: null,
    permitNumber: "#84521",
  },
  {
    id: "3",
    name: "Emma Weber",
    image: null,
    permitNumber: "#85102",
  },
];

// Mock vehicles data - replace with actual API data
const MOCK_VEHICLES = [
  {
    id: "1",
    name: "Toyota Corolla",
    transmission: "Schaltgetriebe",
  },
  {
    id: "2",
    name: "VW Golf",
    transmission: "Automatik",
  },
  {
    id: "3",
    name: "BMW 3er",
    transmission: "Automatik",
  },
];

// Time slots for lesson scheduling (30-minute intervals)
const TIME_SLOTS = Array.from({ length: 29 }, (_, i) => {
  const totalMinutes = 7 * 60 + i * 30; // Start at 07:00
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
});

type LessonType = "practice" | "theory";

export default function NewLessonScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Form state
  const [selectedStudent, setSelectedStudent] = useState<(typeof MOCK_STUDENTS)[0] | null>(
    MOCK_STUDENTS[0] ?? null
  );
  const [lessonType, setLessonType] = useState<LessonType>("practice");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:30");
  const [selectedVehicle, setSelectedVehicle] = useState<(typeof MOCK_VEHICLES)[0] | null>(
    MOCK_VEHICLES[0] ?? null
  );
  const [pickupLocation, setPickupLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sheet states
  const [showStudentSheet, setShowStudentSheet] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [showVehicleSheet, setShowVehicleSheet] = useState(false);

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

  // Format date for display
  const formatDate = useCallback((date: Date) => {
    const options: Intl.DateTimeFormatOptions = {
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return date.toLocaleDateString("de-DE", options);
  }, []);

  // Handle date change
  const handleDateChange = useCallback((_event: unknown, date?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (date) {
      setSelectedDate(date);
    }
  }, []);

  // Handle cancel
  const handleCancel = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, []);

  // Handle submit
  const handleSubmit = useCallback(async () => {
    if (!selectedStudent || !selectedVehicle) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSubmitting(true);

    try {
      // TODO: API call to create lesson
      await new Promise((resolve) => setTimeout(resolve, 1500));

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedStudent, selectedVehicle]);

  // Check if form is valid
  const isFormValid = useMemo(() => {
    return selectedStudent && selectedVehicle && startTime && endTime;
  }, [selectedStudent, selectedVehicle, startTime, endTime]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleCancel}>
            <ChevronLeft size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>{t("instructor.lessons.newLesson.title")}</Text>
          <Pressable onPress={handleCancel}>
            <Text style={styles.cancelButton}>
              {t("instructor.lessons.newLesson.cancelButton")}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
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
              >
                {selectedStudent ? (
                  <View style={styles.selectorContent}>
                    <Avatar source={null} name={selectedStudent.name} size="md" />
                    <View style={styles.selectorInfo}>
                      <Text style={styles.selectorTitle}>{selectedStudent.name}</Text>
                      <Text style={styles.selectorSubtitle}>
                        {t("instructor.lessons.newLesson.studentPermit")}{" "}
                        {selectedStudent.permitNumber}
                      </Text>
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
                      {t("instructor.lessons.newLesson.selectStudent")}
                    </Text>
                    <ChevronDown size={20} color={colors.textSecondary} />
                  </View>
                )}
              </Pressable>
            </View>

            {/* Lesson Type Toggle */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>
                {t("instructor.lessons.newLesson.lessonType")}
              </Text>
              <View style={styles.toggleContainer}>
                <Pressable
                  style={[
                    styles.toggleOption,
                    lessonType === "practice" && styles.toggleOptionActive,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setLessonType("practice");
                  }}
                >
                  <Disc
                    size={18}
                    color={lessonType === "practice" ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.toggleText,
                      lessonType === "practice" && styles.toggleTextActive,
                    ]}
                  >
                    {t("instructor.lessons.newLesson.practice")}
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.toggleOption,
                    lessonType === "theory" && styles.toggleOptionActive,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setLessonType("theory");
                  }}
                >
                  <BookOpen
                    size={18}
                    color={lessonType === "theory" ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[styles.toggleText, lessonType === "theory" && styles.toggleTextActive]}
                  >
                    {t("instructor.lessons.newLesson.theory")}
                  </Text>
                </Pressable>
              </View>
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

            {/* Time Selectors */}
            <View style={styles.timeRow}>
              <View style={styles.timeColumn}>
                <Text style={styles.sectionLabel}>
                  {t("instructor.lessons.newLesson.startTime")}
                </Text>
                <Pressable
                  style={styles.selectorCard}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowStartTimePicker(true);
                  }}
                >
                  <View style={styles.selectorContent}>
                    <View
                      style={[styles.timeIconContainer, { backgroundColor: colors.info + "15" }]}
                    >
                      <Clock size={16} color={colors.info} />
                    </View>
                    <Text style={styles.selectorValue}>{startTime}</Text>
                  </View>
                </Pressable>
              </View>
              <View style={styles.timeColumn}>
                <Text style={styles.sectionLabel}>{t("instructor.lessons.newLesson.endTime")}</Text>
                <Pressable
                  style={styles.selectorCard}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowEndTimePicker(true);
                  }}
                >
                  <View style={styles.selectorContent}>
                    <View
                      style={[styles.timeIconContainer, { backgroundColor: colors.info + "15" }]}
                    >
                      <Clock size={16} color={colors.info} />
                    </View>
                    <Text style={styles.selectorValue}>{endTime}</Text>
                  </View>
                </Pressable>
              </View>
            </View>

            {/* Vehicle Selector */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{t("instructor.lessons.newLesson.vehicle")}</Text>
              <Pressable
                style={styles.selectorCard}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowVehicleSheet(true);
                }}
              >
                <View style={styles.selectorContent}>
                  <View style={[styles.iconContainer, { backgroundColor: colors.success + "15" }]}>
                    <Car size={18} color={colors.success} />
                  </View>
                  <Text style={styles.selectorValue}>
                    {selectedVehicle
                      ? `${selectedVehicle.name} (${selectedVehicle.transmission})`
                      : t("instructor.lessons.newLesson.selectVehicle")}
                  </Text>
                  <ChevronDown size={20} color={colors.textSecondary} />
                </View>
              </Pressable>
            </View>

            {/* Pickup Location */}
            <View style={styles.section}>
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
            <View style={styles.section}>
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
                  style={styles.notesInput}
                  placeholder={t("instructor.lessons.newLesson.notesPlaceholder")}
                  placeholderTextColor={colors.textSecondary}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  autoCorrect={true}
                  autoCapitalize="sentences"
                />
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        {/* Submit Button */}
        <View style={styles.footer}>
          <Button
            title={t("instructor.lessons.newLesson.submitButton")}
            onPress={handleSubmit}
            loading={isSubmitting}
            disabled={!isFormValid || isSubmitting}
            leftIcon={<Calendar size={20} color="#FFFFFF" />}
          />
        </View>
      </KeyboardAvoidingView>

      {/* Student Selection Sheet */}
      <BottomSheet
        visible={showStudentSheet}
        onClose={() => setShowStudentSheet(false)}
        title={t("instructor.lessons.newLesson.selectStudent")}
      >
        <View style={styles.sheetContent}>
          {MOCK_STUDENTS.map((student) => (
            <Pressable
              key={student.id}
              style={[
                styles.sheetOption,
                selectedStudent?.id === student.id && styles.sheetOptionActive,
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedStudent(student);
                setShowStudentSheet(false);
              }}
            >
              <Avatar source={null} name={student.name} size="md" />
              <View style={styles.sheetOptionInfo}>
                <Text style={styles.sheetOptionTitle}>{student.name}</Text>
                <Text style={styles.sheetOptionSubtitle}>
                  {t("instructor.lessons.newLesson.studentPermit")} {student.permitNumber}
                </Text>
              </View>
              {selectedStudent?.id === student.id && (
                <View style={styles.checkmark}>
                  <Text style={styles.checkmarkText}>✓</Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </BottomSheet>

      {/* Vehicle Selection Sheet */}
      <BottomSheet
        visible={showVehicleSheet}
        onClose={() => setShowVehicleSheet(false)}
        title={t("instructor.lessons.newLesson.selectVehicle")}
      >
        <View style={styles.sheetContent}>
          {MOCK_VEHICLES.map((vehicle) => (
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
              <View style={[styles.vehicleIcon, { backgroundColor: colors.success + "15" }]}>
                <Car size={20} color={colors.success} />
              </View>
              <View style={styles.sheetOptionInfo}>
                <Text style={styles.sheetOptionTitle}>{vehicle.name}</Text>
                <Text style={styles.sheetOptionSubtitle}>{vehicle.transmission}</Text>
              </View>
              {selectedVehicle?.id === vehicle.id && (
                <View style={styles.checkmark}>
                  <Text style={styles.checkmarkText}>✓</Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </BottomSheet>

      {/* Start Time Selection Sheet */}
      <BottomSheet
        visible={showStartTimePicker}
        onClose={() => setShowStartTimePicker(false)}
        title={t("instructor.lessons.newLesson.startTime")}
      >
        <ScrollView style={styles.timePickerScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.timePickerContent}>
            {TIME_SLOTS.map((time) => (
              <Pressable
                key={time}
                style={[styles.timeOption, startTime === time && styles.timeOptionActive]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setStartTime(time);
                  setShowStartTimePicker(false);
                }}
              >
                <Text
                  style={[styles.timeOptionText, startTime === time && styles.timeOptionTextActive]}
                >
                  {time}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </BottomSheet>

      {/* End Time Selection Sheet */}
      <BottomSheet
        visible={showEndTimePicker}
        onClose={() => setShowEndTimePicker(false)}
        title={t("instructor.lessons.newLesson.endTime")}
      >
        <ScrollView style={styles.timePickerScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.timePickerContent}>
            {TIME_SLOTS.map((time) => (
              <Pressable
                key={time}
                style={[styles.timeOption, endTime === time && styles.timeOptionActive]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setEndTime(time);
                  setShowEndTimePicker(false);
                }}
              >
                <Text
                  style={[styles.timeOptionText, endTime === time && styles.timeOptionTextActive]}
                >
                  {time}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Date Picker Modal (iOS) */}
      {showDatePicker && Platform.OS === "ios" && (
        <BottomSheet
          visible={showDatePicker}
          onClose={() => setShowDatePicker(false)}
          title={t("instructor.lessons.newLesson.date")}
        >
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display="spinner"
            onChange={handleDateChange}
            minimumDate={new Date()}
            locale="de-DE"
            style={styles.datePicker}
          />
          <Button
            title={t("common.done")}
            onPress={() => setShowDatePicker(false)}
            style={styles.datePickerButton}
          />
        </BottomSheet>
      )}

      {/* Date Picker (Android) */}
      {showDatePicker && Platform.OS === "android" && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={handleDateChange}
          minimumDate={new Date()}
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
  keyboardView: {
    flex: 1,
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
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.text,
  },
  cancelButton: {
    fontSize: 15,
    color: colors.textSecondary,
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

  // Toggle
  toggleContainer: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
  },
  toggleOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  toggleOptionActive: {
    backgroundColor: colors.background,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  toggleTextActive: {
    color: colors.primary,
    fontWeight: "600",
  },

  // Time Row
  timeRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  timeColumn: {
    flex: 1,
  },
  timeIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 24,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  // Sheet Content
  sheetContent: {
    gap: 8,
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
  sheetOptionInfo: {
    flex: 1,
  },
  sheetOptionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  sheetOptionSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleIcon: {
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

  // Time Picker
  timePickerScroll: {
    maxHeight: 300,
  },
  timePickerContent: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingBottom: 16,
  },
  timeOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.background,
  },
  timeOptionActive: {
    backgroundColor: colors.primary,
  },
  timeOptionText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  timeOptionTextActive: {
    color: "#FFFFFF",
  },

  // Date Picker
  datePicker: {
    height: 200,
  },
  datePickerButton: {
    marginTop: 16,
  },
}));
