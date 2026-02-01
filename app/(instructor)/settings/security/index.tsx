/**
 * Security & Password Screen
 * Comprehensive security settings for instructors
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { View, Text, Pressable, Switch, Animated, ActivityIndicator } from "react-native";
import { router } from "expo-router";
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
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { BlurredHeaderScreen, IconBackground } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { useAuth, useTwoFactor, useBiometricAuth } from "@/hooks";
import { logoutAllDevices, authApi } from "@/api";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";

export default function SecurityScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { logout } = useAuth();

  // Feedback hooks
  const { showError, showSuccess, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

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

  // Toggle states
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
  const [isRequestingDeletion, setIsRequestingDeletion] = useState(false);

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
      router.push("/(instructor)/settings/security/two-factor");
    } else {
      // Navigate to 2FA setup
      router.push("/(instructor)/settings/security/two-factor/setup");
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

  const handleRequestAccountDeletion = useCallback(async () => {
    const confirmed = await confirm({
      type: "danger",
      title: t("security.accountDeletion.confirmTitle"),
      message: t("security.accountDeletion.confirmMessage"),
      confirmText: t("security.accountDeletion.requestButton"),
      cancelText: t("common.cancel"),
    });

    if (!confirmed) return;

    setIsRequestingDeletion(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await authApi.requestAccountDeletion();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("security.accountDeletion.successTitle"),
        message: t("security.accountDeletion.successMessage"),
      });
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: t("security.accountDeletion.errorMessage"),
      });
    } finally {
      setIsRequestingDeletion(false);
    }
  }, [t, confirm, showSuccess, showError]);

  return (
    <BlurredHeaderScreen title={t("security.title")} onBack={() => router.back()} scrollable={true}>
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
                router.push("/(instructor)/settings/security/change-password");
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
                router.push("/(instructor)/settings/security/sessions");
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

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("security.accountSection")}</Text>
          <View style={styles.card}>
            <Pressable
              style={styles.menuRow}
              onPress={handleRequestAccountDeletion}
              disabled={isRequestingDeletion}
            >
              <IconBackground size="medium" color={colors.error} opacity={15}>
                <Trash2 size={20} color={colors.error} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={[styles.menuLabel, { color: colors.error }]}>
                  {t("security.accountDeletion.title")}
                </Text>
                <Text style={styles.menuSubtitle}>{t("security.accountDeletion.description")}</Text>
              </View>
              {isRequestingDeletion ? (
                <ActivityIndicator size="small" color={colors.error} />
              ) : (
                <ChevronRight size={20} color={colors.textSecondary} />
              )}
            </Pressable>
          </View>
        </View>
      </Animated.View>

      <FeedbackModalComponent />
      <ConfirmationModalComponent />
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
}));
