/**
 * Instructor Attendance Management Screen
 * Manage theory lesson attendance: student list, status changes, signing, QR display
 * Accessed via push notification deep link or from lesson detail
 */

import {
  View,
  Text,
  FlatList,
  Pressable,
  ActivityIndicator,
  LayoutAnimation,
  UIManager,
  Platform,
} from "react-native";
import { useState, useCallback, useMemo } from "react";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Users,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Pen,
  QrCode,
  UserCheck,
} from "lucide-react-native";
import QRCode from "react-native-qrcode-svg";

import { useTranslation } from "@/i18n";
import { BlurredHeaderScreen, BottomSheet, SignatureCapture } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { useInstructorAttendance } from "@/hooks/useInstructorAttendance";
import { useQrAttendanceToken } from "@/hooks/useQrAttendanceToken";
import { getErrorMessage } from "@/api/client";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import type { AttendanceRecord, AttendanceStatus } from "@/api/attendance.api";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const STATUS_CONFIG: Record<
  AttendanceStatus,
  { color: string; bgColor: string; icon: typeof CheckCircle; label: string }
> = {
  PRESENT: { color: "#2ECC71", bgColor: "#2ECC7120", icon: CheckCircle, label: "Anwesend" },
  ABSENT: { color: "#E74C3C", bgColor: "#E74C3C20", icon: XCircle, label: "Abwesend" },
  EXCUSED: { color: "#FF9500", bgColor: "#FF950020", icon: AlertTriangle, label: "Entschuldigt" },
  PENDING: { color: "#3498DB", bgColor: "#3498DB20", icon: Clock, label: "Ausstehend" },
};

