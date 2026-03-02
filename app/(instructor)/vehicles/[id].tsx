/**
 * Instructor Vehicle Detail Screen
 * Displays vehicle details, availability checker, and upcoming appointments
 */

import { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  Modal,
  Pressable,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import {
  Car,
  Fuel,
  Gauge,
  Settings2,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  User,
  Palette,
  Hash,
  Archive,
  Users,
  BookOpen,
  MoreHorizontal,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO, addHours, setHours, setMinutes } from "date-fns";
import { de } from "date-fns/locale";

import { useTranslation } from "@/i18n";
import { EmptyState, BlurredHeaderScreen, Button, HeaderActionButton } from "@/components/ui";
import {
  VehicleDetailSkeleton,
  VehicleIllustration,
  VehicleTypeIllustration,
  VehicleMoreOptionsSheet,
  BlockVehicleSheet,
  AddMaintenanceSheet,
  ReportIssueSheet,
  BlockedDatesList,
  MaintenanceLogsList,
  IssueReportsList,
} from "@/components/instructor";
import { useFeedback } from "@/hooks/useFeedback";
import { useVehicleDetail, useVehicleAvailability } from "@/hooks/useInstructorVehicles";
import { createThemedStyles, useStyles, spacing, borderRadius, common } from "@/styles";
import type { VehicleStatus } from "@/types/instructor";
import type { VehicleAppointment } from "@/api/vehicle.api";

/**
 * Get status badge color based on vehicle status
 */
function getStatusColor(status: VehicleStatus, colors: ReturnType<typeof useStyles>["colors"]) {
  switch (status) {
    case "ACTIVE":
      return { bg: colors.success + "20", text: colors.success };
    case "IN_MAINTENANCE":
      return { bg: colors.warning + "20", text: colors.warning };
    case "ARCHIVED":
      return { bg: colors.textSecondary + "20", text: colors.textSecondary };
    default:
      return { bg: colors.border, text: colors.textSecondary };
  }
}

/**
 * Get status icon based on vehicle status
 */
function getStatusIcon(status: VehicleStatus) {
  switch (status) {
    case "ACTIVE":
      return CheckCircle;
    case "IN_MAINTENANCE":
      return AlertTriangle;
    case "ARCHIVED":
      return Archive;
    default:
      return Car;
  }
}

/**
 * Info Row Component
 */
function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Car;
  label: string;
  value: string | undefined;
}) {
  const styles = useInfoRowStyles();
  const { colors, iconSizes } = useStyles();

  if (!value) return null;

  return (
    <View style={styles.row}>
      <View style={styles.iconContainer}>
        <Icon size={iconSizes.sm} color={colors.primary} strokeWidth={2} />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  );
}

/**
 * Appointment Card Component
 */
function AppointmentCard({ appointment }: { appointment: VehicleAppointment }) {
  const styles = useAppointmentCardStyles();
  const { colors, iconSizes } = useStyles();
  const { t } = useTranslation();

  const startDate = parseISO(appointment.start);
  const endDate = parseISO(appointment.end);

  const dateText = format(startDate, "EEE, d. MMM yyyy", { locale: de });
  const timeText = `${format(startDate, "HH:mm")} - ${format(endDate, "HH:mm")}`;

  const studentName = appointment.student
    ? `${appointment.student.first_name} ${appointment.student.last_name}`
    : "—";

  // Translate lesson type and status
  const lessonTypeKey = `lessonTypes.${appointment.type}` as const;
  const statusKey = `lessonStatus.${appointment.status?.toLowerCase()}` as const;
  const translatedType = t(lessonTypeKey, { defaultValue: appointment.type });
  const translatedStatus = t(statusKey, { defaultValue: appointment.status });

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.typeBadge}>
          <Text style={styles.typeBadgeText}>{translatedType}</Text>
        </View>
        <Text style={styles.statusText}>{translatedStatus}</Text>
      </View>

      <View style={styles.infoRow}>
        <Calendar size={iconSizes.sm} color={colors.textSecondary} strokeWidth={2} />
        <Text style={styles.infoText}>{dateText}</Text>
      </View>

      <View style={styles.infoRow}>
        <Clock size={iconSizes.sm} color={colors.textSecondary} strokeWidth={2} />
        <Text style={styles.infoText}>{timeText}</Text>
      </View>

      <View style={styles.studentRow}>
        <View style={styles.studentAvatar}>
          <User size={16} color={colors.textSecondary} strokeWidth={2} />
        </View>
        <Text style={styles.studentName}>{studentName}</Text>
      </View>
    </View>
  );
}

