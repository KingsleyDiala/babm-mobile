/**
 * Security & Password Screen for Students
 * Comprehensive security settings with card buttons and haptics
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Switch,
  Animated,
  ActivityIndicator,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  Key,
  Shield,
  Fingerprint,
  LogOut,
  ChevronRight,
  Monitor,
  AlertTriangle,
  Trash2,
  FileText,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { BlurredHeaderScreen, IconBackground, BottomSheet } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { useAuth, useTwoFactor, useBiometricAuth } from "@/hooks";
import { logoutAllDevices, authApi } from "@/api";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { Clock, XCircle, Download } from "lucide-react-native";

export default function SecurityScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { logout } = useAuth();

  // 2FA hook
  const { status: twoFactorStatus, isLoading: is2FALoading } = useTwoFactor();

  // Biometric auth hook - handles persistence automatically
  const {
    isEnabled: biometricEnabled,
    isAvailable: biometricAvailable,
    isEnrolled: biometricEnrolled,
    enableBiometric,
    disableBiometric,
  } = useBiometricAuth();

  // Feedback and confirmation hooks
  const { showError, showSuccess, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Deletion request status query
  const queryClient = useQueryClient();
  const { data: deletionStatus, refetch: refetchDeletionStatus } = useQuery({
    queryKey: ["deletion-request-status"],
    queryFn: authApi.getDeletionRequestStatus,
    staleTime: 30000,
  });

  // Refetch deletion status when screen gains focus
  useFocusEffect(
    useCallback(() => {
      refetchDeletionStatus();
    }, [refetchDeletionStatus])
  );
  const [isCancelling, setIsCancelling] = useState(false);

  // Toggle states
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
  const [isRequestingDeletion, setIsRequestingDeletion] = useState(false);
  const [showDeletionSheet, setShowDeletionSheet] = useState(false);
  const [deletionReason, setDeletionReason] = useState("");
  const [isRequestingExport, setIsRequestingExport] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleBiometricToggle = useCallback(
    async (value: boolean) => {
      if (value) {
        // enableBiometric handles authentication and persistence
        const success = await enableBiometric();
        if (success) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        await disableBiometric();
      }
    },
    [enableBiometric, disableBiometric]
  );

  const handleTwoFactorPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (twoFactorStatus?.enabled) {
      // Navigate to 2FA management
      router.push("/(student)/profile/security/two-factor");
    } else {
      // Navigate to 2FA setup
      router.push("/(student)/profile/security/two-factor/setup");
    }
  }, [twoFactorStatus]);

  const handleLogoutAllDevices = useCallback(async () => {
    const confirmed = await confirm({
      type: "danger",
      title: t("security.sessions.logoutAllTitle"),
      message: t("security.sessions.logoutAllMessage"),
      confirmText: t("security.sessions.logoutAll"),
      cancelText: t("common.cancel"),
    });

    if (!confirmed) return;

    setIsLoggingOutAll(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      // First revoke all sessions on the server
      await logoutAllDevices();
      // Then properly clear local state (tokens, auth state, push tokens, etc.)
      await logout();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: t("security.sessions.logoutError"),
      });
      setIsLoggingOutAll(false);
    }
  }, [t, logout, confirm, showError]);

  const handleOpenDeletionSheet = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDeletionReason("");
    setShowDeletionSheet(true);
  }, []);

  const handleConfirmDeletion = useCallback(async () => {
    setIsRequestingDeletion(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await authApi.requestAccountDeletion({
        reason: deletionReason.trim() || undefined,
      });
      setShowDeletionSheet(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("security.accountDeletion.successTitle"),
        message: t("security.accountDeletion.successMessage"),
      });
      queryClient.invalidateQueries({ queryKey: ["deletion-request-status"] });
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: t("security.accountDeletion.errorMessage"),
      });
    } finally {
      setIsRequestingDeletion(false);
    }
  }, [t, deletionReason, showSuccess, showError, queryClient]);

  const handleCancelDeletionRequest = useCallback(async () => {
    const confirmed = await confirm({
      type: "danger",
      title: t("security.accountDeletion.cancelConfirmTitle"),
      message: t("security.accountDeletion.cancelConfirmMessage"),
      confirmText: t("security.accountDeletion.cancelRequest"),
      cancelText: t("common.cancel"),
    });

    if (!confirmed) return;

    setIsCancelling(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await authApi.cancelDeletionRequest();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("common.success"),
        message: t("security.accountDeletion.cancelSuccess"),
      });
      queryClient.invalidateQueries({ queryKey: ["deletion-request-status"] });
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: t("security.accountDeletion.cancelError"),
      });
    } finally {
      setIsCancelling(false);
    }
  }, [t, confirm, showSuccess, showError, queryClient]);

  const handleRequestDataExport = useCallback(async () => {
    const confirmed = await confirm({
      type: "info",
      title: t("security.dataExport.confirmTitle"),
      message: t("security.dataExport.confirmMessage"),
      confirmText: t("security.dataExport.confirmButton"),
      cancelText: t("common.cancel"),
    });

    if (!confirmed) return;

    setIsRequestingExport(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await authApi.requestDataExport();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("common.success"),
        message: t("security.dataExport.success"),
      });
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: t("security.dataExport.error"),
      });
    } finally {
      setIsRequestingExport(false);
    }
  }, [t, confirm, showSuccess, showError]);

  return (
    <BlurredHeaderScreen title={t("security.title")} onBack={() => router.back()}>
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        }}
      >
        {/* Password Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("security.passwordSection")}</Text>
          <View style={styles.card}>
            <Pressable
              style={styles.menuRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/(student)/profile/security/change-password");
              }}
            >
              <IconBackground size="medium" color={colors.primary} opacity={15}>
                <Key size={20} color={colors.primary} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{t("security.changePassword")}</Text>
                <Text style={styles.menuSubtitle}>{t("security.changePasswordDesc")}</Text>
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Authentication Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("security.authenticationSection")}</Text>
          <View style={styles.card}>
            {/* Biometric Auth */}
            <View style={styles.menuRow}>
              <IconBackground size="medium" color={colors.success} opacity={15}>
                <Fingerprint size={20} color={colors.success} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{t("security.biometric.title")}</Text>
                <Text style={styles.menuSubtitle}>
                  {biometricAvailable && biometricEnrolled
                    ? t("security.biometric.description")
                    : t("security.biometric.notAvailable")}
                </Text>
              </View>
              <Switch
                value={biometricEnabled}
                onValueChange={handleBiometricToggle}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
                disabled={!biometricAvailable || !biometricEnrolled}
              />
            </View>

            <View style={styles.divider} />

            {/* Two-Factor Auth */}
            <Pressable style={styles.menuRow} onPress={handleTwoFactorPress}>
              <IconBackground size="medium" color={colors.warning} opacity={15}>
                <Shield size={20} color={colors.warning} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{t("security.twoFactor.title")}</Text>
                <Text style={styles.menuSubtitle}>
                  {twoFactorStatus?.enabled
                    ? t("security.twoFactor.enabled")
                    : t("security.twoFactor.description")}
                </Text>
              </View>
              {is2FALoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  {twoFactorStatus?.enabled && (
                    <View style={styles.enabledBadge}>
                      <Text style={styles.enabledBadgeText}>{t("common.enabled")}</Text>
                    </View>
                  )}
                  <ChevronRight size={20} color={colors.textSecondary} />
                </>
              )}
            </Pressable>
          </View>
        </View>

        {/* Session Management Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("security.sessionsSection")}</Text>
          <View style={styles.card}>
            {/* Active Sessions */}
            <Pressable
              style={styles.menuRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/(student)/profile/security/sessions");
              }}
            >
              <IconBackground size="medium" color={colors.info} opacity={15}>
                <Monitor size={20} color={colors.info} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{t("security.sessions.activeSessions")}</Text>
                <Text style={styles.menuSubtitle}>{t("security.sessions.activeSessionsDesc")}</Text>
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>

            <View style={styles.divider} />

            {/* Logout All Devices */}
            <Pressable
              style={styles.menuRow}
              onPress={handleLogoutAllDevices}
              disabled={isLoggingOutAll}
            >
              <IconBackground size="medium" color={colors.error} opacity={15}>
                <LogOut size={20} color={colors.error} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={[styles.menuLabel, { color: colors.error }]}>
                  {t("security.sessions.logoutAll")}
                </Text>
                <Text style={styles.menuSubtitle}>{t("security.sessions.logoutAllDesc")}</Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* Security Tips */}
        <View style={styles.tipsCard}>
          <View style={styles.tipsHeader}>
            <AlertTriangle size={18} color={colors.warning} />
            <Text style={styles.tipsTitle}>{t("security.tips.title")}</Text>
          </View>
          <Text style={styles.tipsText}>{t("security.tips.content")}</Text>
        </View>

        {/* Privacy & Data Section */}
        <View style={[styles.section, { marginTop: 24 }]}>
          <Text style={styles.sectionTitle}>{t("security.dataRetention.sectionTitle")}</Text>
          <View style={styles.card}>
            <Pressable
              style={styles.menuRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/(student)/profile/security/data-retention-info");
              }}
            >
              <IconBackground size="medium" color={colors.info} opacity={15}>
                <FileText size={20} color={colors.info} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{t("security.dataRetention.menuTitle")}</Text>
                <Text style={styles.menuSubtitle}>{t("security.dataRetention.menuDesc")}</Text>
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable
              style={styles.menuRow}
              onPress={handleRequestDataExport}
              disabled={isRequestingExport}
            >
              <IconBackground size="medium" color={colors.success} opacity={15}>
                <Download size={20} color={colors.success} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{t("security.dataExport.title")}</Text>
                <Text style={styles.menuSubtitle}>{t("security.dataExport.description")}</Text>
              </View>
              {isRequestingExport ? (
                <ActivityIndicator size="small" color={colors.textSecondary} />
              ) : (
                <ChevronRight size={20} color={colors.textSecondary} />
              )}
            </Pressable>
          </View>
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("security.accountSection")}</Text>
          {deletionStatus?.hasActiveRequest ? (
            <View style={styles.deletionStatusCard}>
              <View style={styles.deletionStatusHeader}>
                <Clock size={18} color={colors.warning} />
                <Text style={styles.deletionStatusTitle}>
                  {t("security.accountDeletion.statusPending")}
                </Text>
              </View>
              <Text style={styles.deletionStatusDate}>
                {t("security.accountDeletion.statusSince", {
                  date: deletionStatus.requestDate
                    ? format(new Date(deletionStatus.requestDate), "dd. MMMM yyyy", { locale: de })
                    : "",
                })}
              </Text>
              {deletionStatus.reason && (
                <Text style={styles.deletionStatusReason}>
                  {t("security.accountDeletion.statusReason", {
                    reason: deletionStatus.reason,
                  })}
                </Text>
              )}
              <Pressable
                style={styles.cancelRequestButton}
                onPress={handleCancelDeletionRequest}
                disabled={isCancelling}
              >
                {isCancelling ? (
                  <ActivityIndicator size="small" color={colors.error} />
                ) : (
                  <>
                    <XCircle size={16} color={colors.error} />
                    <Text style={styles.cancelRequestText}>
                      {t("security.accountDeletion.cancelRequest")}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          ) : (
            <View style={styles.card}>
              <Pressable
                style={styles.menuRow}
                onPress={handleOpenDeletionSheet}
                disabled={isRequestingDeletion}
              >
                <IconBackground size="medium" color={colors.error} opacity={15}>
                  <Trash2 size={20} color={colors.error} />
                </IconBackground>
                <View style={styles.menuContent}>
                  <Text style={[styles.menuLabel, { color: colors.error }]}>
                    {t("security.accountDeletion.title")}
                  </Text>
                  <Text style={styles.menuSubtitle}>
                    {t("security.accountDeletion.description")}
                  </Text>
                </View>
                {isRequestingDeletion && <ActivityIndicator size="small" color={colors.error} />}
              </Pressable>
            </View>
          )}
        </View>
      </Animated.View>
      <FeedbackModalComponent />
      <ConfirmationModalComponent />

      {/* Account Deletion Sheet */}
      <BottomSheet
        visible={showDeletionSheet}
        onClose={() => setShowDeletionSheet(false)}
        title={t("security.accountDeletion.confirmTitle")}
        footer={
          <View style={styles.deletionSheetFooter}>
            <Pressable
              style={styles.deletionCancelButton}
              onPress={() => setShowDeletionSheet(false)}
            >
              <Text style={styles.deletionCancelText}>{t("common.cancel")}</Text>
            </Pressable>
            <Pressable
              style={[styles.deletionConfirmButton, isRequestingDeletion && { opacity: 0.5 }]}
              onPress={handleConfirmDeletion}
              disabled={isRequestingDeletion}
            >
              {isRequestingDeletion ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.deletionConfirmText}>
                  {t("security.accountDeletion.requestButton")}
                </Text>
              )}
            </Pressable>
          </View>
        }
      >
        <View style={styles.deletionSheetContent}>
          <View style={styles.deletionWarningCard}>
            <AlertTriangle size={20} color={colors.error} />
            <Text style={styles.deletionWarningText}>
              {t("security.accountDeletion.confirmMessage")}
            </Text>
          </View>
          <Text style={styles.deletionReasonLabel}>
            {t("security.accountDeletion.reasonLabel")}
          </Text>
          <TextInput
            style={styles.deletionReasonInput}
            value={deletionReason}
            onChangeText={setDeletionReason}
            placeholder={t("security.accountDeletion.reasonPlaceholder")}
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={4}
            maxLength={500}
            textAlignVertical="top"
          />
          <Text style={styles.deletionCharCount}>{deletionReason.length}/500</Text>
        </View>
      </BottomSheet>
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: 12,
    marginLeft: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  menuContent: {
    flex: 1,
    marginLeft: 14,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  menuSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 8,
  },
  tipsCard: {
    backgroundColor: `${colors.warning}10`,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: `${colors.warning}30`,
  },
  tipsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.warning,
    marginLeft: 8,
  },
  tipsText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  enabledBadge: {
    backgroundColor: `${colors.success}20`,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  enabledBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.success,
  },
  // Deletion status card styles
  deletionStatusCard: {
    backgroundColor: `${colors.warning}10`,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: `${colors.warning}30`,
    padding: 16,
  },
  deletionStatusHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    marginBottom: 8,
  },
  deletionStatusTitle: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: colors.warning,
  },
  deletionStatusDate: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  deletionStatusReason: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: "italic" as const,
    marginBottom: 12,
  },
  cancelRequestButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
    backgroundColor: `${colors.error}10`,
    marginTop: 4,
  },
  cancelRequestText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.error,
  },
  // Deletion sheet styles
  deletionSheetContent: {
    paddingHorizontal: 4,
  },
  deletionWarningCard: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 12,
    backgroundColor: `${colors.error}10`,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${colors.error}25`,
    padding: 14,
    marginBottom: 20,
  },
  deletionWarningText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  deletionReasonLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 8,
  },
  deletionReasonInput: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    fontSize: 15,
    color: colors.text,
    minHeight: 100,
  },
  deletionCharCount: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "right" as const,
    marginTop: 4,
  },
  deletionSheetFooter: {
    flexDirection: "row" as const,
    gap: 12,
  },
  deletionCancelButton: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  deletionCancelText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: colors.text,
  },
  deletionConfirmButton: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.error,
  },
  deletionConfirmText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
}));
