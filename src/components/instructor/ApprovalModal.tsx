/**
 * ApprovalModal Component
 * Modal for instructors to approve/reject booking requests
 * Allows modifications: vehicle, lesson type, time adjustments, notes
 */

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import {
  X,
  Calendar,
  Clock,
  Car,
  MapPin,
  FileText,
  CheckCircle,
  XCircle,
  ChevronDown,
  AlertTriangle,
  Timer,
  Info,
  type LucideIcon,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, type ThemeColors } from "@/styles";
import { useTranslation } from "@/i18n";
import { Avatar, Badge } from "@/components/ui";
import {
  getLessonTypeLabel,
  LESSON_TYPE_OPTIONS,
  REJECTION_REASON_OPTIONS,
  getRejectionReasonLabel,
  type LessonType,
  type RejectionReasonEnum,
} from "@/types/booking";
import type {
  InstructorBookingRequest,
  ApproveBookingRequestInput,
  RejectBookingRequestInput,
} from "@/types/booking";

// ============================================================================
// Types
// ============================================================================

/** Vehicle data for selection in approval form */
export interface Vehicle {
  id: string;
  name: string;
  license_plate?: string;
  brand?: string;
  model?: string;
  transmission?: string;
}

/** Props for the ApprovalModal component */
export interface ApprovalModalProps {
  /** Whether the modal is visible */
  visible: boolean;
  /** The booking request to display/approve/reject */
  request: InstructorBookingRequest | null;
  /** Available vehicles for assignment */
  vehicles?: Vehicle[];
  /** Loading state for approve/reject actions */
  isLoading?: boolean;
  /** Callback when modal is closed */
  onClose: () => void;
  /** Callback when request is approved */
  onApprove: (data: ApproveBookingRequestInput) => void;
  /** Callback when request is rejected */
  onReject: (data: RejectBookingRequestInput) => void;
}

/** Modal display mode */
type ModalMode = "review" | "approve" | "reject";