export default function AttendanceScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const { t } = useTranslation();
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();

  // Feedback and confirmation hooks
  const { showError, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // State
  const [selectedAttendance, setSelectedAttendance] = useState<AttendanceRecord | null>(null);
  const [showStatusSheet, setShowStatusSheet] = useState(false);
  const [showSignature, setShowSignature] = useState(false);
  const [showBulkSignature, setShowBulkSignature] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [signingAttendanceId, setSigningAttendanceId] = useState<string | null>(null);
  const [updatingToStatus, setUpdatingToStatus] = useState<AttendanceStatus | null>(null);

  // Hooks
  const {
    attendances,
    isLoading,
    isFetching,
    refetch,
    summary,
    updateStatus,
    isUpdatingStatus,
    sign,
    isSigning,
    bulkUpdate,
    isBulkUpdating,
    bulkSign,
    isBulkSigning,
  } = useInstructorAttendance(lessonId ?? "");

  const {
    qrData,
    secondsUntilRefresh,
    isLoading: isQrLoading,
    error: qrError,
  } = useQrAttendanceToken(lessonId ?? "", showQrModal);

  // Handlers
  const handleStudentPress = useCallback((attendance: AttendanceRecord) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedAttendance(attendance);
    setShowStatusSheet(true);
  }, []);

  const handleStatusChange = useCallback(
    async (status: AttendanceStatus) => {
      if (!selectedAttendance) return;
      setUpdatingToStatus(status);
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        await updateStatus(selectedAttendance.id, status);
        setShowStatusSheet(false);
        setSelectedAttendance(null);
      } catch (error) {
        showError({ title: t("common.error"), message: getErrorMessage(error) });
      } finally {
        setUpdatingToStatus(null);
      }
    },
    [selectedAttendance, updateStatus, t, showError]
  );

  const handleSignPress = useCallback((attendance: AttendanceRecord) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSigningAttendanceId(attendance.id);
    setShowSignature(true);
    setShowStatusSheet(false);
  }, []);

  const handleSignConfirm = useCallback(
    async (signatureBase64: string) => {
      if (!signingAttendanceId) return;
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        await sign(signingAttendanceId, signatureBase64);
        setShowSignature(false);
        setSigningAttendanceId(null);
      } catch (error) {
        showError({ title: t("common.error"), message: getErrorMessage(error) });
      }
    },
    [signingAttendanceId, sign, t, showError]
  );

  const handleBulkPresent = useCallback(async () => {
    const pendingAttendances = attendances.filter((a) => a.status === "PENDING");
    if (pendingAttendances.length === 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const confirmed = await confirm({
      type: "info",
      title: t("instructor.attendance.confirmBulkPresent"),
      message: t("instructor.attendance.confirmBulkPresentMessage", {
        count: pendingAttendances.length,
      }),
      confirmText: t("common.confirm"),
      cancelText: t("common.cancel"),
    });

    if (confirmed) {
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        await bulkUpdate(
          pendingAttendances.map((a) => ({ attendanceId: a.id, status: "PRESENT" as const }))
        );
      } catch (error) {
        showError({ title: t("common.error"), message: getErrorMessage(error) });
      }
    }
  }, [attendances, bulkUpdate, t, confirm, showError]);

  const handleBulkSign = useCallback(() => {
    const unsignedPresent = attendances.filter((a) => a.status === "PRESENT" && !a.signature_id);
    if (unsignedPresent.length === 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowBulkSignature(true);
  }, [attendances]);

  const handleBulkSignConfirm = useCallback(
    async (signatureBase64: string) => {
      const unsignedPresent = attendances.filter((a) => a.status === "PRESENT" && !a.signature_id);
      const studentIds = unsignedPresent.map((a) => a.student_id);
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        await bulkSign(studentIds, signatureBase64);
        setShowBulkSignature(false);
      } catch (error) {
        showError({ title: t("common.error"), message: getErrorMessage(error) });
      }
    },
    [attendances, bulkSign, t, showError]
  );

  const handleOpenQr = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowQrModal(true);
  }, []);

  // Computed values
  const unsignedPresentCount = useMemo(
    () => attendances.filter((a) => a.status === "PRESENT" && !a.signature_id).length,
    [attendances]
  );

  const pendingCount = useMemo(
    () => attendances.filter((a) => a.status === "PENDING").length,
    [attendances]
  );

  // Render attendance row
  const renderAttendanceItem = useCallback(
    ({ item }: { item: AttendanceRecord }) => {
      const config = STATUS_CONFIG[item.status];
      const StatusIcon = config.icon;
      const isSigned = !!item.signature_id;
      const studentName = item.student
        ? `${item.student.first_name} ${item.student.last_name}`
        : t("instructor.attendance.unknownStudent");

      return (
        <Pressable
          style={({ pressed }) => [styles.studentRow, pressed && styles.studentRowPressed]}
          onPress={() => handleStudentPress(item)}
        >
          <View style={styles.studentInfo}>
            <View style={styles.studentNameRow}>
              <Text style={styles.studentName} numberOfLines={1}>
                {studentName}
              </Text>
              {isSigned && <Pen size={14} color="#2ECC71" />}
            </View>
            <View style={[styles.statusBadge, { backgroundColor: config.bgColor }]}>
              <StatusIcon size={12} color={config.color} />
              <Text style={[styles.statusText, { color: config.color }]}>{config.label}</Text>
            </View>
          </View>
          {!isSigned && item.status === "PRESENT" && (
            <Pressable style={styles.signButton} onPress={() => handleSignPress(item)} hitSlop={8}>
              <Pen size={16} color={colors.primary} />
            </Pressable>
          )}
        </Pressable>
      );
    },
    [styles, colors, handleStudentPress, handleSignPress, t]
  );

  const keyExtractor = useCallback((item: AttendanceRecord) => item.id, []);

  if (!lessonId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{t("common.error")}</Text>
      </View>
    );
  }

  return (
    <>
      <BlurredHeaderScreen
        title={t("instructor.attendance.title")}
        onBack={() => router.back()}
        refreshing={isFetching}
        onRefresh={refetch}
        extraBottomPadding={80}
      >
        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
            {/* Stats Bar */}
            <View style={styles.statsBar}>
              <View style={styles.statItem}>
                <Text style={[styles.statCount, { color: "#2ECC71" }]}>{summary.present}</Text>
                <Text style={styles.statLabel}>{t("instructor.attendance.present")}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statCount, { color: "#E74C3C" }]}>{summary.absent}</Text>
                <Text style={styles.statLabel}>{t("instructor.attendance.absent")}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statCount, { color: "#FF9500" }]}>{summary.excused}</Text>
                <Text style={styles.statLabel}>{t("instructor.attendance.excused")}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statCount, { color: "#3498DB" }]}>{summary.pending}</Text>
                <Text style={styles.statLabel}>{t("instructor.attendance.pending")}</Text>
              </View>
            </View>

            {/* Signing Progress */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>
                  {t("instructor.attendance.signed")}: {summary.signed}/{summary.total}
                </Text>
                <Text style={styles.progressPercent}>{summary.signaturePercent}%</Text>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${summary.signaturePercent}%`,
                      backgroundColor:
                        summary.signaturePercent === 100 ? "#2ECC71" : colors.primary,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Student List */}
            <FlatList
              data={attendances}
              renderItem={renderAttendanceItem}
              keyExtractor={keyExtractor}
              scrollEnabled={false}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Users size={48} color={colors.textTertiary} />
                  <Text style={styles.emptyText}>{t("instructor.attendance.noStudents")}</Text>
                </View>
              }
            />
          </>
        )}
      </BlurredHeaderScreen>

      {/* Bottom Action Bar */}
      {!isLoading && attendances.length > 0 && (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 8 }]}>
          {pendingCount > 0 && (
            <Pressable
              style={[styles.bulkButton, styles.bulkPresentButton]}
              onPress={handleBulkPresent}
              disabled={isBulkUpdating}
            >
              {isBulkUpdating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <UserCheck size={18} color="#FFFFFF" />
                  <Text style={styles.bulkButtonText}>
                    {t("instructor.attendance.markAllPresent")}
                  </Text>
                </>
              )}
            </Pressable>
          )}
          {unsignedPresentCount > 0 && (
            <Pressable
              style={[styles.bulkButton, styles.bulkSignButton]}
              onPress={handleBulkSign}
              disabled={isBulkSigning}
            >
              {isBulkSigning ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Pen size={18} color="#FFFFFF" />
                  <Text style={styles.bulkButtonText}>{t("instructor.attendance.bulkSign")}</Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      )}

      {/* QR FAB — only show when there are pending attendances */}
      {!isLoading && pendingCount > 0 && (
        <Pressable style={[styles.qrFab, { bottom: insets.bottom + 80 }]} onPress={handleOpenQr}>
          <QrCode size={24} color="#FFFFFF" />
        </Pressable>
      )}

      {/* Status Change Bottom Sheet */}
      <BottomSheet
        visible={showStatusSheet}
        onClose={() => {
          setShowStatusSheet(false);
          setSelectedAttendance(null);
        }}
        title={
          selectedAttendance?.student
            ? `${selectedAttendance.student.first_name} ${selectedAttendance.student.last_name}`
            : t("instructor.attendance.changeStatus")
        }
      >
        <View style={styles.statusOptions}>
          {(["PRESENT", "ABSENT", "EXCUSED", "PENDING"] as AttendanceStatus[]).map((status) => {
            const config = STATUS_CONFIG[status];
            const StatusIcon = config.icon;
            const isActive = selectedAttendance?.status === status;
            const isUpdatingThis = updatingToStatus === status;

            return (
              <Pressable
                key={status}
                style={[
                  styles.statusOption,
                  isActive && styles.statusOptionActive,
                  { borderColor: isActive ? config.color : colors.border },
                  isUpdatingStatus && !isUpdatingThis && { opacity: 0.5 },
                ]}
                onPress={() => handleStatusChange(status)}
                disabled={isUpdatingStatus}
              >
                {isUpdatingThis ? (
                  <ActivityIndicator size={20} color={config.color} />
                ) : (
                  <StatusIcon size={20} color={config.color} />
                )}
                <Text style={[styles.statusOptionText, isActive && { color: config.color }]}>
                  {config.label}
                </Text>
                {isActive && !isUpdatingThis && <CheckCircle size={16} color={config.color} />}
              </Pressable>
            );
          })}

          {selectedAttendance &&
            !selectedAttendance.signature_id &&
            selectedAttendance.status === "PRESENT" && (
              <Pressable
                style={[styles.statusOption, { borderColor: colors.primary, marginTop: 8 }]}
                onPress={() => handleSignPress(selectedAttendance)}
              >
                <Pen size={20} color={colors.primary} />
                <Text style={[styles.statusOptionText, { color: colors.primary }]}>
                  {t("instructor.attendance.signStudent")}
                </Text>
              </Pressable>
            )}
        </View>
      </BottomSheet>

      {/* QR Code Bottom Sheet */}
      <BottomSheet
        visible={showQrModal}
        onClose={() => setShowQrModal(false)}
        title={t("instructor.attendance.qrTitle")}
        subtitle={t("instructor.attendance.qrInstructions")}
      >
        <View style={styles.qrContainer}>
          {isQrLoading ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : qrError ? (
            <View style={styles.qrErrorContainer}>
              <AlertTriangle size={32} color={colors.error} />
              <Text style={[styles.qrErrorText, { color: colors.error }]}>
                {getErrorMessage(qrError)}
              </Text>
            </View>
          ) : qrData ? (
            <>
              <View style={styles.qrCodeWrapper}>
                <QRCode
                  value={qrData}
                  size={250}
                  backgroundColor="transparent"
                  color={colors.text}
                />
              </View>
              <View style={styles.qrCountdown}>
                <Clock size={14} color={colors.textSecondary} />
                <Text style={styles.qrCountdownText}>
                  {t("instructor.attendance.refreshingIn", { seconds: secondsUntilRefresh })}
                </Text>
              </View>
            </>
          ) : (
            <ActivityIndicator size="large" color={colors.primary} />
          )}
        </View>
      </BottomSheet>

      {/* Individual Signature Capture */}
      <SignatureCapture
        visible={showSignature}
        onClose={() => {
          setShowSignature(false);
          setSigningAttendanceId(null);
        }}
        onConfirm={handleSignConfirm}
        isSubmitting={isSigning}
        title={t("instructor.attendance.signatureTitle")}
        subtitle={t("instructor.attendance.signatureSubtitle")}
      />

      {/* Bulk Signature Capture */}
      <SignatureCapture
        visible={showBulkSignature}
        onClose={() => setShowBulkSignature(false)}
        onConfirm={handleBulkSignConfirm}
        isSubmitting={isBulkSigning}
        title={t("instructor.attendance.bulkSignTitle")}
        subtitle={t("instructor.attendance.bulkSignSubtitle", { count: unsignedPresentCount })}
      />

      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </>
  );
}

// =============================================================================
// Styles
// =============================================================================

const useScreenStyles = createThemedStyles((colors) => ({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 64,
  },
  errorText: {
    color: colors.error,
    fontSize: 16,
  },

  // Stats Bar
  statsBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  statItem: {
    alignItems: "center",
    gap: 2,
  },
  statCount: {
    fontSize: 24,
    fontWeight: "700" as const,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: "500" as const,
  },

  // Progress Section
  progressSection: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: "500" as const,
  },
  progressPercent: {
    fontSize: 13,
    color: colors.text,
    fontWeight: "700" as const,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.borderLight,
    borderRadius: 9999,
    overflow: "hidden" as const,
  },
  progressFill: {
    height: "100%",
    borderRadius: 9999,
  },

  // Student List
  listContent: {
    gap: 8,
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    minHeight: 64,
  },
  studentRowPressed: {
    opacity: 0.7,
  },
  studentInfo: {
    flex: 1,
    gap: 6,
  },
  studentNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  studentName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
    flexShrink: 1,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600" as const,
  },
  signButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary + "15",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
  },

  // Bottom Action Bar
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bulkButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    minHeight: 48,
  },
  bulkPresentButton: {
    backgroundColor: "#2ECC71",
  },
  bulkSignButton: {
    backgroundColor: colors.primary,
  },
  bulkButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700" as const,
  },

  // QR FAB
  qrFab: {
    position: "absolute",
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },

  // Status Options
  statusOptions: {
    gap: 8,
    paddingBottom: 16,
  },
  statusOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    minHeight: 52,
  },
  statusOptionActive: {
    backgroundColor: colors.surface,
  },
  statusOptionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500" as const,
    color: colors.text,
  },

  // QR Container
  qrContainer: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 16,
  },
  qrCodeWrapper: {
    padding: 24,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  qrCountdown: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  qrCountdownText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  qrErrorContainer: {
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  qrErrorText: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
}));
