/**
 * Two-Factor Authentication Setup Wizard
 * Multi-step wizard for enabling 2FA with TOTP
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  TextInput,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import {
  Shield,
  QrCode,
  KeyRound,
  CheckCircle2,
  Copy,
  ChevronRight,
  Smartphone,
  AlertTriangle,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { ScreenHeader, Button } from "@/components/ui";
import { ActivityIndicator } from "react-native";
import { createThemedStyles, useStyles } from "@/styles";
import { useTwoFactor } from "@/hooks";
import { useFeedback } from "@/hooks/useFeedback";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type SetupStep = "intro" | "qr" | "verify" | "backup" | "complete";

const SPRING_CONFIG = {
  duration: 350,
  create: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
  update: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
  delete: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
};

export default function TwoFactorSetupScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const { setupState, initSetup, isInitializing, verifyAndEnable, isVerifying, resetSetup } =
    useTwoFactor();

  // Feedback hook
  const { showError, FeedbackModalComponent } = useFeedback();

  // Local state
  const [step, setStep] = useState<SetupStep>("intro");
  const [verificationCode, setVerificationCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Animate step transitions
  const animateTransition = useCallback(
    (newStep: SetupStep) => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -20,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        LayoutAnimation.configureNext(SPRING_CONFIG);
        setStep(newStep);
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      });
    },
    [fadeAnim, slideAnim]
  );

  // Start setup on mount
  useEffect(() => {
    return () => {
      resetSetup();
    };
  }, [resetSetup]);

  // Handle back navigation
  const handleBack = useCallback(() => {
    if (step === "intro") {
      router.back();
    } else if (step === "qr") {
      animateTransition("intro");
    } else if (step === "verify") {
      animateTransition("qr");
    }
  }, [step, animateTransition]);

  // Start 2FA setup
  const handleStartSetup = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await initSetup();
      animateTransition("qr");
    } catch (err) {
      const message = err instanceof Error ? err.message : t("common.error");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message,
      });
    }
  }, [initSetup, animateTransition, t, showError]);

  // Copy manual entry key
  const handleCopyKey = useCallback(async () => {
    if (!setupState?.manualEntryKey) return;
    await Clipboard.setStringAsync(setupState.manualEntryKey);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  }, [setupState?.manualEntryKey]);

  // Continue to verification
  const handleContinueToVerify = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateTransition("verify");
  }, [animateTransition]);

  // Verify code and enable 2FA
  const handleVerify = useCallback(async () => {
    if (verificationCode.length !== 6) {
      setError(t("security.twoFactor.enterValidCode"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const codes = await verifyAndEnable(verificationCode);
      setBackupCodes(codes);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      animateTransition("backup");
    } catch (err) {
      const message = err instanceof Error ? err.message : t("security.twoFactor.invalidCode");
      setError(message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [verificationCode, verifyAndEnable, animateTransition, t]);

  // Copy backup codes
  const handleCopyBackupCodes = useCallback(async () => {
    const codesText = backupCodes.join("\n");
    await Clipboard.setStringAsync(codesText);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
  }, [backupCodes]);

  // Complete setup
  const handleComplete = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/(student)/profile/security/two-factor");
  }, []);

  // Render step indicator
  const renderStepIndicator = () => {
    const steps: SetupStep[] = ["intro", "qr", "verify", "backup"];
    const currentIndex = steps.indexOf(step);

    return (
      <View style={styles.stepIndicator}>
        {steps.map((s, index) => (
          <View key={s} style={[styles.stepDot, index <= currentIndex && styles.stepDotActive]} />
        ))}
      </View>
    );
  };

  // Render intro step
  const renderIntro = () => (
    <View style={styles.stepContent}>
      <View style={styles.iconContainer}>
        <Shield size={64} color={colors.primary} />
      </View>
      <Text style={styles.stepTitle}>{t("security.twoFactor.setupTitle")}</Text>
      <Text style={styles.stepDescription}>{t("security.twoFactor.setupDescription")}</Text>

      <View style={styles.benefitsList}>
        <View style={styles.benefitItem}>
          <CheckCircle2 size={20} color={colors.success} />
          <Text style={styles.benefitText}>{t("security.twoFactor.benefit1")}</Text>
        </View>
        <View style={styles.benefitItem}>
          <CheckCircle2 size={20} color={colors.success} />
          <Text style={styles.benefitText}>{t("security.twoFactor.benefit2")}</Text>
        </View>
        <View style={styles.benefitItem}>
          <CheckCircle2 size={20} color={colors.success} />
          <Text style={styles.benefitText}>{t("security.twoFactor.benefit3")}</Text>
        </View>
      </View>

      <View style={styles.appSuggestion}>
        <Smartphone size={20} color={colors.textSecondary} />
        <Text style={styles.appSuggestionText}>{t("security.twoFactor.appSuggestion")}</Text>
      </View>

      <Button
        title={t("security.twoFactor.getStarted")}
        onPress={handleStartSetup}
        loading={isInitializing}
        style={styles.primaryButton}
      />
    </View>
  );

  // Render QR code step
  const renderQRCode = () => (
    <View style={styles.stepContent}>
      <View style={styles.iconContainer}>
        <QrCode size={48} color={colors.primary} />
      </View>
      <Text style={styles.stepTitle}>{t("security.twoFactor.scanQrCode")}</Text>
      <Text style={styles.stepDescription}>{t("security.twoFactor.scanQrDescription")}</Text>

      {setupState?.qrCodeDataUrl ? (
        <View style={styles.qrContainer}>
          <Image
            source={{ uri: setupState.qrCodeDataUrl }}
            style={styles.qrCode}
            resizeMode="contain"
          />
        </View>
      ) : (
        <View style={[styles.qrContainer, styles.qrPlaceholder]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      <Text style={styles.orText}>{t("common.or")}</Text>

      <Pressable style={styles.manualEntry} onPress={handleCopyKey}>
        <View style={styles.manualEntryContent}>
          <Text style={styles.manualEntryLabel}>{t("security.twoFactor.manualEntry")}</Text>
          <Text style={styles.manualEntryKey} numberOfLines={1}>
            {setupState?.manualEntryKey || "..."}
          </Text>
        </View>
        <View style={[styles.copyButton, copiedKey && styles.copyButtonActive]}>
          <Copy size={18} color={copiedKey ? colors.success : colors.primary} />
        </View>
      </Pressable>

      <Button
        title={t("common.continue")}
        onPress={handleContinueToVerify}
        rightIcon={<ChevronRight size={20} color="#FFFFFF" />}
        style={styles.primaryButton}
      />
    </View>
  );

  // Render verification step
  const renderVerify = () => (
    <View style={styles.stepContent}>
      <View style={styles.iconContainer}>
        <KeyRound size={48} color={colors.primary} />
      </View>
      <Text style={styles.stepTitle}>{t("security.twoFactor.verifyCode")}</Text>
      <Text style={styles.stepDescription}>{t("security.twoFactor.verifyDescription")}</Text>

      <View style={styles.codeInputContainer}>
        <TextInput
          style={[styles.codeInput, error && styles.codeInputError]}
          value={verificationCode}
          onChangeText={(text) => {
            setVerificationCode(text.replace(/\D/g, "").slice(0, 6));
            setError(null);
          }}
          placeholder="000000"
          placeholderTextColor={colors.textTertiary}
          keyboardType="number-pad"
          maxLength={6}
          autoFocus
          textAlign="center"
        />
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>

      <Button
        title={t("security.twoFactor.verify")}
        onPress={handleVerify}
        loading={isVerifying}
        disabled={verificationCode.length !== 6}
        style={styles.primaryButton}
      />
    </View>
  );

  // Render backup codes step
  const renderBackupCodes = () => (
    <View style={styles.stepContent}>
      <View style={[styles.iconContainer, styles.successIcon]}>
        <CheckCircle2 size={48} color={colors.success} />
      </View>
      <Text style={styles.stepTitle}>{t("security.twoFactor.setupComplete")}</Text>
      <Text style={styles.stepDescription}>{t("security.twoFactor.backupCodesDescription")}</Text>

      <View style={styles.warningCard}>
        <AlertTriangle size={20} color={colors.warning} />
        <Text style={styles.warningText}>{t("security.twoFactor.backupCodesWarning")}</Text>
      </View>

      <View style={styles.codesContainer}>
        <View style={styles.codesHeader}>
          <Text style={styles.codesTitle}>{t("security.twoFactor.backupCodes")}</Text>
          <Pressable
            style={[styles.copyCodesButton, copiedCodes && styles.copyCodesButtonActive]}
            onPress={handleCopyBackupCodes}
          >
            <Copy size={16} color={copiedCodes ? colors.success : colors.primary} />
            <Text style={[styles.copyCodesText, copiedCodes && styles.copyCodesTextActive]}>
              {copiedCodes ? t("common.copied") : t("common.copy")}
            </Text>
          </Pressable>
        </View>
        <View style={styles.codesGrid}>
          {backupCodes.map((code, index) => (
            <View key={index} style={styles.codeItem}>
              <Text style={styles.codeNumber}>{index + 1}.</Text>
              <Text style={styles.codeText}>{code}</Text>
            </View>
          ))}
        </View>
      </View>

      <Button title={t("common.done")} onPress={handleComplete} style={styles.primaryButton} />
    </View>
  );

  // Render current step
  const renderCurrentStep = () => {
    switch (step) {
      case "intro":
        return renderIntro();
      case "qr":
        return renderQRCode();
      case "verify":
        return renderVerify();
      case "backup":
        return renderBackupCodes();
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader
        title={t("security.twoFactor.title")}
        includeSafeArea={false}
        showBackButton={step !== "backup"}
        onBackPress={handleBack}
      />

      {renderStepIndicator()}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          {renderCurrentStep()}
        </Animated.View>
      </ScrollView>
      <FeedbackModalComponent />
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  stepIndicator: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  stepDotActive: {
    backgroundColor: colors.primary,
    width: 24,
  },
  stepContent: {
    flex: 1,
    alignItems: "center",
    paddingTop: 20,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  successIcon: {
    backgroundColor: `${colors.success}15`,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 12,
  },
  stepDescription: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  benefitsList: {
    width: "100%",
    gap: 12,
    marginBottom: 24,
  },
  benefitItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderRadius: 12,
  },
  benefitText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  appSuggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: `${colors.info}10`,
    borderRadius: 12,
    marginBottom: 32,
  },
  appSuggestionText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
  },
  primaryButton: {
    width: "100%",
    marginTop: 16,
    paddingVertical: 18,
  },
  qrContainer: {
    width: 220,
    height: 220,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  qrPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  qrCode: {
    width: "100%",
    height: "100%",
  },
  orText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginVertical: 16,
  },
  manualEntry: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
  },
  manualEntryContent: {
    flex: 1,
  },
  manualEntryLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  manualEntryKey: {
    fontSize: 14,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    color: colors.text,
  },
  copyButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: `${colors.primary}15`,
  },
  copyButtonActive: {
    backgroundColor: `${colors.success}15`,
  },
  codeInputContainer: {
    width: "100%",
    marginBottom: 24,
  },
  codeInput: {
    width: "100%",
    height: 64,
    backgroundColor: colors.card,
    borderRadius: 16,
    fontSize: 32,
    fontWeight: "600",
    color: colors.text,
    letterSpacing: 8,
    borderWidth: 2,
    borderColor: colors.border,
  },
  codeInputError: {
    borderColor: colors.error,
  },
  errorText: {
    fontSize: 13,
    color: colors.error,
    marginTop: 8,
    textAlign: "center",
  },
  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    width: "100%",
    backgroundColor: `${colors.warning}15`,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    lineHeight: 20,
  },
  codesContainer: {
    width: "100%",
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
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
  copyCodesButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: `${colors.primary}15`,
    borderRadius: 8,
  },
  copyCodesButtonActive: {
    backgroundColor: `${colors.success}15`,
  },
  copyCodesText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.primary,
  },
  copyCodesTextActive: {
    color: colors.success,
  },
  codesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  codeItem: {
    flexDirection: "row",
    alignItems: "center",
    width: "48%",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
  },
  codeNumber: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  codeText: {
    fontSize: 14,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontWeight: "500",
    color: colors.text,
  },
}));