/** Status configuration for visual display */
interface StatusConfig {
  icon: LucideIcon;
  iconColor: string;
  titleColor: string;
  messageColor: string;
  bgColor: string;
  title: string;
  message: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get status configuration for visual display based on request status
 */
function getStatusConfig(
  status: InstructorBookingRequest["status"],
  colors: ThemeColors,
  t: ReturnType<typeof useTranslation>["t"]
): StatusConfig | null {
  switch (status) {
    case "APPROVED":
      return {
        icon: CheckCircle,
        iconColor: "#FFFFFF",
        titleColor: "#FFFFFF",
        messageColor: "rgba(255, 255, 255, 0.9)",
        bgColor: "#22C55E",
        title: t("instructor.requests.statusMessages.approvedTitle"),
        message: t("instructor.requests.statusMessages.approvedMessage"),
      };
    case "REJECTED":
      return {
        icon: XCircle,
        iconColor: "#FFFFFF",
        titleColor: "#FFFFFF",
        messageColor: "rgba(255, 255, 255, 0.9)",
        bgColor: "#EF4444",
        title: t("instructor.requests.statusMessages.rejectedTitle"),
        message: t("instructor.requests.statusMessages.rejectedMessage"),
      };
    case "EXPIRED":
      return {
        icon: Timer,
        iconColor: "#FFFFFF",
        titleColor: "#FFFFFF",
        messageColor: "rgba(255, 255, 255, 0.9)",
        bgColor: "#F59E0B",
        title: t("instructor.requests.statusMessages.expiredTitle"),
        message: t("instructor.requests.statusMessages.expiredMessage"),
      };
    case "CANCELLED":
      return {
        icon: AlertTriangle,
        iconColor: colors.textSecondary,
        titleColor: colors.text,
        messageColor: colors.textSecondary,
        bgColor: colors.surface,
        title: t("instructor.requests.statusMessages.cancelledTitle"),
        message: t("instructor.requests.statusMessages.cancelledMessage"),
      };
    default:
      return null;
  }
}

/**
 * Format vehicle details string for display
 */
function formatVehicleDetails(vehicle: Vehicle): string {
  const details = [
    vehicle.brand && vehicle.model ? `${vehicle.brand} ${vehicle.model}` : null,
    vehicle.transmission,
    vehicle.license_plate,
  ].filter(Boolean);
  return details.join(" - ");
}

/** Minimum character length for custom rejection reason */
const MIN_CUSTOM_REASON_LENGTH = 10;

// ============================================================================
// Component
// ============================================================================

export function ApprovalModal({
  visible,
  request,
  vehicles = [],
  isLoading = false,
  onClose,
  onApprove,
  onReject,
}: ApprovalModalProps) {
  const styles = useModalStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Form state
  const [mode, setMode] = useState<ModalMode>("review");
  const [selectedVehicle, setSelectedVehicle] = useState<string | undefined>();
  const [selectedLessonType, setSelectedLessonType] = useState<LessonType | undefined>();
  const [pickupLocation, setPickupLocation] = useState("");
  const [instructorNotes, setInstructorNotes] = useState("");
  const [selectedRejectReason, setSelectedRejectReason] = useState<
    RejectionReasonEnum | undefined
  >();
  const [customRejectReason, setCustomRejectReason] = useState("");

  // Picker visibility state
  const [showVehiclePicker, setShowVehiclePicker] = useState(false);
  const [showLessonTypePicker, setShowLessonTypePicker] = useState(false);
  const [showRejectReasonPicker, setShowRejectReasonPicker] = useState(false);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (visible && request) {
      setMode("review");
      setSelectedVehicle(undefined);
      setSelectedLessonType(request.lesson_type);
      setPickupLocation(request.pickup_location || "");
      setInstructorNotes("");
      setSelectedRejectReason(undefined);
      setCustomRejectReason("");
      setShowRejectReasonPicker(false);
    }
  }, [visible, request]);

  // Memoized computed values
  const formattedDates = useMemo(() => {
    if (!request) return null;
    const startDate = parseISO(request.requested_start);
    const endDate = parseISO(request.requested_end);
    return {
      date: format(startDate, "EEEE, dd. MMMM yyyy", { locale: de }),
      time: `${format(startDate, "HH:mm")} - ${format(endDate, "HH:mm")} Uhr`,
    };
  }, [request]);

  const studentName = useMemo(() => {
    if (!request) return "";
    return `${request.student.first_name} ${request.student.last_name}`;
  }, [request]);

  const statusConfig = useMemo(() => {
    if (!request) return null;
    return getStatusConfig(request.status, colors, t);
  }, [request, colors, t]);

  const selectedVehicleData = useMemo(() => {
    return vehicles.find((v) => v.id === selectedVehicle);
  }, [vehicles, selectedVehicle]);

  const selectedRejectOption = useMemo(() => {
    return REJECTION_REASON_OPTIONS.find((opt) => opt.value === selectedRejectReason);
  }, [selectedRejectReason]);

  const requiresCustomReason = selectedRejectOption?.requiresCustomReason ?? false;

  // Validation states
  const canApprove = vehicles.length === 0 || !!selectedVehicle;
  const canReject =
    !!selectedRejectReason &&
    (!requiresCustomReason || customRejectReason.trim().length >= MIN_CUSTOM_REASON_LENGTH);

  // Check request status
  const isPending = request?.status === "PENDING";
  const isRejected = request?.status === "REJECTED";

  // Memoized callbacks
  const handleApprove = useCallback(() => {
    if (!request) return;
    // Require vehicle selection if vehicles are available
    if (vehicles.length > 0 && !selectedVehicle) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onApprove({
      vehicle_id: selectedVehicle,
      approved_lesson_type:
        selectedLessonType !== request.lesson_type ? selectedLessonType : undefined,
      pickup_location:
        pickupLocation.trim() !== request.pickup_location ? pickupLocation.trim() : undefined,
      instructor_notes: instructorNotes.trim() || undefined,
    });
  }, [
    request,
    vehicles.length,
    selectedVehicle,
    selectedLessonType,
    pickupLocation,
    instructorNotes,
    onApprove,
  ]);

  const handleReject = useCallback(() => {
    if (!selectedRejectReason) return;
    if (requiresCustomReason && customRejectReason.trim().length < MIN_CUSTOM_REASON_LENGTH) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    onReject({
      rejection_reason_enum: selectedRejectReason,
      rejection_reason: requiresCustomReason ? customRejectReason.trim() : undefined,
    });
  }, [selectedRejectReason, requiresCustomReason, customRejectReason, onReject]);

  const handleModeChange = useCallback((newMode: ModalMode) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMode(newMode);
  }, []);

  const handleVehicleSelect = useCallback((vehicleId: string) => {
    setSelectedVehicle(vehicleId);
    setShowVehiclePicker(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const handleLessonTypeSelect = useCallback((lessonType: LessonType) => {
    setSelectedLessonType(lessonType);
    setShowLessonTypePicker(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const handleRejectReasonSelect = useCallback((reason: RejectionReasonEnum) => {
    setSelectedRejectReason(reason);
    setShowRejectReasonPicker(false);
    // Clear custom reason if switching away from OTHER
    if (reason !== "OTHER") {
      setCustomRejectReason("");
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const toggleVehiclePicker = useCallback(() => {
    setShowVehiclePicker((prev) => !prev);
  }, []);

  const toggleLessonTypePicker = useCallback(() => {
    setShowLessonTypePicker((prev) => !prev);
  }, []);

  const toggleRejectReasonPicker = useCallback(() => {
    setShowRejectReasonPicker((prev) => !prev);
  }, []);

  // Early return if no request
  if (!request || !formattedDates) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>
            {mode === "review"
              ? t("instructor.requests.bookingRequests")
              : mode === "approve"
                ? t("instructor.requests.approve")
                : t("instructor.requests.reject")}
          </Text>
          <Pressable style={styles.closeButton} onPress={onClose}>
            <X size={24} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Status Banner for non-pending requests */}
          {statusConfig && (
            <View style={[styles.statusBanner, { backgroundColor: statusConfig.bgColor }]}>
              <statusConfig.icon size={32} color={statusConfig.iconColor} />
              <View style={styles.statusBannerContent}>
                <Text style={[styles.statusBannerTitle, { color: statusConfig.titleColor }]}>
                  {statusConfig.title}
                </Text>
                <Text style={[styles.statusBannerMessage, { color: statusConfig.messageColor }]}>
                  {statusConfig.message}
                </Text>
              </View>
            </View>
          )}

          {/* Student Info Card */}
          <View style={styles.card}>
            <View style={styles.studentRow}>
              <Avatar source={request.student.image?.url} name={studentName} size="lg" />
              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{studentName}</Text>
                {request.class && <Text style={styles.className}>Klasse {request.class.name}</Text>}
                <Text style={styles.studentEmail}>{request.student.email}</Text>
              </View>
            </View>
          </View>

          {/* Lesson Details Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Fahrstundendetails</Text>

            <View style={styles.detailRow}>
              <Badge
                label={getLessonTypeLabel(selectedLessonType || request.lesson_type)}
                variant="primary"
              />
            </View>

            <View style={styles.detailRow}>
              <Calendar size={18} color={colors.textSecondary} />
              <Text style={styles.detailText}>{formattedDates.date}</Text>
            </View>

            <View style={styles.detailRow}>
              <Clock size={18} color={colors.textSecondary} />
              <Text style={styles.detailText}>{formattedDates.time}</Text>
            </View>

            {request.pickup_location && (
              <View style={styles.detailRow}>
                <MapPin size={18} color={colors.textSecondary} />
                <Text style={styles.detailText}>{request.pickup_location}</Text>
              </View>
            )}

            {request.price !== null && request.price !== undefined && (
              <View style={[styles.priceRow, { borderTopColor: colors.borderLight }]}>
                <Text style={styles.priceLabel}>Preis</Text>
                <Text style={styles.priceValue}>{Number(request.price).toFixed(2)} €</Text>
              </View>
            )}
          </View>

          {/* Student Notes (if any) */}
          {request.notes && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Schüler-Notizen</Text>
              <Text style={styles.notesText}>{request.notes}</Text>
            </View>
          )}

          {/* Rejection reason display for rejected requests */}
          {isRejected && request.rejection_reason && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t("instructor.requests.rejectReason")}</Text>
              <View
                style={[
                  styles.rejectionReasonBox,
                  { backgroundColor: colors.errorLight || colors.error + "10" },
                ]}
              >
                <Info size={18} color={colors.error} />
                <Text style={[styles.rejectionReasonText, { color: colors.text }]}>
                  {request.rejection_reason}
                </Text>
              </View>
            </View>
          )}

          {/* Approval Mode: Vehicle & Lesson Type Selection */}
          {isPending && mode === "approve" && (
            <>
              {/* Vehicle Selection - Required */}
              {vehicles.length > 0 && (
                <View style={styles.card}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.cardTitle}>{t("instructor.requests.assignVehicle")}</Text>
                    <Text style={styles.requiredBadge}>{t("common.required")}</Text>
                  </View>
                  <Pressable
                    style={[styles.pickerButton, !selectedVehicle && styles.pickerButtonError]}
                    onPress={toggleVehiclePicker}
                  >
                    <Car size={18} color={selectedVehicle ? colors.textSecondary : colors.error} />
                    <Text
                      style={[styles.pickerText, !selectedVehicle && styles.pickerPlaceholderError]}
                    >
                      {selectedVehicleData
                        ? `${selectedVehicleData.name}${selectedVehicleData.license_plate ? ` (${selectedVehicleData.license_plate})` : ""}`
                        : t("instructor.requests.selectVehicle")}
                    </Text>
                    <ChevronDown
                      size={18}
                      color={selectedVehicle ? colors.textSecondary : colors.error}
                    />
                  </Pressable>
                  {!selectedVehicle && (
                    <Text style={styles.vehicleRequiredText}>
                      {t("instructor.requests.vehicleRequired")}
                    </Text>
                  )}

                  {showVehiclePicker && (
                    <View style={styles.pickerOptions}>
                      {vehicles.map((vehicle) => {
                        const vehicleDetails = formatVehicleDetails(vehicle);
                        const isSelected = selectedVehicle === vehicle.id;

                        return (
                          <Pressable
                            key={vehicle.id}
                            style={[styles.pickerOption, isSelected && styles.pickerOptionSelected]}
                            onPress={() => handleVehicleSelect(vehicle.id)}
                          >
                            <View style={styles.vehicleOptionContent}>
                              <Text
                                style={[
                                  styles.pickerOptionText,
                                  isSelected && styles.pickerOptionTextSelected,
                                ]}
                              >
                                {vehicle.name}
                              </Text>
                              {vehicleDetails && (
                                <Text style={styles.vehicleOptionDetails}>{vehicleDetails}</Text>
                              )}
                            </View>
                            {isSelected && <CheckCircle size={18} color={colors.primary} />}
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}

              {/* Lesson Type Change */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{t("instructor.requests.changeLessonType")}</Text>
                <Pressable style={styles.pickerButton} onPress={toggleLessonTypePicker}>
                  <FileText size={18} color={colors.textSecondary} />
                  <Text style={styles.pickerText}>
                    {getLessonTypeLabel(selectedLessonType || request.lesson_type)}
                  </Text>
                  <ChevronDown size={18} color={colors.textSecondary} />
                </Pressable>

                {showLessonTypePicker && (
                  <View style={styles.pickerOptions}>
                    {LESSON_TYPE_OPTIONS.map((option) => {
                      const isSelected = selectedLessonType === option.type;
                      return (
                        <Pressable
                          key={option.type}
                          style={[styles.pickerOption, isSelected && styles.pickerOptionSelected]}
                          onPress={() => handleLessonTypeSelect(option.type)}
                        >
                          <View>
                            <Text
                              style={[
                                styles.pickerOptionText,
                                isSelected && styles.pickerOptionTextSelected,
                              ]}
                            >
                              {option.label}
                            </Text>
                            <Text style={styles.pickerOptionDesc}>{option.description}</Text>
                          </View>
                          {isSelected && <CheckCircle size={18} color={colors.primary} />}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Pickup Location Change */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  {t("instructor.requests.changePickupLocation")}
                </Text>
                <View style={styles.locationInputWrapper}>
                  <MapPin size={18} color={colors.textSecondary} />
                  <TextInput
                    style={styles.locationInput}
                    placeholder={t("instructor.requests.pickupLocationPlaceholder")}
                    placeholderTextColor={colors.textSecondary}
                    value={pickupLocation}
                    onChangeText={setPickupLocation}
                    autoCapitalize="sentences"
                  />
                </View>
                {pickupLocation !== request.pickup_location && pickupLocation.trim() && (
                  <Text style={styles.locationChangedNote}>
                    {t("instructor.requests.locationChanged")}
                  </Text>
                )}
              </View>

              {/* Instructor Notes */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{t("instructor.requests.instructorNotes")}</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder={t("instructor.requests.instructorNotesPlaceholder")}
                  placeholderTextColor={colors.textSecondary}
                  multiline
                  numberOfLines={3}
                  value={instructorNotes}
                  onChangeText={setInstructorNotes}
                />
              </View>
            </>
          )}

          {/* Reject Mode: Reason Selection */}
          {isPending && mode === "reject" && (
            <>
              {/* Rejection Reason Picker */}
              <View style={styles.card}>
                <View style={styles.cardTitleRow}>
                  <Text style={styles.cardTitle}>{t("instructor.requests.rejectReason")}</Text>
                  <Text style={styles.requiredBadge}>{t("common.required")}</Text>
                </View>
                <Pressable
                  style={[styles.pickerButton, !selectedRejectReason && styles.pickerButtonError]}
                  onPress={toggleRejectReasonPicker}
                >
                  <XCircle
                    size={18}
                    color={selectedRejectReason ? colors.textSecondary : colors.error}
                  />
                  <Text
                    style={[
                      styles.pickerText,
                      !selectedRejectReason && styles.pickerPlaceholderError,
                    ]}
                  >
                    {selectedRejectReason
                      ? getRejectionReasonLabel(selectedRejectReason)
                      : t("instructor.requests.selectRejectReason")}
                  </Text>
                  <ChevronDown
                    size={18}
                    color={selectedRejectReason ? colors.textSecondary : colors.error}
                  />
                </Pressable>

                {showRejectReasonPicker && (
                  <View style={styles.pickerOptions}>
                    {REJECTION_REASON_OPTIONS.map((option) => {
                      const isSelected = selectedRejectReason === option.value;
                      return (
                        <Pressable
                          key={option.value}
                          style={[styles.pickerOption, isSelected && styles.pickerOptionSelected]}
                          onPress={() => handleRejectReasonSelect(option.value)}
                        >
                          <Text
                            style={[
                              styles.pickerOptionText,
                              isSelected && styles.pickerOptionTextSelected,
                            ]}
                          >
                            {option.label}
                          </Text>
                          {isSelected && <CheckCircle size={18} color={colors.primary} />}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Custom Reason Input (only for OTHER) */}
              {requiresCustomReason && (
                <View style={styles.card}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.cardTitle}>
                      {t("instructor.requests.customRejectReason")}
                    </Text>
                    <Text style={styles.requiredBadge}>{t("common.required")}</Text>
                  </View>
                  <TextInput
                    style={[
                      styles.textInput,
                      customRejectReason.trim().length > 0 &&
                        customRejectReason.trim().length < MIN_CUSTOM_REASON_LENGTH &&
                        styles.textInputError,
                    ]}
                    placeholder={t("instructor.requests.customRejectReasonPlaceholder")}
                    placeholderTextColor={colors.textSecondary}
                    multiline
                    numberOfLines={4}
                    value={customRejectReason}
                    onChangeText={setCustomRejectReason}
                  />
                  {customRejectReason.trim().length > 0 &&
                    customRejectReason.trim().length < MIN_CUSTOM_REASON_LENGTH && (
                      <Text style={styles.customReasonHint}>
                        {t("instructor.requests.customReasonMinLength", {
                          min: MIN_CUSTOM_REASON_LENGTH,
                        })}
                      </Text>
                    )}
                </View>
              )}
            </>
          )}
        </ScrollView>

        {/* Footer Actions */}
        <View style={styles.footer}>
          {/* Non-pending: Just show close button */}
          {!isPending && (
            <Pressable style={[styles.footerButton, styles.closeFullButton]} onPress={onClose}>
              <Text style={[styles.footerButtonText, { color: "#FFFFFF" }]}>
                {t("common.close")}
              </Text>
            </Pressable>
          )}

          {/* Pending: Review mode - show approve/reject buttons */}
          {isPending && mode === "review" && (
            <>
              <Pressable
                style={[styles.footerButton, styles.rejectFooterButton]}
                onPress={() => handleModeChange("reject")}
              >
                <XCircle size={20} color={colors.error} />
                <Text style={[styles.footerButtonText, { color: colors.error }]}>
                  {t("instructor.requests.reject")}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.footerButton, styles.approveFooterButton]}
                onPress={() => handleModeChange("approve")}
              >
                <CheckCircle size={20} color="#FFFFFF" />
                <Text style={[styles.footerButtonText, { color: "#FFFFFF" }]}>
                  {t("instructor.requests.approve")}
                </Text>
              </Pressable>
            </>
          )}

          {/* Pending: Approve mode */}
          {isPending && mode === "approve" && (
            <>
              <Pressable
                style={[styles.footerButton, styles.cancelFooterButton]}
                onPress={() => handleModeChange("review")}
              >
                <Text style={[styles.footerButtonText, { color: colors.textSecondary }]}>
                  {t("common.back")}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.footerButton,
                  styles.approveFooterButton,
                  !canApprove && styles.disabledButton,
                ]}
                onPress={handleApprove}
                disabled={isLoading || !canApprove}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <CheckCircle size={20} color="#FFFFFF" />
                    <Text style={[styles.footerButtonText, { color: "#FFFFFF" }]}>
                      {t("common.confirm")}
                    </Text>
                  </>
                )}
              </Pressable>
            </>
          )}

          {/* Pending: Reject mode */}
          {isPending && mode === "reject" && (
            <>
              <Pressable
                style={[styles.footerButton, styles.cancelFooterButton]}
                onPress={() => handleModeChange("review")}
              >
                <Text style={[styles.footerButtonText, { color: colors.textSecondary }]}>
                  {t("common.back")}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.footerButton,
                  styles.rejectConfirmButton,
                  !canReject && styles.disabledButton,
                ]}
                onPress={handleReject}
                disabled={!canReject || isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <XCircle size={20} color="#FFFFFF" />
                    <Text style={[styles.footerButtonText, { color: "#FFFFFF" }]}>
                      {t("instructor.requests.reject")}
                    </Text>
                  </>
                )}
              </Pressable>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useModalStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 24,
  },
  statusBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  statusBannerContent: {
    flex: 1,
  },
  statusBannerTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  statusBannerMessage: {
    fontSize: 14,
    lineHeight: 20,
  },
  rejectionReasonBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 12,
    borderRadius: 12,
  },
  rejectionReasonText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 12,
  },
  cardTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  requiredBadge: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.error,
    backgroundColor: colors.error + "15",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    overflow: "hidden",
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  studentInfo: {
    marginLeft: 16,
    flex: 1,
  },
  studentName: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  className: {
    fontSize: 14,
    color: colors.primary,
    marginTop: 2,
  },
  studentEmail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  detailText: {
    fontSize: 15,
    color: colors.text,
    flex: 1,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    marginTop: 4,
  },
  priceLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  priceValue: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
  },
  notesText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  pickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerText: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  pickerPlaceholder: {
    color: colors.textSecondary,
  },
  pickerButtonError: {
    borderColor: colors.error,
    borderWidth: 1.5,
  },
  pickerPlaceholderError: {
    color: colors.error,
  },
  vehicleRequiredText: {
    fontSize: 12,
    color: colors.error,
    marginTop: 8,
    fontWeight: "500",
  },
  pickerOptions: {
    marginTop: 8,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  pickerOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerOptionSelected: {
    backgroundColor: colors.primaryLight + "20",
  },
  pickerOptionText: {
    fontSize: 15,
    color: colors.text,
  },
  pickerOptionTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  pickerOptionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleOptionContent: {
    flex: 1,
  },
  vehicleOptionDetails: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  textInput: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    minHeight: 100,
    textAlignVertical: "top",
  },
  textInputError: {
    borderColor: colors.error,
    borderWidth: 1.5,
  },
  customReasonHint: {
    fontSize: 12,
    color: colors.error,
    marginTop: 8,
    fontWeight: "500",
  },
  locationInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  locationChangedNote: {
    fontSize: 12,
    color: colors.success,
    marginTop: 8,
    fontWeight: "500",
  },
  footer: {
    flexDirection: "row",
    gap: 12,
    padding: 16,
    paddingBottom: 34,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  footerButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 999,
  },
  rejectFooterButton: {
    backgroundColor: colors.errorLight + "20",
    borderWidth: 1,
    borderColor: colors.error,
  },
  approveFooterButton: {
    backgroundColor: colors.primary,
  },
  cancelFooterButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rejectConfirmButton: {
    backgroundColor: colors.error,
  },
  closeFullButton: {
    backgroundColor: colors.primary,
  },
  disabledButton: {
    opacity: 0.5,
  },
  footerButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
}));

export default ApprovalModal;