/**
 * iOS Picker Modal Component
 * Wraps DateTimePicker in a modal with Done button for iOS
 */
function IOSPickerModal({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const styles = usePickerModalStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity
              style={styles.doneButton}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onClose();
              }}
            >
              <Text style={[styles.doneButtonText, { color: colors.primary }]}>
                {t("common.done")}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.pickerContainer}>{children}</View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Availability Checker Component
 */
function AvailabilityChecker({ vehicleId }: { vehicleId: string }) {
  const styles = useAvailabilityStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Initialize with current date and reasonable times
  const now = new Date();
  const defaultStart = setMinutes(setHours(now, now.getHours() + 1), 0);
  const defaultEnd = addHours(defaultStart, 1);

  const [selectedDate, setSelectedDate] = useState<Date>(now);
  const [startTime, setStartTime] = useState<Date>(defaultStart);
  const [endTime, setEndTime] = useState<Date>(defaultEnd);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  // Temporary values for iOS picker (only applied on Done)
  const [tempDate, setTempDate] = useState<Date>(now);
  const [tempStartTime, setTempStartTime] = useState<Date>(defaultStart);
  const [tempEndTime, setTempEndTime] = useState<Date>(defaultEnd);

  const { checkAvailability, isChecking, result, error, reset } = useVehicleAvailability({
    vehicleId,
  });

  // State for error modal
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  // Track previous result to detect changes
  const prevResultRef = useRef(result);

  // Haptic feedback on success
  useEffect(() => {
    if (result && result !== prevResultRef.current && hasChecked) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    prevResultRef.current = result;
  }, [result, hasChecked]);

  // Haptic feedback and modal on error
  useEffect(() => {
    if (error && hasChecked) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // Extract error message from API response
      const apiError = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        apiError.response?.data?.message || apiError.message || t("common.errorOccurred");
      setErrorMessage(message);
      setShowErrorModal(true);
    }
  }, [error, hasChecked, t]);

  const handleCheckAvailability = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Combine date with times
    const startDateTime = new Date(selectedDate);
    startDateTime.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const endDateTime = new Date(selectedDate);
    endDateTime.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    checkAvailability({
      start: startDateTime.toISOString(),
      end: endDateTime.toISOString(),
    });
    setHasChecked(true);
  }, [selectedDate, startTime, endTime, checkAvailability]);

  // Date picker handlers
  const openDatePicker = useCallback(() => {
    setTempDate(selectedDate);
    setShowDatePicker(true);
  }, [selectedDate]);

  const handleDateChange = useCallback(
    (_event: unknown, date?: Date) => {
      if (Platform.OS === "android") {
        setShowDatePicker(false);
        if (date) {
          setSelectedDate(date);
          reset();
          setHasChecked(false);
        }
      } else if (date) {
        setTempDate(date);
      }
    },
    [reset]
  );

  const confirmDateSelection = useCallback(() => {
    setSelectedDate(tempDate);
    reset();
    setHasChecked(false);
    setShowDatePicker(false);
  }, [tempDate, reset]);

  // Start time picker handlers
  const openStartTimePicker = useCallback(() => {
    setTempStartTime(startTime);
    setShowStartTimePicker(true);
  }, [startTime]);

  const handleStartTimeChange = useCallback(
    (_event: unknown, time?: Date) => {
      if (Platform.OS === "android") {
        setShowStartTimePicker(false);
        if (time) {
          setStartTime(time);
          setEndTime(addHours(time, 1));
          reset();
          setHasChecked(false);
        }
      } else if (time) {
        setTempStartTime(time);
      }
    },
    [reset]
  );

  const confirmStartTimeSelection = useCallback(() => {
    setStartTime(tempStartTime);
    setEndTime(addHours(tempStartTime, 1));
    reset();
    setHasChecked(false);
    setShowStartTimePicker(false);
  }, [tempStartTime, reset]);

  // End time picker handlers
  const openEndTimePicker = useCallback(() => {
    setTempEndTime(endTime);
    setShowEndTimePicker(true);
  }, [endTime]);

  const handleEndTimeChange = useCallback(
    (_event: unknown, time?: Date) => {
      if (Platform.OS === "android") {
        setShowEndTimePicker(false);
        if (time) {
          setEndTime(time);
          reset();
          setHasChecked(false);
        }
      } else if (time) {
        setTempEndTime(time);
      }
    },
    [reset]
  );

  const confirmEndTimeSelection = useCallback(() => {
    setEndTime(tempEndTime);
    reset();
    setHasChecked(false);
    setShowEndTimePicker(false);
  }, [tempEndTime, reset]);

  // Render picker based on platform
  const renderDatePicker = () => {
    if (!showDatePicker) return null;

    const picker = (
      <DateTimePicker
        value={Platform.OS === "ios" ? tempDate : selectedDate}
        mode="date"
        display={Platform.OS === "ios" ? "spinner" : "default"}
        onChange={handleDateChange}
        minimumDate={new Date()}
        locale="de"
      />
    );

    if (Platform.OS === "ios") {
      return (
        <IOSPickerModal
          visible={showDatePicker}
          onClose={confirmDateSelection}
          title={t("instructor.vehicles.selectDate")}
        >
          {picker}
        </IOSPickerModal>
      );
    }

    return picker;
  };

  const renderStartTimePicker = () => {
    if (!showStartTimePicker) return null;

    const picker = (
      <DateTimePicker
        value={Platform.OS === "ios" ? tempStartTime : startTime}
        mode="time"
        display={Platform.OS === "ios" ? "spinner" : "default"}
        onChange={handleStartTimeChange}
        is24Hour
        locale="de"
      />
    );

    if (Platform.OS === "ios") {
      return (
        <IOSPickerModal
          visible={showStartTimePicker}
          onClose={confirmStartTimeSelection}
          title={t("instructor.vehicles.startTime")}
        >
          {picker}
        </IOSPickerModal>
      );
    }

    return picker;
  };

  const renderEndTimePicker = () => {
    if (!showEndTimePicker) return null;

    const picker = (
      <DateTimePicker
        value={Platform.OS === "ios" ? tempEndTime : endTime}
        mode="time"
        display={Platform.OS === "ios" ? "spinner" : "default"}
        onChange={handleEndTimeChange}
        is24Hour
        locale="de"
      />
    );

    if (Platform.OS === "ios") {
      return (
        <IOSPickerModal
          visible={showEndTimePicker}
          onClose={confirmEndTimeSelection}
          title={t("instructor.vehicles.endTime")}
        >
          {picker}
        </IOSPickerModal>
      );
    }

    return picker;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>{t("instructor.vehicles.checkAvailability")}</Text>

      {/* Date Picker */}
      <View style={styles.fieldContainer}>
        <Text style={styles.fieldLabel}>{t("instructor.vehicles.selectDate")}</Text>
        <TouchableOpacity style={styles.pickerButton} onPress={openDatePicker}>
          <Calendar size={20} color={colors.primary} strokeWidth={2} />
          <Text style={styles.pickerText}>
            {format(selectedDate, "EEE, d. MMM yyyy", { locale: de })}
          </Text>
        </TouchableOpacity>
      </View>

      {renderDatePicker()}

      {/* Time Pickers */}
      <View style={styles.timeRow}>
        <View style={styles.timeField}>
          <Text style={styles.fieldLabel}>{t("instructor.vehicles.startTime")}</Text>
          <TouchableOpacity style={styles.pickerButton} onPress={openStartTimePicker}>
            <Clock size={20} color={colors.primary} strokeWidth={2} />
            <Text style={styles.pickerText}>{format(startTime, "HH:mm")}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.timeField}>
          <Text style={styles.fieldLabel}>{t("instructor.vehicles.endTime")}</Text>
          <TouchableOpacity style={styles.pickerButton} onPress={openEndTimePicker}>
            <Clock size={20} color={colors.primary} strokeWidth={2} />
            <Text style={styles.pickerText}>{format(endTime, "HH:mm")}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {renderStartTimePicker()}
      {renderEndTimePicker()}

      {/* Check Button */}
      <Button
        title={isChecking ? t("instructor.vehicles.checking") : t("instructor.vehicles.check")}
        onPress={handleCheckAvailability}
        loading={isChecking}
        style={styles.checkButton}
      />

      {/* Result Display */}
      {hasChecked && result && (
        <View
          style={[
            styles.resultContainer,
            result.available ? styles.resultAvailable : styles.resultUnavailable,
          ]}
        >
          {result.available ? (
            <>
              <CheckCircle size={24} color={colors.success} strokeWidth={2} />
              <Text style={[styles.resultText, { color: colors.success }]}>
                {t("instructor.vehicles.available")}
              </Text>
            </>
          ) : (
            <>
              <XCircle size={24} color={colors.error} strokeWidth={2} />
              <View style={styles.resultTextContainer}>
                <Text style={[styles.resultText, { color: colors.error }]}>
                  {t("instructor.vehicles.unavailable")}
                </Text>
                {result.conflicting_appointment && (
                  <Text style={styles.conflictText}>{t("instructor.vehicles.conflictWith")}</Text>
                )}
              </View>
            </>
          )}
        </View>
      )}

      {/* Error Modal */}
      <Modal visible={showErrorModal} transparent animationType="fade">
        <Pressable style={styles.errorOverlay} onPress={() => setShowErrorModal(false)}>
          <Pressable style={styles.errorModalContent} onPress={(e) => e.stopPropagation()}>
            <View style={styles.errorIconContainer}>
              <XCircle size={48} color={colors.error} strokeWidth={2} />
            </View>
            <Text style={styles.errorModalTitle}>{t("common.error")}</Text>
            <Text style={styles.errorModalMessage}>{errorMessage}</Text>
            <TouchableOpacity
              style={[styles.errorModalButton, { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowErrorModal(false);
              }}
            >
              <Text style={styles.errorModalButtonText}>{t("common.ok")}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export default function VehicleDetailScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { vehicle, appointments, isLoading, isRefetching, refetch } = useVehicleDetail({
    vehicleId: id,
  });

  // Sheet visibility states
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [showBlockSheet, setShowBlockSheet] = useState(false);
  const [showMaintenanceSheet, setShowMaintenanceSheet] = useState(false);
  const [showIssueSheet, setShowIssueSheet] = useState(false);

  // Feedback modal (rendered at parent level so it appears above all sheets)
  const { showSuccess, showError, FeedbackModalComponent } = useFeedback();

  // Pending feedback — stored in a ref so it survives re-renders between
  // the sheet closing and the onDismissed callback firing
  const pendingFeedbackRef = useRef<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const handleSheetSuccess = useCallback(
    (sheetSetter: (v: boolean) => void, messageKey: string) => {
      pendingFeedbackRef.current = {
        type: "success",
        title: t("common.success"),
        message: t(messageKey),
      };
      sheetSetter(false);
    },
    [t]
  );

  const handleSheetError = useCallback(
    (sheetSetter: (v: boolean) => void, message: string) => {
      pendingFeedbackRef.current = {
        type: "error",
        title: t("common.error"),
        message,
      };
      sheetSetter(false);
    },
    [t]
  );

  // Called when a form sheet's BottomSheet Modal is fully dismissed.
  // Only then is it safe to present the FeedbackModal (also a RN Modal).
  const handleSheetDismissed = useCallback(() => {
    const pending = pendingFeedbackRef.current;
    if (!pending) return;
    pendingFeedbackRef.current = null;
    // Small delay to ensure iOS has fully cleaned up the dismissed Modal
    setTimeout(() => {
      if (pending.type === "success") {
        showSuccess({ title: pending.title, message: pending.message });
      } else {
        showError({ title: pending.title, message: pending.message });
      }
    }, 50);
  }, [showSuccess, showError]);

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // More button for header
  const moreButton = (
    <HeaderActionButton
      icon={<MoreHorizontal size={24} color={colors.text} strokeWidth={2} />}
      onPress={() => setShowMoreOptions(true)}
    />
  );

  // Loading state
  if (isLoading) {
    return (
      <BlurredHeaderScreen
        title={t("instructor.vehicles.vehicleDetails")}
        onBack={() => router.back()}
        scrollable={true}
        contentPadding={0}
      >
        <VehicleDetailSkeleton />
      </BlurredHeaderScreen>
    );
  }

  // Not found state
  if (!vehicle) {
    return (
      <BlurredHeaderScreen
        title={t("instructor.vehicles.vehicleDetails")}
        onBack={() => router.back()}
        scrollable={false}
      >
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={<VehicleIllustration size={160} primaryColor={colors.textSecondary} />}
            title={t("instructor.vehicles.noVehicles")}
            asCard={false}
          />
        </View>
      </BlurredHeaderScreen>
    );
  }

  const statusColors = getStatusColor(vehicle.status, colors);
  const StatusIcon = getStatusIcon(vehicle.status);

  // Build display name
  const displayName =
    vehicle.brand && vehicle.model ? `${vehicle.brand} ${vehicle.model}` : vehicle.name;

  return (
    <>
      <BlurredHeaderScreen
        title={t("instructor.vehicles.vehicleDetails")}
        onBack={() => router.back()}
        scrollable={true}
        refreshing={isRefetching}
        onRefresh={handleRefresh}
        contentPadding={0}
        rightElement={moreButton}
      >
        {/* Vehicle Header */}
        <View style={styles.headerSection}>
          <View style={styles.imageContainer}>
            {vehicle.image_id ? (
              <Image
                source={{ uri: `https://api.example.com/files/${vehicle.image_id}` }}
                style={styles.image}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <VehicleTypeIllustration
                  vehicle={vehicle}
                  size={180}
                  primaryColor={colors.primary}
                />
              </View>
            )}
          </View>

          <View style={styles.headerInfo}>
            <View style={styles.headerTitleRow}>
              <Text style={styles.vehicleName}>{displayName}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
                <StatusIcon size={14} color={statusColors.text} strokeWidth={2} />
                <Text style={[styles.statusText, { color: statusColors.text }]}>
                  {t(`instructor.vehicles.status.${vehicle.status}`)}
                </Text>
              </View>
            </View>

            {/* License Plate */}
            <View style={styles.licensePlateRow}>
              <View style={styles.licensePlate}>
                <Text style={styles.licensePlateText}>{vehicle.license_plate}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Vehicle Info Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("instructor.vehicles.vehicleInfo")}</Text>

          <View style={styles.infoCard}>
            <InfoRow icon={Car} label={t("instructor.vehicles.make")} value={vehicle.brand} />
            <InfoRow icon={Car} label={t("instructor.vehicles.model")} value={vehicle.model} />
            <InfoRow icon={Calendar} label={t("instructor.vehicles.year")} value={vehicle.year} />
            <InfoRow icon={Palette} label={t("instructor.vehicles.color")} value={vehicle.color} />
            <InfoRow
              icon={Hash}
              label={t("instructor.vehicles.licensePlate")}
              value={vehicle.license_plate}
            />
            <InfoRow
              icon={Fuel}
              label={t("instructor.vehicles.fuelType")}
              value={
                vehicle.fuel_type
                  ? t(`instructor.vehicles.fuelTypes.${vehicle.fuel_type}`)
                  : undefined
              }
            />
            <InfoRow
              icon={Settings2}
              label={t("instructor.vehicles.transmission")}
              value={
                vehicle.transmission
                  ? t(`instructor.vehicles.transmissionTypes.${vehicle.transmission}`)
                  : undefined
              }
            />
            <InfoRow
              icon={Gauge}
              label={t("instructor.vehicles.mileage")}
              value={
                vehicle.current_millage
                  ? `${parseInt(vehicle.current_millage, 10).toLocaleString()} km`
                  : undefined
              }
            />
          </View>
        </View>

        {/* Assigned Instructors */}
        {vehicle.driving_instructors && vehicle.driving_instructors.length > 0 && (
          <View style={styles.sectionNoHorizontalPadding}>
            <Text style={[styles.sectionTitle, styles.sectionTitlePadded]}>
              {t("instructor.vehicles.assignedInstructors")}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tagScrollContainer}
            >
              {vehicle.driving_instructors.map((instructor) => (
                <View key={instructor.id} style={styles.tag}>
                  <Users size={14} color={colors.primary} strokeWidth={2} />
                  <Text style={styles.tagText}>
                    {instructor.first_name} {instructor.last_name}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Assigned Classes */}
        {vehicle.classes && vehicle.classes.length > 0 && (
          <View style={styles.sectionNoHorizontalPadding}>
            <Text style={[styles.sectionTitle, styles.sectionTitlePadded]}>
              {t("instructor.vehicles.assignedClasses")}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tagScrollContainer}
            >
              {vehicle.classes.map((cls) => (
                <View key={cls.id} style={styles.tag}>
                  <BookOpen size={14} color={colors.primary} strokeWidth={2} />
                  <Text style={styles.tagText}>{cls.name}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Availability Checker */}
        <View style={styles.section}>
          <AvailabilityChecker vehicleId={id} />
        </View>

        {/* Blocked Dates */}
        <View style={styles.section}>
          <BlockedDatesList vehicleId={id} />
        </View>

        {/* Maintenance History */}
        <View style={styles.section}>
          <MaintenanceLogsList vehicleId={id} />
        </View>

        {/* Issue Reports */}
        <View style={styles.section}>
          <IssueReportsList vehicleId={id} />
        </View>

        {/* Upcoming Appointments */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("instructor.vehicles.upcomingAppointments")}</Text>

          {appointments.length === 0 ? (
            <EmptyState
              icon={<Calendar size={40} color={colors.textSecondary} strokeWidth={1.5} />}
              title={t("instructor.vehicles.noAppointments")}
              description={t("instructor.vehicles.noAppointmentsDesc")}
              asCard
            />
          ) : (
            appointments.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))
          )}
        </View>
      </BlurredHeaderScreen>

      {/* Action Sheets */}
      <VehicleMoreOptionsSheet
        visible={showMoreOptions}
        onClose={() => setShowMoreOptions(false)}
        onBlockVehicle={() => setShowBlockSheet(true)}
        onAddMaintenance={() => setShowMaintenanceSheet(true)}
        onReportIssue={() => setShowIssueSheet(true)}
      />
      <BlockVehicleSheet
        visible={showBlockSheet}
        onClose={() => {
          setShowBlockSheet(false);
          setTimeout(() => setShowMoreOptions(true), 150);
        }}
        onSuccess={() => handleSheetSuccess(setShowBlockSheet, "instructor.vehicles.blockSuccess")}
        onError={(message) => handleSheetError(setShowBlockSheet, message)}
        onDismissed={handleSheetDismissed}
        vehicleId={id}
      />
      <AddMaintenanceSheet
        visible={showMaintenanceSheet}
        onClose={() => {
          setShowMaintenanceSheet(false);
          setTimeout(() => setShowMoreOptions(true), 150);
        }}
        onSuccess={() =>
          handleSheetSuccess(setShowMaintenanceSheet, "instructor.vehicles.maintenanceSuccess")
        }
        onError={(message) => handleSheetError(setShowMaintenanceSheet, message)}
        onDismissed={handleSheetDismissed}
        vehicleId={id}
      />
      <ReportIssueSheet
        visible={showIssueSheet}
        onClose={() => {
          setShowIssueSheet(false);
          setTimeout(() => setShowMoreOptions(true), 150);
        }}
        onSuccess={() => handleSheetSuccess(setShowIssueSheet, "instructor.vehicles.issueReported")}
        onError={(message) => handleSheetError(setShowIssueSheet, message)}
        onDismissed={handleSheetDismissed}
        vehicleId={id}
      />
      <FeedbackModalComponent />
    </>
  );
}

const useScreenStyles = createThemedStyles((colors, isDark) => ({
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing[4],
  },

  // Header Section
  headerSection: {
    backgroundColor: colors.card,
    marginHorizontal: spacing[4],
    marginTop: spacing[4],
    marginBottom: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  imageContainer: {
    height: 200,
    backgroundColor: isDark ? colors.surface : colors.sheet,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerInfo: {
    padding: spacing[4],
  },
  headerTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  vehicleName: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    flex: 1,
    marginRight: spacing[3],
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  licensePlateRow: {
    flexDirection: "row",
  },
  licensePlate: {
    backgroundColor: isDark ? colors.surface : colors.sheet,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
  },
  licensePlateText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: 1,
  },

  // Sections
  section: {
    paddingHorizontal: spacing[4],
    marginBottom: spacing[5],
  },
  sectionNoHorizontalPadding: {
    marginBottom: spacing[5],
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[3],
  },
  sectionTitlePadded: {
    paddingHorizontal: spacing[4],
  },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },

  // Tags
  tagContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
  },
  tagScrollContainer: {
    paddingHorizontal: spacing[4],
    gap: spacing[2],
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.primary + "15",
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
  },
  tagText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "500",
  },
}));

