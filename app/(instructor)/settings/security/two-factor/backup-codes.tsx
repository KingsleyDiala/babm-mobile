/**
 * Backup Codes Screen (Instructor)
 * View and manage 2FA backup codes
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  Platform,
  Share,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { Key, Copy, Share2, AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { ScreenHeader, Button } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { useTwoFactor } from "@/hooks";

export default function BackupCodesScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const params = useLocalSearchParams<{ codes?: string; regenerated?: string }>();
  const { status, isLoading } = useTwoFactor();

  // Parse codes from params if provided (after regeneration)
  const [displayCodes, setDisplayCodes] = useState<string[]>([]);
  const [isRegenerated, setIsRegenerated] = useState(false);
  const [copied, setCopied] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Initialize codes
  useEffect(() => {
    if (params.codes) {
      try {
        const codes = JSON.parse(params.codes);
        setDisplayCodes(codes);
        setIsRegenerated(params.regenerated === "true");
      } catch {
        // Invalid codes param, will show placeholder
      }
    }
  }, [params.codes, params.regenerated]);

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

  // Copy codes to clipboard
  const handleCopy = useCallback(async () => {
    if (displayCodes.length === 0) return;

    const codesText = displayCodes.map((code, index) => `${index + 1}. ${code}`).join("\n");

    await Clipboard.setStringAsync(codesText);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [displayCodes]);

  // Share codes
  const handleShare = useCallback(async () => {
    if (displayCodes.length === 0) return;

    const codesText = displayCodes.map((code, index) => `${index + 1}. ${code}`).join("\n");

    const message = `${t("security.twoFactor.backupCodes")}\n\n${codesText}\n\n${t("security.twoFactor.backupCodesWarning")}`;

    try {
      await Share.share({
        message,
        title: t("security.twoFactor.backupCodes"),
      });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      // User cancelled or share failed
    }
  }, [displayCodes, t]);

  // Navigate to regenerate
  const handleRegenerate = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back(); // Go back to management screen which has regenerate
  }, []);

  if (isLoading && displayCodes.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScreenHeader title={t("security.twoFactor.backupCodes")} includeSafeArea={false} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  // Determine which codes to show
  const codesToShow = displayCodes.length > 0 ? displayCodes : [];
  const hasStoredCodes = codesToShow.length > 0;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader title={t("security.twoFactor.backupCodes")} includeSafeArea={false} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.iconContainer, isRegenerated && styles.iconContainerSuccess]}>
              {isRegenerated ? (
                <CheckCircle2 size={40} color={colors.success} />
              ) : (
                <Key size={40} color={colors.primary} />
              )}
            </View>
            <Text style={styles.title}>
              {isRegenerated
                ? t("security.twoFactor.codesRegenerated")
                : t("security.twoFactor.backupCodes")}
            </Text>
            <Text style={styles.description}>
              {isRegenerated
                ? t("security.twoFactor.codesRegeneratedDescription")
                : t("security.twoFactor.backupCodesViewDescription")}
            </Text>
          </View>

          {/* Warning */}
          <View style={styles.warningCard}>
            <AlertTriangle size={20} color={colors.warning} />
            <Text style={styles.warningText}>{t("security.twoFactor.backupCodesWarning")}</Text>
          </View>

          {/* Codes */}
          {hasStoredCodes ? (
            <View style={styles.codesContainer}>
              <View style={styles.codesHeader}>
                <Text style={styles.codesTitle}>{t("security.twoFactor.yourCodes")}</Text>
                <Text style={styles.codesRemaining}>
                  {t("security.twoFactor.remainingCodes", {
                    count: status?.backupCodesRemaining || codesToShow.length,
                  })}
                </Text>
              </View>

              <View style={styles.codesGrid}>
                {codesToShow.map((code, index) => (
                  <View key={index} style={styles.codeItem}>
                    <Text style={styles.codeNumber}>{index + 1}.</Text>
                    <Text style={styles.codeText}>{code}</Text>
                  </View>
                ))}
              </View>

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <Pressable
                  style={[styles.actionButton, copied && styles.actionButtonActive]}
                  onPress={handleCopy}
                >
                  <Copy size={18} color={copied ? colors.success : colors.primary} />
                  <Text style={[styles.actionButtonText, copied && styles.actionButtonTextActive]}>
                    {copied ? t("common.copied") : t("common.copy")}
                  </Text>
                </Pressable>

                <Pressable style={styles.actionButton} onPress={handleShare}>
                  <Share2 size={18} color={colors.primary} />
                  <Text style={styles.actionButtonText}>{t("common.share")}</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.noCodesContainer}>
              <Text style={styles.noCodesTitle}>{t("security.twoFactor.noCodesAvailable")}</Text>
              <Text style={styles.noCodesDescription}>
                {t("security.twoFactor.noCodesDescription")}
              </Text>
              <Button
                title={t("security.twoFactor.regenerateCodes")}
                onPress={handleRegenerate}
                leftIcon={<RefreshCw size={18} color="#FFFFFF" />}
                style={styles.regenerateButton}
              />
            </View>
          )}

          {/* Info */}
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>{t("security.twoFactor.howToUse")}</Text>
            <Text style={styles.infoText}>{t("security.twoFactor.howToUseDescription")}</Text>
          </View>

          {/* Done Button */}
          {hasStoredCodes && (
            <Button
              title={t("common.done")}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.back();
              }}
              style={styles.doneButton}
            />
          )}
        </Animated.View>
      </ScrollView>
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
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: "center",
    marginBottom: 20,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  iconContainerSuccess: {
    backgroundColor: `${colors.success}15`,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: `${colors.warning}15`,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: `${colors.warning}30`,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    lineHeight: 20,
  },
  codesContainer: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  codesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  codesTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  codesRemaining: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  codesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  codeItem: {
    flexDirection: "row",
    alignItems: "center",
    width: "48%",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    borderRadius: 10,
  },
  codeNumber: {
    fontSize: 12,
    color: colors.textSecondary,
    width: 20,
  },
  codeText: {
    fontSize: 14,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontWeight: "600",
    color: colors.text,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    backgroundColor: `${colors.primary}15`,
    borderRadius: 10,
  },
  actionButtonActive: {
    backgroundColor: `${colors.success}15`,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  actionButtonTextActive: {
    color: colors.success,
  },
  noCodesContainer: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
  },
  noCodesTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8,
  },
  noCodesDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 20,
  },
  regenerateButton: {
    width: "100%",
  },
  infoCard: {
    backgroundColor: `${colors.info}10`,
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  doneButton: {
    width: "100%",
  },
}));
