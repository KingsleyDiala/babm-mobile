/**
 * Two-Factor Authentication Management Screen (Instructor)
 * View status, regenerate backup codes, and disable 2FA
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Animated,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  ShieldCheck,
  Key,
  RefreshCw,
  Trash2,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { ScreenHeader, IconBackground, Button } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { useTwoFactor } from "@/hooks";
import { useFeedback } from "@/hooks/useFeedback";

export default function TwoFactorManagementScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Feedback hook
  const { showSuccess, FeedbackModalComponent } = useFeedback();

  const { status, isLoading, regenerateCodes, isRegenerating, disable, isDisabling } =
    useTwoFactor();

  // Modal states
  const [showRegenerateModal, setShowRegenerateModal] = useState(false);
  const [showDisableModal, setShowDisableModal] = useState(false);
  const [regenerateCode, setRegenerateCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [error, setError] = useState<string | null>(null);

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

  // Redirect if 2FA not enabled
  useEffect(() => {
    if (!isLoading && status && !status.enabled) {
      router.replace("/(instructor)/settings/security");
    }
  }, [isLoading, status]);

  // Handle regenerate backup codes
  const handleRegenerate = useCallback(async () => {
    if (regenerateCode.length !== 6) {
      setError(t("security.twoFactor.enterValidCode"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const newCodes = await regenerateCodes(regenerateCode);
      setShowRegenerateModal(false);
      setRegenerateCode("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Navigate to backup codes screen with new codes
      router.push({
        pathname: "/(instructor)/settings/security/two-factor/backup-codes",
        params: { codes: JSON.stringify(newCodes), regenerated: "true" },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : t("security.twoFactor.invalidCode");
      setError(message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [regenerateCode, regenerateCodes, t]);

  // Handle disable 2FA
  const handleDisable = useCallback(async () => {
    if (!disablePassword || disableCode.length !== 6) {
      setError(t("security.twoFactor.fillAllFields"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    try {
      await disable(disablePassword, disableCode);
      setShowDisableModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("security.twoFactor.disabled"),
        message: t("security.twoFactor.disabledMessage"),
        buttonText: t("common.ok"),
        onDismiss: () => router.back(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : t("common.error");
      setError(message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [disablePassword, disableCode, disable, t, showSuccess]);

  // View backup codes
  const handleViewBackupCodes = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(instructor)/settings/security/two-factor/backup-codes");
  }, []);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScreenHeader title={t("security.twoFactor.title")} includeSafeArea={false} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader title={t("security.twoFactor.title")} includeSafeArea={false} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          {/* Status Card */}
          <View style={styles.statusCard}>
            <View style={styles.statusIconContainer}>
              <ShieldCheck size={32} color={colors.success} />
            </View>
            <Text style={styles.statusTitle}>{t("security.twoFactor.enabled")}</Text>
            <Text style={styles.statusDescription}>
              {t("security.twoFactor.enabledDescription")}
            </Text>
            <View style={styles.statusBadge}>
              <CheckCircle2 size={14} color={colors.success} />
              <Text style={styles.statusBadgeText}>{t("security.twoFactor.methodTotp")}</Text>
            </View>
          </View>

          {/* Backup Codes Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("security.twoFactor.backupCodesSection")}</Text>
            <View style={styles.card}>
              {/* View Backup Codes */}
              <Pressable style={styles.menuRow} onPress={handleViewBackupCodes}>
                <IconBackground size="medium" color={colors.info} opacity={15}>
                  <Key size={20} color={colors.info} />
                </IconBackground>
                <View style={styles.menuContent}>
                  <Text style={styles.menuLabel}>{t("security.twoFactor.viewBackupCodes")}</Text>
                  <Text style={styles.menuSubtitle}>
                    {t("security.twoFactor.remainingCodes", {
                      count: status?.backupCodesRemaining || 0,
                    })}
                  </Text>
                </View>
                <ChevronRight size={20} color={colors.textSecondary} />
              </Pressable>

              <View style={styles.divider} />

              {/* Regenerate Codes */}
              <Pressable
                style={styles.menuRow}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowRegenerateModal(true);
                }}
              >
                <IconBackground size="medium" color={colors.warning} opacity={15}>
                  <RefreshCw size={20} color={colors.warning} />
                </IconBackground>
                <View style={styles.menuContent}>
                  <Text style={styles.menuLabel}>{t("security.twoFactor.regenerateCodes")}</Text>
                  <Text style={styles.menuSubtitle}>
                    {t("security.twoFactor.regenerateDescription")}
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>

          {/* Danger Zone */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("security.twoFactor.dangerZone")}</Text>
            <View style={[styles.card, styles.dangerCard]}>
              <Pressable
                style={styles.menuRow}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setShowDisableModal(true);
                }}
              >
                <IconBackground size="medium" color={colors.error} opacity={15}>
                  <Trash2 size={20} color={colors.error} />
                </IconBackground>
                <View style={styles.menuContent}>
                  <Text style={[styles.menuLabel, { color: colors.error }]}>
                    {t("security.twoFactor.disable")}
                  </Text>
                  <Text style={styles.menuSubtitle}>
                    {t("security.twoFactor.disableDescription")}
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>

          {/* Warning */}
          <View style={styles.warningCard}>
            <AlertTriangle size={18} color={colors.warning} />
            <Text style={styles.warningText}>{t("security.twoFactor.keepAppWarning")}</Text>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Regenerate Modal */}
      {showRegenerateModal && (
        <Pressable
          style={styles.modalOverlay}
          onPress={() => {
            setShowRegenerateModal(false);
            setRegenerateCode("");
            setError(null);
          }}
        >
          <Pressable style={styles.modal} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>{t("security.twoFactor.regenerateCodes")}</Text>
            <Text style={styles.modalDescription}>
              {t("security.twoFactor.regenerateModalDescription")}
            </Text>

            <TextInput
              style={[styles.modalInput, error && styles.modalInputError]}
              value={regenerateCode}
              onChangeText={(text) => {
                setRegenerateCode(text.replace(/\D/g, "").slice(0, 6));
                setError(null);
              }}
              placeholder={t("security.twoFactor.enterCode")}
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
              textAlign="center"
            />

            {error && <Text style={styles.modalError}>{error}</Text>}

            <View style={styles.modalButtons}>
              <Button
                title={t("common.cancel")}
                variant="outline"
                onPress={() => {
                  setShowRegenerateModal(false);
                  setRegenerateCode("");
                  setError(null);
                }}
                style={styles.modalButton}
              />
              <Button
                title={t("security.twoFactor.regenerate")}
                onPress={handleRegenerate}
                loading={isRegenerating}
                disabled={regenerateCode.length !== 6}
                style={styles.modalButton}
              />
            </View>
          </Pressable>
        </Pressable>
      )}

      {/* Disable Modal */}
      {showDisableModal && (
        <Pressable
          style={styles.modalOverlay}
          onPress={() => {
            setShowDisableModal(false);
            setDisablePassword("");
            setDisableCode("");
            setError(null);
          }}
        >
          <Pressable style={styles.modal} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>{t("security.twoFactor.disable")}</Text>
            <Text style={styles.modalDescription}>
              {t("security.twoFactor.disableModalDescription")}
            </Text>

            <TextInput
              style={[styles.modalInput, error && styles.modalInputError]}
              value={disablePassword}
              onChangeText={(text) => {
                setDisablePassword(text);
                setError(null);
              }}
              placeholder={t("security.password")}
              placeholderTextColor={colors.textTertiary}
              secureTextEntry
            />

            <TextInput
              style={[styles.modalInput, error && styles.modalInputError]}
              value={disableCode}
              onChangeText={(text) => {
                setDisableCode(text.replace(/\D/g, "").slice(0, 6));
                setError(null);
              }}
              placeholder={t("security.twoFactor.enterCode")}
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={6}
              textAlign="center"
            />

            {error && <Text style={styles.modalError}>{error}</Text>}

            <View style={styles.modalButtons}>
              <Button
                title={t("common.cancel")}
                variant="outline"
                onPress={() => {
                  setShowDisableModal(false);
                  setDisablePassword("");
                  setDisableCode("");
                  setError(null);
                }}
                style={styles.modalButton}
              />
              <Button
                title={t("security.twoFactor.disable")}
                color="danger"
                onPress={handleDisable}
                loading={isDisabling}
                disabled={!disablePassword || disableCode.length !== 6}
                style={styles.modalButton}
              />
            </View>
          </Pressable>
        </Pressable>
      )}

      <FeedbackModalComponent />
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  statusCard: {
    backgroundColor: `${colors.success}10`,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: `${colors.success}30`,
  },
  statusIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${colors.success}20`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.success,
    marginBottom: 8,
  },
  statusDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 12,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.success,
  },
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
  dangerCard: {
    borderWidth: 1,
    borderColor: `${colors.error}30`,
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
  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: `${colors.warning}10`,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: `${colors.warning}30`,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modal: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 24,
    width: "100%",
    maxWidth: 340,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 20,
  },
  modalInput: {
    height: 52,
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  modalInputError: {
    borderColor: colors.error,
  },
  modalError: {
    fontSize: 13,
    color: colors.error,
    textAlign: "center",
    marginBottom: 12,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
  },
}));