const useInfoRowStyles = createThemedStyles((colors) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  value: {
    fontSize: 15,
    color: colors.text,
    fontWeight: "500",
  },
}));

const useAppointmentCardStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[3],
  },
  typeBadge: {
    backgroundColor: colors.primary + "20",
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary,
  },
  statusText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  infoText: {
    fontSize: 14,
    color: colors.text,
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing[2],
  },
  studentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  studentName: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
}));

const useAvailabilityStyles = createThemedStyles((colors) => ({
  container: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[4],
  },
  fieldContainer: {
    marginBottom: spacing[4],
  },
  fieldLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing[2],
  },
  pickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerText: {
    fontSize: 15,
    color: colors.text,
    fontWeight: "500",
  },
  timeRow: {
    flexDirection: "row",
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  timeField: {
    flex: 1,
  },
  checkButton: {
    marginTop: spacing[2],
  },
  resultContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: borderRadius.md,
    marginTop: spacing[4],
  },
  resultAvailable: {
    backgroundColor: colors.success + "15",
  },
  resultUnavailable: {
    backgroundColor: colors.error + "15",
  },
  resultTextContainer: {
    flex: 1,
  },
  resultText: {
    fontSize: 16,
    fontWeight: "600",
  },
  conflictText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Error Modal Styles
  errorOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing[4],
  },
  errorModalContent: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing[6],
    alignItems: "center",
    width: "100%",
    maxWidth: 320,
  },
  errorIconContainer: {
    marginBottom: spacing[4],
  },
  errorModalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing[2],
  },
  errorModalMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing[5],
    lineHeight: 22,
  },
  errorModalButton: {
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
  },
  errorModalButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: common.white,
  },
}));

const usePickerModalStyles = createThemedStyles((colors) => ({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingBottom: spacing[8],
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.text,
  },
  doneButton: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  doneButtonText: {
    fontSize: 17,
    fontWeight: "600",
  },
  pickerContainer: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
  },
}));
