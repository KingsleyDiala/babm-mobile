/**
 * Verify Reset Code Screen
 * User enters the 6-digit code received via email
 * On success, navigates to the new password screen with a reset token
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Animated,
  Keyboard,
  TouchableWithoutFeedback,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { ShieldCheck } from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { Button, GradientBackground, BackButton } from "@/components/ui";
import { textStyles } from "@/theme";
import { colors as brandColors } from "@/theme/colors";
import { ANIMATION_DURATION, ANIMATION_EASING, STAGGER_DELAY } from "@/utils/animations";
import { verifyPasswordResetCode, requestPasswordResetCode } from "@/api/auth.api";
import { getErrorMessage } from "@/api/client";
import { useFeedback } from "@/hooks/useFeedback";
import { logger } from "@/utils/logger";

const CODE_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyResetCodeScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const { colors } = useStyles();
  const styles = useScreenStyles();
  const { t } = useTranslation();

  const { showError, showSuccess, FeedbackModalComponent } = useFeedback();

  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);

  const inputRefs = useRef<(TextInput | null)[]>([]);

  // Animations
  const iconFadeAnim = useRef(new Animated.Value(0)).current;
  const iconScaleAnim = useRef(new Animated.Value(0.9)).current;
  const titleFadeAnim = useRef(new Animated.Value(0)).current;
  const titleSlideAnim = useRef(new Animated.Value(15)).current;
  const formFadeAnim = useRef(new Animated.Value(0)).current;
  const formSlideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    const config = {
      duration: ANIMATION_DURATION.entrance,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    };

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(iconFadeAnim, { toValue: 1, ...config }),
        Animated.timing(iconScaleAnim, { toValue: 1, ...config }),
      ]).start();
    }, STAGGER_DELAY * 0);

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(titleFadeAnim, { toValue: 1, ...config }),
        Animated.timing(titleSlideAnim, { toValue: 0, ...config }),
      ]).start();
    }, STAGGER_DELAY * 1);

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(formFadeAnim, { toValue: 1, ...config }),
        Animated.timing(formSlideAnim, { toValue: 0, ...config }),
      ]).start();
    }, STAGGER_DELAY * 2);

    // Auto-focus first input
    setTimeout(() => inputRefs.current[0]?.focus(), 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleCodeChange = useCallback(
    (text: string, index: number) => {
      // Handle paste (multi-character input)
      if (text.length > 1) {
        const digits = text.replace(/\D/g, "").slice(0, CODE_LENGTH);
        const newCode = [...code];
        for (let i = 0; i < digits.length && index + i < CODE_LENGTH; i++) {
          newCode[index + i] = digits[i] ?? "";
        }
        setCode(newCode);
        // Focus the next empty input or last input
        const nextIndex = Math.min(index + digits.length, CODE_LENGTH - 1);
        inputRefs.current[nextIndex]?.focus();
        Haptics.selectionAsync();
        return;
      }

      // Single character input
      const digit = text.replace(/\D/g, "");
      const newCode = [...code];
      newCode[index] = digit;
      setCode(newCode);

      if (digit && index < CODE_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }
      Haptics.selectionAsync();
    },
    [code]
  );

  const handleKeyPress = useCallback(
    (key: string, index: number) => {
      if (key === "Backspace" && !code[index] && index > 0) {
        const newCode = [...code];
        newCode[index - 1] = "";
        setCode(newCode);
        inputRefs.current[index - 1]?.focus();
        Haptics.selectionAsync();
      }
    },
    [code]
  );

  const fullCode = code.join("");
  const isCodeComplete = fullCode.length === CODE_LENGTH;

  const handleVerify = useCallback(async () => {
    if (!isCodeComplete || !email) return;

    setIsVerifying(true);
    try {
      const { resetToken } = await verifyPasswordResetCode(email, fullCode);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      router.replace({
        pathname: "/(auth)/reset-password",
        params: { token: resetToken },
      });
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const errorMessage = getErrorMessage(error);
      showError({
        title: t("auth.invalidCode"),
        message: errorMessage || t("auth.invalidCodeDescription"),
      });
      // Clear code on error
      setCode(Array(CODE_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
      logger.warn("Password reset code verification failed", { context: { error } });
    } finally {
      setIsVerifying(false);
    }
  }, [isCodeComplete, email, fullCode, t, showError]);

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0 || !email) return;

    setIsResending(true);
    try {
      await requestPasswordResetCode(email);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccess({
        title: t("auth.codeSent"),
        message: t("auth.codeSentDescription"),
      });
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      // Clear current code
      setCode(Array(CODE_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      showError({
        title: t("common.error"),
        message: errorMessage,
      });
    } finally {
      setIsResending(false);
    }
  }, [resendCooldown, email, t, showSuccess, showError]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <GradientBackground />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.backButtonContainer}>
              <BackButton onPress={() => router.back()} />
            </View>

            <View style={styles.centeredContent}>
              {/* Icon */}
              <Animated.View
                style={[
                  styles.iconContainer,
                  { opacity: iconFadeAnim, transform: [{ scale: iconScaleAnim }] },
                ]}
              >
                <View
                  style={[styles.iconBox, { backgroundColor: brandColors.primary.cyan + "20" }]}
                >
                  <ShieldCheck size={40} color={brandColors.primary.cyan} />
                </View>
              </Animated.View>

              {/* Title */}
              <Animated.View
                style={[
                  styles.titleContainer,
                  {
                    opacity: titleFadeAnim,
                    transform: [{ translateY: titleSlideAnim }],
                  },
                ]}
              >
                <Text style={[styles.titleText, textStyles.h2, { color: colors.text }]}>
                  {t("auth.enterCode")}
                </Text>
                <Text
                  style={[styles.subtitleText, textStyles.body, { color: colors.textSecondary }]}
                >
                  {t("auth.enterCodeDescription", { email: email || "" })}
                </Text>
              </Animated.View>

              {/* Code Input */}
              <Animated.View
                style={[
                  styles.formContainer,
                  {
                    opacity: formFadeAnim,
                    transform: [{ translateY: formSlideAnim }],
                  },
                ]}
              >
                <View style={styles.codeRow}>
                  {Array.from({ length: CODE_LENGTH }).map((_, index) => (
                    <TextInput
                      key={index}
                      ref={(ref) => {
                        inputRefs.current[index] = ref;
                      }}
                      style={[
                        styles.codeInput,
                        {
                          borderColor: code[index] ? brandColors.primary.cyan : colors.border,
                          backgroundColor: code[index]
                            ? brandColors.primary.cyan + "10"
                            : colors.surface,
                          color: colors.text,
                        },
                      ]}
                      value={code[index]}
                      onChangeText={(text) => handleCodeChange(text, index)}
                      onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                      keyboardType="number-pad"
                      maxLength={index === 0 ? CODE_LENGTH : 1}
                      selectTextOnFocus
                      textContentType="oneTimeCode"
                    />
                  ))}
                </View>

                <View style={styles.buttonContainer}>
                  <Button
                    title={t("auth.verifyCode")}
                    onPress={handleVerify}
                    loading={isVerifying}
                    disabled={!isCodeComplete}
                    fullWidth
                  />
                </View>

                {/* Resend + Wrong email */}
                <View style={styles.resendContainer}>
                  <Text style={[styles.resendText, { color: colors.textSecondary }]}>
                    {t("auth.didntReceiveCode")}
                  </Text>
                  <Pressable onPress={handleResend} disabled={resendCooldown > 0 || isResending}>
                    <Text
                      style={[
                        styles.resendLink,
                        {
                          color:
                            resendCooldown > 0 ? colors.textTertiary : brandColors.primary.cyan,
                        },
                      ]}
                    >
                      {resendCooldown > 0
                        ? t("auth.resendIn", { seconds: resendCooldown })
                        : t("auth.resendCode")}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => router.back()} style={styles.wrongEmailButton}>
                    <Text style={[styles.wrongEmailText, { color: colors.textSecondary }]}>
                      {t("auth.wrongEmail")}
                    </Text>
                  </Pressable>
                </View>
              </Animated.View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
      <FeedbackModalComponent />
    </View>
  );
}

const useScreenStyles = createThemedStyles((_colors) => ({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  backButtonContainer: {
    marginTop: 60,
    marginBottom: 12,
  },
  centeredContent: {
    maxWidth: 500,
    width: "100%",
    alignSelf: "center",
    flex: 1,
  },
  iconContainer: {
    alignItems: "center",
    marginBottom: 20,
    marginTop: 20,
  },
  iconBox: {
    width: 80,
    height: 80,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  titleText: {
    textAlign: "center",
    marginBottom: 8,
  },
  subtitleText: {
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  formContainer: {
    marginTop: 20,
  },
  codeRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },
  codeInput: {
    width: 48,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  buttonContainer: {
    marginTop: 28,
  },
  resendContainer: {
    marginTop: 24,
    alignItems: "center",
    gap: 4,
  },
  resendText: {
    fontSize: 14,
  },
  resendLink: {
    fontSize: 14,
    fontWeight: "600",
  },
  wrongEmailButton: {
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  wrongEmailText: {
    fontSize: 13,
    textDecorationLine: "underline",
  },
}));
