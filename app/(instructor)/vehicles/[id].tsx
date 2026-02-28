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
  TextInput,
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
  Ban,
  ShieldAlert,
  Wrench,
  Lock,
  Plus,
  Trash2,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO, addHours, addDays, setHours, setMinutes } from "date-fns";
import { de } from "date-fns/locale";

import { useTranslation } from "@/i18n";
import { sanitizeTextInput } from "@/utils/validation";
import { EmptyState, BlurredHeaderScreen, Button } from "@/components/ui";
import {
  VehicleDetailSkeleton,
  VehicleIllustration,
  VehicleTypeIllustration,
} from "@/components/instructor";
import { useVehicleDetail, useVehicleAvailability } from "@/hooks/useInstructorVehicles";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useFeedback } from "@/hooks/useFeedback";
import { createThemedStyles, useStyles, spacing, borderRadius, common } from "@/styles";
import type { VehicleStatus } from "@/types/instructor";
import type {
  VehicleAppointment,
  VehicleAvailabilityException,
  VehicleIssueReport,
  VehicleMaintenanceLog,
} from "@/api/vehicle.api";
import {
  getVehicleAvailabilityExceptions,
  createVehicleAvailabilityException,
  deleteVehicleAvailabilityException,
  getVehicleIssueReports,
  createVehicleIssueReport,
  resolveVehicleIssueReport,
  getVehicleMaintenanceLogs,
  createVehicleMaintenanceLog,
} from "@/api/vehicle.api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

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

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Loading state
  if (isLoading) {
    return (
      <BlurredHeaderScreen
        title={t("instructor.vehicles.vehicleDetails")}
        onBack={() => router.back()}
        scrollable={true}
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
    <BlurredHeaderScreen
      title={t("instructor.vehicles.vehicleDetails")}
      onBack={() => router.back()}
      scrollable={true}
      refreshing={isRefetching}
      onRefresh={handleRefresh}
      contentPadding={0}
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
              <VehicleTypeIllustration vehicle={vehicle} size={180} primaryColor={colors.primary} />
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
      <BlockedDatesSection vehicleId={id} />

      {/* Maintenance History */}
      <MaintenanceHistorySection vehicleId={id} />

      {/* Issue Reports */}
      <IssueReportsSection vehicleId={id} />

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
  );
}

/**
 * Blocked Dates Section - shows availability exceptions + block form
 */
