/**
 * Two-Factor Setup Screen (Enforcement Flow)
 * Shown during login when admin requires 2FA and user hasn't set it up yet.
 * Uses partial token for API calls (user is NOT fully authenticated).
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  Image,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
  KeyboardAvoidingView,
  ScrollView,
  Keyboard,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import {
  Shield,
  KeyRound,
  CheckCircle2,
  Copy,
  ChevronRight,
  Smartphone,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react-native";

import { useStyles, createThemedStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { Button, GradientBackground, OtpInput } from "@/components/ui";
import { colors as brandColors } from "@/theme/colors";
import { ANIMATION_DURATION, ANIMATION_EASING, STAGGER_DELAY } from "@/utils/animations";
import { tokenManager, getErrorMessage, apiClient } from "@/api";
import { useFeedback } from "@/hooks/useFeedback";
import { setAuthUserAtom } from "@/store";
import { useSetAtom } from "jotai";
import {
  initTwoFactorSetupWithPartialToken,
  verifyAndEnableTwoFactorWithPartialToken,
  verifyTotpCode,
} from "@/api/two-factor.api";
import { logger } from "@/utils/logger";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type SetupStep = "intro" | "qr" | "verify" | "backup" | "confirm";

const SPRING_CONFIG = {
  duration: 350,
  create: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
  update: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
  delete: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
};

export default function TwoFactorEnforcementSetupScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const setAuthUser = useSetAtom(setAuthUserAtom);
  const { showError, FeedbackModalComponent } = useFeedback();

  const params = useLocalSearchParams<{
    partialToken: string;
    email: string;
    entityType: string;
    entityId: string;
    accountId: string;
    userType: string;
    onboardingCompletedAt: string;
  }>();

  // State
  const [step, setStep] = useState<SetupStep>("intro");
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [manualEntryKey, setManualEntryKey] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [confirmCode, setConfirmCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCompletingLogin, setIsCompletingLogin] = useState(false);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const stepFadeAnim = useRef(new Animated.Value(1)).current;
  const stepSlideAnim = useRef(new Animated.Value(0)).current;

  // Entrance animation
  useEffect(() => {
    const animationConfig = {
      duration: ANIMATION_DURATION.entrance,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    };

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, ...animationConfig }),
        Animated.timing(slideAnim, { toValue: 0, ...animationConfig }),
      ]).start();
    }, STAGGER_DELAY);
  }, [fadeAnim, slideAnim]);

  // Animate step transitions
  const animateTransition = useCallback(
    (newStep: SetupStep) => {
      Animated.parallel([
        Animated.timing(stepFadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(stepSlideAnim, {
          toValue: -20,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        LayoutAnimation.configureNext(SPRING_CONFIG);
        setStep(newStep);
        Animated.parallel([
          Animated.timing(stepFadeAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(stepSlideAnim, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      });
    },
    [stepFadeAnim, stepSlideAnim]
  );

  // Start 2FA setup
  const handleStartSetup = useCallback(async () => {
    if (!params.partialToken) return;

    setIsInitializing(true);
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const result = await initTwoFactorSetupWithPartialToken(params.partialToken);
      setQrCodeDataUrl(result.qrCodeDataUrl);
      setManualEntryKey(result.manualEntryKey);
      animateTransition("qr");
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsInitializing(false);
    }
  }, [params.partialToken, animateTransition]);

  // Copy manual entry key
  const handleCopyKey = useCallback(async () => {
    if (!manualEntryKey) return;
    await Clipboard.setStringAsync(manualEntryKey);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  }, [manualEntryKey]);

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

    if (!params.partialToken) return;

    setIsVerifying(true);
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const result = await verifyAndEnableTwoFactorWithPartialToken(
        verificationCode,
        params.partialToken
      );
      if (result.data?.backupCodes) {
        setBackupCodes(result.data.backupCodes);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      animateTransition("backup");
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsVerifying(false);
    }
  }, [verificationCode, params.partialToken, animateTransition, t]);

  // Copy backup codes
  const handleCopyBackupCodes = useCallback(async () => {
    const codesText = backupCodes.join("\n");
    await Clipboard.setStringAsync(codesText);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
  }, [backupCodes]);

  // Transition from backup codes to confirm step
  const handleProceedToConfirm = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setConfirmCode("");
    setError(null);
    animateTransition("confirm");
  }, [animateTransition]);

  // Complete setup and login with a fresh TOTP code
  const handleComplete = useCallback(async () => {
    if (!params.partialToken) return;

    if (confirmCode.length !== 6) {
      setError(t("security.twoFactor.enterValidCode"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsCompletingLogin(true);
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      // Verify with a fresh TOTP code to get full auth tokens
      const result = await verifyTotpCode(confirmCode, params.partialToken);

      if (result?.data?.accessToken && result?.data?.refreshToken) {
        // Store tokens
        await tokenManager.setTokens(result.data.accessToken, result.data.refreshToken);

        // Fetch entity profile based on user type
        let firstName = "";
        let lastName = "";
        let profileImage: string | undefined;

        try {
          if (params.userType === "admin") {
            // Admin users (entity_type = USER) - fetch from users endpoint
            const userResponse = await apiClient.get(`/users/${params.entityId}`);
            const userData = userResponse.data?.data || userResponse.data;
            firstName = userData.first_name || "";
            lastName = userData.last_name || "";
            profileImage = userData.image?.url || userData.profile_image || undefined;
          } else {
            const entityEndpoint =
              params.userType === "student"
                ? `/fahrschule/students/${params.entityId}`
                : `/fahrschule/instructors/${params.entityId}`;
            const entityResponse = await apiClient.get(entityEndpoint);
            const entityData = entityResponse.data;
            firstName = entityData.first_name || "";
            lastName = entityData.last_name || "";
            profileImage =
              entityData.image?.url || entityData.profile_image || entityData.image_url;
          }
        } catch {
          firstName = params.email?.split("@")[0] || "";
        }

        // Store user data
        const userData = {
          id: params.accountId || "",
          entityId: params.entityId || "",
          email: params.email || "",
          firstName,
          lastName,
          role: params.entityType as import("@/types").AccountRole,
          userType: params.userType as "student" | "instructor" | "admin",
          profileImage,
          onboardingCompletedAt: params.onboardingCompletedAt || null,
        };

        await tokenManager.setUserData(userData);
        setAuthUser(userData);

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Navigate to appropriate section
        if (params.userType === "student") {
          router.replace("/(student)/(tabs)");
        } else if (params.userType === "instructor") {
          router.replace("/(instructor)/(tabs)");
        } else {
          router.replace("/(admin)/(tabs)");
        }
      } else {
        throw new Error(t("security.twoFactor.verificationFailed"));
      }
    } catch (err) {
      logger.error("Failed to complete login after 2FA setup", { context: { error: err } });
      const message = getErrorMessage(err);
      showError({ title: t("common.error"), message });
    } finally {
      setIsCompletingLogin(false);
    }
  }, [params, confirmCode, setAuthUser, showError, t]);

  // Handle back navigation
  const handleBack = useCallback(() => {
    if (step === "intro") {
      router.back();
    } else if (step === "qr") {
      animateTransition("intro");
    } else if (step === "verify") {
      animateTransition("qr");
    } else if (step === "confirm") {
      animateTransition("backup");
    }
  }, [step, animateTransition]);

  // Step indicator
  const renderStepIndicator = () => {
    const steps: SetupStep[] = ["intro", "qr", "verify", "backup", "confirm"];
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
      <View style={[styles.iconBox, { backgroundColor: brandColors.primary.cyan + "20" }]}>
        <Shield size={64} color={brandColors.primary.cyan} />
      </View>

      <Text style={[styles.stepTitle, { color: colors.text }]}>
        {t("security.twoFactor.setupTitle")}
      </Text>
      <Text style={[styles.stepDescription, { color: colors.textSecondary }]}>
        {t("security.twoFactor.enforcementDescription")}
      </Text>

      <View style={styles.benefitsList}>
        {[
          t("security.twoFactor.benefit1"),
          t("security.twoFactor.benefit2"),
          t("security.twoFactor.benefit3"),
        ].map((benefit, index) => (
          <View key={index} style={[styles.benefitItem, { backgroundColor: colors.card }]}>
            <CheckCircle2 size={20} color={colors.success} />
            <Text style={[styles.benefitText, { color: colors.text }]}>{benefit}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.appSuggestion, { backgroundColor: `${colors.info}10` }]}>
        <Smartphone size={20} color={colors.textSecondary} />
        <Text style={[styles.appSuggestionText, { color: colors.textSecondary }]}>
          {t("security.twoFactor.appSuggestion")}
        </Text>
      </View>

      {error && <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>}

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
      <Text style={[styles.stepTitle, { color: colors.text }]}>
        {t("security.twoFactor.scanQrCode")}
      </Text>
      <Text style={[styles.stepDescription, { color: colors.textSecondary }]}>
        {t("security.twoFactor.scanQrDescription")}
      </Text>

      {qrCodeDataUrl ? (
        <View style={styles.qrContainer}>
          <Image source={{ uri: qrCodeDataUrl }} style={styles.qrCode} resizeMode="contain" />
        </View>
      ) : (
        <View style={[styles.qrContainer, styles.qrPlaceholder]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      <Text style={[styles.orText, { color: colors.textSecondary }]}>{t("common.or")}</Text>

      <Pressable
        style={[styles.manualEntry, { backgroundColor: colors.card }]}
        onPress={handleCopyKey}
      >
        <View style={styles.manualEntryContent}>
          <Text style={[styles.manualEntryLabel, { color: colors.textSecondary }]}>
            {t("security.twoFactor.manualEntry")}
          </Text>
          <Text style={[styles.manualEntryKey, { color: colors.text }]} numberOfLines={1}>
            {manualEntryKey || "..."}
          </Text>
        </View>
        <View
          style={[
            styles.copyButton,
            { backgroundColor: `${copiedKey ? colors.success : colors.primary}15` },
          ]}
        >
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
      <View style={[styles.iconBox, { backgroundColor: `${colors.primary}15` }]}>
        <KeyRound size={48} color={colors.primary} />
      </View>

      <Text style={[styles.stepTitle, { color: colors.text }]}>
        {t("security.twoFactor.verifyCode")}
      </Text>
      <Text style={[styles.stepDescription, { color: colors.textSecondary }]}>
        {t("security.twoFactor.verifyDescription")}
      </Text>

      <View style={styles.codeInputContainer}>
        <OtpInput
          value={verificationCode}
          onChange={(text) => {
            setVerificationCode(text);
            setError(null);
          }}
          hasError={!!error}
        />
        {error && <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>}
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
      <View style={[styles.iconBox, { backgroundColor: `${colors.success}15` }]}>
        <CheckCircle2 size={48} color={colors.success} />
      </View>

      <Text style={[styles.stepTitle, { color: colors.text }]}>
        {t("security.twoFactor.setupComplete")}
      </Text>
      <Text style={[styles.stepDescription, { color: colors.textSecondary }]}>
        {t("security.twoFactor.backupCodesDescription")}
      </Text>

      <View
        style={[
          styles.warningCard,
          { backgroundColor: `${colors.warning}15`, borderColor: `${colors.warning}30` },
        ]}
      >
        <AlertTriangle size={20} color={colors.warning} />
        <Text style={[styles.warningText, { color: colors.text }]}>
          {t("security.twoFactor.backupCodesWarning")}
        </Text>
      </View>

      <View style={[styles.codesContainer, { backgroundColor: colors.card }]}>
        <View style={styles.codesHeader}>
          <Text style={[styles.codesTitle, { color: colors.text }]}>
            {t("security.twoFactor.backupCodes")}
          </Text>
          <Pressable
            style={[
              styles.copyCodesButton,
              { backgroundColor: `${copiedCodes ? colors.success : colors.primary}15` },
            ]}
            onPress={handleCopyBackupCodes}
          >
            <Copy size={16} color={copiedCodes ? colors.success : colors.primary} />
            <Text
              style={{
                fontSize: 13,
                fontWeight: "500",
                color: copiedCodes ? colors.success : colors.primary,
              }}
            >
              {copiedCodes ? t("common.copied") : t("common.copy")}
            </Text>
          </Pressable>
        </View>
        <View style={styles.codesGrid}>
          {backupCodes.map((code, index) => (
            <View key={index} style={[styles.codeItem, { backgroundColor: colors.background }]}>
              <Text style={[styles.codeNumber, { color: colors.textSecondary }]}>{index + 1}.</Text>
              <Text style={[styles.codeText, { color: colors.text }]}>{code}</Text>
            </View>
          ))}
        </View>
      </View>

      <Button
        title={t("common.continue")}
        onPress={handleProceedToConfirm}
        rightIcon={<ChevronRight size={20} color="#FFFFFF" />}
        style={styles.primaryButton}
      />
    </View>
  );

  // Render confirm step (enter fresh code to complete login)
  const renderConfirm = () => (
    <View style={styles.stepContent}>
      <View style={[styles.iconBox, { backgroundColor: `${colors.primary}15` }]}>
        <KeyRound size={48} color={colors.primary} />
      </View>

      <Text style={[styles.stepTitle, { color: colors.text }]}>
        {t("security.twoFactor.confirmLogin")}
      </Text>
      <Text style={[styles.stepDescription, { color: colors.textSecondary }]}>
        {t("security.twoFactor.confirmLoginDescription")}
      </Text>

      <View style={styles.codeInputContainer}>
        <OtpInput
          value={confirmCode}
          onChange={(text) => {
            setConfirmCode(text);
            setError(null);
          }}
          hasError={!!error}
        />
        {error && <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>}
      </View>

      <Button
        title={t("common.done")}
        onPress={handleComplete}
        loading={isCompletingLogin}
        disabled={confirmCode.length !== 6}
        style={styles.primaryButton}
      />
    </View>
  );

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
      case "confirm":
        return renderConfirm();
      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <GradientBackground />

      <SafeAreaView style={styles.safeArea} edges={[]}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.keyboardView}
          >
            <ScrollView
              contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 8 }]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Back Button (not shown on backup codes step — confirm step has back) */}
              {step !== "backup" && (
                <Pressable style={styles.backButton} onPress={handleBack}>
                  <ArrowLeft size={24} color={colors.text} />
                </Pressable>
              )}

              <Animated.View
                style={{
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                }}
              >
                {renderStepIndicator()}

                <Animated.View
                  style={{
                    opacity: stepFadeAnim,
                    transform: [{ translateY: stepSlideAnim }],
                  }}
                >
                  {renderCurrentStep()}
                </Animated.View>
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        </TouchableWithoutFeedback>
      </SafeAreaView>
      <FeedbackModalComponent />
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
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
    alignItems: "center",
    paddingTop: 12,
  },
  iconBox: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },
  stepDescription: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 12,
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
    borderRadius: 12,
  },
  benefitText: {
    flex: 1,
    fontSize: 14,
  },
  appSuggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "100%",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 24,
  },
  appSuggestionText: {
    flex: 1,
    fontSize: 13,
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
    marginVertical: 16,
  },
  manualEntry: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
  },
  manualEntryContent: {
    flex: 1,
  },
  manualEntryLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  manualEntryKey: {
    fontSize: 14,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  copyButton: {
    padding: 8,
    borderRadius: 8,
  },
  codeInputContainer: {
    width: "100%",
    marginBottom: 24,
  },
  codeInput: {
    width: "100%",
    height: 64,
    borderRadius: 16,
    fontSize: 32,
    fontWeight: "600",
    letterSpacing: 8,
    borderWidth: 2,
  },
  errorText: {
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    width: "100%",
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  codesContainer: {
    width: "100%",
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
  },
  copyCodesButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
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
    borderRadius: 8,
  },
  codeNumber: {
    fontSize: 12,
  },
  codeText: {
    fontSize: 14,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontWeight: "500",
  },
}));