function BlockedDatesSection({ vehicleId }: { vehicleId: string }) {
  const styles = useScreenStyles();
  const blockedStyles = useBlockedDatesStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { confirm, ConfirmationModalComponent } = useConfirmation();
  const { showError, FeedbackModalComponent } = useFeedback();

  const [showBlockForm, setShowBlockForm] = useState(false);
  const [blockStartDate, setBlockStartDate] = useState(new Date());
  const [blockEndDate, setBlockEndDate] = useState(addDays(new Date(), 1));
  const [blockReason, setBlockReason] = useState("");
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const { data: exceptions, isLoading } = useQuery({
    queryKey: ["vehicle-availability-exceptions", vehicleId],
    queryFn: () => getVehicleAvailabilityExceptions(vehicleId),
    enabled: !!vehicleId,
  });

  const blockMutation = useMutation({
    mutationFn: (data: { start: string; end: string; reason: string }) =>
      createVehicleAvailabilityException(vehicleId, data),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-availability-exceptions", vehicleId] });
      setShowBlockForm(false);
      setBlockReason("");
      setBlockStartDate(new Date());
      setBlockEndDate(addDays(new Date(), 1));
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      const message = error?.response?.data?.message || error?.message || t("common.error");
      showError({ title: t("common.error"), message });
    },
  });

  const unblockMutation = useMutation({
    mutationFn: (exceptionId: string) => deleteVehicleAvailabilityException(vehicleId, exceptionId),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-availability-exceptions", vehicleId] });
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      const message = error?.response?.data?.message || error?.message || t("common.error");
      showError({ title: t("common.error"), message });
    },
  });

  const handleUnblock = async (exceptionId: string) => {
    const confirmed = await confirm({
      type: "danger",
      title: t("instructor.vehicles.unblockConfirmTitle"),
      message: t("instructor.vehicles.unblockConfirmMessage"),
      confirmText: t("instructor.vehicles.unblockVehicle"),
      cancelText: t("common.cancel"),
    });

    if (confirmed) {
      unblockMutation.mutate(exceptionId);
    }
  };

  const handleBlockSubmit = () => {
    if (!blockReason.trim() || blockEndDate <= blockStartDate) return;
    blockMutation.mutate({
      start: blockStartDate.toISOString(),
      end: blockEndDate.toISOString(),
      reason: blockReason.trim(),
    });
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t("instructor.vehicles.blockedDates")}</Text>

      <TouchableOpacity
        style={blockedStyles.addButton}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setShowBlockForm(!showBlockForm);
        }}
        activeOpacity={0.7}
      >
        <Lock size={18} color={colors.error} strokeWidth={2} />
        <Text style={blockedStyles.addButtonText}>{t("instructor.vehicles.blockVehicle")}</Text>
      </TouchableOpacity>

      {showBlockForm && (
        <View style={blockedStyles.formCard}>
          <Text style={blockedStyles.formLabel}>{t("instructor.vehicles.blockStartDate")}</Text>
          <TouchableOpacity
            style={blockedStyles.datePickerButton}
            onPress={() => setShowStartPicker(true)}
          >
            <Calendar size={18} color={colors.primary} strokeWidth={2} />
            <Text style={blockedStyles.datePickerText}>
              {format(blockStartDate, "dd.MM.yyyy HH:mm", { locale: de })}
            </Text>
          </TouchableOpacity>
          {showStartPicker && (
            <DateTimePicker
              value={blockStartDate}
              mode="datetime"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              minimumDate={new Date()}
              locale="de"
              onChange={(_e, date) => {
                setShowStartPicker(Platform.OS === "ios");
                if (date) {
                  setBlockStartDate(date);
                  if (date >= blockEndDate) setBlockEndDate(addDays(date, 1));
                }
              }}
            />
          )}

          <Text style={blockedStyles.formLabel}>{t("instructor.vehicles.blockEndDate")}</Text>
          <TouchableOpacity
            style={blockedStyles.datePickerButton}
            onPress={() => setShowEndPicker(true)}
          >
            <Calendar size={18} color={colors.primary} strokeWidth={2} />
            <Text style={blockedStyles.datePickerText}>
              {format(blockEndDate, "dd.MM.yyyy HH:mm", { locale: de })}
            </Text>
          </TouchableOpacity>
          {showEndPicker && (
            <DateTimePicker
              value={blockEndDate}
              mode="datetime"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              minimumDate={blockStartDate}
              locale="de"
              onChange={(_e, date) => {
                setShowEndPicker(Platform.OS === "ios");
                if (date) setBlockEndDate(date);
              }}
            />
          )}

          <Text style={blockedStyles.formLabel}>{t("instructor.vehicles.blockReason")}</Text>
          <TextInput
            style={blockedStyles.textArea}
            value={blockReason}
            onChangeText={(text) => setBlockReason(sanitizeTextInput(text))}
            placeholder={t("instructor.vehicles.blockReasonPlaceholder")}
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <Button
            title={t("instructor.vehicles.blockVehicle")}
            onPress={handleBlockSubmit}
            loading={blockMutation.isPending}
            disabled={!blockReason.trim() || blockEndDate <= blockStartDate}
            color="danger"
          />
        </View>
      )}

      {isLoading ? (
        <View style={blockedStyles.loadingContainer}>
          <Text style={blockedStyles.emptyText}>...</Text>
        </View>
      ) : !exceptions?.length ? (
        <EmptyState
          icon={<Ban size={32} color={colors.textSecondary} strokeWidth={1.5} />}
          title={t("instructor.vehicles.noBlockedDates")}
          asCard
        />
      ) : (
        exceptions.map((exc: VehicleAvailabilityException) => {
          const startDate = format(parseISO(exc.start), "dd.MM.yyyy HH:mm", { locale: de });
          const endDate = format(parseISO(exc.end), "dd.MM.yyyy HH:mm", { locale: de });
          const isDeleting = unblockMutation.isPending && unblockMutation.variables === exc.id;
          return (
            <View key={exc.id} style={[blockedStyles.card, isDeleting && { opacity: 0.5 }]}>
              <View style={blockedStyles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <View style={blockedStyles.dateRow}>
                    <Calendar size={16} color={colors.error} strokeWidth={2} />
                    <Text style={blockedStyles.dateText}>
                      {startDate} — {endDate}
                    </Text>
                  </View>
                  <Text style={blockedStyles.reasonText}>{exc.reason}</Text>
                </View>
                <TouchableOpacity
                  style={blockedStyles.unblockButton}
                  onPress={() => handleUnblock(exc.id)}
                  disabled={isDeleting}
                  activeOpacity={0.7}
                >
                  <Trash2 size={16} color={colors.error} strokeWidth={2} />
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}

      <ConfirmationModalComponent />
      <FeedbackModalComponent />
    </View>
  );
}

/**
 * Maintenance History Section - shows maintenance logs + add form
 */
function MaintenanceHistorySection({ vehicleId }: { vehicleId: string }) {
  const styles = useScreenStyles();
  const maintStyles = useMaintenanceStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showError: showMaintError, FeedbackModalComponent: MaintFeedbackModal } = useFeedback();

  const [showAddForm, setShowAddForm] = useState(false);
  const [maintType, setMaintType] = useState("");
  const [maintDescription, setMaintDescription] = useState("");
  const [maintDate, setMaintDate] = useState(new Date());
  const [maintCost, setMaintCost] = useState("");
  const [maintMileage, setMaintMileage] = useState("");
  const [maintPerformedBy, setMaintPerformedBy] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);

  const MAINTENANCE_TYPES = [
    "oil_change",
    "tire_change",
    "brake_service",
    "inspection",
    "tuv",
    "insurance_renewal",
    "repair",
    "other",
  ];

  const { data: logs, isLoading } = useQuery({
    queryKey: ["vehicle-maintenance-logs", vehicleId],
    queryFn: () => getVehicleMaintenanceLogs(vehicleId),
    enabled: !!vehicleId,
  });

  const addMutation = useMutation({
    mutationFn: (data: Parameters<typeof createVehicleMaintenanceLog>[1]) =>
      createVehicleMaintenanceLog(vehicleId, data),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-maintenance-logs", vehicleId] });
      setShowAddForm(false);
      setMaintType("");
      setMaintDescription("");
      setMaintCost("");
      setMaintMileage("");
      setMaintPerformedBy("");
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = error?.response?.data?.message || error?.message || t("common.error");
      showMaintError({ title: t("common.error"), message });
    },
  });

  const handleAddSubmit = () => {
    if (!maintType || !maintDescription.trim()) return;
    addMutation.mutate({
      type: maintType,
      description: maintDescription.trim(),
      date: maintDate.toISOString(),
      ...(maintCost ? { cost: parseFloat(maintCost.replace(/\./g, "").replace(",", ".")) } : {}),
      ...(maintMileage ? { mileage_at_service: maintMileage } : {}),
      ...(maintPerformedBy ? { performed_by: maintPerformedBy } : {}),
    });
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t("instructor.vehicles.maintenanceHistory")}</Text>

      <TouchableOpacity
        style={maintStyles.addButton}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setShowAddForm(!showAddForm);
        }}
        activeOpacity={0.7}
      >
        <Plus size={18} color={colors.primary} strokeWidth={2} />
        <Text style={maintStyles.addButtonText}>{t("instructor.vehicles.addMaintenance")}</Text>
      </TouchableOpacity>

      {showAddForm && (
        <View style={maintStyles.formCard}>
          <Text style={maintStyles.formLabel}>{t("instructor.vehicles.maintenanceType")}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={maintStyles.chipRow}>
            {MAINTENANCE_TYPES.map((type) => (
              <TouchableOpacity
                key={type}
                style={[maintStyles.chip, maintType === type && maintStyles.chipSelected]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setMaintType(type);
                }}
              >
                <Text
                  style={[maintStyles.chipText, maintType === type && maintStyles.chipTextSelected]}
                >
                  {t(`instructor.vehicles.maintenanceTypes.${type}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={maintStyles.formLabel}>{t("instructor.vehicles.maintenanceDate")}</Text>
          <TouchableOpacity
            style={maintStyles.datePickerButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Calendar size={18} color={colors.primary} strokeWidth={2} />
            <Text style={maintStyles.datePickerText}>
              {format(maintDate, "dd.MM.yyyy", { locale: de })}
            </Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={maintDate}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              maximumDate={new Date()}
              locale="de"
              onChange={(_e, date) => {
                setShowDatePicker(Platform.OS === "ios");
                if (date) setMaintDate(date);
              }}
            />
          )}

          <Text style={maintStyles.formLabel}>
            {t("instructor.vehicles.maintenanceDescription")}
          </Text>
          <TextInput
            style={maintStyles.textArea}
            value={maintDescription}
            onChangeText={(text) => setMaintDescription(sanitizeTextInput(text))}
            placeholder={t("instructor.vehicles.maintenanceDescPlaceholder")}
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <Text style={maintStyles.formLabel}>{t("instructor.vehicles.maintenanceCostInput")}</Text>
          <TextInput
            style={maintStyles.textInput}
            value={maintCost}
            onChangeText={setMaintCost}
            onBlur={() => {
              const raw = maintCost.replace(/\./g, "").replace(",", ".");
              const num = parseFloat(raw);
              if (!isNaN(num)) {
                setMaintCost(
                  num.toLocaleString("de-DE", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                );
              }
            }}
            onFocus={() => {
              const raw = maintCost.replace(/\./g, "").replace(",", ".");
              const num = parseFloat(raw);
              if (!isNaN(num)) {
                setMaintCost(num.toString());
              }
            }}
            placeholder="0,00"
            placeholderTextColor={colors.textSecondary}
            keyboardType="decimal-pad"
          />

          <Text style={maintStyles.formLabel}>
            {t("instructor.vehicles.maintenanceMileageInput")}
          </Text>
          <TextInput
            style={maintStyles.textInput}
            value={maintMileage}
            onChangeText={setMaintMileage}
            placeholder="0"
            placeholderTextColor={colors.textSecondary}
            keyboardType="number-pad"
          />

          <Text style={maintStyles.formLabel}>
            {t("instructor.vehicles.maintenancePerformedByInput")}
          </Text>
          <TextInput
            style={maintStyles.textInput}
            value={maintPerformedBy}
            onChangeText={(text) => setMaintPerformedBy(sanitizeTextInput(text))}
            placeholder=""
            placeholderTextColor={colors.textSecondary}
          />

          <Button
            title={t("instructor.vehicles.addMaintenance")}
            onPress={handleAddSubmit}
            loading={addMutation.isPending}
            disabled={!maintType || !maintDescription.trim()}
          />
        </View>
      )}

      {isLoading ? (
        <View style={maintStyles.loadingContainer}>
          <Text style={maintStyles.emptyText}>...</Text>
        </View>
      ) : !logs?.length ? (
        <EmptyState
          icon={<Wrench size={32} color={colors.textSecondary} strokeWidth={1.5} />}
          title={t("instructor.vehicles.noMaintenance")}
          asCard
        />
      ) : (
        logs.map((log: VehicleMaintenanceLog) => {
          const dateStr = format(parseISO(log.date), "dd.MM.yyyy", { locale: de });
          const typeLabel = t(`instructor.vehicles.maintenanceTypes.${log.type}`) || log.type;
          return (
            <View key={log.id} style={maintStyles.card}>
              <View style={maintStyles.headerRow}>
                <View style={maintStyles.typeBadge}>
                  <Text style={maintStyles.typeBadgeText}>{typeLabel}</Text>
                </View>
                <Text style={maintStyles.dateText}>{dateStr}</Text>
              </View>
              <Text style={maintStyles.description}>{log.description}</Text>
              <View style={maintStyles.detailsRow}>
                {log.cost && (
                  <Text style={maintStyles.detailText}>
                    {t("instructor.vehicles.maintenanceCost")}: €
                    {parseFloat(log.cost).toLocaleString("de-DE", { minimumFractionDigits: 2 })}
                  </Text>
                )}
                {log.mileage_at_service && (
                  <Text style={maintStyles.detailText}>
                    {t("instructor.vehicles.maintenanceMileage")}:{" "}
                    {Number(log.mileage_at_service).toLocaleString("de-DE")} km
                  </Text>
                )}
              </View>
              {log.performed_by && (
                <Text style={maintStyles.performedBy}>
                  {t("instructor.vehicles.maintenancePerformedBy")}: {log.performed_by}
                </Text>
              )}
              {log.next_due_date && (
                <Text style={maintStyles.nextDue}>
                  {t("instructor.vehicles.maintenanceNextDue")}:{" "}
                  {format(parseISO(log.next_due_date), "dd.MM.yyyy", { locale: de })}
                </Text>
              )}
            </View>
          );
        })
      )}

      <MaintFeedbackModal />
    </View>
  );
}

/**
 * Issue Reports Section - shows open issues + report button
 */
function IssueReportsSection({ vehicleId }: { vehicleId: string }) {
  const styles = useScreenStyles();
  const issueStyles = useIssueReportsStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showError: showIssueError, FeedbackModalComponent: IssueFeedbackModal } = useFeedback();
  const [showReportForm, setShowReportForm] = useState(false);
  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [description, setDescription] = useState("");

  const { data: issues, isLoading } = useQuery({
    queryKey: ["vehicle-issue-reports", vehicleId],
    queryFn: () => getVehicleIssueReports(vehicleId),
    enabled: !!vehicleId,
  });

  const createMutation = useMutation({
    mutationFn: (data: { category: string; severity: string; description: string }) =>
      createVehicleIssueReport(vehicleId, data),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-issue-reports", vehicleId] });
      setShowReportForm(false);
      setCategory("");
      setSeverity("medium");
      setDescription("");
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = error?.response?.data?.message || error?.message || t("common.error");
      showIssueError({ title: t("common.error"), message });
    },
  });

  const handleSubmit = () => {
    if (!category || !description.trim()) return;
    createMutation.mutate({ category, severity, description: description.trim() });
  };

  const [resolvingIssueId, setResolvingIssueId] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState("");

  const resolveMutation = useMutation({
    mutationFn: ({ issueId, notes }: { issueId: string; notes: string }) =>
      resolveVehicleIssueReport(vehicleId, issueId, { resolution_notes: notes }),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-issue-reports", vehicleId] });
      setResolvingIssueId(null);
      setResolutionNotes("");
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = error?.response?.data?.message || error?.message || t("common.error");
      showIssueError({ title: t("common.error"), message });
    },
  });

  const openIssues = issues?.filter(
    (i: VehicleIssueReport) => i.status === "open" || i.status === "in_progress"
  );

  const CATEGORIES = [
    "mechanical",
    "electrical",
    "body_damage",
    "interior",
    "safety",
    "cleanliness",
    "other",
  ];
  const SEVERITIES = ["low", "medium", "high", "critical"];

  return (
    <View style={styles.section}>
      <View style={issueStyles.headerRow}>
        <Text style={styles.sectionTitle}>{t("instructor.vehicles.issueReports")}</Text>
        {openIssues && openIssues.length > 0 && (
          <View style={issueStyles.countBadge}>
            <Text style={issueStyles.countBadgeText}>{openIssues.length}</Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={issueStyles.reportButton}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setShowReportForm(!showReportForm);
        }}
        activeOpacity={0.7}
      >
        <ShieldAlert size={18} color={colors.error} strokeWidth={2} />
        <Text style={issueStyles.reportButtonText}>{t("instructor.vehicles.reportIssue")}</Text>
      </TouchableOpacity>

      {showReportForm && (
        <View style={issueStyles.formCard}>
          <Text style={issueStyles.formLabel}>{t("instructor.vehicles.issueCategory")}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={issueStyles.chipRow}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[issueStyles.chip, category === cat && issueStyles.chipSelected]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setCategory(cat);
                }}
              >
                <Text
                  style={[issueStyles.chipText, category === cat && issueStyles.chipTextSelected]}
                >
                  {t(`instructor.vehicles.categories.${cat}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={issueStyles.formLabel}>{t("instructor.vehicles.issueSeverity")}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={issueStyles.chipRow}>
            {SEVERITIES.map((sev) => (
              <TouchableOpacity
                key={sev}
                style={[issueStyles.chip, severity === sev && issueStyles.chipSelected]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSeverity(sev);
                }}
              >
                <Text
                  style={[issueStyles.chipText, severity === sev && issueStyles.chipTextSelected]}
                >
                  {t(`instructor.vehicles.severities.${sev}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={issueStyles.formLabel}>{t("instructor.vehicles.issueDescription")}</Text>
          <TextInput
            style={issueStyles.textArea}
            value={description}
            onChangeText={(text) => setDescription(sanitizeTextInput(text))}
            placeholder={t("instructor.vehicles.issueDescription")}
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          <Button
            title={t("instructor.vehicles.reportIssue")}
            onPress={handleSubmit}
            loading={createMutation.isPending}
            disabled={!category || !description.trim()}
            color="danger"
          />
        </View>
      )}

      {isLoading ? (
        <View style={issueStyles.loadingContainer}>
          <Text style={issueStyles.emptyText}>...</Text>
        </View>
      ) : !openIssues?.length ? (
        <EmptyState
          icon={<CheckCircle size={32} color={colors.success} strokeWidth={1.5} />}
          title={t("instructor.vehicles.noIssues")}
          asCard
        />
      ) : (
        openIssues.map((issue: VehicleIssueReport) => {
          const dateStr = format(parseISO(issue.created_at), "dd.MM.yyyy", { locale: de });
          const categoryLabel =
            t(`instructor.vehicles.categories.${issue.category}`) || issue.category;
          const severityLabel =
            t(`instructor.vehicles.severities.${issue.severity}`) || issue.severity;
          const statusLabel = t(`instructor.vehicles.statuses.${issue.status}`) || issue.status;
          const isResolving = resolvingIssueId === issue.id;

          return (
            <View key={issue.id} style={issueStyles.issueCard}>
              <View style={issueStyles.issueHeader}>
                <View style={issueStyles.categoryBadge}>
                  <Text style={issueStyles.categoryText}>{categoryLabel}</Text>
                </View>
                <Text style={issueStyles.statusText}>{statusLabel}</Text>
              </View>
              <Text style={issueStyles.issueDescription}>{issue.description}</Text>
              <View style={issueStyles.issueFooter}>
                <Text style={issueStyles.severityText}>{severityLabel}</Text>
                <Text style={issueStyles.dateText}>{dateStr}</Text>
              </View>

              {/* Resolve button */}
              {!isResolving && (
                <TouchableOpacity
                  style={issueStyles.resolveButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setResolvingIssueId(issue.id);
                    setResolutionNotes("");
                  }}
                  activeOpacity={0.7}
                >
                  <CheckCircle size={16} color={colors.success} strokeWidth={2} />
                  <Text style={issueStyles.resolveButtonText}>
                    {t("instructor.vehicles.resolveIssue")}
                  </Text>
                </TouchableOpacity>
              )}

              {/* Resolve form */}
              {isResolving && (
                <View style={issueStyles.resolveForm}>
                  <Text style={issueStyles.resolveFormLabel}>
                    {t("instructor.vehicles.resolveIssueNotes")}
                  </Text>
                  <TextInput
                    style={issueStyles.resolveTextArea}
                    value={resolutionNotes}
                    onChangeText={(text) => setResolutionNotes(sanitizeTextInput(text))}
                    placeholder={t("instructor.vehicles.resolveIssueNotesPlaceholder")}
                    placeholderTextColor={colors.textSecondary}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                  <View style={issueStyles.resolveActions}>
                    <TouchableOpacity
                      style={issueStyles.resolveCancelButton}
                      onPress={() => {
                        setResolvingIssueId(null);
                        setResolutionNotes("");
                      }}
                    >
                      <Text style={issueStyles.resolveCancelText}>{t("common.cancel")}</Text>
                    </TouchableOpacity>
                    <Button
                      title={t("instructor.vehicles.resolveIssue")}
                      onPress={() =>
                        resolveMutation.mutate({ issueId: issue.id, notes: resolutionNotes.trim() })
                      }
                      loading={resolveMutation.isPending}
                      disabled={!resolutionNotes.trim()}
                      style={issueStyles.resolveSubmitButton}
                    />
                  </View>
                </View>
              )}
            </View>
          );
        })
      )}

      <IssueFeedbackModal />
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing[4],
  },

  // Header Section
  headerSection: {
    backgroundColor: colors.card,
    marginBottom: spacing[4],
  },
  imageContainer: {
    height: 200,
    backgroundColor: colors.surface,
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
    backgroundColor: colors.surface,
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

const useBlockedDatesStyles = createThemedStyles((colors) => ({
  loadingContainer: {
    padding: spacing[4],
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.error + "15",
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.error + "30",
  },
  addButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.error,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
    marginTop: spacing[3],
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  datePickerText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "500",
  },
  textArea: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.text,
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[2],
    borderWidth: 1,
    borderColor: colors.error + "30",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[2],
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[1],
  },
  dateText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  reasonText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginLeft: spacing[2] + 16,
  },
  unblockButton: {
    padding: spacing[2],
    borderRadius: borderRadius.md,
    backgroundColor: colors.error + "15",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 40,
    minHeight: 40,
  },
}));

const useMaintenanceStyles = createThemedStyles((colors) => ({
  loadingContainer: {
    padding: spacing[4],
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.primary + "15",
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.primary + "30",
  },
  addButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.primary,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
    marginTop: spacing[3],
  },
  chipRow: {
    flexDirection: "row",
    marginBottom: spacing[1],
  },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    marginRight: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 36,
    justifyContent: "center",
  },
  chipSelected: {
    backgroundColor: colors.primary + "20",
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  datePickerText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "500",
  },
  textArea: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.text,
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
  },
  textInput: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[2],
  },
  typeBadge: {
    backgroundColor: colors.primary + "20",
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary,
  },
  dateText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  description: {
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing[2],
  },
  detailsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[3],
    marginBottom: spacing[1],
  },
  detailText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  performedBy: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing[1],
  },
  nextDue: {
    fontSize: 13,
    color: colors.warning,
    marginTop: spacing[1],
    fontWeight: "500",
  },
}));

const useIssueReportsStyles = createThemedStyles((colors) => ({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  countBadge: {
    backgroundColor: colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing[1],
  },
  countBadgeText: {
    color: common.white,
    fontSize: 12,
    fontWeight: "700",
  },
  reportButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.error + "15",
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.error + "30",
  },
  reportButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.error,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
    marginTop: spacing[3],
  },
  chipRow: {
    flexDirection: "row",
    marginBottom: spacing[1],
  },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    marginRight: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 36,
    justifyContent: "center",
  },
  chipSelected: {
    backgroundColor: colors.primary + "20",
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  textArea: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.text,
    minHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
  },
  loadingContainer: {
    padding: spacing[4],
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  issueCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
  },
  issueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[2],
  },
  categoryBadge: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.warning,
  },
  issueDescription: {
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing[2],
  },
  issueFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  severityText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  dateText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  resolveButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginTop: spacing[2],
    paddingTop: spacing[2],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  resolveButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.success,
  },
  resolveForm: {
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  resolveFormLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
  },
  resolveTextArea: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.text,
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
  },
  resolveActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: spacing[3],
  },
  resolveCancelButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  resolveCancelText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  resolveSubmitButton: {
    flex: 0,
    minWidth: 120,
  },
}));
